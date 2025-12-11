import { create } from 'zustand';
import type { Project, ProjectSummary, Scene, ScriptSegment, VoiceConfig, SynthesisState } from '@/types/project';

interface ProjectState {
  // 当前项目
  currentProject: Project | null;
  // 项目列表
  projectList: ProjectSummary[];
  // 加载状态
  isLoading: boolean;
  // 是否有未保存更改
  hasUnsavedChanges: boolean;

  // 项目操作
  setCurrentProject: (project: Project | null) => void;
  updateProject: (updates: Partial<Project>) => void;
  setProjectList: (list: ProjectSummary[]) => void;

  // 视频/字幕
  setVideo: (video: Project['video']) => void;
  setSubtitle: (subtitle: Project['subtitle']) => void;

  // 场景
  setScenes: (scenes: Scene[]) => void;
  updateScene: (sceneId: string, updates: Partial<Scene>) => void;
  addScene: (scene: Scene) => void;
  removeScene: (sceneId: string) => void;
  mergeScenes: (sceneIds: string[]) => void;

  // 脚本
  setScript: (script: Project['script']) => void;
  updateSegment: (segmentId: string, updates: Partial<ScriptSegment>) => void;

  // 声音配置
  setVoiceConfig: (config: VoiceConfig | null) => void;

  // 合成状态
  setSynthesisState: (state: Partial<SynthesisState>) => void;

  // 状态管理
  setLoading: (loading: boolean) => void;
  markSaved: () => void;
  clearProject: () => void;
}

export const useProjectStore = create<ProjectState>((set) => ({
  currentProject: null,
  projectList: [],
  isLoading: false,
  hasUnsavedChanges: false,

  setCurrentProject: (project) =>
    set({ currentProject: project, hasUnsavedChanges: false }),

  updateProject: (updates) =>
    set((state) => ({
      currentProject: state.currentProject
        ? { ...state.currentProject, ...updates, updatedAt: new Date().toISOString() }
        : null,
      hasUnsavedChanges: true,
    })),

  setProjectList: (list) =>
    set({ projectList: list }),

  setVideo: (video) =>
    set((state) => ({
      currentProject: state.currentProject
        ? { ...state.currentProject, video, updatedAt: new Date().toISOString() }
        : null,
      hasUnsavedChanges: true,
    })),

  setSubtitle: (subtitle) =>
    set((state) => ({
      currentProject: state.currentProject
        ? { ...state.currentProject, subtitle, updatedAt: new Date().toISOString() }
        : null,
      hasUnsavedChanges: true,
    })),

  setScenes: (scenes) =>
    set((state) => ({
      currentProject: state.currentProject
        ? { ...state.currentProject, scenes, updatedAt: new Date().toISOString() }
        : null,
      hasUnsavedChanges: true,
    })),

  updateScene: (sceneId, updates) =>
    set((state) => {
      if (!state.currentProject) return state;
      const scenes = state.currentProject.scenes.map((s) =>
        s.id === sceneId ? { ...s, ...updates } : s
      );
      return {
        currentProject: { ...state.currentProject, scenes, updatedAt: new Date().toISOString() },
        hasUnsavedChanges: true,
      };
    }),

  addScene: (scene) =>
    set((state) => {
      if (!state.currentProject) return state;
      const scenes = [...state.currentProject.scenes, scene].sort((a, b) => a.startTime - b.startTime);
      // 重新计算索引
      scenes.forEach((s, i) => (s.index = i));
      return {
        currentProject: { ...state.currentProject, scenes, updatedAt: new Date().toISOString() },
        hasUnsavedChanges: true,
      };
    }),

  removeScene: (sceneId) =>
    set((state) => {
      if (!state.currentProject) return state;
      const scenes = state.currentProject.scenes.filter((s) => s.id !== sceneId);
      scenes.forEach((s, i) => (s.index = i));
      return {
        currentProject: { ...state.currentProject, scenes, updatedAt: new Date().toISOString() },
        hasUnsavedChanges: true,
      };
    }),

  mergeScenes: (sceneIds) =>
    set((state) => {
      if (!state.currentProject || sceneIds.length < 2) return state;
      const scenesToMerge = state.currentProject.scenes
        .filter((s) => sceneIds.includes(s.id))
        .sort((a, b) => a.startTime - b.startTime);

      if (scenesToMerge.length < 2) return state;

      const mergedScene: Scene = {
        ...scenesToMerge[0],
        endTime: scenesToMerge[scenesToMerge.length - 1].endTime,
        subtitleIds: scenesToMerge.flatMap((s) => s.subtitleIds),
        splitReason: 'manual',
        confidence: 1,
      };

      const scenes = state.currentProject.scenes
        .filter((s) => !sceneIds.includes(s.id) || s.id === scenesToMerge[0].id)
        .map((s) => (s.id === scenesToMerge[0].id ? mergedScene : s));

      scenes.forEach((s, i) => (s.index = i));

      return {
        currentProject: { ...state.currentProject, scenes, updatedAt: new Date().toISOString() },
        hasUnsavedChanges: true,
      };
    }),

  setScript: (script) =>
    set((state) => ({
      currentProject: state.currentProject
        ? { ...state.currentProject, script, updatedAt: new Date().toISOString() }
        : null,
      hasUnsavedChanges: true,
    })),

  updateSegment: (segmentId, updates) =>
    set((state) => {
      if (!state.currentProject?.script) return state;
      const segments = state.currentProject.script.segments.map((s) =>
        s.id === segmentId ? { ...s, ...updates } : s
      );
      return {
        currentProject: {
          ...state.currentProject,
          script: { ...state.currentProject.script, segments },
          updatedAt: new Date().toISOString(),
        },
        hasUnsavedChanges: true,
      };
    }),

  setVoiceConfig: (config) =>
    set((state) => ({
      currentProject: state.currentProject
        ? { ...state.currentProject, voiceConfig: config, updatedAt: new Date().toISOString() }
        : null,
      hasUnsavedChanges: true,
    })),

  setSynthesisState: (synthesis) =>
    set((state) => ({
      currentProject: state.currentProject
        ? {
            ...state.currentProject,
            synthesis: { ...state.currentProject.synthesis, ...synthesis },
          }
        : null,
    })),

  setLoading: (isLoading) =>
    set({ isLoading }),

  markSaved: () =>
    set({ hasUnsavedChanges: false }),

  clearProject: () =>
    set({ currentProject: null, hasUnsavedChanges: false }),
}));
