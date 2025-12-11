import { useUIStore } from '@/stores/uiStore';
import { cn } from '@/lib/utils';

export default function Notifications() {
  const { notifications, removeNotification, isGlobalLoading, globalLoadingMessage } =
    useUIStore();

  return (
    <>
      {isGlobalLoading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="rounded-lg bg-card border px-6 py-4 text-sm">
            <div className="font-medium mb-1">处理中...</div>
            <div className="text-muted-foreground">
              {globalLoadingMessage || '请稍候'}
            </div>
          </div>
        </div>
      )}

      <div className="fixed right-4 top-4 z-40 space-y-2 w-80">
        {notifications.map((n) => (
          <div
            key={n.id}
            className={cn(
              'rounded-md border bg-card p-3 shadow-sm',
              n.type === 'success' && 'border-green-500/40',
              n.type === 'error' && 'border-destructive/60',
              n.type === 'warning' && 'border-amber-500/50',
              n.type === 'info' && 'border-blue-500/40'
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <div className="text-sm font-medium">{n.title}</div>
                {n.message && (
                  <div className="text-xs text-muted-foreground mt-1 whitespace-pre-wrap">
                    {n.message}
                  </div>
                )}
              </div>
              <button
                onClick={() => removeNotification(n.id)}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                关闭
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

