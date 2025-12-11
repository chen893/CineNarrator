use aes_gcm::aead::{Aead, KeyInit, OsRng};
use aes_gcm::{Aes256Gcm, Nonce};
use base64::{engine::general_purpose, Engine as _};
use rand::RngCore;
use serde_json::Value;
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

fn storage_dir(app: &AppHandle) -> Result<PathBuf, String> {
  let dir = app
    .path()
    .app_data_dir()
    .map_err(|e| e.to_string())?
    .join("CineNarrator");
  fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
  Ok(dir)
}

fn master_key_path(app: &AppHandle) -> Result<PathBuf, String> {
  Ok(storage_dir(app)?.join("master.key"))
}

fn keys_path(app: &AppHandle) -> Result<PathBuf, String> {
  Ok(storage_dir(app)?.join("apikeys.json"))
}

fn load_master_key(app: &AppHandle) -> Result<[u8; 32], String> {
  let path = master_key_path(app)?;
  if path.exists() {
    let content = fs::read_to_string(path).map_err(|e| e.to_string())?;
    let bytes = general_purpose::STANDARD
      .decode(content.trim())
      .map_err(|e| e.to_string())?;
    let mut key = [0u8; 32];
    key.copy_from_slice(&bytes[..32]);
    return Ok(key);
  }

  let mut key = [0u8; 32];
  OsRng.fill_bytes(&mut key);
  let b64 = general_purpose::STANDARD.encode(key);
  fs::write(path, b64).map_err(|e| e.to_string())?;
  Ok(key)
}

#[tauri::command]
pub async fn store_api_key(app: AppHandle, provider: String, key: String) -> Result<(), String> {
  let master = load_master_key(&app)?;
  let cipher = Aes256Gcm::new_from_slice(&master).map_err(|e| e.to_string())?;

  let mut nonce_bytes = [0u8; 12];
  OsRng.fill_bytes(&mut nonce_bytes);
  let nonce = Nonce::from_slice(&nonce_bytes);

  let ciphertext = cipher
    .encrypt(nonce, key.as_bytes())
    .map_err(|e| e.to_string())?;

  let entry = serde_json::json!({
    "nonce": general_purpose::STANDARD.encode(nonce_bytes),
    "ciphertext": general_purpose::STANDARD.encode(ciphertext)
  });

  let path = keys_path(&app)?;
  let mut data: Value = if path.exists() {
    let bytes = fs::read(&path).map_err(|e| e.to_string())?;
    serde_json::from_slice(&bytes).unwrap_or_else(|_| serde_json::json!({}))
  } else {
    serde_json::json!({})
  };

  data[provider] = entry;
  fs::write(path, serde_json::to_vec_pretty(&data).unwrap()).map_err(|e| e.to_string())?;
  Ok(())
}

#[tauri::command]
pub async fn get_api_key(app: AppHandle, provider: String) -> Result<Option<String>, String> {
  let path = keys_path(&app)?;
  if !path.exists() {
    return Ok(None);
  }

  let bytes = fs::read(&path).map_err(|e| e.to_string())?;
  let data: Value = serde_json::from_slice(&bytes).map_err(|e| e.to_string())?;
  let entry = data.get(&provider).cloned().unwrap_or(Value::Null);
  if entry.is_null() {
    return Ok(None);
  }

  let nonce_b64 = entry["nonce"].as_str().ok_or("missing nonce")?;
  let cipher_b64 = entry["ciphertext"].as_str().ok_or("missing ciphertext")?;
  let nonce_bytes = general_purpose::STANDARD.decode(nonce_b64).map_err(|e| e.to_string())?;
  let cipher_bytes = general_purpose::STANDARD.decode(cipher_b64).map_err(|e| e.to_string())?;

  let master = load_master_key(&app)?;
  let cipher = Aes256Gcm::new_from_slice(&master).map_err(|e| e.to_string())?;
  let nonce = Nonce::from_slice(&nonce_bytes[..12]);

  let plaintext = cipher
    .decrypt(nonce, cipher_bytes.as_ref())
    .map_err(|e| e.to_string())?;

  Ok(Some(String::from_utf8_lossy(&plaintext).to_string()))
}

