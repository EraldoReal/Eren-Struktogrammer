//! C# in the desktop app: find a .NET SDK (>= 6), build `Program.cs`, run it and stream the output.
//! Also "download the .NET SDK" (standard edition only, only after the user agreed in the app).
//!
//! Like the Java run, nothing but the program text comes from the frontend: it is written to a fresh
//! temporary folder together with a fixed project file and built with `dotnet build`, then started with
//! `dotnet app.dll`. No shell, no free command line.

use crate::java_run::{emit, exe, hide_window, kill_tree, now_ms, pump, temp_dir, JavaState, RunEvent, RunHandle, Sink, OUTPUT_LIMIT, SILENCE_LIMIT};
use serde::Serialize;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter, Manager, State};

/// Lowest SDK version whose C# understands the generated code (target-typed `new`).
pub const MIN_DOTNET: u32 = 6;
/// The first build is slow (restore, first start of the compiler), so the limit is generous.
const BUILD_LIMIT: Duration = Duration::from_secs(180);
const RUN_EVENT: &str = "csharp-run";

#[derive(Serialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct SdkInfo {
    pub dotnet: String,
    pub major: u32,
    pub version: String,
    /// "app" | "env" | "path" | "system"
    pub source: String,
}

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct DetectResult {
    pub found: Option<SdkInfo>,
    pub too_old: Option<u32>,
    pub min: u32,
}

// ---------------------------------------------------------------------------------------------
// SDK discovery
// ---------------------------------------------------------------------------------------------

/// `10.0.405` -> (10, "10.0.405"); first line that starts with a version number.
pub fn parse_sdk_version(output: &str) -> Option<(u32, String)> {
    for line in output.lines() {
        let line = line.trim();
        let version: String = line.chars().take_while(|c| c.is_ascii_digit() || *c == '.' || c.is_ascii_alphabetic() || *c == '-').collect();
        let Some(first) = version.split('.').next() else { continue };
        if !version.contains('.') {
            continue;
        }
        if let Ok(major) = first.parse::<u32>() {
            return Some((major, version));
        }
    }
    None
}

fn clean_dotnet_env(cmd: &mut Command, home: &Path) {
    cmd.env("DOTNET_CLI_TELEMETRY_OPTOUT", "1")
        .env("DOTNET_NOLOGO", "1")
        .env("DOTNET_SKIP_FIRST_TIME_EXPERIENCE", "1")
        .env("DOTNET_ADD_GLOBAL_TOOLS_TO_PATH", "0")
        .env("DOTNET_CLI_HOME", home)
        .env("MSBUILDDISABLENODEREUSE", "1");
    for key in ["DOTNET_STARTUP_HOOKS", "DOTNET_gcServer", "COMPlus_gcServer", "MSBUILDENABLEALLPROPERTYFUNCTIONS"] {
        cmd.env_remove(key);
    }
}

/// `dotnet --version` of that executable, with a short time limit.
fn probe(dotnet: &Path, home: &Path) -> Option<(u32, String)> {
    let mut cmd = Command::new(dotnet);
    cmd.arg("--version").current_dir(std::env::temp_dir()).stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::piped());
    hide_window(&mut cmd);
    clean_dotnet_env(&mut cmd, home);
    let mut child = cmd.spawn().ok()?;
    let start = Instant::now();
    let status = loop {
        match child.try_wait() {
            Ok(Some(status)) => break status,
            Ok(None) if start.elapsed() < Duration::from_secs(20) => std::thread::sleep(Duration::from_millis(20)),
            _ => {
                let _ = child.kill();
                let _ = child.wait();
                return None;
            }
        }
    };
    if !status.success() {
        return None; // for example "No .NET SDKs were found" (only a runtime is installed)
    }
    let mut text = String::new();
    child.stdout.take()?.read_to_string(&mut text).ok()?;
    parse_sdk_version(&text)
}

