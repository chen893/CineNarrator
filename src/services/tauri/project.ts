import { invoke } from '@tauri-apps/api/core';
import type { Project, ProjectSummary } from '@/types/project';

export async function createProject(name: string): Promise<Project> {
  return invoke('create_project', { name });
}

export async function saveProject(project: Project): Promise<void> {
  return invoke('save_project', { project });
}

export async function loadProject(id: string): Promise<Project> {
  return invoke('load_project', { id });
}

export async function listProjects(): Promise<ProjectSummary[]> {
  return invoke('list_projects');
}

export async function deleteProject(id: string): Promise<void> {
  return invoke('delete_project', { id });
}

