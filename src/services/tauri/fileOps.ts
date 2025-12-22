import { open } from '@tauri-apps/plugin-dialog';
import { invokeTauri } from './invoke';

export async function selectVideoFile(): Promise<string | null> {
  const res = await open({
    multiple: false,
    title: '选择视频文件',
    filters: [{ name: 'Video', extensions: ['mp4', 'mkv', 'avi', 'mov'] }],
  });
  if (Array.isArray(res)) return res[0] ?? null;
  return res as string | null;
}

export async function selectSubtitleFile(): Promise<string | null> {
  const res = await open({
    multiple: false,
    title: '选择字幕文件',
    filters: [{ name: 'Subtitle', extensions: ['srt', 'vtt', 'ass'] }],
  });
  if (Array.isArray(res)) return res[0] ?? null;
  return res as string | null;
}

export async function readFile(path: string): Promise<Uint8Array> {
  return invokeTauri('read_file', { path });
}

export async function writeFile(path: string, data: Uint8Array): Promise<void> {
  return invokeTauri('write_file', { path, data });
}

export async function getFileInfo(path: string): Promise<{
  size: number;
  modified: string;
  created: string;
}> {
  return invokeTauri('get_file_info', { path });
}

export async function ensureDir(path: string): Promise<void> {
  return invokeTauri('ensure_dir', { path });
}
