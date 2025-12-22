import { invoke } from '@tauri-apps/api/core';

export function isTauri(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as any;
  return (
    typeof w.__TAURI_INTERNALS__?.invoke === 'function' ||
    typeof w.__TAURI__?.core?.invoke === 'function'
  );
}

export async function invokeTauri<T = unknown>(
  command: string,
  args?: Record<string, unknown>,
): Promise<T> {
  if (!isTauri()) {
    throw new Error('Tauri API 不可用：请使用 `npm run tauri dev` 在桌面端运行。');
  }
  return invoke<T>(command, args);
}

