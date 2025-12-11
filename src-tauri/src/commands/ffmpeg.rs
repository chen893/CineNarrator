use serde::Serialize;
use serde_json::Value;
use std::fs;
use std::path::{Path, PathBuf};
use tokio::process::Command;

#[derive(Serialize)]
pub struct DetectFFmpegResult {
  pub available: bool,
  pub version: Option<String>,
  pub path: Option<String>,
}

#[derive(Serialize)]
pub struct Resolution {
  pub width: u32,
  pub height: u32,
}

#[derive(Serialize)]
pub struct VideoAsset {
  pub path: String,
  pub filename: String,
  pub duration: f64,
  pub resolution: Resolution,
  pub fps: f64,
  pub codec: String,
  pub size: u64,
}

#[tauri::command]
pub async fn detect_ffmpeg() -> Result<DetectFFmpegResult, String> {
  let output = Command::new("ffmpeg")
    .arg("-version")
    .output()
    .await;

  match output {
    Ok(out) if out.status.success() => {
      let text = String::from_utf8_lossy(&out.stdout);
      let first_line = text.lines().next().unwrap_or("").to_string();
      Ok(DetectFFmpegResult {
        available: true,
        version: Some(first_line),
        path: None,
      })
    }
    _ => Ok(DetectFFmpegResult {
      available: false,
      version: None,
      path: None,
    }),
  }
}

#[tauri::command]
pub async fn probe_video(path: String) -> Result<VideoAsset, String> {
  let output = Command::new("ffprobe")
    .args([
      "-v",
      "error",
      "-select_streams",
      "v:0",
      "-show_entries",
      "stream=width,height,r_frame_rate,codec_name",
      "-show_entries",
      "format=duration,size",
      "-of",
      "json",
      &path,
    ])
    .output()
    .await
    .map_err(|e| e.to_string())?;

  if !output.status.success() {
    return Err(String::from_utf8_lossy(&output.stderr).to_string());
  }

  let json: Value = serde_json::from_slice(&output.stdout).map_err(|e| e.to_string())?;
  let stream = json["streams"].as_array().and_then(|a| a.first()).cloned().unwrap_or(Value::Null);
  let format = &json["format"];

  let width = stream["width"].as_u64().unwrap_or(0) as u32;
  let height = stream["height"].as_u64().unwrap_or(0) as u32;
  let codec = stream["codec_name"].as_str().unwrap_or("").to_string();
  let duration = format["duration"].as_str().and_then(|d| d.parse::<f64>().ok()).unwrap_or(0.0);
  let size = format["size"].as_str().and_then(|s| s.parse::<u64>().ok()).unwrap_or(0);
  let fps = parse_fps(stream["r_frame_rate"].as_str().unwrap_or("0/1"));

  let filename = Path::new(&path)
    .file_name()
    .and_then(|n| n.to_str())
    .unwrap_or("video")
    .to_string();

  Ok(VideoAsset {
    path,
    filename,
    duration,
    resolution: Resolution { width, height },
    fps,
    codec,
    size,
  })
}

#[tauri::command]
pub async fn extract_audio_clip(
  video_path: String,
  start_time: f64,
  duration: f64,
  output_path: String,
) -> Result<(), String> {
  let out = PathBuf::from(&output_path);
  if let Some(parent) = out.parent() {
    fs::create_dir_all(parent).map_err(|e| e.to_string())?;
  }

  let output = Command::new("ffmpeg")
    .args([
      "-y",
      "-i",
      &video_path,
      "-ss",
      &start_time.to_string(),
      "-t",
      &duration.to_string(),
      "-vn",
      "-ac",
      "1",
      "-ar",
      "32000",
      "-b:a",
      "128k",
      &output_path,
    ])
    .output()
    .await
    .map_err(|e| e.to_string())?;

  if !output.status.success() {
    return Err(String::from_utf8_lossy(&output.stderr).to_string());
  }

  Ok(())
}

