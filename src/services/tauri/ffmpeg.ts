import { invokeTauri } from './invoke';
import type { VideoAsset } from '@/types/project';

export async function detectFFmpeg(): Promise<{
  available: boolean;
  version?: string;
  path?: string;
}> {
  return invokeTauri('detect_ffmpeg');
}

export async function probeVideo(path: string): Promise<VideoAsset> {
  return invokeTauri('probe_video', { path });
}

export async function extractAudioClip(params: {
  videoPath: string;
  startTime: number;
  duration: number;
  outputPath: string;
}): Promise<void> {
  return invokeTauri('extract_audio_clip', {
    video_path: params.videoPath,
    start_time: params.startTime,
    duration: params.duration,
    output_path: params.outputPath,
  });
}

export async function extractSubtitle(videoPath: string): Promise<{
  found: boolean;
  subtitles?: { index: number; language: string; path: string }[];
}> {
  return invokeTauri('extract_subtitle', { video_path: videoPath });
}

export async function concatAudioSegments(params: {
  audioPaths: string[];
  outputPath: string;
}): Promise<void> {
  return invokeTauri('concat_audio_segments', {
    audio_paths: params.audioPaths,
    output_path: params.outputPath,
  });
}

export async function mergeAudioVideo(params: {
  videoPath: string;
  audioPath: string;
  outputPath: string;
  originalAudioMode: 'mute' | 'reduce' | 'keep';
  originalVolume?: number;
}): Promise<void> {
  return invokeTauri('merge_audio_video', {
    video_path: params.videoPath,
    audio_path: params.audioPath,
    output_path: params.outputPath,
    original_audio_mode: params.originalAudioMode,
    original_volume: params.originalVolume,
  });
}
