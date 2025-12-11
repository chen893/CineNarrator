use chrono::{DateTime, Utc};
use serde::Serialize;
use std::fs;
use std::path::PathBuf;

#[derive(Serialize)]
pub struct FileInfo {
  pub size: u64,
  pub modified: String,
  pub created: String,
}

#[tauri::command]
pub async fn read_file(path: String) -> Result<Vec<u8>, String> {
  fs::read(PathBuf::from(path)).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn write_file(path: String, data: Vec<u8>) -> Result<(), String> {
  let path_buf = PathBuf::from(&path);
  if let Some(parent) = path_buf.parent() {
    fs::create_dir_all(parent).map_err(|e| e.to_string())?;
  }
  fs::write(path_buf, data).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn get_file_info(path: String) -> Result<FileInfo, String> {
  let meta = fs::metadata(PathBuf::from(path)).map_err(|e| e.to_string())?;
  let modified: DateTime<Utc> = meta
    .modified()
    .ok()
    .map(DateTime::<Utc>::from)
    .unwrap_or_else(Utc::now);
  let created: DateTime<Utc> = meta
    .created()
    .ok()
    .map(DateTime::<Utc>::from)
    .unwrap_or_else(Utc::now);

  Ok(FileInfo {
    size: meta.len(),
    modified: modified.to_rfc3339(),
    created: created.to_rfc3339(),
  })
}

#[tauri::command]
pub async fn ensure_dir(path: String) -> Result<(), String> {
  fs::create_dir_all(PathBuf::from(path)).map_err(|e| e.to_string())
}

