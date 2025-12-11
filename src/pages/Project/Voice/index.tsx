import { useEffect, useMemo, useState } from 'react';
import { useProjectStore } from '@/stores/projectStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useUIStore } from '@/stores/uiStore';
import { createTTSProvider } from '@/services/tts';
import { getApiKey } from '@/services/tauri/secureStore';
import { ensureDir, writeFile } from '@/services/tauri/fileOps';
import { saveProject } from '@/services/tauri/project';

export default function VoicePage() {
  const { currentProject, setVoiceConfig, updateSegment, setSynthesisState } =
    useProjectStore();
  const settings = useSettingsStore();
  const { addNotification } = useUIStore();
  const [ttsKey, setTtsKey] = useState<string | null>(null);
  const [presetVoices, setPresetVoices] = useState<
    { id: string; name: string }[]
  >([]);
  const [selectedVoice, setSelectedVoice] = useState<string>('');
  const [synthesizing, setSynthesizing] = useState(false);

  useEffect(() => {
    (async () => {
      const key = await getApiKey(`tts:${settings.tts.provider}`);
      setTtsKey(key);
      if (key) {
        try {
          const provider = createTTSProvider({ ...settings.tts, apiKey: key });
          const voices = await provider.getPresetVoices();
          setPresetVoices(voices);
          if (!selectedVoice && voices[0]) setSelectedVoice(voices[0].id);
        } catch {
          setPresetVoices([]);
        }
      }
    })();
  }, [settings.tts.provider]);

  const provider = useMemo(() => {
    if (!ttsKey) return null;
    try {
      return createTTSProvider({ ...settings.tts, apiKey: ttsKey });
    } catch {
      return null;
    }
  }, [settings.tts, ttsKey]);

  if (!currentProject) return null;

  const handleSaveVoice = () => {
    if (!selectedVoice) return;
    setVoiceConfig({
      type: 'preset',
      presetVoiceId: selectedVoice,
      defaultSpeed: 1,
      defaultPitch: 0,
      defaultVolume: 1,
    });
    addNotification({ type: 'success', title: '音色已选择' });
  };

  const handleSynthesizeAll = async () => {
    if (!provider) {
      addNotification({ type: 'error', title: '请先配置 TTS API Key' });
      return;
    }
    if (!currentProject.voiceConfig?.presetVoiceId) {
      addNotification({ type: 'error', title: '请先选择音色' });
      return;
    }
    const segments = currentProject.script?.segments ?? [];
    if (segments.length === 0) {
      addNotification({ type: 'error', title: '没有可合成的段落' });
      return;
    }

    setSynthesizing(true);
    setSynthesisState({ status: 'processing', progress: 0, completedSegmentIds: [] });

    const outputDir = `${currentProject.workDir}\\temp\\tts_output`;
    await ensureDir(outputDir);

    try {
      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];
        updateSegment(seg.id, { status: 'synthesizing' });
        const buffer = await provider.synthesize({
          text: seg.narrationText,
          voiceId: currentProject.voiceConfig.presetVoiceId,
          speed: seg.speed,
        });
        const outPath = `${outputDir}\\segment-${seg.index + 1}.mp3`;
        await writeFile(outPath, new Uint8Array(buffer));
        updateSegment(seg.id, {
          audioPath: outPath,
          status: 'synthesized',
          actualDuration: seg.estimatedDuration,
        });
        setSynthesisState({
          progress: Math.round(((i + 1) / segments.length) * 100),
          completedSegmentIds: segments.slice(0, i + 1).map((s) => s.id),
          currentSegmentId: seg.id,
        });
      }

      setSynthesisState({ status: 'completed' });
      await saveProject(useProjectStore.getState().currentProject!);
      addNotification({ type: 'success', title: '合成完成' });
    } catch (error) {
      setSynthesisState({ status: 'error', errorMessage: String(error) });
      addNotification({
        type: 'error',
        title: '合成失败',
        message: String(error),
      });
    } finally {
      setSynthesizing(false);
    }
  };

  return (
    <div className="p-4 h-full overflow-auto space-y-4">
      <div className="border rounded-md p-4 bg-card space-y-3">
        <h2 className="font-semibold">选择预设音色</h2>
        <select
          value={selectedVoice}
          onChange={(e) => setSelectedVoice(e.target.value)}
          className="rounded-md border bg-background px-3 py-2 text-sm w-full md:w-72"
        >
          {presetVoices.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <button
            onClick={handleSaveVoice}
            disabled={!selectedVoice}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            使用该音色
          </button>
        </div>
      </div>

      <div className="border rounded-md p-4 bg-card space-y-3">
        <h2 className="font-semibold">合成解说语音</h2>
        <button
          onClick={handleSynthesizeAll}
          disabled={synthesizing}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          合成全部段落
        </button>
        {synthesizing && (
          <div className="text-sm text-muted-foreground">合成中...</div>
        )}
      </div>
    </div>
  );
}

