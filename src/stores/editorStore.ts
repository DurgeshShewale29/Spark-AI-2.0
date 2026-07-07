import { create } from 'zustand'

export interface OpenFile {
  path: string
  name: string
  content: string
  language: string
  isDirty: boolean
  originalContent: string
  viewDiff?: boolean
}

interface EditorState {
  openFiles: OpenFile[]
  activeFilePath: string | null
  
  // Split View state
  splitViewEnabled: boolean
  activeFilePathRight: string | null
  activePane: 'left' | 'right'

  // Settings
  minimapEnabled: boolean
  stickyScrollEnabled: boolean

  openFile: (path: string, name: string, content: string) => void
  closeFile: (path: string) => void
  setActiveFile: (path: string) => void
  updateFileContent: (path: string, content: string) => void
  reloadFileContent: (path: string, content: string) => void
  markFileSaved: (path: string) => void
  closeAllFiles: () => void
  closeOtherFiles: (path: string) => void
  closeFilesToRight: (path: string) => void
  reorderFile: (oldIndex: number, newIndex: number) => void
  toggleDiff: (path: string) => void

  // Settings Actions
  setMinimapEnabled: (enabled: boolean) => void
  setStickyScrollEnabled: (enabled: boolean) => void

  // Split View actions
  splitRight: (path: string) => void
  closeSplit: () => void
  setActivePane: (pane: 'left' | 'right') => void
}

function getLanguageFromPath(filePath: string): string {
  const ext = filePath.split('.').pop()?.toLowerCase() || ''
  const langMap: Record<string, string> = {
    ts: 'typescript',
    tsx: 'typescript',
    js: 'javascript',
    jsx: 'javascript',
    py: 'python',
    rs: 'rust',
    go: 'go',
    java: 'java',
    cpp: 'cpp',
    c: 'c',
    cs: 'csharp',
    html: 'html',
    css: 'css',
    scss: 'scss',
    less: 'less',
    json: 'json',
    yaml: 'yaml',
    yml: 'yaml',
    xml: 'xml',
    md: 'markdown',
    sql: 'sql',
    sh: 'shell',
    bash: 'shell',
    ps1: 'powershell',
    dockerfile: 'dockerfile',
    toml: 'toml',
    graphql: 'graphql',
    proto: 'protobuf',
    rb: 'ruby',
    php: 'php',
    swift: 'swift',
    kt: 'kotlin',
    dart: 'dart',
    vue: 'vue',
    svelte: 'svelte',
  }
  return langMap[ext] || 'plaintext'
}

