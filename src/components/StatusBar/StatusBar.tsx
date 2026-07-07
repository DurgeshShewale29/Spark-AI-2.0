import { useState, useEffect } from 'react'
import { useEditorStore } from '../../stores/editorStore'
import { useUIStore } from '../../stores/uiStore'
import { useFileStore } from '../../stores/fileStore'
import { useChatStore } from '../../stores/chatStore'
import { useTerminalStore } from '../../stores/terminalStore'
import { useNotificationStore } from '../../stores/notificationStore'
import {
  GitBranch,
  AlertCircle,
  AlertTriangle,
  Bell,
  Moon,
  Sun,
  Sparkles,
  MessageSquare,
  Server
} from 'lucide-react'
import './statusbar.css'

export function StatusBar() {
  const { activeFilePath, openFiles } = useEditorStore()
  const { theme, toggleTheme } = useUIStore()
  const { workspaces } = useFileStore()
  const { toggleChat, chatVisible } = useChatStore()
  const { groups, toggleBackground, setActiveGroupId } = useTerminalStore()
  const { toasts, toggleNotificationCenter } = useNotificationStore()
  const [branch, setBranch] = useState('main')

  const unreadCount = toasts.filter(t => !t.isRead).length

  const activeFile = openFiles.find((f) => f.path === activeFilePath)
  const bgTasks = groups.filter(g => g.isBackground)

  // Fetch git branch (just use the first workspace for now)
  useEffect(() => {
    if (workspaces.length === 0) return
    window.electronAPI.gitStatus(workspaces[0].path).then((status) => {
      if (status.isRepo && status.branch) {
        setBranch(status.branch)
      }
    })
  }, [workspaces])

  return (
    <div className="statusbar">
      <div className="statusbar-left">
        <div className="statusbar-item accent">
          <Sparkles size={12} />
          <span>Spark AI</span>
        </div>
        <div className="statusbar-item">
          <GitBranch size={12} />
          <span>{branch}</span>
        </div>
        <div className="statusbar-item">
          <AlertCircle size={12} />
          <span>0</span>
        </div>
        <div className="statusbar-item">
          <AlertTriangle size={12} />
          <span>0</span>
        </div>
        {bgTasks.length > 0 && (
          <div 
            className="statusbar-item highlight clickable"
            onClick={() => {
              // Bring the first background task back to foreground and focus it
              const task = bgTasks[0]
              toggleBackground(task.id)
              setActiveGroupId(task.id)
              if (!useUIStore.getState().panelVisible) {
                useUIStore.getState().togglePanel()
              }
            }}
            title="Click to restore background task"
          >
            <Server size={12} />
            <span>{bgTasks.length} Background Task{bgTasks.length !== 1 ? 's' : ''}</span>
          </div>
        )}
      </div>

      <div className="statusbar-right">
        {activeFile && (
          <>
            <div className="statusbar-item">
              <span>Ln 1, Col 1</span>
            </div>
            <div className="statusbar-item">
              <span>Spaces: 2</span>
            </div>
            <div className="statusbar-item">
              <span>UTF-8</span>
            </div>
            <div className="statusbar-item highlight">
              <span>{activeFile.language}</span>
            </div>
          </>
        )}
        <button
          className={`statusbar-item clickable ${chatVisible ? 'active-indicator' : ''}`}
          onClick={toggleChat}
          title="Toggle AI Chat (Ctrl+L)"
        >
          <MessageSquare size={12} />
          <span>AI Chat</span>
        </button>
        <button
          className="statusbar-item clickable"
          onClick={toggleTheme}
          title="Toggle Theme"
        >
          {theme === 'dark' ? <Moon size={12} /> : <Sun size={12} />}
        </button>
        <div 
          className={`statusbar-item clickable ${unreadCount > 0 ? 'accent' : ''}`} 
          onClick={toggleNotificationCenter}
          title="Notifications"
        >
          <Bell size={12} />
          {unreadCount > 0 && <span>{unreadCount}</span>}
        </div>
      </div>
    </div>
  )
}
