import { forwardRef } from 'react';
import { convertFileSrc } from '@tauri-apps/api/core';
import { useUIStore } from '@/stores/uiStore';

interface VideoPlayerProps {
  path: string;
  onDuration?: (duration: number) => void;
}

const VideoPlayer = forwardRef<HTMLVideoElement, VideoPlayerProps>(
  ({ path, onDuration }, ref) => {
    const { setPlayTime, setPlaying } = useUIStore();
    const src = convertFileSrc(path);

    return (
      <video
        ref={ref}
        src={src}
        controls
        className="w-full h-auto rounded-md bg-black"
        onTimeUpdate={(e) => setPlayTime((e.target as HTMLVideoElement).currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onLoadedMetadata={(e) =>
          onDuration?.((e.target as HTMLVideoElement).duration)
        }
      />
    );
  }
);

VideoPlayer.displayName = 'VideoPlayer';

export default VideoPlayer;

