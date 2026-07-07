import { Sparkles, FolderOpen, Terminal, Command, Bell } from 'lucide-react'
import { useFileStore } from '../../stores/fileStore'
import { useUIStore } from '../../stores/uiStore'
import { useNotificationStore } from '../../stores/notificationStore'
import './editor.css'

export function WelcomeTab() {
  const { setRootPath } = useFileStore()

  const handleOpenFolder = async () => {
    const folderPath = await window.electronAPI.openFolder()
    if (folderPath) {
      setRootPath(folderPath)
    }
  }

  return (
    <div className="welcome-tab">
      <div className="welcome-content">
        <div className="welcome-logo">
          <Sparkles size={56} strokeWidth={1.2} />
        </div>
        <h1 className="welcome-title">Spark AI</h1>
        <p className="welcome-subtitle">Intelligent Code Editor</p>

        <div className="welcome-layout">
          <div className="welcome-actions">
            <h3 className="section-title">Start</h3>
            <button className="welcome-action" onClick={handleOpenFolder}>
              <FolderOpen size={18} />
              <div>
                <span className="action-label">Open Folder</span>
                <span className="action-shortcut">Ctrl+O</span>
              </div>
            </button>
            <button className="welcome-action" onClick={() => window.electronAPI.openInNewWindow()}>
              <FolderOpen size={18} />
              <div>
                <span className="action-label">Open Folder in New Window</span>
                <span className="action-shortcut">Ctrl+Shift+O</span>
              </div>
            </button>
            <button className="welcome-action" onClick={() => useUIStore.getState().togglePanel()}>
              <Terminal size={18} />
              <div>
                <span className="action-label">Toggle Terminal</span>
                <span className="action-shortcut">Ctrl+Shift+`</span>
              </div>
            </button>
            <button className="welcome-action" onClick={() => useUIStore.getState().toggleCommandPalette()}>
              <Command size={18} />
              <div>
                <span className="action-label">Command Palette</span>
                <span className="action-shortcut">Ctrl+Shift+P</span>
              </div>
            </button>
          </div>

          <div className="welcome-actions">
            <h3 className="section-title">Test Notifications</h3>
            <button className="welcome-action" onClick={() => {
              useNotificationStore.getState().addToast({
                type: 'success',
                title: 'Success!',
                message: 'This is a normal success toast.',
              })
            }}>
              <Bell size={18} />
              <div>
                <span className="action-label">Test Success Toast</span>
                <span className="action-shortcut">Auto-dismisses in 4s</span>
              </div>
            </button>
            <button className="welcome-action" onClick={() => {
              useNotificationStore.getState().addToast({
                type: 'error',
                title: 'Error Occurred',
                message: 'This is a persistent error toast.',
                duration: 0,
              })
            }}>
              <Bell size={18} />
              <div>
                <span className="action-label">Test Persistent Error</span>
                <span className="action-shortcut">Must close manually</span>
              </div>
            </button>
            <button className="welcome-action" onClick={() => {
              useNotificationStore.getState().addToast({
                type: 'warning',
                title: 'Unsaved Changes',
                message: 'Would you like to save?',
                actionLabel: 'Save Now',
                onAction: () => console.log('Saved!'),
              })
            }}>
              <Bell size={18} />
              <div>
                <span className="action-label">Test Action Button</span>
                <span className="action-shortcut">Click to see button</span>
              </div>
            </button>
            <button className="welcome-action" onClick={() => {
              const id = useNotificationStore.getState().addToast({
                type: 'info',
                title: 'Downloading update...',
                duration: 0,
                progress: 0,
              })
              let prog = 0
              const interval = setInterval(() => {
                prog += 10
                useNotificationStore.getState().updateToastProgress(id, prog)
                if (prog >= 100) {
                  clearInterval(interval)
                  useNotificationStore.getState().dismissToast(id)
                }
              }, 500)
            }}>
              <Bell size={18} />
              <div>
                <span className="action-label">Test Progress Toast</span>
                <span className="action-shortcut">Simulates a download</span>
              </div>
            </button>
          </div>

          {useFileStore().recentProjects.length > 0 && (
            <div className="welcome-recent">
              <h3 className="section-title">Recent Projects</h3>
              <div className="recent-list">
                {useFileStore().recentProjects.slice(0, 5).map((project) => (
                  <div 
                    key={project.path} 
                    className="recent-item" 
                    onClick={() => useFileStore.getState().addWorkspace(project.path)}
                  >
                    <span className="recent-name">{project.name}</span>
                    <span className="recent-path">{project.path}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="welcome-footer">
          <span>v0.1.0 — Built with ❤️ and AI</span>
        </div>
      </div>
    </div>
  )
}
