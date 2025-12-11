import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  AppSettings,
  LLMConfig,
  TTSConfig,
  ExportConfig,
  AnalysisConfig,
} from '@/types/settings';
import {
  defaultAppSettings,
  defaultLLMConfig,
  defaultTTSConfig,
  defaultExportConfig,
  defaultAnalysisConfig,
} from '@/types/settings';

interface SettingsState extends AppSettings {
  // Actions
  setLLMConfig: (config: Partial<LLMConfig>) => void;
  setTTSConfig: (config: Partial<TTSConfig>) => void;
  setFFmpegPath: (path: string) => void;
  setDefaultExportConfig: (config: Partial<ExportConfig>) => void;
  setAnalysisConfig: (config: Partial<AnalysisConfig>) => void;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  setLanguage: (language: 'zh-CN' | 'en-US') => void;
  setAutoSave: (enabled: boolean, interval?: number) => void;
  acceptLegalConsent: () => void;
  completeSetup: () => void;
  resetSettings: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaultAppSettings,

      setLLMConfig: (config) =>
        set((state) => ({
          llm: { ...state.llm, ...config },
        })),

      setTTSConfig: (config) =>
        set((state) => ({
          tts: { ...state.tts, ...config },
        })),

      setFFmpegPath: (path) =>
        set({ ffmpegPath: path }),

      setDefaultExportConfig: (config) =>
        set((state) => ({
          defaultExport: { ...state.defaultExport, ...config },
        })),

      setAnalysisConfig: (config) =>
        set((state) => ({
          analysis: { ...state.analysis, ...config },
        })),

      setTheme: (theme) =>
        set((state) => ({
          ui: { ...state.ui, theme },
        })),

      setLanguage: (language) =>
        set((state) => ({
          ui: { ...state.ui, language },
        })),

      setAutoSave: (enabled, interval) =>
        set((state) => ({
          ui: {
            ...state.ui,
            autoSave: enabled,
            autoSaveInterval: interval ?? state.ui.autoSaveInterval,
          },
        })),

      acceptLegalConsent: () =>
        set({
          legalConsent: {
            accepted: true,
            acceptedAt: new Date().toISOString(),
            version: '1.0.0',
          },
        }),

      completeSetup: () =>
        set({ setupCompleted: true }),

      resetSettings: () =>
        set({
          llm: defaultLLMConfig,
          tts: defaultTTSConfig,
          ffmpegPath: 'auto',
          defaultExport: defaultExportConfig,
          analysis: defaultAnalysisConfig,
        }),
    }),
    {
      name: 'cine-narrator-settings',
      // 不持久化敏感数据（API Keys 走 Tauri Secure Store）
      partialize: (state) => ({
        ...state,
        llm: { ...state.llm, apiKey: '' },
        tts: { ...state.tts, apiKey: '' },
      }),
    }
  )
);
