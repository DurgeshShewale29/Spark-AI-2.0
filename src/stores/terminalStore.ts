import { create } from 'zustand'

export interface TerminalInstance {
  id: string
  profile: string
}

export interface TerminalGroup {
  id: string
  title: string
  instances: TerminalInstance[]
  isBackground?: boolean
}

interface TerminalState {
  groups: TerminalGroup[]
  activeGroupId: string | null
  
  // Actions
  setGroups: (groups: TerminalGroup[] | ((prev: TerminalGroup[]) => TerminalGroup[])) => void
  setActiveGroupId: (id: string | null) => void
  createTerminalGroup: (profile?: string) => void
  closeGroup: (id: string) => void
  closeInstance: (groupId: string, instanceId: string) => void
  splitActiveTerminal: () => void
  renameGroup: (id: string, newTitle: string) => void
  toggleBackground: (id: string) => void
}

let termCounter = 0
let groupCounter = 0

export const useTerminalStore = create<TerminalState>((set, get) => ({
  groups: [],
  activeGroupId: null,

  setGroups: (updater) => set((state) => ({ 
    groups: typeof updater === 'function' ? updater(state.groups) : updater 
  })),

  setActiveGroupId: (id) => set({ activeGroupId: id }),

  createTerminalGroup: (profile = 'powershell') => {
    termCounter++
    groupCounter++
    const groupId = `group-${groupCounter}`
    const termId = `term-${termCounter}`
    
    const newGroup: TerminalGroup = {
      id: groupId,
      title: `Terminal ${groupCounter}`,
      instances: [{ id: termId, profile }],
      isBackground: false
    }
    
    set((state) => ({
      groups: [...state.groups, newGroup],
      activeGroupId: groupId
    }))
  },

  splitActiveTerminal: () => {
    const { activeGroupId, groups } = get()
    if (!activeGroupId) return
    termCounter++
    const termId = `term-${termCounter}`
    
    set({
      groups: groups.map(g => {
        if (g.id === activeGroupId) {
          const profile = g.instances[0]?.profile || 'powershell'
          return { ...g, instances: [...g.instances, { id: termId, profile }] }
        }
        return g
      })
    })
  },

  closeGroup: (id) => {
    const { groups, activeGroupId } = get()
    const group = groups.find(g => g.id === id)
    if (group) {
      group.instances.forEach(inst => window.electronAPI?.killTerminal(inst.id))
    }
    
    const newGroups = groups.filter((g) => g.id !== id)
    let newActiveId = activeGroupId
    if (activeGroupId === id) {
      const remainingForeground = newGroups.filter(g => !g.isBackground)
      newActiveId = remainingForeground.length > 0 ? remainingForeground[0].id : null
    }

    set({
      groups: newGroups,
      activeGroupId: newActiveId
    })
  },

  closeInstance: (groupId, instanceId) => {
    window.electronAPI?.killTerminal(instanceId)
    const { groups, activeGroupId } = get()
    
    const nextGroups = groups.map(g => {
      if (g.id === groupId) {
        return { ...g, instances: g.instances.filter(i => i.id !== instanceId) }
      }
      return g
    }).filter(g => g.instances.length > 0)
    
    let newActiveId = activeGroupId
    if (!nextGroups.find(g => g.id === activeGroupId && !g.isBackground)) {
      const remainingForeground = nextGroups.filter(g => !g.isBackground)
      newActiveId = remainingForeground.length > 0 ? remainingForeground[0].id : null
    }

    set({ groups: nextGroups, activeGroupId: newActiveId })
  },

  renameGroup: (id, newTitle) => {
    set((state) => ({
      groups: state.groups.map(g => g.id === id ? { ...g, title: newTitle } : g)
    }))
  },

  toggleBackground: (id) => {
    const { groups, activeGroupId } = get()
    const group = groups.find(g => g.id === id)
    if (!group) return

    const willBeBackground = !group.isBackground
    
    const nextGroups = groups.map(g => 
      g.id === id ? { ...g, isBackground: willBeBackground } : g
    )

    let newActiveId = activeGroupId
    if (willBeBackground && activeGroupId === id) {
      const remainingForeground = nextGroups.filter(g => !g.isBackground)
      newActiveId = remainingForeground.length > 0 ? remainingForeground[0].id : null
    } else if (!willBeBackground) {
      // If we brought it back to foreground, make it active
      newActiveId = id
    }

    set({ groups: nextGroups, activeGroupId: newActiveId })
  }
}))
