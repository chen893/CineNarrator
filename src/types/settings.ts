// LLM 提供商类型
export type LLMProvider = 'openai' | 'anthropic' | 'deepseek' | 'qwen';

// TTS 提供商类型
export type TTSProvider = 'minimax' | 'fish-audio' | 'edge-tts';

// LLM 配置
export interface LLMConfig {
  provider: LLMProvider;
  model: string;
  apiKey: string;
  baseUrl?: string;
  temperature: number;
  maxTokens: number;
  topP?: number;
}

// TTS 配置
export interface TTSConfig {
  provider: TTSProvider;
  apiKey: string;
  minimaxOptions?: {
    model: 'speech-2.6-hd' | 'speech-01';
  };
}

// 导出配置
export interface ExportConfig {
  resolution: '1080p' | '720p' | '480p' | 'original';
  quality: 'high' | 'medium' | 'low';
  format: 'mp4' | 'mkv';
  originalAudio: 'mute' | 'reduce' | 'keep_bgm';
  originalVolumePercent: number;
  burnSubtitle: boolean;
  outputPath?: string;
}

// 分析配置
export interface AnalysisConfig {
  minSceneDurationSec: number;
  maxSceneDurationSec: number;
  gapThresholdSec: number;
  mergeGapThresholdSec: number;
  readingSpeedWpm: number;
}

// 法律同意
export interface LegalConsent {
  accepted: boolean;
  acceptedAt?: string;
  version: string;
}

// 应用设置
export interface AppSettings {
  llm: LLMConfig;
  tts: TTSConfig;
  ffmpegPath: string;
  defaultExport: ExportConfig;
  ui: {
    theme: 'light' | 'dark' | 'system';
    language: 'zh-CN' | 'en-US';
    autoSave: boolean;
    autoSaveInterval: number;
  };
  analysis: AnalysisConfig;
  cache: {
    maxSizeMB: number;
    cleanupOnExit: boolean;
  };
  shortcuts: Record<string, string>;
  legalConsent: LegalConsent;
  setupCompleted: boolean;
}

// 默认 LLM 配置
export const defaultLLMConfig: LLMConfig = {
  provider: 'openai',
  model: 'gpt-4o-mini',
  apiKey: '',
  temperature: 0.7,
  maxTokens: 4096,
};

// 默认 TTS 配置
export const defaultTTSConfig: TTSConfig = {
  provider: 'minimax',
  apiKey: '',
  minimaxOptions: {
    model: 'speech-2.6-hd',
  },
};

// 默认导出配置
export const defaultExportConfig: ExportConfig = {
  resolution: '1080p',
  quality: 'high',
  format: 'mp4',
  originalAudio: 'reduce',
  originalVolumePercent: 30,
  burnSubtitle: false,
};

// 默认分析配置
export const defaultAnalysisConfig: AnalysisConfig = {
  minSceneDurationSec: 20,
  maxSceneDurationSec: 180,
  gapThresholdSec: 4,
  mergeGapThresholdSec: 2,
  readingSpeedWpm: 220,
};

// 默认应用设置
export const defaultAppSettings: AppSettings = {
  llm: defaultLLMConfig,
  tts: defaultTTSConfig,
  ffmpegPath: 'auto',
  defaultExport: defaultExportConfig,
  ui: {
    theme: 'system',
    language: 'zh-CN',
    autoSave: true,
    autoSaveInterval: 60,
  },
  analysis: defaultAnalysisConfig,
  cache: {
    maxSizeMB: 5000,
    cleanupOnExit: false,
  },
  shortcuts: {},
  legalConsent: {
    accepted: false,
    version: '1.0.0',
  },
  setupCompleted: false,
};
