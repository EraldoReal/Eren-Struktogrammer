//! "Java herunterladen": fetches a Temurin JDK 21 (only after the user agreed in the app) into the app's
//! own data folder. Nothing but the platform name is sent; the download is checked against the SHA-256
//! value that Adoptium publishes before it is unpacked.

use serde::Serialize;
use sha2::{Digest, Sha256};
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, State};

const EVENT: &str = "java-download";
const API_HOST: &str = "https://api.adoptium.net";
const MAX_SIZE: u64 = 400 * 1024 * 1024;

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
pub struct DownloadState {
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

pub fn platform() -> (&'static str, &'static str) {
    let os = if cfg!(target_os = "macos") {
        "mac"
    } else if cfg!(windows) {
        "windows"
    } else {
        "linux"
    };
    let arch = if cfg!(target_arch = "aarch64") { "aarch64" } else { "x64" };
    (os, arch)
}

/// Accepts only hosts that belong to Adoptium / its GitHub releases. Applied to the link in the API
/// answer; the file is verified with the SHA-256 value from the same answer, wherever redirects lead.
pub fn trusted_url(url: &str) -> bool {
    let Some(rest) = url.strip_prefix("https://") else { return false };
    let host = rest.split('/').next().unwrap_or("");
    matches!(host, "api.adoptium.net" | "github.com" | "objects.githubusercontent.com" | "release-assets.githubusercontent.com")
}

fn agent() -> ureq::Agent {
    ureq::AgentBuilder::new()
        .timeout_connect(std::time::Duration::from_secs(30))
        .timeout_read(std::time::Duration::from_secs(60))
        .redirects(5)
        .user_agent("Struktogrammer-Java-Download")
        .build()
}

pub fn fetch_info() -> Result<DownloadInfo, String> {
    let (os, arch) = platform();
    let url = format!("{API_HOST}/v3/assets/latest/21/hotspot?architecture={arch}&image_type=jdk&os={os}&vendor=eclipse");
    let body: serde_json::Value = serde_json::from_reader(
        agent()
            .get(&url)
            .call()
            .map_err(|e| format!("Adoptium nicht erreichbar: {e}"))?
            .into_reader()
            .take(2_000_000),
    )
    .map_err(|e| format!("Antwort nicht lesbar: {e}"))?;
    let package = body.get(0).and_then(|v| v.get("binary")).and_then(|v| v.get("package")).ok_or("Keine passende Java-Version gefunden")?;
    let info = DownloadInfo {
        name: package.get("name").and_then(|v| v.as_str()).ok_or("Dateiname fehlt")?.to_string(),
        size: package.get("size").and_then(|v| v.as_u64()).ok_or("Größe fehlt")?,
        url: package.get("link").and_then(|v| v.as_str()).ok_or("Adresse fehlt")?.to_string(),
        checksum: package.get("checksum").and_then(|v| v.as_str()).ok_or("Prüfsumme fehlt")?.to_lowercase(),
    };
    if !trusted_url(&info.url) || info.checksum.len() != 64 || info.size == 0 || info.size > MAX_SIZE {
        return Err("Die Antwort von Adoptium sieht ungewöhnlich aus – Abbruch.".into());
    }
    Ok(info)
}

fn jdk_root(app: &AppHandle) -> Result<PathBuf, String> {
    app.path().app_local_data_dir().map(|p| p.join("jdk")).map_err(|e| e.to_string())
}

fn download_and_install(app: &AppHandle, state: &DownloadState, info: &DownloadInfo) -> Result<(), String> {
    let root = jdk_root(app)?;
    std::fs::create_dir_all(&root).map_err(|e| format!("Ordner nicht beschreibbar: {e}"))?;
    let archive = root.join(&info.name);
    let result = (|| -> Result<(), String> {
        let response = agent()
            .get(&info.url)
            .call()
            .map_err(|e| format!("Download fehlgeschlagen: {e}"))?;
        let mut reader = response.into_reader().take(MAX_SIZE + 1);
        let mut file = std::fs::File::create(&archive).map_err(|e| e.to_string())?;
        let mut hasher = Sha256::new();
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
            if done - last > 512 * 1024 {
                last = done;
                let _ = app.emit(EVENT, DownloadEvent::Progress { done, total: info.size });
            }
        }
        file.flush().map_err(|e| e.to_string())?;
        drop(file);
        let _ = app.emit(EVENT, DownloadEvent::Verifying);
        let sum: String = hasher.finalize().iter().map(|b| format!("{b:02x}")).collect();
        if sum != info.checksum {
            return Err("Die Prüfsumme (SHA-256) stimmt nicht – die Datei wurde verworfen.".into());
        }
        let _ = app.emit(EVENT, DownloadEvent::Unpacking);
        let staging = root.join("unpacking");
        let _ = std::fs::remove_dir_all(&staging);
        std::fs::create_dir_all(&staging).map_err(|e| e.to_string())?;
        unpack(&archive, &staging)?;
        // the archive holds one folder (jdk-21.x); it replaces an older download
        let inner = std::fs::read_dir(&staging)
            .map_err(|e| e.to_string())?
            .flatten()
            .map(|e| e.path())
            .find(|p| p.is_dir())
            .ok_or("Das Archiv ist leer.")?;
        let target = root.join("temurin-21");
        // keep the working JDK until the new one is in place
        let backup = root.join("temurin-21.old");
        let _ = std::fs::remove_dir_all(&backup);
        let had_old = target.exists() && std::fs::rename(&target, &backup).is_ok();
        if target.exists() {
            return Err("Die vorhandene Java-Installation wird gerade benutzt. Bitte alle Programme beenden und erneut versuchen.".into());
        }
        if let Err(e) = std::fs::rename(&inner, &target) {
            if had_old {
                let _ = std::fs::rename(&backup, &target);
            }
            return Err(format!("Installation fehlgeschlagen: {e}"));
        }
        let _ = std::fs::remove_dir_all(&backup);
        let _ = std::fs::remove_dir_all(&staging);
        Ok(())
    })();
    let _ = std::fs::remove_file(&archive);
    let _ = std::fs::remove_dir_all(root.join("unpacking"));
    result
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

#[tauri::command]
pub fn java_download_info() -> Result<DownloadInfo, String> {
    fetch_info()
}

#[tauri::command]
pub fn java_download(app: AppHandle, state: State<'_, DownloadState>) -> Result<(), String> {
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
        let state = handle.state::<DownloadState>();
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
pub fn java_download_cancel(state: State<'_, DownloadState>) {
    state.cancel.store(true, Ordering::Relaxed);
}

/// Deletes the JDK that the app downloaded (Settings: "Heruntergeladenes Java entfernen").
#[tauri::command]
pub fn java_remove_download(
    app: AppHandle,
    state: State<'_, DownloadState>,
    runs: State<'_, crate::java_run::JavaState>,
) -> Result<(), String> {
    if *state.running.lock().unwrap() {
        return Err("Java wird gerade heruntergeladen.".into());
    }
    if runs.is_running() {
        return Err("Es läuft gerade ein Java-Programm. Bitte erst beenden.".into());
    }
    let root = jdk_root(&app)?;
    if root.exists() {
        std::fs::remove_dir_all(root).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_adoptium_hosts_are_trusted() {
        assert!(trusted_url("https://github.com/adoptium/temurin21-binaries/releases/download/x.tar.gz"));
        assert!(trusted_url("https://api.adoptium.net/v3/binary/latest/21"));
        assert!(!trusted_url("http://github.com/x"));
        assert!(!trusted_url("https://github.com.evil.example/x"));
        assert!(!trusted_url("https://evil.example/github.com/x"));
        assert!(!trusted_url("ftp://api.adoptium.net/x"));
    }

    #[test]
    fn platform_is_known() {
        let (os, arch) = platform();
        assert!(["mac", "windows", "linux"].contains(&os));
        assert!(["x64", "aarch64"].contains(&arch));
    }
}
