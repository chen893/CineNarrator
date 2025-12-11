import { useMemo } from 'react';
import { useProjectStore } from '@/stores/projectStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useUIStore } from '@/stores/uiStore';
import { segmentScenes } from '@/lib/segmentation';
import { formatTime } from '@/lib/utils';
import { saveProject } from '@/services/tauri/project';

export default function AnalyzePage() {
  const { currentProject, setScenes, updateScene, removeScene, mergeScenes } =
    useProjectStore();
  const { analysis } = useSettingsStore();
  const { addNotification } = useUIStore();

  const subtitles = currentProject?.subtitle?.entries ?? [];
  const totalDuration = currentProject?.video?.duration ?? 0;

  const autoScenes = useMemo(
    () => segmentScenes(subtitles, analysis, totalDuration),
    [subtitles, analysis, totalDuration]
  );

  if (!currentProject) return null;

  const handleAutoSplit = async () => {
    setScenes(autoScenes);
    await saveProject({ ...currentProject, scenes: autoScenes });
    addNotification({ type: 'success', title: '场景分割完成' });
  };

  return (
    <div className="p-4 h-full overflow-auto space-y-4">
      <div className="flex items-center gap-2">
        <button
          onClick={handleAutoSplit}
          disabled={subtitles.length === 0}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          自动分割场景
        </button>
        <span className="text-sm text-muted-foreground">
          共 {currentProject.scenes.length} 个场景
        </span>
      </div>

      <div className="space-y-3">
        {currentProject.scenes.map((scene, idx) => (
          <div key={scene.id} className="border rounded-md p-3 bg-card">
            <div className="flex items-center justify-between">
              <div className="font-medium">
                场景 {idx + 1}{' '}
                <span className="text-xs text-muted-foreground">
                  {formatTime(scene.startTime)} - {formatTime(scene.endTime)} (
                  {(scene.endTime - scene.startTime).toFixed(1)}s)
                </span>
              </div>
              <div className="flex gap-2">
                {idx > 0 && (
                  <button
                    onClick={() =>
                      mergeScenes([currentProject.scenes[idx - 1].id, scene.id])
                    }
                    className="text-xs rounded-md border px-2 py-1 hover:bg-accent"
                  >
                    与上一场景合并
                  </button>
                )}
                <button
                  onClick={() => removeScene(scene.id)}
                  className="text-xs rounded-md border px-2 py-1 hover:bg-accent text-destructive"
                >
                  删除
                </button>
              </div>
            </div>

            <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
              <label className="flex items-center gap-2">
                开始(s)
                <input
                  type="number"
                  step={0.1}
                  value={scene.startTime}
                  onChange={(e) =>
                    updateScene(scene.id, { startTime: Number(e.target.value) })
                  }
                  className="w-24 rounded-md border bg-background px-2 py-1 text-sm"
                />
              </label>
              <label className="flex items-center gap-2">
                结束(s)
                <input
                  type="number"
                  step={0.1}
                  value={scene.endTime}
                  onChange={(e) =>
                    updateScene(scene.id, { endTime: Number(e.target.value) })
                  }
                  className="w-24 rounded-md border bg-background px-2 py-1 text-sm"
                />
              </label>
            </div>

            <div className="mt-2 text-xs text-muted-foreground">
              字幕 {scene.subtitleIds.length} 条
            </div>
          </div>
        ))}

        {currentProject.scenes.length === 0 && (
          <div className="text-sm text-muted-foreground">
            还没有场景，点击“自动分割场景”开始分析。
          </div>
        )}
      </div>
    </div>
  );
}

