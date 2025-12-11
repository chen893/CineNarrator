import { useState } from 'react';
import { save } from '@tauri-apps/plugin-dialog';
import { useProjectStore } from '@/stores/projectStore';
import { useUIStore } from '@/stores/uiStore';
import { concatAudioSegments, mergeAudioVideo } from '@/services/tauri/ffmpeg';
import { ensureDir } from '@/services/tauri/fileOps';

export default function ExportPage() {
  const { currentProject, updateProject } = useProjectStore();
  const { addNotification, setGlobalLoading } = useUIStore();
  const [exporting, setExporting] = useState(false);

  if (!currentProject) return null;

  const handleChooseOutput = async () => {
    const path = await save({
      title: '选择导出文件',
      defaultPath: `${currentProject.workDir}\\output\\output.mp4`,
      filters: [{ name: 'Video', extensions: ['mp4'] }],
    });
    if (path) {
      updateProject({
        exportConfig: { ...currentProject.exportConfig, outputPath: path },
      });
    }
  };

  const handleExport = async () => {
    const video = currentProject.video;
    const segments = currentProject.script?.segments ?? [];
    if (!video) {
      addNotification({ type: 'error', title: '未导入视频' });
      return;
    }
    if (segments.length === 0 || segments.some((s) => !s.audioPath)) {
      addNotification({ type: 'error', title: '请先完成语音合成' });
      return;
    }

    const outputPath =
      currentProject.exportConfig.outputPath ||
      `${currentProject.workDir}\\output\\output.mp4`;
    const narrationPath = `${currentProject.workDir}\\temp\\narration.mp3`;

    setExporting(true);
    setGlobalLoading(true, '正在导出视频...');
    try {
      await ensureDir(`${currentProject.workDir}\\temp`);
      await concatAudioSegments({
        audioPaths: segments.map((s) => s.audioPath!),
        outputPath: narrationPath,
      });

      const originalMode =
        currentProject.exportConfig.originalAudio === 'mute'
          ? 'mute'
          : currentProject.exportConfig.originalAudio === 'reduce'
            ? 'reduce'
            : 'keep';

      await mergeAudioVideo({
        videoPath: video.path,
        audioPath: narrationPath,
        outputPath,
        originalAudioMode: originalMode,
        originalVolume: currentProject.exportConfig.originalVolumePercent / 100,
      });

      addNotification({ type: 'success', title: '导出完成', message: outputPath });
    } catch (error) {
      addNotification({
        type: 'error',
        title: '导出失败',
        message: String(error),
      });
    } finally {
      setExporting(false);
      setGlobalLoading(false);
    }
  };

  return (
    <div className="p-4 h-full overflow-auto space-y-4">
      <div className="border rounded-md p-4 bg-card space-y-3">
        <h2 className="font-semibold">导出设置</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="text-sm">
            原声处理
            <select
              value={currentProject.exportConfig.originalAudio}
              onChange={(e) =>
                updateProject({
                  exportConfig: {
                    ...currentProject.exportConfig,
                    originalAudio: e.target.value as any,
                  },
                })
              }
              className="ml-2 rounded-md border bg-background px-2 py-1 text-sm"
            >
              <option value="mute">静音</option>
              <option value="reduce">降低</option>
              <option value="keep_bgm">保留</option>
            </select>
          </label>

          <label className="text-sm">
            原声音量 (%)
            <input
              type="number"
              min={0}
              max={100}
              value={currentProject.exportConfig.originalVolumePercent}
              onChange={(e) =>
                updateProject({
                  exportConfig: {
                    ...currentProject.exportConfig,
                    originalVolumePercent: Number(e.target.value),
                  },
                })
              }
              className="ml-2 w-20 rounded-md border bg-background px-2 py-1 text-sm"
            />
          </label>
        </div>

        <div className="flex items-center gap-2">
          <input
            value={currentProject.exportConfig.outputPath || ''}
            onChange={(e) =>
              updateProject({
                exportConfig: {
                  ...currentProject.exportConfig,
                  outputPath: e.target.value,
                },
              })
            }
            placeholder="输出路径"
            className="flex-1 rounded-md border bg-background px-3 py-2 text-sm"
          />
          <button
            onClick={handleChooseOutput}
            className="rounded-md border px-3 py-2 text-sm hover:bg-accent"
          >
            选择
          </button>
        </div>
      </div>

      <div className="border rounded-md p-4 bg-card space-y-3">
        <h2 className="font-semibold">开始导出</h2>
        <button
          onClick={handleExport}
          disabled={exporting}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          导出视频
        </button>
      </div>
    </div>
  );
}

