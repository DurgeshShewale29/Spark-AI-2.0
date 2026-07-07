import { create } from 'zustand'

type SidebarPanel = 'files' | 'search' | 'git' | 'extensions' | 'settings'
type Theme = 'dark' | 'light'

interface UIState {
  theme: Theme
  sidebarVisible: boolean
  sidebarPanel: SidebarPanel
  panelVisible: boolean
  panelHeight: number
  sidebarWidth: number
  commandPaletteOpen: boolean
  zenMode: boolean

  setTheme: (theme: Theme) => void
  toggleTheme: () => void
  toggleSidebar: () => void
  setSidebarPanel: (panel: SidebarPanel) => void
  togglePanel: () => void
  setPanelHeight: (height: number) => void
  setSidebarWidth: (width: number) => void
  toggleCommandPalette: () => void
  toggleZenMode: () => void
}

export const useUIStore = create<UIState>((set, get) => ({
  theme: 'dark',
  sidebarVisible: true,
  sidebarPanel: 'files',
  panelVisible: true,
  panelHeight: 250,
  sidebarWidth: 260,
  commandPaletteOpen: false,
  zenMode: false,

  setTheme: (theme) => {
    document.documentElement.setAttribute('data-theme', theme)
    set({ theme })
  },

  toggleTheme: () => {
    const newTheme = get().theme === 'dark' ? 'light' : 'dark'
    document.documentElement.setAttribute('data-theme', newTheme)
    set({ theme: newTheme })
  },

  toggleSidebar: () => set((s) => ({ sidebarVisible: !s.sidebarVisible })),

  setSidebarPanel: (panel) => {
    const { sidebarPanel, sidebarVisible } = get()
    if (sidebarPanel === panel && sidebarVisible) {
      set({ sidebarVisible: false })
    } else {
      set({ sidebarPanel: panel, sidebarVisible: true })
    }
  },

  togglePanel: () => set((s) => ({ panelVisible: !s.panelVisible })),
  setPanelHeight: (height) => set({ panelHeight: Math.max(100, Math.min(height, 600)) }),
  setSidebarWidth: (width) => set({ sidebarWidth: Math.max(180, Math.min(width, 500)) }),
  toggleCommandPalette: () => set((s) => ({ commandPaletteOpen: !s.commandPaletteOpen })),
  toggleZenMode: () => set((s) => ({ zenMode: !s.zenMode })),
}))
