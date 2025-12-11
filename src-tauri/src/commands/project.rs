use chrono::Utc;
use serde_json::Value;
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};
use uuid::Uuid;

fn app_data_dir(app: &AppHandle) -> Result<PathBuf, String> {
  app.path()
    .app_data_dir()
    .map_err(|e| e.to_string())
}

fn projects_root(app: &AppHandle) -> Result<PathBuf, String> {
  Ok(app_data_dir(app)?.join("CineNarrator").join("projects"))
}

#[tauri::command]
pub async fn create_project(app: AppHandle, name: String) -> Result<Value, String> {
  let id = Uuid::new_v4().to_string();
  let root = projects_root(&app)?;
  let work_dir = root.join(&id);
  fs::create_dir_all(work_dir.join("temp").join("audio_clips")).map_err(|e| e.to_string())?;
  fs::create_dir_all(work_dir.join("temp").join("tts_output")).map_err(|e| e.to_string())?;
  fs::create_dir_all(work_dir.join("output")).map_err(|e| e.to_string())?;

  let now = Utc::now().to_rfc3339();
  let project = serde_json::json!({
    "id": id,
    "name": name,
    "createdAt": now,
    "updatedAt": now,
    "version": 1,
    "video": null,
    "subtitle": null,
    "movieInfo": null,
    "scenes": [],
    "script": null,
    "voiceConfig": null,
    "synthesis": {
      "status": "idle",
      "progress": 0,
      "completedSegmentIds": []
    },
    "exportConfig": {
      "resolution": "1080p",
      "quality": "high",
      "format": "mp4",
      "originalAudio": "reduce",
      "originalVolumePercent": 30,
      "burnSubtitle": false
    },
    "workDir": work_dir.to_string_lossy()
  });

  let project_path = work_dir.join("project.json");
  fs::write(project_path, serde_json::to_vec_pretty(&project).unwrap()).map_err(|e| e.to_string())?;

  Ok(project)
}

#[tauri::command]
pub async fn save_project(app: AppHandle, project: Value) -> Result<(), String> {
  let id = project["id"].as_str().ok_or("missing id")?;
  let root = projects_root(&app)?;
  let work_dir = root.join(id);
  fs::create_dir_all(&work_dir).map_err(|e| e.to_string())?;
  let project_path = work_dir.join("project.json");
  fs::write(project_path, serde_json::to_vec_pretty(&project).unwrap()).map_err(|e| e.to_string())?;
  Ok(())
}

#[tauri::command]
pub async fn load_project(app: AppHandle, id: String) -> Result<Value, String> {
  let root = projects_root(&app)?;
  let project_path = root.join(&id).join("project.json");
  let bytes = fs::read(project_path).map_err(|e| e.to_string())?;
  serde_json::from_slice(&bytes).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn list_projects(app: AppHandle) -> Result<Value, String> {
  let root = projects_root(&app)?;
  if !root.exists() {
    fs::create_dir_all(&root).map_err(|e| e.to_string())?;
  }
  let mut list: Vec<Value> = Vec::new();
  for entry in fs::read_dir(root).map_err(|e| e.to_string())? {
    let entry = entry.map_err(|e| e.to_string())?;
    if !entry.file_type().map_err(|e| e.to_string())?.is_dir() {
      continue;
    }
    let project_path = entry.path().join("project.json");
    if !project_path.exists() {
      continue;
    }
    if let Ok(bytes) = fs::read(project_path) {
      if let Ok(json) = serde_json::from_slice::<Value>(&bytes) {
        let summary = serde_json::json!({
          "id": json["id"],
          "name": json["name"],
          "updatedAt": json["updatedAt"],
          "thumbnail": json.get("thumbnail").cloned().unwrap_or(Value::Null),
          "videoFilename": json.get("video").and_then(|v| v.get("filename")).cloned().unwrap_or(Value::Null),
          "progress": json.get("progress").cloned().unwrap_or(Value::Null)
        });
        list.push(summary);
      }
    }
  }
  Ok(Value::Array(list))
}

#[tauri::command]
pub async fn delete_project(app: AppHandle, id: String) -> Result<(), String> {
  let root = projects_root(&app)?;
  let dir = root.join(id);
  if dir.exists() {
    fs::remove_dir_all(dir).map_err(|e| e.to_string())?;
  }
  Ok(())
}

