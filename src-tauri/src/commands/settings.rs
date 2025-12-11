use serde_json::Value;
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

fn settings_path(app: &AppHandle) -> Result<PathBuf, String> {
  let dir = app
    .path()
    .app_data_dir()
    .map_err(|e| e.to_string())?
    .join("CineNarrator");
  fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
  Ok(dir.join("settings.json"))
}

#[tauri::command]
pub async fn get_settings(app: AppHandle) -> Result<Value, String> {
  let path = settings_path(&app)?;
  if !path.exists() {
    return Ok(serde_json::json!({}));
  }
  let bytes = fs::read(path).map_err(|e| e.to_string())?;
  serde_json::from_slice(&bytes).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn save_settings(app: AppHandle, settings: Value) -> Result<(), String> {
  let path = settings_path(&app)?;
  fs::write(path, serde_json::to_vec_pretty(&settings).unwrap()).map_err(|e| e.to_string())
}

