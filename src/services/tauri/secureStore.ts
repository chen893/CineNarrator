import { invoke } from '@tauri-apps/api/core';

export async function storeApiKey(provider: string, key: string): Promise<void> {
  return invoke('store_api_key', { provider, key });
}

export async function getApiKey(provider: string): Promise<string | null> {
  return invoke('get_api_key', { provider });
}

