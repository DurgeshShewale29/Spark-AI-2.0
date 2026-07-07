import {
  Files,
  Search,
  GitBranch,
  Blocks,
  Settings,
  MessageSquare,
} from 'lucide-react'
import { useUIStore } from '../../stores/uiStore'
import { useChatStore } from '../../stores/chatStore'
import './sidebar.css'

const activities = [
  { id: 'files' as const, icon: Files, label: 'Explorer' },
  { id: 'search' as const, icon: Search, label: 'Search' },
  { id: 'git' as const, icon: GitBranch, label: 'Source Control' },
  { id: 'extensions' as const, icon: Blocks, label: 'Extensions' },
]

export function ActivityBar() {
  const { sidebarPanel, setSidebarPanel } = useUIStore()
  const { toggleChat, chatVisible } = useChatStore()

  return (
    <div className="activity-bar">
      <div className="activity-bar-top">
        {activities.map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            className={`activity-btn ${sidebarPanel === id ? 'active' : ''}`}
            onClick={() => setSidebarPanel(id)}
            title={label}
          >
            <Icon size={22} strokeWidth={1.5} />
            {sidebarPanel === id && <div className="activity-indicator" />}
          </button>
        ))}
      </div>

      <div className="activity-bar-bottom">
        <button
          className={`activity-btn ${chatVisible ? 'active' : ''}`}
          onClick={toggleChat}
          title="AI Chat (Ctrl+L)"
        >
          <MessageSquare size={22} strokeWidth={1.5} />
          {chatVisible && <div className="activity-indicator" />}
        </button>
        <button
          className={`activity-btn ${sidebarPanel === 'settings' ? 'active' : ''}`}
          onClick={() => setSidebarPanel('settings')}
          title="Settings"
        >
          <Settings size={22} strokeWidth={1.5} />
          {sidebarPanel === 'settings' && <div className="activity-indicator" />}
        </button>
      </div>
    </div>
  )
}
