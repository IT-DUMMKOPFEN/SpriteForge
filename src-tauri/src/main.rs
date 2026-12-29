#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use base64::{engine::general_purpose::STANDARD, Engine};
use tauri_plugin_dialog::DialogExt;

/// Fragt nach dem Speicherort und schreibt die Datei. None = abgebrochen.
#[tauri::command]
async fn save_file(app: tauri::AppHandle, name: String, ext: String, data: String) -> Result<Option<String>, String> {
    let bytes = STANDARD.decode(data).map_err(|e| e.to_string())?;
    let Some(target) = app.dialog().file().set_file_name(&name).add_filter(ext.to_uppercase(), &[ext.as_str()]).blocking_save_file() else {
        return Ok(None);
    };
    let path = target.into_path().map_err(|e| e.to_string())?;
    std::fs::write(&path, bytes).map_err(|e| e.to_string())?;
    Ok(Some(path.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or(name)))
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![save_file])
        .run(tauri::generate_context!())
        .expect("Sprite Forge konnte nicht gestartet werden");
}
