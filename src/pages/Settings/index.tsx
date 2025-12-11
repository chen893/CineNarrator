import { useEffect, useMemo, useState } from 'react';
import { useSettingsStore } from '@/stores/settingsStore';
import { useUIStore } from '@/stores/uiStore';
import { detectFFmpeg } from '@/services/tauri/ffmpeg';
import { saveSettings as saveSettingsNative } from '@/services/tauri/settings';
import { getApiKey, storeApiKey } from '@/services/tauri/secureStore';
import { testConnection } from '@/services/llm/factory';

export default function Settings() {
  const settings = useSettingsStore();
  const {
    setLLMConfig,
    setTTSConfig,
    setFFmpegPath,
    setTheme,
    setLanguage,
    setAutoSave,
  } = useSettingsStore();
  const { addNotification } = useUIStore();

  const [llmKey, setLlmKey] = useState('');
  const [ttsKey, setTtsKey] = useState('');
  const [ffmpegDetected, setFfmpegDetected] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const key = await getApiKey(`llm:${settings.llm.provider}`);
      if (key) setLlmKey(key);
      const tkey = await getApiKey(`tts:${settings.tts.provider}`);
      if (tkey) setTtsKey(tkey);
      try {
        const res = await detectFFmpeg();
        if (res.available && res.path) setFfmpegDetected(res.path);
      } catch {
        setFfmpegDetected(null);
      }
    })();
  }, [settings.llm.provider, settings.tts.provider]);

  const llmConfigForTest = useMemo(
    () => ({
      ...settings.llm,
      apiKey: llmKey,
    }),
    [settings.llm, llmKey]
  );

  const handleSave = async () => {
    setSaving(true);
    try {
      if (llmKey) await storeApiKey(`llm:${settings.llm.provider}`, llmKey);
      if (ttsKey) await storeApiKey(`tts:${settings.tts.provider}`, ttsKey);

      setLLMConfig({ apiKey: '' });
      setTTSConfig({ apiKey: '' });

      await saveSettingsNative({
        llm: { ...settings.llm, apiKey: '' },
        tts: { ...settings.tts, apiKey: '' },
        ffmpegPath: settings.ffmpegPath,
        defaultExport: settings.defaultExport,
        ui: settings.ui,
        analysis: settings.analysis,
        cache: settings.cache,
        shortcuts: settings.shortcuts,
        legalConsent: settings.legalConsent,
        setupCompleted: settings.setupCompleted,
      });

      addNotification({ type: 'success', title: '设置已保存' });
    } catch (error) {
      addNotification({
        type: 'error',
        title: '保存失败',
        message: String(error),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTestLLM = async () => {
    const res = await testConnection(llmConfigForTest);
    if (res.success) {
      addNotification({
        type: 'success',
        title: 'LLM 连接成功',
        message: res.latency ? `延迟 ${res.latency}ms` : undefined,
      });
    } else {
      addNotification({
        type: 'error',
        title: 'LLM 连接失败',
        message: res.error,
      });
    }
  };

  return (
    <div className="flex flex-col h-full">
      <header className="border-b px-6 py-4">
        <h1 className="text-2xl font-bold">设置</h1>
        <p className="text-sm text-muted-foreground mt-1">
          配置 LLM / TTS / FFmpeg 与偏好
        </p>
      </header>

      <div className="flex-1 overflow-auto p-6 space-y-8">
        <section className="bg-card border rounded-lg p-5 space-y-4">
          <h2 className="font-semibold text-lg">LLM 配置</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">提供商</label>
              <select
                value={settings.llm.provider}
                onChange={(e) =>
                  setLLMConfig({ provider: e.target.value as any })
                }
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              >
                <option value="openai">OpenAI</option>
                <option value="anthropic">Anthropic</option>
                <option value="deepseek">Deepseek</option>
                <option value="qwen">Qwen</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">模型</label>
              <input
                value={settings.llm.model}
                onChange={(e) => setLLMConfig({ model: e.target.value })}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">API Key</label>
              <input
                type="password"
                value={llmKey}
                onChange={(e) => setLlmKey(e.target.value)}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Base URL (可选)</label>
              <input
                value={settings.llm.baseUrl || ''}
                onChange={(e) => setLLMConfig({ baseUrl: e.target.value || undefined })}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Temperature</label>
              <input
                type="number"
                min={0}
                max={2}
                step={0.1}
                value={settings.llm.temperature}
                onChange={(e) => setLLMConfig({ temperature: Number(e.target.value) })}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Max Tokens</label>
              <input
                type="number"
                min={256}
                step={128}
                value={settings.llm.maxTokens}
                onChange={(e) => setLLMConfig({ maxTokens: Number(e.target.value) })}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleTestLLM}
              disabled={!llmKey}
              className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-accent disabled:opacity-50"
            >
              测试连接
            </button>
          </div>
        </section>

        <section className="bg-card border rounded-lg p-5 space-y-4">
          <h2 className="font-semibold text-lg">TTS 配置</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">提供商</label>
              <select
                value={settings.tts.provider}
                onChange={(e) =>
                  setTTSConfig({ provider: e.target.value as any })
                }
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              >
                <option value="minimax">MiniMax</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">API Key</label>
              <input
                type="password"
                value={ttsKey}
                onChange={(e) => setTtsKey(e.target.value)}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>
        </section>

        <section className="bg-card border rounded-lg p-5 space-y-4">
          <h2 className="font-semibold text-lg">FFmpeg</h2>
          {ffmpegDetected && (
            <p className="text-sm text-muted-foreground">
              已检测到: {ffmpegDetected}
            </p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">路径</label>
              <input
                value={settings.ffmpegPath}
                onChange={(e) => setFFmpegPath(e.target.value)}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
              <p className="text-xs text-muted-foreground mt-1">
                输入 "auto" 使用自动检测
              </p>
            </div>
          </div>
        </section>

        <section className="bg-card border rounded-lg p-5 space-y-4">
          <h2 className="font-semibold text-lg">偏好</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">主题</label>
              <select
                value={settings.ui.theme}
                onChange={(e) => setTheme(e.target.value as any)}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              >
                <option value="system">跟随系统</option>
                <option value="light">浅色</option>
                <option value="dark">深色</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">语言</label>
              <select
                value={settings.ui.language}
                onChange={(e) => setLanguage(e.target.value as any)}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              >
                <option value="zh-CN">中文</option>
                <option value="en-US">English</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">自动保存</label>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={settings.ui.autoSave}
                  onChange={(e) => setAutoSave(e.target.checked)}
                />
                <input
                  type="number"
                  min={10}
                  step={10}
                  value={settings.ui.autoSaveInterval}
                  onChange={(e) =>
                    setAutoSave(settings.ui.autoSave, Number(e.target.value))
                  }
                  className="w-24 rounded-md border bg-background px-3 py-2 text-sm"
                />
                <span className="text-sm text-muted-foreground">秒</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      <footer className="border-t px-6 py-4 flex justify-end gap-3">
        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded-md bg-primary px-5 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          保存
        </button>
      </footer>
    </div>
  );
}
