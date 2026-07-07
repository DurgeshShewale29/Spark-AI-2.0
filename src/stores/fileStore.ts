import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface Workspace {
  path: string
  name: string
}

export interface RecentProject {
  path: string
  name: string
  lastOpened: number
}

interface FileStoreState {
  workspaces: Workspace[]
  recentProjects: RecentProject[]
  expandedDirs: Set<string>
  refreshVersion: number

  addWorkspace: (path: string) => void
  removeWorkspace: (path: string) => void
  clearWorkspaces: () => void
  toggleDir: (path: string) => void
  expandDir: (path: string) => void
  collapseDir: (path: string) => void
  triggerRefresh: () => void
  
  // Legacy alias for backwards compatibility during transition
  rootPath: string | null
  rootName: string | null
  setRootPath: (path: string) => void
}

export const useFileStore = create<FileStoreState>()(
  persist(
    (set, get) => ({
      workspaces: [],
      recentProjects: [],
      expandedDirs: new Set<string>(),
      refreshVersion: 0,

      // Legacy fields
      rootPath: null,
      rootName: null,

      triggerRefresh: () => set((state) => ({ refreshVersion: state.refreshVersion + 1 })),

      addWorkspace: (path) => {
        const name = path.split(/[\\/]/).pop() || path
        const { workspaces, recentProjects } = get()

        if (workspaces.find((w) => w.path === path)) return

        const newWorkspace = { path, name }
        
        // Add to recent projects
        const updatedRecent = recentProjects.filter(p => p.path !== path)
        updatedRecent.unshift({ path, name, lastOpened: Date.now() })
        // Keep only top 15
        if (updatedRecent.length > 15) updatedRecent.pop()

        set({
          workspaces: [...workspaces, newWorkspace],
          recentProjects: updatedRecent,
          expandedDirs: new Set([...get().expandedDirs, path]),
          // Update legacy
          rootPath: path,
          rootName: name
        })
        window.electronAPI.watchFolder(get().workspaces.map(w => w.path))
      },

      removeWorkspace: (path) => {
        const newWorkspaces = get().workspaces.filter(w => w.path !== path)
        set({ 
          workspaces: newWorkspaces,
          rootPath: newWorkspaces.length > 0 ? newWorkspaces[0].path : null,
          rootName: newWorkspaces.length > 0 ? newWorkspaces[0].name : null,
        })
        window.electronAPI.watchFolder(newWorkspaces.map(w => w.path))
      },

      clearWorkspaces: () => set({ 
        workspaces: [], 
        expandedDirs: new Set(),
        rootPath: null,
        rootName: null
      }),

      setRootPath: (path) => {
        get().clearWorkspaces()
        get().addWorkspace(path)
      },

      toggleDir: (path) => {
        const { expandedDirs } = get()
        const newSet = new Set(expandedDirs)
        if (newSet.has(path)) {
          newSet.delete(path)
        } else {
          newSet.add(path)
        }
        set({ expandedDirs: newSet })
      },

      expandDir: (path) => {
        const { expandedDirs } = get()
        const newSet = new Set(expandedDirs)
        newSet.add(path)
        set({ expandedDirs: newSet })
      },

      collapseDir: (path) => {
        const { expandedDirs } = get()
        const newSet = new Set(expandedDirs)
        newSet.delete(path)
        set({ expandedDirs: newSet })
      },
    }),
    {
      name: 'spark-file-store',
      partialize: (state) => ({ recentProjects: state.recentProjects }), // Only persist recent projects
    }
  )
)
