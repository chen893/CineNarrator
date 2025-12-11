import type { TTSConfig } from '@/types/settings';
import { MiniMaxTTS } from './providers/minimax';

export interface TTSProvider {
  name: string;
  supportsCloning: boolean;
  synthesize(params: {
    text: string;
    voiceId: string;
    speed?: number;
    pitch?: number;
    onChunk?: (chunk: ArrayBuffer) => void;
  }): Promise<ArrayBuffer>;
  cloneVoice?(params: {
    audioBuffer: ArrayBuffer;
    referenceText: string;
    voiceId: string;
  }): Promise<{ voiceId: string }>;
  getPresetVoices(): Promise<{ id: string; name: string; preview?: string }[]>;
}

export function createTTSProvider(config: TTSConfig): TTSProvider {
  switch (config.provider) {
    case 'minimax':
      return new MiniMaxTTS(config.apiKey, config.minimaxOptions);
    default:
      throw new Error(`Unsupported TTS provider: ${config.provider}`);
  }
}