#[tauri::command]
pub async fn extract_subtitle(video_path: String) -> Result<Value, String> {
  let output = Command::new("ffprobe")
    .args([
      "-v",
      "error",
      "-select_streams",
      "s",
      "-show_entries",
      "stream=index:stream_tags=language",
      "-of",
      "json",
      &video_path,
    ])
    .output()
    .await
    .map_err(|e| e.to_string())?;

  if !output.status.success() {
    return Ok(serde_json::json!({ "found": false }));
  }

  let json: Value = serde_json::from_slice(&output.stdout).map_err(|e| e.to_string())?;
  let streams = json["streams"].as_array().cloned().unwrap_or_default();
  if streams.is_empty() {
    return Ok(serde_json::json!({ "found": false }));
  }

  let subtitles: Vec<Value> = streams
    .into_iter()
    .filter_map(|s| {
      let idx = s["index"].as_u64()?;
      let lang = s["tags"]["language"].as_str().unwrap_or("und").to_string();
      Some(serde_json::json!({ "index": idx, "language": lang, "path": "" }))
    })
    .collect();

  Ok(serde_json::json!({ "found": true, "subtitles": subtitles }))
}

#[tauri::command]
pub async fn concat_audio_segments(audio_paths: Vec<String>, output_path: String) -> Result<(), String> {
  let out = PathBuf::from(&output_path);
  if let Some(parent) = out.parent() {
    fs::create_dir_all(parent).map_err(|e| e.to_string())?;
  }

  let list_path = out.with_file_name("concat_list.txt");
  let mut list_content = String::new();
  for p in &audio_paths {
    let normalized = p.replace('\\', "/");
    list_content.push_str(&format!("file '{}'\n", normalized));
  }
  fs::write(&list_path, list_content).map_err(|e| e.to_string())?;

  let output = Command::new("ffmpeg")
    .args([
      "-y",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      list_path.to_str().unwrap_or("concat_list.txt"),
      "-c",
      "copy",
      &output_path,
    ])
    .output()
    .await
    .map_err(|e| e.to_string())?;

  if !output.status.success() {
    return Err(String::from_utf8_lossy(&output.stderr).to_string());
  }

  Ok(())
}

#[tauri::command]
pub async fn merge_audio_video(
  video_path: String,
  audio_path: String,
  output_path: String,
  original_audio_mode: String,
  original_volume: Option<f64>,
) -> Result<(), String> {
  let out = PathBuf::from(&output_path);
  if let Some(parent) = out.parent() {
    fs::create_dir_all(parent).map_err(|e| e.to_string())?;
  }

  let bg_vol = match original_audio_mode.as_str() {
    "mute" => 0.0,
    "reduce" => original_volume.unwrap_or(0.3),
    "keep" => 1.0,
    _ => original_volume.unwrap_or(0.3),
  };

  let filter = format!(
    "[0:a]volume={}[bg];[bg][1:a]amix=inputs=2[a]",
    bg_vol
  );

  let output = Command::new("ffmpeg")
    .args([
      "-y",
      "-i",
      &video_path,
      "-i",
      &audio_path,
      "-filter_complex",
      &filter,
      "-map",
      "0:v",
      "-map",
      "[a]",
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "23",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      &output_path,
    ])
    .output()
    .await
    .map_err(|e| e.to_string())?;

  if !output.status.success() {
    return Err(String::from_utf8_lossy(&output.stderr).to_string());
  }

  Ok(())
}

fn parse_fps(rate: &str) -> f64 {
  let parts: Vec<&str> = rate.split('/').collect();
  if parts.len() == 2 {
    let num = parts[0].parse::<f64>().unwrap_or(0.0);
    let den = parts[1].parse::<f64>().unwrap_or(1.0);
    if den > 0.0 { num / den } else { 0.0 }
  } else {
    rate.parse::<f64>().unwrap_or(0.0)
  }
}

