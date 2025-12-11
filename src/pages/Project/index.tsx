import { useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useProjectStore } from '@/stores/projectStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useUIStore } from '@/stores/uiStore';
import { loadProject, saveProject } from '@/services/tauri/project';
import WorkflowNav from './WorkflowNav';
import ImportPage from './Import';
import AnalyzePage from './Analyze';
import ScriptPage from './Script';
import VoicePage from './Voice';
import ExportPage from './Export';

export default function Project() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { currentProject, setCurrentProject, isLoading, setLoading, hasUnsavedChanges } =
    useProjectStore();
  const { ui } = useSettingsStore();
  const { addNotification } = useUIStore();

  useEffect(() => {
    if (!id) return;
    (async () => {
      setLoading(true);
      try {
        const project = await loadProject(id);
        setCurrentProject(project);
      } catch (error) {
        addNotification({
          type: 'error',
          title: '加载项目失败',
          message: String(error),
        });
        navigate('/');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, addNotification, navigate, setCurrentProject, setLoading]);

  useEffect(() => {
    if (!ui.autoSave || !currentProject) return;
    const intervalMs = Math.max(10, ui.autoSaveInterval) * 1000;
    const timer = setInterval(async () => {
      if (hasUnsavedChanges && currentProject) {
        try {
          await saveProject(currentProject);
          useProjectStore.getState().markSaved();
        } catch {
          // ignore autosave errors
        }
      }
    }, intervalMs);
    return () => clearInterval(timer);
  }, [ui.autoSave, ui.autoSaveInterval, currentProject, hasUnsavedChanges]);

  if (isLoading || !currentProject) {
    return (
      <div className="p-6 text-sm text-muted-foreground">
        正在加载项目...
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center justify-between border-b px-6 py-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/')}
            className="rounded-md border px-3 py-1.5 text-sm hover:bg-accent"
          >
            返回
          </button>
          <h1 className="text-lg font-semibold truncate">
            {currentProject.name}
          </h1>
        </div>
        <button
          onClick={() => navigate('/settings')}
          className="rounded-md border px-3 py-1.5 text-sm hover:bg-accent"
        >
          设置
        </button>
      </header>

      <WorkflowNav projectId={currentProject.id} />

      <div className="flex-1 overflow-hidden">
        <Routes>
          <Route path="import" element={<ImportPage />} />
          <Route path="analyze" element={<AnalyzePage />} />
          <Route path="script" element={<ScriptPage />} />
          <Route path="voice" element={<VoicePage />} />
          <Route path="export" element={<ExportPage />} />
          <Route path="*" element={<Navigate to="import" replace />} />
        </Routes>
      </div>
    </div>
  );
}

