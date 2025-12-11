import type { SubtitleEntry } from '@/types/project';
import { useUIStore } from '@/stores/uiStore';
import { cn, formatTime } from '@/lib/utils';

export default function SubtitleList(props: {
  entries: SubtitleEntry[];
  onSeek?: (time: number) => void;
}) {
  const { currentPlayTime } = useUIStore();
  const { entries, onSeek } = props;

  return (
    <div className="h-full overflow-auto border rounded-md bg-card">
      {entries.map((entry) => {
        const active =
          currentPlayTime >= entry.startTime &&
          currentPlayTime <= entry.endTime;
        return (
          <button
            key={entry.id}
            onClick={() => onSeek?.(entry.startTime)}
            className={cn(
              'w-full text-left px-3 py-2 border-b last:border-b-0 hover:bg-accent',
              active && 'bg-primary/10'
            )}
          >
            <div className="text-xs text-muted-foreground mb-1">
              {formatTime(entry.startTime)} - {formatTime(entry.endTime)}
            </div>
            <div className="text-sm whitespace-pre-wrap">{entry.text}</div>
          </button>
        );
      })}
      {entries.length === 0 && (
        <div className="p-4 text-sm text-muted-foreground">
          未加载字幕
        </div>
      )}
    </div>
  );
}

