import { create } from 'zustand';

export type NotificationType = 'success' | 'error' | 'warning' | 'info';

interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message?: string;
  duration?: number;
}

interface UIState {
  // 全局加载状态
  isGlobalLoading: boolean;
  globalLoadingMessage?: string;

  // 通知
  notifications: Notification[];

  // 侧边栏
  sidebarCollapsed: boolean;

  // 模态框
  activeModal: string | null;
  modalData: Record<string, unknown>;

  // 当前播放时间（视频同步）
  currentPlayTime: number;
  isPlaying: boolean;

  // Actions
  setGlobalLoading: (loading: boolean, message?: string) => void;
  addNotification: (notification: Omit<Notification, 'id'>) => void;
  removeNotification: (id: string) => void;
  clearNotifications: () => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  openModal: (modalId: string, data?: Record<string, unknown>) => void;
  closeModal: () => void;
  setPlayTime: (time: number) => void;
  setPlaying: (playing: boolean) => void;
}

let notificationId = 0;

export const useUIStore = create<UIState>((set) => ({
  isGlobalLoading: false,
  globalLoadingMessage: undefined,
  notifications: [],
  sidebarCollapsed: false,
  activeModal: null,
  modalData: {},
  currentPlayTime: 0,
  isPlaying: false,

  setGlobalLoading: (loading, message) =>
    set({ isGlobalLoading: loading, globalLoadingMessage: message }),

  addNotification: (notification) => {
    const id = `notification-${++notificationId}`;
    set((state) => ({
      notifications: [...state.notifications, { ...notification, id }],
    }));

    // 自动移除
    const duration = notification.duration ?? 5000;
    if (duration > 0) {
      setTimeout(() => {
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id),
        }));
      }, duration);
    }
  },

  removeNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    })),

  clearNotifications: () =>
    set({ notifications: [] }),

  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

  setSidebarCollapsed: (collapsed) =>
    set({ sidebarCollapsed: collapsed }),

  openModal: (modalId, data = {}) =>
    set({ activeModal: modalId, modalData: data }),

  closeModal: () =>
    set({ activeModal: null, modalData: {} }),

  setPlayTime: (time) =>
    set({ currentPlayTime: time }),

  setPlaying: (playing) =>
    set({ isPlaying: playing }),
}));
