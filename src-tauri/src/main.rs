#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;

use commands::{ffmpeg, file_ops, project, secure_storage, settings};
use tauri::Manager;

fn main() {
  tauri::Builder::default()
    .plugin(tauri_plugin_dialog::init())
    .plugin(tauri_plugin_fs::init())
    .plugin(tauri_plugin_shell::init())
    .plugin(tauri_plugin_store::Builder::default().build())
    .plugin(tauri_plugin_http::init())
    .plugin(tauri_plugin_os::init())
    .plugin(tauri_plugin_process::init())
    .invoke_handler(tauri::generate_handler![
      file_ops::read_file,
      file_ops::write_file,
      file_ops::get_file_info,
      file_ops::ensure_dir,
      ffmpeg::detect_ffmpeg,
      ffmpeg::probe_video,
      ffmpeg::extract_audio_clip,
      ffmpeg::extract_subtitle,
      ffmpeg::concat_audio_segments,
      ffmpeg::merge_audio_video,
      project::create_project,
      project::save_project,
      project::load_project,
      project::list_projects,
      project::delete_project,
      settings::get_settings,
      settings::save_settings,
      secure_storage::store_api_key,
      secure_storage::get_api_key
    ])
    .setup(|app| {
      let _ = app.handle().path().app_data_dir();
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}

