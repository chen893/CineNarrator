// 视频素材
export interface VideoAsset {
  path: string;
  filename: string;
  duration: number;
  resolution: { width: number; height: number };
  fps: number;
  codec: string;
  size: number;
}

// 字幕条目
export interface SubtitleEntry {
  id: number;
  startTime: number;
  endTime: number;
  text: string;
  speaker?: string;
  style?: string;
}

// 字幕素材
export interface SubtitleAsset {
  path: string;
  filename: string;
  format: 'srt' | 'ass' | 'vtt';
  encoding: string;
  entries: SubtitleEntry[];
}

// 场景分割原因
export type SceneSplitReason = 'auto_gap' | 'auto_silence' | 'fixed_window' | 'manual';

// 场景
export interface Scene {
  id: string;
  index: number;
  startTime: number;
  endTime: number;
  subtitleIds: number[];
  splitReason?: SceneSplitReason;
  confidence?: number;
  summary?: string;
  isKeyMoment: boolean;
}

// 电影信息
export interface MovieInfo {
  title: string;
  originalTitle?: string;
  year?: number;
  overview?: string;
  genres?: string[];
  director?: string;
  cast?: { name: string; character: string }[];
  posterUrl?: string;
}

// 解说风格
export type NarrationStyle = 'first_person' | 'narrator' | 'commentary' | 'documentary';

// 情感类型
export type Emotion = 'neutral' | 'happy' | 'sad' | 'excited' | 'tense' | 'mysterious';

// 脚本段落状态
export type SegmentStatus = 'draft' | 'edited' | 'synthesizing' | 'synthesized' | 'error';

// 脚本段落
export interface ScriptSegment {
  id: string;
  index: number;
  startTime: number;
  endTime: number;
  sceneId: string;
  sourceSubtitleIds: number[];
  originalContext: string;
  narrationText: string;
  wordCount: number;
  emotion: Emotion;
  speed: number;
  estimatedDuration: number;
  offsetMs?: number;
  actualDuration?: number;
  status: SegmentStatus;
  audioPath?: string;
  errorMessage?: string;
}

// 脚本版本
export interface ScriptVersion {
  id: string;
  createdAt: string;
  segments: ScriptSegment[];
  note?: string;
}

// 解说脚本
export interface NarrationScript {
  style: NarrationStyle;
  characterName?: string;
  segments: ScriptSegment[];
  versions: ScriptVersion[];
  currentVersionId: string;
}

// 声音配置
export interface VoiceConfig {
  type: 'preset' | 'cloned';
  presetVoiceId?: string;
  clonedVoice?: {
    voiceId: string;
    name: string;
    referenceAudioPath: string;
    referenceText: string;
    createdAt: string;
  };
  defaultSpeed: number;
  defaultPitch: number;
  defaultVolume: number;
}

// 合成状态
export type SynthesisStatus = 'idle' | 'processing' | 'paused' | 'completed' | 'error';

export interface SynthesisState {
  status: SynthesisStatus;
  progress: number;
  currentSegmentId?: string;
  completedSegmentIds: string[];
  errorMessage?: string;
}

// 导出配置（项目级）
export interface ProjectExportConfig {
  resolution: '1080p' | '720p' | '480p' | 'original';
  quality: 'high' | 'medium' | 'low';
  format: 'mp4' | 'mkv';
  originalAudio: 'mute' | 'reduce' | 'keep_bgm';
  originalVolumePercent: number;
  burnSubtitle: boolean;
  outputPath?: string;
}

// 项目
export interface Project {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  version: number;
  video: VideoAsset | null;
  subtitle: SubtitleAsset | null;
  movieInfo: MovieInfo | null;
  scenes: Scene[];
  script: NarrationScript | null;
  voiceConfig: VoiceConfig | null;
  synthesis: SynthesisState;
  exportConfig: ProjectExportConfig;
  workDir: string;
}

// 项目摘要（列表用）
export interface ProjectSummary {
  id: string;
  name: string;
  updatedAt: string;
  thumbnail?: string;
  videoFilename?: string;
  progress?: number;
}

// 创建新项目的默认值
export const createDefaultProject = (id: string, name: string, workDir: string): Project => ({
  id,
  name,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  version: 1,
  video: null,
  subtitle: null,
  movieInfo: null,
  scenes: [],
  script: null,
  voiceConfig: null,
  synthesis: {
    status: 'idle',
    progress: 0,
    completedSegmentIds: [],
  },
  exportConfig: {
    resolution: '1080p',
    quality: 'high',
    format: 'mp4',
    originalAudio: 'reduce',
    originalVolumePercent: 30,
    burnSubtitle: false,
  },
  workDir,
});
