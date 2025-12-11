import { useEffect, useState } from 'react';
import { useProjectStore } from '@/stores/projectStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useUIStore } from '@/stores/uiStore';
import { createChatModel } from '@/services/llm/factory';
import { generateSceneScript } from '@/services/llm/chains/scriptChain';
import { countWords, estimateDuration, generateId } from '@/lib/utils';
import type { NarrationStyle, ScriptSegment } from '@/types/project';
import { getApiKey } from '@/services/tauri/secureStore';
import { saveProject } from '@/services/tauri/project';

export default function ScriptPage() {
  const { currentProject, setScript, updateSegment } = useProjectStore();
  const settings = useSettingsStore();
  const { addNotification } = useUIStore();
  const [style, setStyle] = useState<NarrationStyle>(
    currentProject?.script?.style || 'first_person'
  );
  const [llmKey, setLlmKey] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [streamText, setStreamText] = useState('');

  useEffect(() => {
    (async () => {
      const key = await getApiKey(`llm:${settings.llm.provider}`);
      setLlmKey(key);
    })();
  }, [settings.llm.provider]);

  if (!currentProject) return null;
  const subtitles = currentProject.subtitle?.entries ?? [];

  const handleGenerateAll = async () => {
    if (!llmKey) {
      addNotification({ type: 'error', title: '请先配置 LLM API Key' });
      return;
    }
    if (currentProject.scenes.length === 0) {
      addNotification({ type: 'error', title: '请先完成场景分割' });
      return;
    }

    setGenerating(true);
    setStreamText('');
    try {
      const model = createChatModel({ ...settings.llm, apiKey: llmKey });
      const segments: ScriptSegment[] = [];

      for (const scene of currentProject.scenes) {
        let text = '';
        setStreamText('');
        text = await generateSceneScript({
          model,
          scene,
          subtitles,
          style,
          wordLimit: 200,
          onStream: (token) =>
            setStreamText((prev) => {
              const next = prev + token;
              text = next;
              return next;
            }),
        });

        const wordCount = countWords(text);
        const estimatedDuration = estimateDuration(
          wordCount,
          settings.analysis.readingSpeedWpm
        );

        segments.push({
          id: generateId(),
          index: segments.length,
          startTime: scene.startTime,
          endTime: scene.endTime,
          sceneId: scene.id,
          sourceSubtitleIds: scene.subtitleIds,
          originalContext: '',
          narrationText: text,
          wordCount,
          emotion: 'neutral',
          speed: 1,
          estimatedDuration,
          status: 'draft',
        });

        setScript({
          style,
          segments: [...segments],
          versions: [],
          currentVersionId: generateId(),
        });
      }

      await saveProject({
        ...currentProject,
        script: {
          style,
          segments,
          versions: [],
          currentVersionId: generateId(),
        },
      });
      addNotification({ type: 'success', title: '脚本生成完成' });
    } catch (error) {
      addNotification({
        type: 'error',
        title: '脚本生成失败',
        message: String(error),
      });
    } finally {
      setGenerating(false);
      setStreamText('');
    }
  };

  return (
    <div className="p-4 h-full overflow-auto space-y-4">
      <div className="flex items-center gap-3">
        <label className="text-sm font-medium">
          风格
          <select
            value={style}
            onChange={(e) => setStyle(e.target.value as NarrationStyle)}
            className="ml-2 rounded-md border bg-background px-2 py-1 text-sm"
          >
            <option value="first_person">第一人称</option>
            <option value="narrator">旁白叙述</option>
            <option value="commentary">吐槽幽默</option>
            <option value="documentary">纪录片</option>
          </select>
        </label>
        <button
          onClick={handleGenerateAll}
          disabled={generating}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          生成脚本
        </button>
        {generating && (
          <span className="text-sm text-muted-foreground">生成中...</span>
        )}
      </div>

      {streamText && (
        <div className="border rounded-md p-3 bg-card">
          <div className="text-xs text-muted-foreground mb-2">
            当前场景流式输出
          </div>
          <div className="text-sm whitespace-pre-wrap">{streamText}</div>
        </div>
      )}

      <div className="space-y-4">
        {currentProject.script?.segments.map((seg) => (
          <div key={seg.id} className="border rounded-md p-3 bg-card space-y-2">
            <div className="text-sm font-medium">
              段落 {seg.index + 1}{' '}
              <span className="text-xs text-muted-foreground">
                {seg.wordCount} 字 / 预估 {seg.estimatedDuration.toFixed(1)}s
              </span>
            </div>
            <textarea
              value={seg.narrationText}
              onChange={(e) => {
                const text = e.target.value;
                const wordCount = countWords(text);
                const estimatedDuration = estimateDuration(
                  wordCount,
                  settings.analysis.readingSpeedWpm
                );
                updateSegment(seg.id, {
                  narrationText: text,
                  wordCount,
                  estimatedDuration,
                  status: 'edited',
                });
              }}
              className="w-full min-h-24 rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>
        ))}

        {(currentProject.script?.segments.length ?? 0) === 0 && (
          <div className="text-sm text-muted-foreground">
            还没有脚本，点击“生成脚本”开始。
          </div>
        )}
      </div>
    </div>
  );
}

