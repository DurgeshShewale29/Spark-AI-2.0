import { useEffect, useCallback, useRef, useState } from 'react'
import { TitleBar } from './components/TitleBar/TitleBar'
import { ActivityBar } from './components/Sidebar/ActivityBar'
import { Sidebar } from './components/Sidebar/Sidebar'
import { EditorTabs } from './components/Editor/EditorTabs'
import { Breadcrumbs } from './components/Editor/Breadcrumbs'
import { Editor } from './components/Editor/Editor'
import { TerminalPanel } from './components/Terminal/TerminalPanel'
import { StatusBar } from './components/StatusBar/StatusBar'
import { CommandPalette } from './components/CommandPalette/CommandPalette'
import { WelcomeTab } from './components/Editor/WelcomeTab'
import { useFileStore } from './stores/fileStore'
import { ChatPanel } from './components/Chat/ChatPanel'
import { QuickOpen } from './components/QuickOpen/QuickOpen'
import { ToastContainer } from './components/Toast/ToastContainer'
import { NotificationCenter } from './components/Toast/NotificationCenter'
import { useUIStore } from './stores/uiStore'
import { useEditorStore } from './stores/editorStore'
import { useChatStore } from './stores/chatStore'
import { useNotificationStore } from './stores/notificationStore'

export default function App() {
  const {
    sidebarVisible,
    panelVisible,
    panelHeight,
    sidebarWidth,
    commandPaletteOpen,
    toggleCommandPalette,
    togglePanel,
    toggleSidebar,
    setSidebarWidth,
    setPanelHeight,
    zenMode,
    toggleZenMode,
  } = useUIStore()

  const { activeFilePath } = useEditorStore()
  const { chatVisible, chatWidth, setChatWidth } = useChatStore()
  const [quickOpenVisible, setQuickOpenVisible] = useState(false)

  // ─── Initial Path Setup ───────────────────────────────────
  useEffect(() => {
    window.electronAPI.getInitialPath().then((path) => {
      if (path) {
        useFileStore.getState().setRootPath(path)
      }
    })
  }, [])

  // ─── Drag-to-Resize State ──────────────────────────────────
  const resizingRef = useRef<'sidebar' | 'panel' | 'chat' | null>(null)
  const startPosRef = useRef(0)
  const startSizeRef = useRef(0)

  const handleResizeStart = useCallback(
    (type: 'sidebar' | 'panel' | 'chat', e: React.MouseEvent) => {
      e.preventDefault()
      resizingRef.current = type
      if (type === 'sidebar') {
        startPosRef.current = e.clientX
        startSizeRef.current = sidebarWidth
      } else if (type === 'panel') {
        startPosRef.current = e.clientY
        startSizeRef.current = panelHeight
      } else if (type === 'chat') {
        startPosRef.current = e.clientX
        startSizeRef.current = chatWidth
      }
      document.body.style.cursor =
        type === 'panel' ? 'row-resize' : 'col-resize'
      document.body.style.userSelect = 'none'
      document.body.classList.add('is-resizing')
    },
    [sidebarWidth, panelHeight, chatWidth]
  )

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!resizingRef.current) return
      if (resizingRef.current === 'sidebar') {
        const delta = e.clientX - startPosRef.current
        setSidebarWidth(startSizeRef.current + delta)
      } else if (resizingRef.current === 'panel') {
        const delta = startPosRef.current - e.clientY
        setPanelHeight(startSizeRef.current + delta)
      } else if (resizingRef.current === 'chat') {
        const delta = startPosRef.current - e.clientX
        setChatWidth(startSizeRef.current + delta)
      }
    }

    const handleMouseUp = () => {
      if (resizingRef.current) {
        resizingRef.current = null
        document.body.style.cursor = ''
        document.body.style.userSelect = ''
        document.body.classList.remove('is-resizing')
      }
    }

    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [setSidebarWidth, setPanelHeight, setChatWidth])

  // ─── Global Keyboard Shortcuts ──────────────────────────────
  const lastKeyRef = useRef<{ key: string; time: number } | null>(null)

  const handleSave = useCallback(async () => {
    const { activeFilePath, openFiles, markFileSaved } = useEditorStore.getState()
    if (!activeFilePath) return

    const file = openFiles.find((f) => f.path === activeFilePath)
    if (!file || !file.isDirty) return

    const success = await window.electronAPI.writeFile(file.path, file.content)
    if (success) {
      markFileSaved(file.path)
    }
  }, [])

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      const now = Date.now()

      // Ctrl+K Chord handling
      if (e.ctrlKey && e.key.toLowerCase() === 'k') {
        // We do NOT prevent default here because Monaco might need Ctrl+K for other chords, 
        // but we record the time it was pressed.
        lastKeyRef.current = { key: 'Ctrl+K', time: now }
        return
      }

      // If we press Z within 1 second of Ctrl+K, toggle Zen Mode
      if ((e.key === 'z' || e.key === 'Z') && lastKeyRef.current && lastKeyRef.current.key === 'Ctrl+K' && now - lastKeyRef.current.time < 1500) {
        e.preventDefault()
        toggleZenMode()
        lastKeyRef.current = null
        return
      }

      // Clear chord if any other key is pressed
      if (e.key !== 'Control' && e.key !== 'Shift' && e.key !== 'Alt') {
        lastKeyRef.current = null
      }

      // Ctrl+Shift+P: Command Palette
      if (e.ctrlKey && e.shiftKey && e.key === 'P') {
        e.preventDefault()
        toggleCommandPalette()
      }
      // Ctrl+O: Open Folder
      if (e.ctrlKey && !e.shiftKey && e.key === 'o') {
        e.preventDefault()
        window.electronAPI.openFolder().then((folderPath) => {
          if (folderPath) useFileStore.getState().addWorkspace(folderPath)
        })
      }
      // Ctrl+P: Quick Open File
      if (e.ctrlKey && !e.shiftKey && e.key === 'p') {
        e.preventDefault()
        setQuickOpenVisible((v) => !v)
      }
      // Ctrl+Shift+F: Focus Search
      if (e.ctrlKey && e.shiftKey && e.key === 'F') {
        e.preventDefault()
        useUIStore.getState().setSidebarPanel('search')
      }
      // Ctrl+Shift+`: Toggle Terminal
      if (e.ctrlKey && e.shiftKey && (e.key === '`' || e.code === 'Backquote' || e.key === '~')) {
        e.preventDefault()
        togglePanel()
      }
      // Ctrl+B: Toggle Sidebar
      if (e.ctrlKey && e.key === 'b') {
        e.preventDefault()
        toggleSidebar()
      }
      // Ctrl+L: Toggle AI Chat
      if (e.ctrlKey && e.key === 'l') {
        e.preventDefault()
        useChatStore.getState().toggleChat()
      }
      // Ctrl+S: Save file
      if (e.ctrlKey && !e.shiftKey && e.key === 's') {
        e.preventDefault()
        handleSave()
      }
      // Escape: Close overlays
      if (e.key === 'Escape') {
        if (quickOpenVisible) setQuickOpenVisible(false)
        else if (commandPaletteOpen) toggleCommandPalette()
      }
    },
    [commandPaletteOpen, quickOpenVisible, toggleCommandPalette, togglePanel, toggleSidebar, toggleZenMode, handleSave]
  )

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [handleKeyDown])

  // ─── File Watcher (External Changes) ──────────────────────────
  useEffect(() => {
    const unsubscribe = window.electronAPI.onFsChanged(async (data) => {
      const { path: changedPath, event } = data
      if (event !== 'change' && event !== 'unlink') return

      const { openFiles, reloadFileContent } = useEditorStore.getState()
      const file = openFiles.find((f) => f.path === changedPath)
      if (!file) return

      if (event === 'unlink') {
        useNotificationStore.getState().addToast({
          type: 'warning',
          title: 'File Deleted',
          message: `"${file.name}" was deleted on disk.`,
          duration: 0,
        })
      }

      if (event === 'change') {
        const newContent = await window.electronAPI.readFile(changedPath)
        if (newContent === null || newContent === file.originalContent) return

        if (!file.isDirty) {
          // Auto reload silently
          reloadFileContent(changedPath, newContent)
        } else {
          // It's dirty, we need to prompt!
          useNotificationStore.getState().addToast({
            type: 'warning',
            title: 'File Changed on Disk',
            message: `"${file.name}" was modified externally.`,
            duration: 0,
            actionLabel: 'Reload',
            onAction: () => reloadFileContent(changedPath, newContent),
          })
        }
      }
    })
    return () => unsubscribe()
  }, [])

  return (
    <div className="app">
      <TitleBar />

      <div className="app-body">
        {!zenMode && <ActivityBar />}

        {!zenMode && sidebarVisible && (
          <>
            <Sidebar style={{ width: sidebarWidth }} />
            <div
              className="panel-resizer panel-resizer-h"
              onMouseDown={(e) => handleResizeStart('sidebar', e)}
            />
          </>
        )}

        <div className="main-content">
          <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
            {/* Left Pane */}
            <div 
              style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, borderRight: useEditorStore.getState().splitViewEnabled ? '1px solid var(--border-subtle)' : 'none' }}
              onClick={() => useEditorStore.getState().setActivePane('left')}
            >
              <EditorTabs pane="left" />
              <Breadcrumbs pane="left" />
              <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
                {activeFilePath ? <Editor pane="left" /> : <WelcomeTab />}
              </div>
            </div>

            {/* Right Pane */}
            {useEditorStore.getState().splitViewEnabled && (
              <div 
                style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}
                onClick={() => useEditorStore.getState().setActivePane('right')}
              >
                <EditorTabs pane="right" />
                <Breadcrumbs pane="right" />
                <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
                  {useEditorStore.getState().activeFilePathRight ? <Editor pane="right" /> : (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-secondary)' }}>
                      No active file
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {!zenMode && panelVisible && (
            <>
              <div
                className="panel-resizer"
                onMouseDown={(e) => handleResizeStart('panel', e)}
              />
              <TerminalPanel style={{ height: panelHeight }} />
            </>
          )}
        </div>

        {!zenMode && chatVisible && (
          <>
            <div
              className="panel-resizer panel-resizer-h"
              onMouseDown={(e) => handleResizeStart('chat', e)}
            />
            <div style={{ width: chatWidth, flexShrink: 0 }}>
              <ChatPanel />
            </div>
          </>
        )}
      </div>

      {!zenMode && <StatusBar />}
      {commandPaletteOpen && <CommandPalette />}
      {quickOpenVisible && (
        <QuickOpen onClose={() => setQuickOpenVisible(false)} />
      )}
      <ToastContainer />
      <NotificationCenter />
    </div>
  )
}