export const useEditorStore = create<EditorState>((set, get) => ({
  openFiles: [],
  activeFilePath: null,
  splitViewEnabled: false,
  activeFilePathRight: null,
  activePane: 'left',
  minimapEnabled: true,
  stickyScrollEnabled: false,

  openFile: (path, name, content) => {
    const { openFiles, activePane } = get()
    const existing = openFiles.find((f) => f.path === path)
    
    if (existing) {
      if (activePane === 'left') {
        set({ activeFilePath: path })
      } else {
        set({ activeFilePathRight: path })
      }
      return
    }

    const newFile: OpenFile = {
      path,
      name,
      content,
      language: getLanguageFromPath(path),
      isDirty: false,
      originalContent: content,
    }

    if (activePane === 'left') {
      set({
        openFiles: [...openFiles, newFile],
        activeFilePath: path,
      })
    } else {
      set({
        openFiles: [...openFiles, newFile],
        activeFilePathRight: path,
      })
    }
  },

  closeFile: (path) => {
    const { openFiles, activeFilePath, activeFilePathRight, splitViewEnabled } = get()
    const newFiles = openFiles.filter((f) => f.path !== path)
    
    let newActiveLeft = activeFilePath
    let newActiveRight = activeFilePathRight

    if (activeFilePath === path) {
      const closedIndex = openFiles.findIndex((f) => f.path === path)
      if (newFiles.length > 0) {
        newActiveLeft = newFiles[Math.min(closedIndex, newFiles.length - 1)].path
      } else {
        newActiveLeft = null
      }
    }
    
    if (activeFilePathRight === path) {
      const closedIndex = openFiles.findIndex((f) => f.path === path)
      if (newFiles.length > 0) {
        newActiveRight = newFiles[Math.min(closedIndex, newFiles.length - 1)].path
      } else {
        newActiveRight = null
      }
    }

    // If both panes end up with no file, or if right pane has no file, maybe close split
    const newSplitEnabled = splitViewEnabled && newActiveRight !== null

    set({ 
      openFiles: newFiles, 
      activeFilePath: newActiveLeft,
      activeFilePathRight: newActiveRight,
      splitViewEnabled: newSplitEnabled,
      activePane: newSplitEnabled ? get().activePane : 'left'
    })
  },

  setActiveFile: (path) => {
    const { activePane } = get()
    if (activePane === 'left') {
      set({ activeFilePath: path })
    } else {
      set({ activeFilePathRight: path })
    }
  },

  updateFileContent: (path, content) => {
    set((state) => ({
      openFiles: state.openFiles.map((f) =>
        f.path === path ? { ...f, content, isDirty: content !== f.originalContent } : f
      ),
    }))
  },

  reloadFileContent: (path, content) => {
    set((state) => ({
      openFiles: state.openFiles.map((f) =>
        f.path === path ? { ...f, content, originalContent: content, isDirty: false } : f
      ),
    }))
  },

  markFileSaved: (path) => {
    set((state) => ({
      openFiles: state.openFiles.map((f) =>
        f.path === path ? { ...f, isDirty: false, originalContent: f.content } : f
      ),
    }))
  },

  closeAllFiles: () => set({ 
    openFiles: [], 
    activeFilePath: null, 
    activeFilePathRight: null, 
    splitViewEnabled: false, 
    activePane: 'left' 
  }),

  closeOtherFiles: (path) => {
    set((state) => ({
      openFiles: state.openFiles.filter((f) => f.path === path),
      activeFilePath: path,
      activeFilePathRight: null,
      splitViewEnabled: false,
      activePane: 'left'
    }))
  },

  closeFilesToRight: (path) => {
    set((state) => {
      const index = state.openFiles.findIndex((f) => f.path === path)
      if (index === -1) return state
      
      const newFiles = state.openFiles.slice(0, index + 1)
      const isActiveLeftStillOpen = newFiles.some(f => f.path === state.activeFilePath)
      const isActiveRightStillOpen = newFiles.some(f => f.path === state.activeFilePathRight)
      
      return {
        openFiles: newFiles,
        activeFilePath: isActiveLeftStillOpen ? state.activeFilePath : path,
        activeFilePathRight: isActiveRightStillOpen ? state.activeFilePathRight : null,
        splitViewEnabled: isActiveRightStillOpen ? state.splitViewEnabled : false,
        activePane: isActiveRightStillOpen ? state.activePane : 'left'
      }
    })
  },

  reorderFile: (oldIndex, newIndex) => {
    set((state) => {
      const newFiles = [...state.openFiles]
      const [moved] = newFiles.splice(oldIndex, 1)
      newFiles.splice(newIndex, 0, moved)
      return { openFiles: newFiles }
    })
  },

  toggleDiff: (path) => {
    set((state) => ({
      openFiles: state.openFiles.map((f) =>
        f.path === path ? { ...f, viewDiff: !f.viewDiff } : f
      ),
    }))
  },

  splitRight: (path) => {
    set({
      splitViewEnabled: true,
      activeFilePathRight: path,
      activePane: 'right'
    })
  },

  closeSplit: () => {
    set({
      splitViewEnabled: false,
      activeFilePathRight: null,
      activePane: 'left'
    })
  },

  setActivePane: (pane) => set({ activePane: pane }),
  setMinimapEnabled: (enabled) => set({ minimapEnabled: enabled }),
  setStickyScrollEnabled: (enabled) => set({ stickyScrollEnabled: enabled }),
}))
