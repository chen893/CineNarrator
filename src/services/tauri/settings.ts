import type { AppSettings } from '@/types/settings';
import { invokeTauri } from './invoke';

export async function getSettings(): Promise<AppSettings> {
  return invokeTauri('get_settings');
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  return invokeTauri('save_settings', { settings });
}
