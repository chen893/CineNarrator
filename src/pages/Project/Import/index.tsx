import { useRef, useState } from 'react';
import { useProjectStore } from '@/stores/projectStore';
import { useUIStore } from '@/stores/uiStore';
import VideoPlayer from '@/components/VideoPlayer';
import SubtitleList from '@/components/SubtitleList';
import { selectSubtitleFile, selectVideoFile } from '@/services/tauri/fileOps';
import { probeVideo } from '@/services/tauri/ffmpeg';
import { loadSubtitleFile } from '@/services/subtitle/srt';
import { saveProject } from '@/services/tauri/project';

export default function ImportPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { currentProject, setVideo, setSubtitle, updateProject } = useProjectStore();
  const { addNotification } = useUIStore();
  const [loading, setLoading] = useState(false);

  if (!currentProject) return null;

  const handleSelectVideo = async () => {
    const path = await selectVideoFile();
    if (!path) return;
    setLoading(true);
    try {
      const asset = await probeVideo(path);
      setVideo(asset);
      updateProject({});
      await saveProject({ ...currentProject, video: asset });
    } catch (error) {
      addNotification({
        type: 'error',
        title: '导入视频失败',
        message: String(error),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSubtitle = async () => {
    const path = await selectSubtitleFile();
    if (!path) return;
    setLoading(true);
    try {
      const asset = await loadSubtitleFile(path);
      setSubtitle(asset);
      updateProject({});
      await saveProject({ ...currentProject, subtitle: asset });
    } catch (error) {
      addNotification({
        type: 'error',
        title: '导入字幕失败',
        message: String(error),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-full overflow-hidden">
      <div className="flex-1 flex flex-col p-4 gap-4 overflow-auto">
        <div className="flex gap-2">
          <button
            onClick={handleSelectVideo}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            选择视频
          </button>
          <button
            onClick={handleSelectSubtitle}
            className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-accent"
          >
            选择字幕
          </button>
          {loading && (
            <span className="text-sm text-muted-foreground">处理中...</span>
          )}
        </div>

        {currentProject.video ? (
          <VideoPlayer
            ref={videoRef}
            path={currentProject.video.path}
            onDuration={(d) => {
              if (!currentProject.video) return;
              if (Math.abs(currentProject.video.duration - d) > 0.5) {
                setVideo({ ...currentProject.video, duration: d });
              }
            }}
          />
        ) : (
          <div className="border rounded-md p-6 text-sm text-muted-foreground">
            还未导入视频
          </div>
        )}
      </div>

      <div className="w-96 p-4 border-l overflow-hidden">
        {currentProject.subtitle ? (
          <SubtitleList
            entries={currentProject.subtitle.entries}
            onSeek={(t) => {
              if (videoRef.current) {
                videoRef.current.currentTime = t;
                videoRef.current.play();
              }
            }}
          />
        ) : (
          <div className="border rounded-md p-4 text-sm text-muted-foreground">
            还未导入字幕
          </div>
        )}
      </div>
    </div>
  );
}

