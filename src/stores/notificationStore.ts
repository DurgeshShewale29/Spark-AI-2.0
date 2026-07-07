import { create } from 'zustand'

export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface Toast {
  id: string
  type: ToastType
  title: string
  message?: string
  duration?: number // ms, 0 = persistent
  actionLabel?: string
  onAction?: () => void
  progress?: number // 0-100
  timestamp: number
  isRead: boolean
  dismissed: boolean
}

interface NotificationState {
  toasts: Toast[]
  notificationCenterOpen: boolean
  
  addToast: (toast: Omit<Toast, 'id' | 'timestamp' | 'isRead' | 'dismissed'>) => string
  removeToast: (id: string) => void
  dismissToast: (id: string) => void
  updateToastProgress: (id: string, progress: number) => void
  
  toggleNotificationCenter: () => void
  markAllRead: () => void
  clearHistory: () => void
  clearAll: () => void
}

let toastCounter = 0

export const useNotificationStore = create<NotificationState>((set) => ({
  toasts: [],
  notificationCenterOpen: false,

  addToast: (toast) => {
    toastCounter++
    const id = `toast-${toastCounter}-${Date.now()}`
    const fullToast: Toast = { 
      ...toast, 
      id, 
      timestamp: Date.now(), 
      isRead: false, 
      dismissed: false 
    }

    set((s) => ({ toasts: [fullToast, ...s.toasts] })) // Add to beginning for history

    // Auto-dismiss after duration (default 4s, 0 = persistent)
    const duration = toast.duration ?? 4000
    if (duration > 0) {
      setTimeout(() => {
        set((s) => ({ 
          toasts: s.toasts.map((t) => t.id === id ? { ...t, dismissed: true } : t) 
        }))
      }, duration)
    }

    return id
  },

  removeToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  
  dismissToast: (id) => set((s) => ({ 
    toasts: s.toasts.map((t) => t.id === id ? { ...t, dismissed: true } : t) 
  })),

  updateToastProgress: (id, progress) => set((s) => ({
    toasts: s.toasts.map((t) => t.id === id ? { ...t, progress } : t)
  })),

  toggleNotificationCenter: () => set((s) => {
    const isOpening = !s.notificationCenterOpen
    return {
      notificationCenterOpen: isOpening,
      // Optional: Auto mark read when opening
      toasts: isOpening ? s.toasts.map(t => ({ ...t, isRead: true })) : s.toasts
    }
  }),

  markAllRead: () => set((s) => ({
    toasts: s.toasts.map(t => ({ ...t, isRead: true }))
  })),

  clearHistory: () => set((s) => ({
    toasts: s.toasts.filter(t => !t.dismissed) // Keep only active ones
  })),

  clearAll: () => set({ toasts: [] }),
}))
