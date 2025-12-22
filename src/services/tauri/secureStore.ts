import { invokeTauri } from './invoke';

export async function storeApiKey(provider: string, key: string): Promise<void> {
  return invokeTauri('store_api_key', { provider, key });
}

export async function getApiKey(provider: string): Promise<string | null> {
  return invokeTauri('get_api_key', { provider });
}
