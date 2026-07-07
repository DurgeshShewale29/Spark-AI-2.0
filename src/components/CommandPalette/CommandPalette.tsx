import { useState, useEffect, useRef, useMemo } from 'react'
import {
  Search,
  FileText,
  Terminal,
  Settings,
  Moon,
  Sun,
  FolderOpen,
  Palette,
  Sidebar as SidebarIcon,
  PanelBottom,
  Command,
  MessageSquare,
} from 'lucide-react'
import { useUIStore } from '../../stores/uiStore'
import { useFileStore } from '../../stores/fileStore'
import { useChatStore } from '../../stores/chatStore'
import './commandPalette.css'

interface CommandItem {
  id: string
  label: string
  category: string
  icon: React.ReactNode
  shortcut?: string
  action: () => void
}

export function CommandPalette() {
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const [selectedIndex, setSelectedIndex] = useState(0)

  const { toggleCommandPalette, toggleTheme, toggleSidebar, togglePanel, theme, setSidebarPanel } = useUIStore()
  const { setRootPath } = useFileStore()
  const { toggleChat } = useChatStore()

  const commands: CommandItem[] = useMemo(
    () => [
      {
        id: 'open-folder',
        label: 'Open Folder',
        category: 'File',
        icon: <FolderOpen size={16} />,
        shortcut: 'Ctrl+O',
        action: async () => {
          const path = await window.electronAPI.openFolder()
          if (path) setRootPath(path)
          toggleCommandPalette()
        },
      },
      {
        id: 'open-folder-new-window',
        label: 'Open Folder in New Window',
        category: 'File',
        icon: <FolderOpen size={16} />,
        shortcut: 'Ctrl+Shift+O',
        action: async () => {
          await window.electronAPI.openInNewWindow()
          toggleCommandPalette()
        },
      },
      {
        id: 'toggle-theme',
        label: theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme',
        category: 'View',
        icon: theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />,
        action: () => {
          toggleTheme()
          toggleCommandPalette()
        },
      },
      {
        id: 'toggle-sidebar',
        label: 'Toggle Sidebar',
        category: 'View',
        icon: <SidebarIcon size={16} />,
        shortcut: 'Ctrl+B',
        action: () => {
          toggleSidebar()
          toggleCommandPalette()
        },
      },
      {
        id: 'toggle-terminal',
        label: 'Toggle Terminal',
        category: 'View',
        icon: <Terminal size={16} />,
        shortcut: 'Ctrl+Shift+`',
        action: () => {
          togglePanel()
          toggleCommandPalette()
        },
      },
      {
        id: 'toggle-panel',
        label: 'Toggle Bottom Panel',
        category: 'View',
        icon: <PanelBottom size={16} />,
        action: () => {
          togglePanel()
          toggleCommandPalette()
        },
      },
      {
        id: 'command-palette',
        label: 'Command Palette',
        category: 'View',
        icon: <Command size={16} />,
        shortcut: 'Ctrl+Shift+P',
        action: () => toggleCommandPalette(),
      },
      {
        id: 'toggle-chat',
        label: 'Toggle AI Chat',
        category: 'AI',
        icon: <MessageSquare size={16} />,
        shortcut: 'Ctrl+L',
        action: () => {
          toggleChat()
          toggleCommandPalette()
        },
      },
      {
        id: 'focus-search',
        label: 'Search in Files',
        category: 'Search',
        icon: <Search size={16} />,
        shortcut: 'Ctrl+Shift+F',
        action: () => {
          setSidebarPanel('search')
          toggleCommandPalette()
        },
      },
    ],
    [theme, toggleTheme, toggleSidebar, togglePanel, toggleCommandPalette, setRootPath, toggleChat, setSidebarPanel]
  )

  const filteredCommands = useMemo(() => {
    if (!query.trim()) return commands
    const lowerQuery = query.toLowerCase()
    return commands.filter(
      (cmd) =>
        cmd.label.toLowerCase().includes(lowerQuery) ||
        cmd.category.toLowerCase().includes(lowerQuery)
    )
  }, [query, commands])

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((i) => Math.min(i + 1, filteredCommands.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      filteredCommands[selectedIndex]?.action()
    } else if (e.key === 'Escape') {
      toggleCommandPalette()
    }
  }

  return (
    <div className="command-palette-overlay" onClick={toggleCommandPalette}>
      <div className="command-palette" onClick={(e) => e.stopPropagation()}>
        <div className="palette-input-wrapper">
          <Search size={16} className="palette-search-icon" />
          <input
            ref={inputRef}
            className="palette-input"
            type="text"
            placeholder="Type a command..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
          />
        </div>

        <div className="palette-results">
          {filteredCommands.length === 0 ? (
            <div className="palette-empty">No commands found</div>
          ) : (
            filteredCommands.map((cmd, index) => (
              <div
                key={cmd.id}
                className={`palette-item ${index === selectedIndex ? 'selected' : ''}`}
                onClick={cmd.action}
                onMouseEnter={() => setSelectedIndex(index)}
              >
                <span className="palette-item-icon">{cmd.icon}</span>
                <span className="palette-item-label">{cmd.label}</span>
                <span className="palette-item-category">{cmd.category}</span>
                {cmd.shortcut && (
                  <span className="palette-item-shortcut">{cmd.shortcut}</span>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
