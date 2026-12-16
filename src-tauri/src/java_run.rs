//! Java in the desktop app: find a JDK (>= 11), compile `Main.java`, run it and stream the output.
//!
//! The commands never run anything the frontend sends except the program text itself: the program is
//! written to a fresh temporary directory as `Main.java`, compiled with `javac` and started with `java`.
//! No shell, no free command line.

use serde::Serialize;
use std::collections::HashMap;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter, Manager, State};

/// Lowest Java version that can run the generated code.
pub const MIN_JAVA: u32 = 11;
/// A program that neither prints nor gets input for this long is stopped (endless loop).
/// Safety net against a hung program. It must be long: a program waiting for the student to type
/// (Scanner) looks silent too. The student can always press Stop.
pub(crate) const SILENCE_LIMIT: Duration = Duration::from_secs(15 * 60);
const COMPILE_LIMIT: Duration = Duration::from_secs(60);
/// Output of one run is cut off here (endless `println` loops).
pub(crate) const OUTPUT_LIMIT: u64 = 2_000_000;
const EVENT: &str = "java-run";

#[derive(Serialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct JdkInfo {
    pub home: String,
    pub major: u32,
    pub version: String,
    /// "env" | "path" | "system" | "app"
    pub source: String,
}

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct DetectResult {
    pub found: Option<JdkInfo>,
    /// Highest version that was found but is older than `MIN_JAVA` (for the hint "Java 8 is too old").
    pub too_old: Option<u32>,
    pub min: u32,
}

#[derive(Serialize, Clone, Debug)]
#[serde(tag = "kind", rename_all = "kebab-case")]
pub enum RunEvent {
    Compiling { id: u32 },
    Started { id: u32 },
    Out { id: u32, stream: String, text: String },
    CompileError { id: u32, text: String },
    NoJdk { id: u32, too_old: Option<u32> },
    Failed { id: u32, message: String },
    /// outcome: ok | exit | stopped | timeout | output-limit
    Done { id: u32, outcome: String, exit_code: Option<i32>, duration_ms: u64 },
}

pub(crate) struct RunHandle {
    pub(crate) stdin: Arc<Mutex<Option<ChildStdin>>>,
    pub(crate) stop: Arc<AtomicBool>,
    pub(crate) activity: Arc<AtomicU64>,
}

#[derive(Default)]
pub struct JavaState {
    pub(crate) runs: Mutex<HashMap<u32, RunHandle>>,
}

impl JavaState {
    pub fn is_running(&self) -> bool {
        !self.runs.lock().unwrap().is_empty()
    }
}

// ---------------------------------------------------------------------------------------------
// JDK discovery
// ---------------------------------------------------------------------------------------------

/// `javac 21.0.1` / `javac 1.8.0_392` / `javac 17` -> (major, full version text)
pub fn parse_javac_version(output: &str) -> Option<(u32, String)> {
    for line in output.lines() {
        let line = line.trim();
        let rest = match line.strip_prefix("javac ") {
            Some(r) => r.trim(),
            None => continue,
        };
        let token = rest.split_whitespace().next()?;
        let mut parts = token.split(|c: char| c == '.' || c == '_' || c == '-' || c == '+');
        let first: u32 = parts.next()?.parse().ok()?;
        let major = if first == 1 {
            parts.next().and_then(|p| p.parse().ok()).unwrap_or(1)
        } else {
            first
        };
        return Some((major, token.to_string()));
    }
    None
}

pub(crate) fn exe(name: &str) -> String {
    if cfg!(windows) {
        format!("{name}.exe")
    } else {
        name.to_string()
    }
}

fn has_tools(home: &Path) -> bool {
    home.join("bin").join(exe("javac")).is_file() && home.join("bin").join(exe("java")).is_file()
}

pub(crate) fn hide_window(cmd: &mut Command) {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    }
    #[cfg(not(windows))]
    {
        let _ = cmd;
    }
}

fn clean_java_env(cmd: &mut Command) {
    for key in ["JAVA_TOOL_OPTIONS", "_JAVA_OPTIONS", "JDK_JAVA_OPTIONS", "CLASSPATH"] {
        cmd.env_remove(key);
    }
}

