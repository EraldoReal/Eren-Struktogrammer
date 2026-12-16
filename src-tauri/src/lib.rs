// the download of a JDK needs the internet: the exam edition is offline-only and does not contain it
#[cfg(not(feature = "exam-edition"))]
mod java_download;
mod java_run;
mod dotnet;

use tauri::Emitter;
#[cfg(not(target_os = "macos"))]
use tauri::Manager;

#[cfg(target_os = "macos")]
use tauri::menu::{MenuBuilder, MenuItemBuilder, PredefinedMenuItem, SubmenuBuilder};

#[tauri::command]
fn read_file_by_path(path: String) -> Result<Option<Vec<u8>>, String> {
    let p = std::path::Path::new(&path);
    if !p.exists() {
        return Ok(None);
    }
    std::fs::read(p)
        .map(Some)
        .map_err(|e| format!("Datei konnte nicht gelesen werden: {e}"))
}

#[cfg(target_os = "macos")]
fn build_macos_menu(app: &tauri::AppHandle) -> tauri::Result<tauri::menu::Menu<tauri::Wry>> {
    #[cfg(feature = "exam-edition")]
    let app_menu = SubmenuBuilder::new(app, "Eren Struktogrammer Prüfung")
        .item(&MenuItemBuilder::with_id("help-about", "Über Eren Struktogrammer Prüfung…").build(app)?)
        .separator()
        .item(&MenuItemBuilder::with_id("options-settings", "Einstellungen…").accelerator("CmdOrCtrl+,").build(app)?)
        .separator()
        .item(&PredefinedMenuItem::hide(app, Some("Ausblenden"))?)
        .item(&PredefinedMenuItem::hide_others(app, Some("Andere ausblenden"))?)
        .item(&PredefinedMenuItem::show_all(app, Some("Alle einblenden"))?)
        .separator()
        .item(&PredefinedMenuItem::quit(app, Some("Beenden"))?)
        .build()?;

    #[cfg(not(feature = "exam-edition"))]
    let app_menu = SubmenuBuilder::new(app, "Eren Struktogrammer")
        .item(&MenuItemBuilder::with_id("help-about", "Über Eren Struktogrammer…").build(app)?)
        .item(&MenuItemBuilder::with_id("help-update", "Nach Updates suchen…").build(app)?)
        .separator()
        .item(&MenuItemBuilder::with_id("options-settings", "Einstellungen…").accelerator("CmdOrCtrl+,").build(app)?)
        .separator()
        .item(&PredefinedMenuItem::hide(app, Some("Ausblenden"))?)
        .item(&PredefinedMenuItem::hide_others(app, Some("Andere ausblenden"))?)
        .item(&PredefinedMenuItem::show_all(app, Some("Alle einblenden"))?)
        .separator()
        .item(&PredefinedMenuItem::quit(app, Some("Beenden"))?)
        .build()?;

    let file_menu_builder = SubmenuBuilder::new(app, "Datei")
        .item(&MenuItemBuilder::with_id("file-new-project", "Neues Projekt").accelerator("CmdOrCtrl+N").build(app)?)
        .item(&MenuItemBuilder::with_id("file-new-diagram", "Neues Struktogramm").accelerator("CmdOrCtrl+Shift+N").build(app)?)
        .separator()
        .item(&MenuItemBuilder::with_id("file-open-project", "Projekt öffnen…").accelerator("CmdOrCtrl+O").build(app)?)
        .item(&MenuItemBuilder::with_id("file-save-project", "Projekt speichern").accelerator("CmdOrCtrl+S").build(app)?)
        .item(&MenuItemBuilder::with_id("file-save-project-as", "Projekt speichern unter…").accelerator("CmdOrCtrl+Shift+S").build(app)?)
        .separator();

    #[cfg(not(feature = "exam-edition"))]
    let file_menu_builder = file_menu_builder
        .item(&MenuItemBuilder::with_id("file-share-create", "Link erstellen (24h)…").build(app)?)
        .item(&MenuItemBuilder::with_id("file-share-open", "Link öffnen…").build(app)?)
        .separator();

    let file_menu = file_menu_builder
        .item(&MenuItemBuilder::with_id("file-print", "Drucken…").accelerator("CmdOrCtrl+P").build(app)?)
        .build()?;

    let edit_menu = SubmenuBuilder::new(app, "Bearbeiten")
        .item(&MenuItemBuilder::with_id("edit-undo", "Rückgängig").accelerator("CmdOrCtrl+Z").build(app)?)
        .item(&MenuItemBuilder::with_id("edit-redo", "Wiederholen").accelerator("CmdOrCtrl+Shift+Z").build(app)?)
        .separator()
        .item(&PredefinedMenuItem::cut(app, Some("Ausschneiden"))?)
        .item(&PredefinedMenuItem::copy(app, Some("Kopieren"))?)
        .item(&PredefinedMenuItem::paste(app, Some("Einfügen"))?)
        .item(&PredefinedMenuItem::select_all(app, Some("Alles auswählen"))?)
        .build()?;

    let view_menu = SubmenuBuilder::new(app, "Ansicht")
        .item(&MenuItemBuilder::with_id("view-zoom-in", "Arbeitsfläche vergrößern").accelerator("CmdOrCtrl+=").build(app)?)
        .item(&MenuItemBuilder::with_id("view-zoom-out", "Arbeitsfläche verkleinern").accelerator("CmdOrCtrl+-").build(app)?)
        .item(&MenuItemBuilder::with_id("view-reset", "Ansicht zurücksetzen").accelerator("CmdOrCtrl+0").build(app)?)
        .separator()
        .item(&MenuItemBuilder::with_id("view-ui-up", "Oberfläche vergrößern (UI)").build(app)?)
        .item(&MenuItemBuilder::with_id("view-ui-down", "Oberfläche verkleinern (UI)").build(app)?)
        .item(&MenuItemBuilder::with_id("view-ui-reset", "Oberfläche 100%").build(app)?)
        .separator()
        .item(&MenuItemBuilder::with_id("view-arrange", "Im Raster anordnen").build(app)?)
        .build()?;

    let help_menu_builder = SubmenuBuilder::new(app, "Hilfe")
        .item(&MenuItemBuilder::with_id("help-shortcuts", "Schnellhilfe & Tastenkürzel").build(app)?);

    #[cfg(not(feature = "exam-edition"))]
    let help_menu_builder = help_menu_builder
        .item(&MenuItemBuilder::with_id("help-update", "Nach Updates suchen…").build(app)?)
        .separator()
        .item(&MenuItemBuilder::with_id("help-bug-report", "Fehler melden…").build(app)?);

    #[cfg(feature = "exam-edition")]
    let help_menu_builder = help_menu_builder.separator();

    let help_menu = help_menu_builder
        .item(&MenuItemBuilder::with_id("help-about", "Über Eren Struktogrammer / Impressum").build(app)?)
        .build()?;

    MenuBuilder::new(app)
        .items(&[&app_menu, &file_menu, &edit_menu, &view_menu, &help_menu])
        .build()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_opener::init());

    #[cfg(not(feature = "exam-edition"))]
    let builder = builder.plugin(tauri_plugin_updater::Builder::new().build());

    #[cfg(not(feature = "exam-edition"))]
    let builder = builder.manage(java_download::DownloadState::default()).manage(dotnet::download::DotnetDownloadState::default()).invoke_handler(tauri::generate_handler![
        read_file_by_path,
        java_run::java_detect,
        java_run::java_run,
        java_run::java_send_input,
        java_run::java_stop,
        dotnet::csharp_detect,
        dotnet::csharp_run,
        dotnet::csharp_send_input,
        dotnet::csharp_stop,
        dotnet::download::csharp_download_info,
        dotnet::download::csharp_download,
        dotnet::download::csharp_download_cancel,
        dotnet::download::csharp_remove_download,
        java_download::java_download_info,
        java_download::java_download,
        java_download::java_download_cancel,
        java_download::java_remove_download
    ]);

    #[cfg(feature = "exam-edition")]
    let builder = builder.invoke_handler(tauri::generate_handler![
        read_file_by_path,
        java_run::java_detect,
        java_run::java_run,
        java_run::java_send_input,
        java_run::java_stop,
        dotnet::csharp_detect,
        dotnet::csharp_run,
        dotnet::csharp_send_input,
        dotnet::csharp_stop
    ]);

    builder
        .manage(java_run::JavaState::default())
        .setup(|app| {
            std::thread::spawn(java_run::cleanup_stale);
            #[cfg(target_os = "macos")]
            {
                if let Ok(menu) = build_macos_menu(app.handle()) {
                    let _ = app.set_menu(menu);
                }
            }
            #[cfg(not(target_os = "macos"))]
            {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.remove_menu();
                }
            }
            Ok(())
        })
        .on_menu_event(|app, event| {
            let _ = app.emit("menu-action", event.id().0.clone());
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
