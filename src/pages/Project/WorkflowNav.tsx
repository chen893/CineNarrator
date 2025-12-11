import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useProjectStore } from '@/stores/projectStore';

const steps = [
  { id: 'import', label: '1. 导入' },
  { id: 'analyze', label: '2. 分析' },
  { id: 'script', label: '3. 脚本' },
  { id: 'voice', label: '4. 声音' },
  { id: 'export', label: '5. 导出' },
] as const;

export default function WorkflowNav({ projectId }: { projectId: string }) {
  const location = useLocation();
  const { currentProject } = useProjectStore();

  const completed = {
    import: !!currentProject?.video && !!currentProject?.subtitle,
    analyze: (currentProject?.scenes.length ?? 0) > 0,
    script: (currentProject?.script?.segments.length ?? 0) > 0,
    voice: (currentProject?.script?.segments.some((s) => s.audioPath) ?? false),
    export: false,
  };

  return (
    <nav className="border-b bg-card px-6 py-3">
      <div className="flex gap-2 overflow-x-auto">
        {steps.map((step) => {
          const isActive = location.pathname.includes(`/project/${projectId}/${step.id}`);
          const isCompleted = completed[step.id];
          return (
            <Link
              key={step.id}
              to={`/project/${projectId}/${step.id}`}
              className={cn(
                'flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium border',
                isActive
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'hover:bg-accent'
              )}
            >
              <span>{step.label}</span>
              {isCompleted && <span className="text-xs">✓</span>}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

