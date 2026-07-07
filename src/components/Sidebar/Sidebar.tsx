import { CSSProperties } from 'react'
import { FileExplorer } from '../FileExplorer/FileExplorer'
import { SearchPanel } from '../Search/SearchPanel'
import { GitPanel } from '../Git/GitPanel'
import { ExtensionsPanel } from '../Extensions/ExtensionsPanel'
import { SettingsPanel } from '../Settings/SettingsPanel'
import { useUIStore } from '../../stores/uiStore'
import './sidebar.css'

interface SidebarProps {
  style?: CSSProperties
}

export function Sidebar({ style }: SidebarProps) {
  const { sidebarPanel } = useUIStore()

  const titles: Record<string, string> = {
    files: 'EXPLORER',
    search: 'SEARCH',
    git: 'SOURCE CONTROL',
    extensions: 'EXTENSIONS',
    settings: 'SETTINGS',
  }

  return (
    <div className="sidebar" style={style}>
      <div className="sidebar-header">
        <span className="sidebar-title">{titles[sidebarPanel] || ''}</span>
      </div>

      <div className="sidebar-content">
        {sidebarPanel === 'files' && <FileExplorer />}
        {sidebarPanel === 'search' && <SearchPanel />}
        {sidebarPanel === 'git' && <GitPanel />}
        {sidebarPanel === 'extensions' && <ExtensionsPanel />}
        {sidebarPanel === 'settings' && <SettingsPanel />}
      </div>
    </div>
  )
}