fn candidates(app_data: Option<&Path>) -> Vec<(PathBuf, &'static str)> {
    let mut list: Vec<(PathBuf, &'static str)> = Vec::new();
    if let Some(dir) = app_data {
        list.push((dir.join("dotnet").join(exe("dotnet")), "app"));
    }
    if let Some(root) = std::env::var_os("DOTNET_ROOT") {
        list.push((PathBuf::from(root).join(exe("dotnet")), "env"));
    }
    if let Some(paths) = std::env::var_os("PATH") {
        for dir in std::env::split_paths(&paths) {
            let path = dir.join(exe("dotnet"));
            if path.is_file() {
                list.push((path, "path"));
            }
        }
    }
    let mut fixed: Vec<PathBuf> = Vec::new();
    if cfg!(target_os = "macos") {
        for p in ["/usr/local/share/dotnet/dotnet", "/opt/homebrew/bin/dotnet", "/opt/homebrew/opt/dotnet/libexec/dotnet", "/usr/local/bin/dotnet"] {
            fixed.push(PathBuf::from(p));
        }
    } else if cfg!(windows) {
        for var in ["ProgramFiles", "ProgramFiles(x86)"] {
            if let Some(dir) = std::env::var_os(var) {
                fixed.push(PathBuf::from(dir).join("dotnet").join("dotnet.exe"));
            }
        }
        if let Some(dir) = std::env::var_os("LOCALAPPDATA") {
            fixed.push(PathBuf::from(dir).join("Microsoft").join("dotnet").join("dotnet.exe"));
        }
    } else {
        for p in ["/usr/share/dotnet/dotnet", "/usr/lib/dotnet/dotnet", "/usr/local/share/dotnet/dotnet", "/snap/bin/dotnet"] {
            fixed.push(PathBuf::from(p));
        }
    }
    if let Some(home) = std::env::var_os(if cfg!(windows) { "USERPROFILE" } else { "HOME" }) {
        fixed.push(PathBuf::from(home).join(".dotnet").join(exe("dotnet")));
    }
    for p in fixed {
        if p.is_file() {
            list.push((p, "system"));
        }
    }
    list
}

fn cli_home(app_data: Option<&Path>) -> PathBuf {
    match app_data {
        Some(dir) => dir.join("dotnet-home"),
        None => std::env::temp_dir().join("strukto-dotnet-home"),
    }
}

/// Finds the first usable SDK: the app's own download, DOTNET_ROOT, PATH, then the usual places.
pub fn detect_sdk(app_data: Option<&Path>) -> DetectResult {
    let home = cli_home(app_data);
    let _ = std::fs::create_dir_all(&home);
    let mut seen: Vec<PathBuf> = Vec::new();
    let mut too_old: Option<u32> = None;
    for (path, source) in candidates(app_data) {
        let key = std::fs::canonicalize(&path).unwrap_or_else(|_| path.clone());
        if seen.contains(&key) {
            continue;
        }
        seen.push(key);
        let Some((major, version)) = probe(&path, &home) else { continue };
        if major < MIN_DOTNET {
            too_old = Some(too_old.map_or(major, |o| o.max(major)));
            continue;
        }
        return DetectResult { found: Some(SdkInfo { dotnet: path.to_string_lossy().into_owned(), major, version, source: source.to_string() }), too_old, min: MIN_DOTNET };
    }
    DetectResult { found: None, too_old, min: MIN_DOTNET }
}

// ---------------------------------------------------------------------------------------------
// Build output
// ---------------------------------------------------------------------------------------------

/// `/tmp/x/Program.cs(12,5): error CS1002: ; expected [/tmp/x/app.csproj]` -> `Program.cs:12: error CS1002: ; expected`.
/// Warnings, duplicates and the build summary are dropped.
pub fn clean_build_output(text: &str, dir: &Path) -> String {
    let dir_text = dir.to_string_lossy().into_owned();
    let mut seen: Vec<String> = Vec::new();
    for raw in text.lines() {
        let line = raw.trim();
        if line.is_empty() {
            continue;
        }
        let cleaned = if let Some(pos) = line.find(": error ") {
            let (place, rest) = line.split_at(pos);
            let rest = rest.trim_start_matches(": ").to_string(); // keeps "error CS…"
            let rest = match rest.rfind(" [") {
                Some(i) if rest.ends_with(']') => rest[..i].to_string(),
                _ => rest,
            };
            // /private/var/…/Program.cs(12,5) -> Program.cs(12,5): the folder name differs between spellings (macOS /var), so cut at the last separator
            let place = place.rsplit(['/', '\\']).next().unwrap_or(place);
            // `Program.cs(12,5)` -> `Program.cs:12`
            let place = match (place.find('('), place.find(',')) {
                (Some(open), Some(comma)) if comma > open => format!("{}:{}", &place[..open], &place[open + 1..comma]),
                (Some(open), None) => format!("{}:{}", &place[..open], place[open + 1..].trim_end_matches(')')),
                _ => place.to_string(),
            };
            format!("{place}: {rest}")
        } else if line.contains("error ") && !line.contains("warning") {
            line.replace(&format!("{}{}", dir_text, std::path::MAIN_SEPARATOR), "").replace(&dir_text, "")
        } else {
            continue;
        };
        if !seen.contains(&cleaned) {
            seen.push(cleaned);
        }
    }
    seen.truncate(40);
    seen.join("\n")
}

const CSPROJ: &str = r#"<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net__MAJOR__.0</TargetFramework>
    <Nullable>disable</Nullable>
    <ImplicitUsings>disable</ImplicitUsings>
    <InvariantGlobalization>true</InvariantGlobalization>
    <UseAppHost>false</UseAppHost>
    <GenerateAssemblyInfo>false</GenerateAssemblyInfo>
    <SatelliteResourceLanguages>en</SatelliteResourceLanguages>
    <TreatWarningsAsErrors>false</TreatWarningsAsErrors>
    <EnableDefaultCompileItems>false</EnableDefaultCompileItems>
    <LangVersion>latest</LangVersion>
    <Optimize>false</Optimize>
  </PropertyGroup>
  <ItemGroup>
    <Compile Include="Program.cs" />
    <Compile Include="Startup.cs" />
  </ItemGroup>
</Project>
"#;

/// Makes the console talk UTF-8 on every system (Windows would use its old code page) without touching the program text.
const STARTUP: &str = r#"using System;
using System.Globalization;
using System.Runtime.CompilerServices;
using System.Text;

internal static class StruktoStartup
{
    [ModuleInitializer]
    internal static void Init()
    {
        Console.OutputEncoding = new UTF8Encoding(false);
        Console.InputEncoding = new UTF8Encoding(false);
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;
    }
}
"#;

// ---------------------------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------------------------

fn run_program(app: Sink, id: u32, code: String, app_data: Option<PathBuf>, stdin_slot: Arc<Mutex<Option<ChildStdin>>>, stop: Arc<AtomicBool>, activity: Arc<AtomicU64>) {
    let started = Instant::now();
    let detected = detect_sdk(app_data.as_deref());
    let Some(sdk) = detected.found else {
        emit(&app, RunEvent::NoJdk { id, too_old: detected.too_old });
        return;
    };
    let dir = temp_dir(id);
    let write = std::fs::create_dir_all(&dir)
        .and_then(|_| std::fs::write(dir.join("Program.cs"), code.as_bytes()))
        .and_then(|_| std::fs::write(dir.join("Startup.cs"), STARTUP.as_bytes()))
        .and_then(|_| std::fs::write(dir.join("app.csproj"), CSPROJ.replace("__MAJOR__", &sdk.major.to_string()).as_bytes()));
    if let Err(err) = write {
        emit(&app, RunEvent::Failed { id, message: format!("Temporärer Ordner nicht beschreibbar: {err}") });
        let _ = std::fs::remove_dir_all(&dir);
        return;
    }
    let home = cli_home(app_data.as_deref());
    let _ = std::fs::create_dir_all(&home);

    // --- build ---
    emit(&app, RunEvent::Compiling { id });
    let mut build = Command::new(&sdk.dotnet);
    build
        .current_dir(&dir)
        .args(["build", "app.csproj", "-c", "Debug", "-o", "out", "-nologo", "-v", "q", "-nodeReuse:false", "-p:UseSharedCompilation=false", "-clp:NoSummary"])
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    hide_window(&mut build);
    clean_dotnet_env(&mut build, &home);
    let mut compiler = match build.spawn() {
        Ok(c) => c,
        Err(err) => {
            emit(&app, RunEvent::Failed { id, message: format!("dotnet konnte nicht gestartet werden: {err}") });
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
    let build_start = Instant::now();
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
            Ok(None) if build_start.elapsed() < BUILD_LIMIT => std::thread::sleep(Duration::from_millis(20)),
            _ => {
                kill_tree(&mut compiler);
                let _ = compiler.wait();
                emit(&app, RunEvent::Failed { id, message: "Der Compiler braucht zu lange.".into() });
                let _ = std::fs::remove_dir_all(&dir);
                return;
            }
        }
    };
    // the readers end when the build is over; a leftover helper process must not hold us up forever
    let join_start = Instant::now();
    while readers.iter().any(|r| !r.is_finished()) && join_start.elapsed() < Duration::from_secs(10) {
        std::thread::sleep(Duration::from_millis(10));
    }
    if !status.success() {
        let text = String::from_utf8_lossy(&compile_out.lock().unwrap()).to_string();
        let cleaned = clean_build_output(&text, &dir);
        let shown = if cleaned.is_empty() { text.trim().chars().take(2000).collect::<String>() } else { cleaned };
        emit(&app, RunEvent::CompileError { id, text: shown });
        let _ = std::fs::remove_dir_all(&dir);
        return;
    }

    // --- run ---
    let mut run: Command = Command::new(&sdk.dotnet);
    run.current_dir(&dir)
        .arg(dir.join("out").join("app.dll"))
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    hide_window(&mut run);
    clean_dotnet_env(&mut run, &home);
    run.env("DOTNET_TieredPGO", "0").env("DOTNET_TieredCompilation", "1");
    let mut child: Child = match run.spawn() {
        Ok(c) => c,
        Err(err) => {
            emit(&app, RunEvent::Failed { id, message: format!("dotnet konnte nicht gestartet werden: {err}") });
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
    let wait_start = Instant::now();
    while pumps.iter().any(|p| !p.is_finished()) && wait_start.elapsed() < Duration::from_secs(10) {
        std::thread::sleep(Duration::from_millis(10));
    }
    emit(&app, RunEvent::Done { id, outcome: outcome.to_string(), exit_code, duration_ms: run_start.elapsed().as_millis() as u64 });
    let _ = std::fs::remove_dir_all(&dir);
}

#[tauri::command]
pub fn csharp_detect(app: AppHandle) -> DetectResult {
    detect_sdk(crate::java_run::app_data(&app).as_deref())
}

#[tauri::command]
pub fn csharp_run(app: AppHandle, state: State<'_, JavaState>, id: u32, code: String) -> Result<(), String> {
    if code.len() > 2_000_000 {
        return Err("Der Code ist zu lang.".into());
    }
    let stdin_slot = Arc::new(Mutex::new(None));
    let stop = Arc::new(AtomicBool::new(false));
    let activity = Arc::new(AtomicU64::new(0));
    state.runs.lock().unwrap().insert(id, RunHandle { stdin: stdin_slot.clone(), stop: stop.clone(), activity: activity.clone() });
    let data = crate::java_run::app_data(&app);
    let handle = app.clone();
    let emitter = app.clone();
    let sink: Sink = Arc::new(move |event| {
        let _ = emitter.emit(RUN_EVENT, event);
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
pub fn csharp_send_input(state: State<'_, JavaState>, id: u32, text: String) -> Result<(), String> {
    let runs = state.runs.lock().unwrap();
    let Some(run) = runs.get(&id) else { return Ok(()) };
    run.activity.store(now_ms(), Ordering::Relaxed);
    let mut slot = run.stdin.lock().unwrap();
    if let Some(stdin) = slot.as_mut() {
        stdin.write_all(text.as_bytes()).and_then(|_| stdin.write_all(b"\n")).and_then(|_| stdin.flush()).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
pub fn csharp_stop(state: State<'_, JavaState>, id: u32) {
    if let Some(run) = state.runs.lock().unwrap().get(&id) {
        run.stop.store(true, Ordering::Relaxed);
    }
}

// ---------------------------------------------------------------------------------------------
// Download of the .NET SDK (standard edition)
// ---------------------------------------------------------------------------------------------

#[cfg(not(feature = "exam-edition"))]
pub mod download {
    use super::*;
    use sha2::{Digest, Sha512};

    const EVENT: &str = "csharp-download";
    const RELEASES_URL: &str = "https://builds.dotnet.microsoft.com/dotnet/release-metadata/10.0/releases.json";
    const MAX_SIZE: u64 = 600 * 1024 * 1024;

    #[derive(Serialize, Clone, Debug)]
    #[serde(tag = "kind", rename_all = "kebab-case")]
    pub enum DownloadEvent {
        Progress { done: u64, total: u64 },
        Verifying,
        Unpacking,
        Done,
        Failed { message: String },
        Cancelled,
    }

    #[derive(Default)]
    pub struct DotnetDownloadState {
        cancel: AtomicBool,
        running: Mutex<bool>,
    }

    #[derive(Serialize, Clone, Debug)]
    #[serde(rename_all = "camelCase")]
    pub struct DownloadInfo {
        pub name: String,
        pub size: u64,
        pub url: String,
        pub checksum: String,
    }

    /// The runtime identifier of the files at Microsoft, or `None` for a system without a download.
    pub fn rid() -> Option<&'static str> {
        if cfg!(target_os = "macos") {
            Some(if cfg!(target_arch = "aarch64") { "osx-arm64" } else { "osx-x64" })
        } else if cfg!(windows) {
            Some(if cfg!(target_arch = "aarch64") { "win-arm64" } else { "win-x64" })
        } else if cfg!(target_arch = "aarch64") {
            Some("linux-arm64")
        } else if cfg!(target_arch = "x86_64") {
            Some("linux-x64")
        } else {
            None
        }
    }

    /// Only Microsoft's download hosts. The file itself is checked against the SHA-512 value from the release list.
    pub fn trusted_url(url: &str) -> bool {
        let Some(rest) = url.strip_prefix("https://") else { return false };
        let host = rest.split('/').next().unwrap_or("");
        matches!(host, "builds.dotnet.microsoft.com" | "dotnetcli.azureedge.net" | "dotnetcli.blob.core.windows.net")
    }

    fn agent() -> ureq::Agent {
        ureq::AgentBuilder::new()
            .timeout_connect(Duration::from_secs(30))
            .timeout_read(Duration::from_secs(60))
            .redirects(5)
            .user_agent("Struktogrammer-DotNet-Download")
            .build()
    }

    pub fn fetch_info() -> Result<DownloadInfo, String> {
        let rid = rid().ok_or("Für dieses System gibt es keinen automatischen Download.")?;
        let body: serde_json::Value = serde_json::from_reader(
            agent()
                .get(RELEASES_URL)
                .call()
                .map_err(|e| format!("Microsoft nicht erreichbar: {e}"))?
                .into_reader()
                .take(8_000_000),
        )
        .map_err(|e| format!("Antwort nicht lesbar: {e}"))?;
        let ext = if cfg!(windows) { ".zip" } else { ".tar.gz" };
        let files = body
            .get("releases")
            .and_then(|r| r.get(0))
            .and_then(|r| r.get("sdk"))
            .and_then(|r| r.get("files"))
            .and_then(|f| f.as_array())
            .ok_or("Keine passende .NET-Version gefunden")?;
        let file = files
            .iter()
            .find(|f| f.get("rid").and_then(|v| v.as_str()) == Some(rid) && f.get("name").and_then(|v| v.as_str()).map_or(false, |n| n.ends_with(ext)))
            .ok_or("Keine passende .NET-Version für dieses System gefunden")?;
        let url = file.get("url").and_then(|v| v.as_str()).ok_or("Adresse fehlt")?.to_string();
        let checksum = file.get("hash").and_then(|v| v.as_str()).ok_or("Prüfsumme fehlt")?.to_lowercase();
        if !trusted_url(&url) || checksum.len() != 128 || !checksum.chars().all(|c| c.is_ascii_hexdigit()) {
            return Err("Die Antwort von Microsoft sieht ungewöhnlich aus – Abbruch.".into());
        }
        let name = url.rsplit('/').next().unwrap_or("dotnet-sdk").to_string();
        // the list has no sizes: ask the server
        let size = agent()
            .head(&url)
            .call()
            .ok()
            .and_then(|r| r.header("content-length").and_then(|v| v.parse::<u64>().ok()))
            .unwrap_or(0);
        if size > MAX_SIZE {
            return Err("Die Datei ist größer als erwartet – Abbruch.".into());
        }
        Ok(DownloadInfo { name, size, url, checksum })
    }

    fn sdk_root(app: &AppHandle) -> Result<PathBuf, String> {
        app.path().app_local_data_dir().map(|p| p.join("dotnet")).map_err(|e| e.to_string())
    }

    #[cfg(not(windows))]
    fn unpack(archive: &Path, dest: &Path) -> Result<(), String> {
        let file = std::fs::File::open(archive).map_err(|e| e.to_string())?;
        let mut tar = tar::Archive::new(flate2::read::GzDecoder::new(file));
        tar.set_preserve_permissions(true);
        tar.unpack(dest).map_err(|e| format!("Entpacken fehlgeschlagen: {e}"))
    }

    #[cfg(windows)]
    fn unpack(archive: &Path, dest: &Path) -> Result<(), String> {
        let file = std::fs::File::open(archive).map_err(|e| e.to_string())?;
        let mut zip = zip::ZipArchive::new(file).map_err(|e| format!("Entpacken fehlgeschlagen: {e}"))?;
        zip.extract(dest).map_err(|e| format!("Entpacken fehlgeschlagen: {e}"))
    }

    fn download_and_install(app: &AppHandle, state: &DotnetDownloadState, info: &DownloadInfo) -> Result<(), String> {
        let target = sdk_root(app)?;
        let parent = target.parent().ok_or("Ordner nicht gefunden")?.to_path_buf();
        std::fs::create_dir_all(&parent).map_err(|e| format!("Ordner nicht beschreibbar: {e}"))?;
        let archive = parent.join(&info.name);
        let staging = parent.join("dotnet-unpacking");
        let result = (|| -> Result<(), String> {
            let response = agent().get(&info.url).call().map_err(|e| format!("Download fehlgeschlagen: {e}"))?;
            let total = response.header("content-length").and_then(|v| v.parse::<u64>().ok()).unwrap_or(info.size);
            let mut reader = response.into_reader().take(MAX_SIZE + 1);
            let mut file = std::fs::File::create(&archive).map_err(|e| e.to_string())?;
            let mut hasher = Sha512::new();
            let mut buf = vec![0u8; 256 * 1024];
            let mut done = 0u64;
            let mut last = 0u64;
            loop {
                if state.cancel.load(Ordering::Relaxed) {
                    return Err("cancelled".into());
                }
                let n = reader.read(&mut buf).map_err(|e| format!("Download abgebrochen: {e}"))?;
                if n == 0 {
                    break;
                }
                hasher.update(&buf[..n]);
                file.write_all(&buf[..n]).map_err(|e| format!("Speichern fehlgeschlagen: {e}"))?;
                done += n as u64;
                if done > MAX_SIZE {
                    return Err("Die Datei ist größer als erwartet – Abbruch.".into());
                }
                if done - last > 1024 * 1024 {
                    last = done;
                    let _ = app.emit(EVENT, DownloadEvent::Progress { done, total });
                }
            }
            file.flush().map_err(|e| e.to_string())?;
            drop(file);
            let _ = app.emit(EVENT, DownloadEvent::Verifying);
            let sum: String = hasher.finalize().iter().map(|b| format!("{b:02x}")).collect();
            if sum != info.checksum {
                return Err("Die Prüfsumme (SHA-512) stimmt nicht – die Datei wurde verworfen.".into());
            }
            let _ = app.emit(EVENT, DownloadEvent::Unpacking);
            let _ = std::fs::remove_dir_all(&staging);
            std::fs::create_dir_all(&staging).map_err(|e| e.to_string())?;
            unpack(&archive, &staging)?;
            if !staging.join(exe("dotnet")).is_file() {
                return Err("Das Archiv enthält kein dotnet-Programm.".into());
            }
            // keep a working SDK until the new one is in place
            let backup = parent.join("dotnet.old");
            let _ = std::fs::remove_dir_all(&backup);
            let had_old = target.exists() && std::fs::rename(&target, &backup).is_ok();
            if target.exists() {
                return Err("Das vorhandene .NET wird gerade benutzt. Bitte alle Programme beenden und erneut versuchen.".into());
            }
            if let Err(e) = std::fs::rename(&staging, &target) {
                if had_old {
                    let _ = std::fs::rename(&backup, &target);
                }
                return Err(format!("Installation fehlgeschlagen: {e}"));
            }
            let _ = std::fs::remove_dir_all(&backup);
            Ok(())
        })();
        let _ = std::fs::remove_file(&archive);
        let _ = std::fs::remove_dir_all(&staging);
        result
    }

    #[tauri::command]
    pub fn csharp_download_info() -> Result<DownloadInfo, String> {
        fetch_info()
    }

    #[tauri::command]
    pub fn csharp_download(app: AppHandle, state: State<'_, DotnetDownloadState>) -> Result<(), String> {
        {
            let mut running = state.running.lock().unwrap();
            if *running {
                return Ok(());
            }
            *running = true;
        }
        state.cancel.store(false, Ordering::Relaxed);
        let handle = app.clone();
        std::thread::spawn(move || {
            let state = handle.state::<DotnetDownloadState>();
            let outcome = fetch_info().and_then(|info| download_and_install(&handle, &state, &info));
            let event = match outcome {
                Ok(()) => DownloadEvent::Done,
                Err(m) if m == "cancelled" => DownloadEvent::Cancelled,
                Err(message) => DownloadEvent::Failed { message },
            };
            *state.running.lock().unwrap() = false;
            let _ = handle.emit(EVENT, event);
        });
        Ok(())
    }

    #[tauri::command]
    pub fn csharp_download_cancel(state: State<'_, DotnetDownloadState>) {
        state.cancel.store(true, Ordering::Relaxed);
    }

    /// Deletes the SDK that the app downloaded (Settings).
    #[tauri::command]
    pub fn csharp_remove_download(app: AppHandle, state: State<'_, DotnetDownloadState>, runs: State<'_, JavaState>) -> Result<(), String> {
        if *state.running.lock().unwrap() {
            return Err(".NET wird gerade heruntergeladen.".into());
        }
        if runs.is_running() {
            return Err("Es läuft gerade ein Programm. Bitte erst beenden.".into());
        }
        let root = sdk_root(&app)?;
        if root.exists() {
            std::fs::remove_dir_all(&root).map_err(|e| e.to_string())?;
        }
        let _ = std::fs::remove_dir_all(cli_home(root.parent()));
        Ok(())
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        #[test]
        fn only_microsoft_hosts_are_trusted() {
            assert!(trusted_url("https://builds.dotnet.microsoft.com/dotnet/Sdk/10.0.405/dotnet-sdk-10.0.405-osx-arm64.tar.gz"));
            assert!(!trusted_url("http://builds.dotnet.microsoft.com/x"));
            assert!(!trusted_url("https://builds.dotnet.microsoft.com.evil.example/x"));
            assert!(!trusted_url("https://evil.example/builds.dotnet.microsoft.com/x"));
        }

        #[test]
        fn this_system_has_a_runtime_identifier() {
            assert!(rid().is_some());
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn versions() {
        assert_eq!(parse_sdk_version("10.0.405\n").map(|v| v.0), Some(10));
        assert_eq!(parse_sdk_version("8.0.428").map(|v| v.0), Some(8));
        assert_eq!(parse_sdk_version("9.0.100-preview.7.24407.12\n").map(|v| v.0), Some(9));
        assert_eq!(parse_sdk_version("6.0.428\r\n").map(|v| v.0), Some(6));
        assert_eq!(parse_sdk_version(""), None);
        assert_eq!(parse_sdk_version("No .NET SDKs were found."), None);
        assert_eq!(parse_sdk_version("abc"), None);
    }

    #[test]
    fn build_errors_are_short_and_deduplicated() {
        let dir = Path::new("/tmp/strukto-java-1");
        let text = "/tmp/strukto-java-1/Program.cs(12,5): error CS1002: ; expected [/tmp/strukto-java-1/app.csproj]\n\
                    /tmp/strukto-java-1/Program.cs(12,5): error CS1002: ; expected [/tmp/strukto-java-1/app.csproj]\n\
                    /tmp/strukto-java-1/Program.cs(3,1): warning CS0168: unused [/tmp/strukto-java-1/app.csproj]\n\
                    /tmp/strukto-java-1/Program.cs(20,9): error CS0103: The name 'x' does not exist [/tmp/strukto-java-1/app.csproj]\n";
        let cleaned = clean_build_output(text, dir);
        assert_eq!(cleaned, "Program.cs:12: error CS1002: ; expected\nProgram.cs:20: error CS0103: The name 'x' does not exist");
    }

    /// With a real SDK (DOTNET_ROOT or PATH): builds and runs a program, feeds it a line, checks the events.
    fn run_with_sdk(id: u32, code: &str, input: Option<&str>) -> Option<Vec<RunEvent>> {
        detect_sdk(None).found?;
        let events: Arc<Mutex<Vec<RunEvent>>> = Arc::new(Mutex::new(Vec::new()));
        let log = events.clone();
        let sink: Sink = Arc::new(move |e| log.lock().unwrap().push(e));
        let stdin_slot: Arc<Mutex<Option<ChildStdin>>> = Arc::new(Mutex::new(None));
        let stop = Arc::new(AtomicBool::new(false));
        let activity = Arc::new(AtomicU64::new(0));
        let slot = stdin_slot.clone();
        let text = input.map(|t| t.to_string());
        let feeder = std::thread::spawn(move || {
            if let Some(text) = text {
                for _ in 0..600 {
                    if let Some(stdin) = slot.lock().unwrap().as_mut() {
                        let _ = stdin.write_all(text.as_bytes());
                        let _ = stdin.write_all(b"\n");
                        let _ = stdin.flush();
                        return;
                    }
                    std::thread::sleep(Duration::from_millis(50));
                }
            }
        });
        run_program(sink, id, code.to_string(), None, stdin_slot, stop, activity);
        let _ = feeder.join();
        let out = events.lock().unwrap().clone();
        Some(out)
    }

    fn printed(events: &[RunEvent]) -> String {
        events.iter().filter_map(|e| if let RunEvent::Out { stream, text, .. } = e { if stream == "stdout" { Some(text.clone()) } else { None } } else { None }).collect()
    }

    #[test]
    fn builds_and_runs_with_a_real_sdk() {
        let code = "using System;\nclass Program { static void Main(string[] args) { Console.Write(\"Name? \"); var n = Console.ReadLine(); Console.WriteLine(\"Hallo \" + n + \" äöü \" + 2.5); } }\n";
        let Some(events) = run_with_sdk(101, code, Some("Ida")) else { return };
        assert_eq!(printed(&events).trim_end(), "Name? Hallo Ida äöü 2.5", "{events:?}");
        assert!(events.iter().any(|e| matches!(e, RunEvent::Done { outcome, .. } if outcome == "ok")), "{events:?}");
    }

    #[test]
    fn reports_compile_errors_with_the_line() {
        let code = "using System;\nclass Program {\n  static void Main(string[] args) {\n    int x = \"a\";\n  }\n}\n";
        let Some(events) = run_with_sdk(102, code, None) else { return };
        let text = events.iter().find_map(|e| if let RunEvent::CompileError { text, .. } = e { Some(text.clone()) } else { None });
        let text = text.unwrap_or_default();
        assert!(text.starts_with("Program.cs:4: error CS0029"), "{text}\n{events:?}");
        assert!(!text.contains("/tmp") && !text.contains("strukto-java"), "{text}");
    }

    #[test]
    fn an_unhandled_exception_is_an_exit() {
        let code = "using System;\nclass Program { static void Main(string[] args) { Console.WriteLine(\"x\"); throw new InvalidOperationException(\"kaputt\"); } }\n";
        let Some(events) = run_with_sdk(103, code, None) else { return };
        assert!(events.iter().any(|e| matches!(e, RunEvent::Done { outcome, .. } if outcome == "exit")), "{events:?}");
        let err: String = events.iter().filter_map(|e| if let RunEvent::Out { stream, text, .. } = e { if stream == "stderr" { Some(text.clone()) } else { None } } else { None }).collect();
        assert!(err.contains("kaputt"), "{err}");
    }
}