/// Runs `javac -version` of that JDK (with a short time limit: the macOS stub may wait for a dialog).
fn probe(home: &Path) -> Option<(u32, String)> {
    let mut cmd = Command::new(home.join("bin").join(exe("javac")));
    cmd.arg("-version").stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::piped());
    hide_window(&mut cmd);
    clean_java_env(&mut cmd);
    let mut child = cmd.spawn().ok()?;
    let start = Instant::now();
    loop {
        match child.try_wait() {
            Ok(Some(status)) => {
                if !status.success() {
                    return None;
                }
                break;
            }
            Ok(None) if start.elapsed() < Duration::from_secs(15) => std::thread::sleep(Duration::from_millis(20)),
            _ => {
                let _ = child.kill();
                let _ = child.wait();
                return None;
            }
        }
    }
    let mut text = String::new();
    if let Some(mut out) = child.stdout.take() {
        let _ = out.read_to_string(&mut text);
    }
    if let Some(mut err) = child.stderr.take() {
        let _ = err.read_to_string(&mut text);
    }
    parse_javac_version(&text)
}

/// Directories that may contain JDK folders (`<dir>/<jdk>/bin/javac`, or `<dir>/<jdk>/Contents/Home/bin/javac`).
fn collection_dirs(app_data: Option<&Path>) -> Vec<PathBuf> {
    let mut dirs: Vec<PathBuf> = Vec::new();
    if let Some(app) = app_data {
        dirs.push(app.join("jdk"));
    }
    #[cfg(target_os = "macos")]
    {
        dirs.push(PathBuf::from("/Library/Java/JavaVirtualMachines"));
        if let Some(home) = std::env::var_os("HOME") {
            dirs.push(PathBuf::from(home).join("Library/Java/JavaVirtualMachines"));
        }
        dirs.push(PathBuf::from("/opt/homebrew/opt"));
        dirs.push(PathBuf::from("/usr/local/opt"));
    }
    #[cfg(target_os = "linux")]
    {
        dirs.push(PathBuf::from("/usr/lib/jvm"));
        dirs.push(PathBuf::from("/usr/java"));
        dirs.push(PathBuf::from("/opt/java"));
        dirs.push(PathBuf::from("/opt"));
        if let Some(home) = std::env::var_os("HOME") {
            dirs.push(PathBuf::from(&home).join(".jdks"));
            dirs.push(PathBuf::from(&home).join(".sdkman/candidates/java"));
        }
    }
    #[cfg(windows)]
    {
        for var in ["ProgramFiles", "ProgramW6432", "ProgramFiles(x86)"] {
            if let Some(base) = std::env::var_os(var) {
                let base = PathBuf::from(base);
                for vendor in [
                    "Java",
                    "Eclipse Adoptium",
                    "Microsoft",
                    "Zulu",
                    "BellSoft",
                    "Amazon Corretto",
                    "AdoptOpenJDK",
                    "Semeru",
                    "OpenJDK",
                ] {
                    dirs.push(base.join(vendor));
                }
            }
        }
        if let Some(home) = std::env::var_os("USERPROFILE") {
            dirs.push(PathBuf::from(&home).join(".jdks"));
        }
    }
    dirs
}

fn homes_in(dir: &Path) -> Vec<PathBuf> {
    let mut homes = Vec::new();
    let Ok(entries) = std::fs::read_dir(dir) else { return homes };
    for entry in entries.flatten() {
        let path = entry.path();
        if has_tools(&path) {
            homes.push(path);
        } else if has_tools(&path.join("Contents").join("Home")) {
            homes.push(path.join("Contents").join("Home"));
        } else if has_tools(&path.join("libexec").join("openjdk.jdk").join("Contents").join("Home")) {
            homes.push(path.join("libexec").join("openjdk.jdk").join("Contents").join("Home"));
        }
    }
    homes
}

