import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjectStore } from '@/stores/projectStore';
import { useUIStore } from '@/stores/uiStore';
import { Plus, Trash2, Film } from 'lucide-react';
import { createProject, deleteProject, listProjects } from '@/services/tauri/project';

export default function Home() {
  const navigate = useNavigate();
  const { projectList, setProjectList } = useProjectStore();
  const { addNotification } = useUIStore();
  const [isCreating, setIsCreating] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const projects = await listProjects();
        setProjectList(projects);
      } catch (error) {
        addNotification({
          type: 'error',
          title: '加载项目失败',
          message: String(error),
        });
      }
    })();
  }, [addNotification, setProjectList]);

  const handleCreateProject = async () => {
    if (!newProjectName.trim()) {
      addNotification({
        type: 'error',
        title: '请输入项目名称',
      });
      return;
    }

    try {
      const project = await createProject(newProjectName.trim());
      setProjectList([{ id: project.id, name: project.name, updatedAt: project.updatedAt }, ...projectList]);
      addNotification({
        type: 'success',
        title: '项目创建成功',
      });
      setIsCreating(false);
      setNewProjectName('');
      navigate(`/project/${project.id}/import`);
    } catch (error) {
      addNotification({
        type: 'error',
        title: '创建项目失败',
        message: String(error),
      });
    }
  };

  const handleOpenProject = (projectId: string) => {
    navigate(`/project/${projectId}/import`);
  };

  const handleDeleteProject = async (projectId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('确定要删除这个项目吗？此操作不可恢复。')) return;

    try {
      await deleteProject(projectId);
      setProjectList(projectList.filter((p) => p.id !== projectId));
      addNotification({
        type: 'success',
        title: '项目已删除',
      });
    } catch (error) {
      addNotification({
        type: 'error',
        title: '删除项目失败',
        message: String(error),
      });
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* 头部 */}
      <header className="flex items-center justify-between border-b px-6 py-4">
        <div>
          <h1 className="text-2xl font-bold">我的项目</h1>
          <p className="text-sm text-muted-foreground mt-1">
            管理你的电影解说项目
          </p>
        </div>
        <button
          onClick={() => setIsCreating(true)}
          className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          新建项目
        </button>
      </header>

      {/* 项目列表 */}
      <div className="flex-1 overflow-auto p-6">
        {projectList.length === 0 && !isCreating ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <Film className="h-16 w-16 text-muted-foreground/50 mb-4" />
            <h2 className="text-xl font-semibold mb-2">还没有项目</h2>
            <p className="text-muted-foreground mb-6">
              创建你的第一个电影解说项目
            </p>
            <button
              onClick={() => setIsCreating(true)}
              className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="h-4 w-4" />
              新建项目
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {/* 创建新项目卡片 */}
            {isCreating && (
              <div className="rounded-lg border bg-card p-4">
                <input
                  type="text"
                  placeholder="输入项目名称..."
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateProject();
                    if (e.key === 'Escape') {
                      setIsCreating(false);
                      setNewProjectName('');
                    }
                  }}
                  autoFocus
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={handleCreateProject}
                    className="flex-1 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                  >
                    创建
                  </button>
                  <button
                    onClick={() => {
                      setIsCreating(false);
                      setNewProjectName('');
                    }}
                    className="flex-1 rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-accent"
                  >
                    取消
                  </button>
                </div>
              </div>
            )}

            {/* 项目卡片 */}
            {projectList.map((project) => (
              <div
                key={project.id}
                onClick={() => handleOpenProject(project.id)}
                className="group cursor-pointer rounded-lg border bg-card p-4 transition-colors hover:border-primary"
              >
                {/* 缩略图 */}
                <div className="aspect-video rounded-md bg-muted mb-3 flex items-center justify-center">
                  {project.thumbnail ? (
                    <img
                      src={project.thumbnail}
                      alt={project.name}
                      className="w-full h-full object-cover rounded-md"
                    />
                  ) : (
                    <Film className="h-8 w-8 text-muted-foreground/50" />
                  )}
                </div>

                {/* 信息 */}
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium truncate">{project.name}</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(project.updatedAt).toLocaleDateString('zh-CN')}
                    </p>
                    {project.videoFilename && (
                      <p className="text-xs text-muted-foreground truncate">
                        {project.videoFilename}
                      </p>
                    )}
                  </div>

                  {/* 操作按钮 */}
                  <button
                    onClick={(e) => handleDeleteProject(project.id, e)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* 进度条 */}
                {project.progress !== undefined && project.progress > 0 && (
                  <div className="mt-3">
                    <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${project.progress}%` }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {project.progress}% 完成
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
