import type { Project, ProjectSummary } from '@/types/project';
import { invokeTauri } from './invoke';

export async function createProject(name: string): Promise<Project> {
  return invokeTauri('create_project', { name });
}

export async function saveProject(project: Project): Promise<void> {
  return invokeTauri('save_project', { project });
}

export async function loadProject(id: string): Promise<Project> {
  return invokeTauri('load_project', { id });
}

export async function listProjects(): Promise<ProjectSummary[]> {
  return invokeTauri('list_projects');
}

export async function deleteProject(id: string): Promise<void> {
  return invokeTauri('delete_project', { id });
}