fn path_homes() -> Vec<PathBuf> {
    let mut homes = Vec::new();
    if let Some(paths) = std::env::var_os("PATH") {
        for dir in std::env::split_paths(&paths) {
            let javac = dir.join(exe("javac"));
            if javac.is_file() {
                // resolve links (/usr/bin/javac -> .../bin/javac) to find the real JDK folder
                let real = std::fs::canonicalize(&javac).unwrap_or(javac);
                // macOS: /usr/bin/javac is only a stub that opens an "install Java" dialog; the real
                // JDKs are found through /usr/libexec/java_home and the JDK folders instead
                if cfg!(target_os = "macos") && real.starts_with("/usr/bin") {
                    continue;
                }
                if let Some(home) = real.parent().and_then(|bin| bin.parent()) {
                    if has_tools(home) {
                        homes.push(home.to_path_buf());
                    }
                }
            }
        }
    }
    homes
}

#[cfg(target_os = "macos")]
fn java_home_tool() -> Vec<PathBuf> {
    let mut cmd = Command::new("/usr/libexec/java_home");
    cmd.arg("-v").arg(format!("{MIN_JAVA}+")).stdin(Stdio::null()).stderr(Stdio::null());
    match cmd.output() {
        Ok(out) if out.status.success() => {
            let path = String::from_utf8_lossy(&out.stdout).trim().to_string();
            if path.is_empty() { vec![] } else { vec![PathBuf::from(path)] }
        }
        _ => vec![],
    }
}

#[cfg(not(target_os = "macos"))]
fn java_home_tool() -> Vec<PathBuf> {
    vec![]
}

/// Finds the best JDK: the newest of the ones with `javac` and Java >= `MIN_JAVA`.
/// A JDK that the app downloaded itself wins over a system one of the same version.
pub fn detect_jdk(app_data: Option<&Path>) -> DetectResult {
    let mut candidates: Vec<(PathBuf, &'static str)> = Vec::new();
    for home in homes_in(&app_data.map(|a| a.join("jdk")).unwrap_or_default()) {
        candidates.push((home, "app"));
    }
    if let Some(home) = std::env::var_os("JAVA_HOME") {
        candidates.push((PathBuf::from(home), "env"));
    }
    for home in path_homes() {
        candidates.push((home, "path"));
    }
    for home in java_home_tool() {
        candidates.push((home, "system"));
    }
    for dir in collection_dirs(None) {
        for home in homes_in(&dir) {
            candidates.push((home, "system"));
        }
    }
    let mut seen: Vec<PathBuf> = Vec::new();
    let mut best: Option<JdkInfo> = None;
    let mut too_old: Option<u32> = None;
    for (home, source) in candidates {
        let key = std::fs::canonicalize(&home).unwrap_or_else(|_| home.clone());
        if seen.contains(&key) || !has_tools(&home) {
            continue;
        }
        seen.push(key);
        let Some((major, version)) = probe(&home) else { continue };
        if major < MIN_JAVA {
            too_old = Some(too_old.map_or(major, |o| o.max(major)));
            continue;
        }
        // first usable one wins (app > JAVA_HOME > PATH > system); a clearly newer LTS does not replace it
        if best.is_none() {
            best = Some(JdkInfo { home: home.to_string_lossy().into_owned(), major, version, source: source.to_string() });
            break;
        }
    }
    DetectResult { found: best, too_old, min: MIN_JAVA }
}

// ---------------------------------------------------------------------------------------------
// Output handling
// ---------------------------------------------------------------------------------------------

/// Splits bytes into the valid UTF-8 prefix and an incomplete character at the end (carried to the next read).
/// Bytes that can never be valid are replaced.
pub fn decode_chunk(carry: &mut Vec<u8>, fresh: &[u8]) -> String {
    carry.extend_from_slice(fresh);
    let mut out = String::new();
    let mut start = 0;
    loop {
        match std::str::from_utf8(&carry[start..]) {
            Ok(text) => {
                out.push_str(text);
                carry.clear();
                return out;
            }
            Err(err) => {
                let good = start + err.valid_up_to();
                out.push_str(std::str::from_utf8(&carry[start..good]).unwrap_or(""));
                match err.error_len() {
                    Some(bad) => {
                        out.push('\u{FFFD}');
                        start = good + bad;
                    }
                    None => {
                        // incomplete character at the end: wait for the next chunk
                        let rest = carry[good..].to_vec();
                        *carry = rest;
                        return out;
                    }
                }
            }
        }
    }
}

/// Shows `Main.java:3: error: …` instead of the long temporary path.
pub fn clean_compiler_output(text: &str, dir: &Path) -> String {
    let dir_text = dir.to_string_lossy();
    let mut cleaned = text.replace(&format!("{}{}", dir_text, std::path::MAIN_SEPARATOR), "");
    cleaned = cleaned.replace(dir_text.as_ref(), "");
    cleaned.trim_end().to_string()
}

pub(crate) fn now_ms() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

pub(crate) type Sink = Arc<dyn Fn(RunEvent) + Send + Sync>;

pub(crate) fn emit(sink: &Sink, event: RunEvent) {
    sink(event);
}

pub(crate) fn pump(app: Sink, id: u32, stream: &'static str, mut source: impl Read + Send + 'static, activity: Arc<AtomicU64>, total: Arc<AtomicU64>) -> std::thread::JoinHandle<()> {
    std::thread::spawn(move || {
        let mut buf = [0u8; 8192];
        let mut carry: Vec<u8> = Vec::new();
        loop {
            match source.read(&mut buf) {
                Ok(0) | Err(_) => break,
                Ok(n) => {
                    activity.store(now_ms(), Ordering::Relaxed);
                    let seen = total.fetch_add(n as u64, Ordering::Relaxed);
                    if seen > OUTPUT_LIMIT {
                        continue; // keep draining so the process does not block, but show no more
                    }
                    let text = decode_chunk(&mut carry, &buf[..n]);
                    if !text.is_empty() {
                        emit(&app, RunEvent::Out { id, stream: stream.to_string(), text });
                    }
                }
            }
        }
    })
}

pub(crate) fn kill_tree(child: &mut Child) {
    #[cfg(windows)]
    {
        let mut cmd = Command::new("taskkill");
        cmd.args(["/PID", &child.id().to_string(), "/T", "/F"]);
        hide_window(&mut cmd);
        let _ = cmd.stdout(Stdio::null()).stderr(Stdio::null()).status();
    }
    let _ = child.kill();
}

pub(crate) fn temp_dir(id: u32) -> PathBuf {
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    std::env::temp_dir().join(format!("strukto-java-{}-{}-{}", std::process::id(), id, nanos))
}

/// Removes leftovers of earlier runs (the app was killed while a program ran).
pub fn cleanup_stale() {
    let Ok(entries) = std::fs::read_dir(std::env::temp_dir()) else { return };
    for entry in entries.flatten() {
        let name = entry.file_name().to_string_lossy().into_owned();
        if !name.starts_with("strukto-java-") {
            continue;
        }
        let old = entry
            .metadata()
            .and_then(|m| m.modified())
            .ok()
            .and_then(|t| t.elapsed().ok())
            .map_or(false, |age| age > Duration::from_secs(3600));
        if old {
            let _ = std::fs::remove_dir_all(entry.path());
        }
    }
}

fn run_program(app: Sink, id: u32, code: String, app_data: Option<PathBuf>, stdin_slot: Arc<Mutex<Option<ChildStdin>>>, stop: Arc<AtomicBool>, activity: Arc<AtomicU64>) {
    let started = Instant::now();
    let detected = detect_jdk(app_data.as_deref());
    let Some(jdk) = detected.found else {
        emit(&app, RunEvent::NoJdk { id, too_old: detected.too_old });
        return;
    };
    let dir = temp_dir(id);
    if let Err(err) = std::fs::create_dir_all(&dir).and_then(|_| std::fs::write(dir.join("Main.java"), code.as_bytes())) {
        emit(&app, RunEvent::Failed { id, message: format!("Temporärer Ordner nicht beschreibbar: {err}") });
        let _ = std::fs::remove_dir_all(&dir);
        return;
    }
    let home = PathBuf::from(&jdk.home);

    // --- compile ---
    emit(&app, RunEvent::Compiling { id });
    let mut javac = Command::new(home.join("bin").join(exe("javac")));
    javac
        .current_dir(&dir)
        .args(["-encoding", "UTF-8", "-Xlint:none", "-J-Dfile.encoding=UTF-8", "-d", ".", "Main.java"])
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    hide_window(&mut javac);
    clean_java_env(&mut javac);
    let mut compiler = match javac.spawn() {
        Ok(c) => c,
        Err(err) => {
            emit(&app, RunEvent::Failed { id, message: format!("javac konnte nicht gestartet werden: {err}") });
            let _ = std::fs::remove_dir_all(&dir);
            return;
        }
    };
    let compile_out = Arc::new(Mutex::new(Vec::<u8>::new()));
    let mut readers = Vec::new();
    for source in [compiler.stdout.take().map(|s| Box::new(s) as Box<dyn Read + Send>), compiler.stderr.take().map(|s| Box::new(s) as Box<dyn Read + Send>)].into_iter().flatten() {
        let sink = compile_out.clone();
        readers.push(std::thread::spawn(move || {
            let mut source = source;
            let mut data = Vec::new();
            let _ = source.read_to_end(&mut data);
            sink.lock().unwrap().extend_from_slice(&data);
        }));
    }
    let compile_start = Instant::now();
    let status = loop {
        if stop.load(Ordering::Relaxed) {
            kill_tree(&mut compiler);
            let _ = compiler.wait();
            emit(&app, RunEvent::Done { id, outcome: "stopped".into(), exit_code: None, duration_ms: started.elapsed().as_millis() as u64 });
            let _ = std::fs::remove_dir_all(&dir);
            return;
        }
        match compiler.try_wait() {
            Ok(Some(status)) => break status,
            Ok(None) if compile_start.elapsed() < COMPILE_LIMIT => std::thread::sleep(Duration::from_millis(20)),
            _ => {
                kill_tree(&mut compiler);
                let _ = compiler.wait();
                emit(&app, RunEvent::Failed { id, message: "Der Compiler braucht zu lange.".into() });
                let _ = std::fs::remove_dir_all(&dir);
                return;
            }
        }
    };
    for r in readers {
        let _ = r.join();
    }
    if !status.success() {
        let text = String::from_utf8_lossy(&compile_out.lock().unwrap()).to_string();
        emit(&app, RunEvent::CompileError { id, text: clean_compiler_output(&text, &dir) });
        let _ = std::fs::remove_dir_all(&dir);
        return;
    }

    // --- run ---
    let mut java = Command::new(home.join("bin").join(exe("java")));
    java.current_dir(&dir)
        .args([
            "-Dfile.encoding=UTF-8",
            "-Dstdout.encoding=UTF-8",
            "-Dstderr.encoding=UTF-8",
            "-Dstdin.encoding=UTF-8",
            "-Dsun.stdout.encoding=UTF-8",
            "-Xmx512m",
            "-Xss16m",
            "-XX:+UseSerialGC",
            "-XX:TieredStopAtLevel=1",
            "-Xshare:auto",
            "-cp",
            ".",
            "Main",
        ])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    hide_window(&mut java);
    clean_java_env(&mut java);
    let mut child = match java.spawn() {
        Ok(c) => c,
        Err(err) => {
            emit(&app, RunEvent::Failed { id, message: format!("java konnte nicht gestartet werden: {err}") });
            let _ = std::fs::remove_dir_all(&dir);
            return;
        }
    };
    *stdin_slot.lock().unwrap() = child.stdin.take();
    let run_start = Instant::now();
    activity.store(now_ms(), Ordering::Relaxed);
    let total = Arc::new(AtomicU64::new(0));
    let mut pumps = Vec::new();
    if let Some(out) = child.stdout.take() {
        pumps.push(pump(app.clone(), id, "stdout", out, activity.clone(), total.clone()));
    }
    if let Some(err) = child.stderr.take() {
        pumps.push(pump(app.clone(), id, "stderr", err, activity.clone(), total.clone()));
    }
    emit(&app, RunEvent::Started { id });

    let outcome;
    let exit_code;
    loop {
        match child.try_wait() {
            Ok(Some(status)) => {
                exit_code = status.code();
                outcome = if status.success() { "ok" } else { "exit" };
                break;
            }
            Ok(None) => {}
            Err(_) => {
                exit_code = None;
                outcome = "exit";
                break;
            }
        }
        let idle = now_ms().saturating_sub(activity.load(Ordering::Relaxed));
        let reason = if stop.load(Ordering::Relaxed) {
            Some("stopped")
        } else if total.load(Ordering::Relaxed) > OUTPUT_LIMIT {
            Some("output-limit")
        } else if idle > SILENCE_LIMIT.as_millis() as u64 {
            Some("timeout")
        } else {
            None
        };
        if let Some(reason) = reason {
            kill_tree(&mut child);
            let _ = child.wait();
            exit_code = None;
            outcome = reason;
            break;
        }
        std::thread::sleep(Duration::from_millis(25));
    }
    *stdin_slot.lock().unwrap() = None;
    // wait until the readers have delivered everything (slow school computers); the cap only protects
    // against a leftover child process that keeps the pipe open
    let wait_start = Instant::now();
    while pumps.iter().any(|p| !p.is_finished()) && wait_start.elapsed() < Duration::from_secs(10) {
        std::thread::sleep(Duration::from_millis(10));
    }
    emit(&app, RunEvent::Done { id, outcome: outcome.to_string(), exit_code, duration_ms: run_start.elapsed().as_millis() as u64 });
    let _ = std::fs::remove_dir_all(&dir);
}

// ---------------------------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------------------------

pub(crate) fn app_data(app: &AppHandle) -> Option<PathBuf> {
    app.path().app_local_data_dir().ok()
}

#[tauri::command]
pub fn java_detect(app: AppHandle) -> DetectResult {
    detect_jdk(app_data(&app).as_deref())
}

#[tauri::command]
pub fn java_run(app: AppHandle, state: State<'_, JavaState>, id: u32, code: String) -> Result<(), String> {
    if code.len() > 2_000_000 {
        return Err("Der Code ist zu lang.".into());
    }
    let stdin_slot = Arc::new(Mutex::new(None));
    let stop = Arc::new(AtomicBool::new(false));
    let activity = Arc::new(AtomicU64::new(0));
    state.runs.lock().unwrap().insert(id, RunHandle { stdin: stdin_slot.clone(), stop: stop.clone(), activity: activity.clone() });
    let data = app_data(&app);
    let handle = app.clone();
    let emitter = app.clone();
    let sink: Sink = Arc::new(move |event| {
        let _ = emitter.emit(EVENT, event);
    });
    std::thread::spawn(move || {
        run_program(sink, id, code, data, stdin_slot, stop, activity);
        if let Some(state) = handle.try_state::<JavaState>() {
            state.runs.lock().unwrap().remove(&id);
        }
    });
    Ok(())
}

#[tauri::command]
pub fn java_send_input(state: State<'_, JavaState>, id: u32, text: String) -> Result<(), String> {
    let runs = state.runs.lock().unwrap();
    let Some(run) = runs.get(&id) else { return Ok(()) };
    run.activity.store(now_ms(), Ordering::Relaxed); // input counts as activity
    let mut slot = run.stdin.lock().unwrap();
    if let Some(stdin) = slot.as_mut() {
        stdin.write_all(text.as_bytes()).and_then(|_| stdin.write_all(b"\n")).and_then(|_| stdin.flush()).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
pub fn java_stop(state: State<'_, JavaState>, id: u32) {
    if let Some(run) = state.runs.lock().unwrap().get(&id) {
        run.stop.store(true, Ordering::Relaxed);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn javac_versions() {
        assert_eq!(parse_javac_version("javac 21.0.1\n").map(|v| v.0), Some(21));
        assert_eq!(parse_javac_version("javac 17\n").map(|v| v.0), Some(17));
        assert_eq!(parse_javac_version("javac 11.0.22").map(|v| v.0), Some(11));
        assert_eq!(parse_javac_version("javac 1.8.0_392").map(|v| v.0), Some(8));
        assert_eq!(parse_javac_version("javac 25-ea").map(|v| v.0), Some(25));
        assert_eq!(parse_javac_version("Picked up JAVA_TOOL_OPTIONS: -Xmx1g\njavac 21.0.2\n").map(|v| v.0), Some(21));
        assert_eq!(parse_javac_version("The operation couldn't be completed. Unable to locate a Java Runtime."), None);
        assert_eq!(parse_javac_version(""), None);
        assert_eq!(parse_javac_version("javac abc"), None);
    }

    #[test]
    fn decode_keeps_split_characters() {
        let mut carry = Vec::new();
        let bytes = "Größe €".as_bytes();
        let mut out = String::new();
        for chunk in bytes.chunks(1) {
            out.push_str(&decode_chunk(&mut carry, chunk));
        }
        assert_eq!(out, "Größe €");
        assert!(carry.is_empty());
    }

    #[test]
    fn decode_replaces_broken_bytes() {
        let mut carry = Vec::new();
        let out = decode_chunk(&mut carry, &[b'a', 0xFF, b'b']);
        assert_eq!(out, "a\u{FFFD}b");
    }

    #[test]
    fn compiler_path_is_hidden() {
        let dir = PathBuf::from("/tmp/strukto-java-1-2-3");
        let text = "/tmp/strukto-java-1-2-3/Main.java:3: error: ';' expected\n";
        assert_eq!(clean_compiler_output(text, &dir), "Main.java:3: error: ';' expected");
    }

    fn run_collect(code: &str, input: Option<&str>) -> Vec<RunEvent> {
        let events = Arc::new(Mutex::new(Vec::new()));
        let sink_events = events.clone();
        let sink: Sink = Arc::new(move |e| sink_events.lock().unwrap().push(e));
        let stdin_slot: Arc<Mutex<Option<ChildStdin>>> = Arc::new(Mutex::new(None));
        let stop = Arc::new(AtomicBool::new(false));
        let activity = Arc::new(AtomicU64::new(0));
        let slot = stdin_slot.clone();
        let text = input.map(|s| s.to_string());
        let feeder = std::thread::spawn(move || {
            let Some(text) = text else { return };
            for _ in 0..400 {
                if let Some(stdin) = slot.lock().unwrap().as_mut() {
                    let _ = stdin.write_all(text.as_bytes());
                    let _ = stdin.flush();
                    return;
                }
                std::thread::sleep(Duration::from_millis(25));
            }
        });
        run_program(sink, 1, code.to_string(), None, stdin_slot, stop, activity);
        let _ = feeder.join();
        let out = events.lock().unwrap().clone();
        out
    }

    fn output(events: &[RunEvent]) -> String {
        events
            .iter()
            .filter_map(|e| match e {
                RunEvent::Out { stream, text, .. } if stream == "stdout" => Some(text.clone()),
                _ => None,
            })
            .collect()
    }

    #[test]
    fn real_run_with_a_jdk() {
        if detect_jdk(None).found.is_none() {
            eprintln!("no JDK: skipped");
            return;
        }
        let ok = run_collect(
            "public class Main { public static void main(String[] a) { java.util.Scanner s = new java.util.Scanner(System.in); System.out.print(\"Name: \"); String n = s.nextLine(); System.out.println(\"Größe € \" + n); } }",
            Some("Zoë\n"),
        );
        assert_eq!(output(&ok), "Name: Größe € Zoë\n");
        assert!(matches!(ok.last(), Some(RunEvent::Done { outcome, .. }) if outcome == "ok"));

        // a lot of output right before the end must arrive completely and before "done"
        let burst = run_collect(
            "public class Main { public static void main(String[] a) { StringBuilder b = new StringBuilder(); for (int i = 0; i < 20000; i++) b.append(\"zeile \").append(i).append('\\n'); System.out.print(b); System.out.println(\"ENDE\"); } }",
            None,
        );
        assert!(output(&burst).ends_with("zeile 19999\nENDE\n"), "tail missing");
        assert!(matches!(burst.last(), Some(RunEvent::Done { .. })));

        let bad = run_collect("public class Main { public static void main(String[] a) { int x = \"a\"; } }", None);
        assert!(bad.iter().any(|e| matches!(e, RunEvent::CompileError { text, .. } if text.contains("Main.java:1"))));

        let crash = run_collect("public class Main { public static void main(String[] a) { throw new RuntimeException(\"boom\"); } }", None);
        assert!(crash.iter().any(|e| matches!(e, RunEvent::Out { stream, text, .. } if stream == "stderr" && text.contains("boom"))));
        assert!(matches!(crash.last(), Some(RunEvent::Done { outcome, exit_code: Some(1), .. }) if outcome == "exit"));
    }

    #[test]
    fn detect_returns_consistent_result() {
        // works with and without a JDK on the machine
        let result = detect_jdk(None);
        if let Some(jdk) = &result.found {
            assert!(jdk.major >= MIN_JAVA);
        }
        assert_eq!(result.min, MIN_JAVA);
    }
}
