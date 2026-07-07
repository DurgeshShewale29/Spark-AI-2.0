import { useState, useEffect, useCallback, useRef } from 'react'
import {
  ChevronRight,
  ChevronDown,
  File,
  Folder,
  FolderOpen,
} from 'lucide-react'
import { useFileStore } from '../../stores/fileStore'
import { useEditorStore } from '../../stores/editorStore'

// File icon color mapping based on extension
function getFileIconColor(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase() || ''
  const colorMap: Record<string, string> = {
    ts: '#3178c6',
    tsx: '#3178c6',
    js: '#f7df1e',
    jsx: '#f7df1e',
    py: '#3572A5',
    rs: '#dea584',
    go: '#00ADD8',
    java: '#b07219',
    html: '#e34c26',
    css: '#563d7c',
    scss: '#c6538c',
    json: '#a3be8c',
    md: '#519aba',
    yaml: '#cb171e',
    yml: '#cb171e',
    toml: '#9c4221',
    sql: '#e38c00',
    sh: '#89e051',
    dockerfile: '#0db7ed',
    gitignore: '#f05032',
  }
  return colorMap[ext] || 'var(--text-muted)'
}

interface FileTreeItemProps {
  entry: FileEntry
  depth: number
  onFileClick: (path: string, name: string) => void
  loadDirectory: (dirPath: string) => Promise<FileEntry[]>
  onContextMenu?: (e: React.MouseEvent, entry: FileEntry) => void
  renamingPath?: string | null
  onRenameStart?: (path: string) => void
  onRenameSubmit?: (oldPath: string, newName: string) => void
  onCancelRename?: () => void
  refreshTree?: () => void
}

export function FileTreeItem({
  entry,
  depth,
  onFileClick,
  loadDirectory,
  onContextMenu,
  renamingPath,
  onRenameStart,
  onRenameSubmit,
  onCancelRename,
  refreshTree,
}: FileTreeItemProps) {
  const { expandedDirs, toggleDir, refreshVersion } = useFileStore()
  const { activeFilePath } = useEditorStore()
  const [children, setChildren] = useState<FileEntry[]>([])
  const isExpanded = expandedDirs.has(entry.path)
  const isActive = activeFilePath === entry.path
  const isRenaming = renamingPath === entry.path
  const [renameValue, setRenameValue] = useState(entry.name)
  const renameRef = useRef<HTMLInputElement>(null)

  const loadChildren = useCallback(async () => {
    if (entry.isDirectory && isExpanded) {
      const items = await loadDirectory(entry.path)
      setChildren(items)
    }
  }, [entry.path, entry.isDirectory, isExpanded, loadDirectory])

  useEffect(() => {
    loadChildren()
  }, [loadChildren, refreshVersion])

  useEffect(() => {
    if (isRenaming) {
      setRenameValue(entry.name)
      setTimeout(() => {
        renameRef.current?.focus()
        renameRef.current?.select()
      }, 0)
    }
  }, [isRenaming, entry.name])

  const handleClick = () => {
    if (isRenaming) return
    if (entry.isDirectory) {
      toggleDir(entry.path)
    } else {
      onFileClick(entry.path, entry.name)
    }
  }

  const [isDragOver, setIsDragOver] = useState(false)

  const handleContextMenuLocal = (e: React.MouseEvent) => {
    e.stopPropagation()
    onContextMenu?.(e, entry)
  }

  const handleDragStart = (e: React.DragEvent) => {
    e.stopPropagation()
    e.dataTransfer.setData('text/plain', entry.path)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    e.dataTransfer.dropEffect = 'move'
    if (entry.isDirectory) {
      setIsDragOver(true)
    }
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.stopPropagation()
    setIsDragOver(false)
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)
    const draggedPath = e.dataTransfer.getData('text/plain')
    if (!draggedPath || draggedPath === entry.path) return

    // Can only drop into folders
    if (!entry.isDirectory) return

    const fileName = draggedPath.split(/[\\/]/).pop()
    if (!fileName) return
    const targetPath = `${entry.path}\\${fileName}`

    if (draggedPath === targetPath) return

    await window.electronAPI.renameItem(draggedPath, targetPath)
    useFileStore.getState().triggerRefresh()
    refreshTree?.()
  }

  return (
    <div className="tree-item-wrapper">
      <div
        className={`tree-item ${isActive ? 'active' : ''} ${isDragOver ? 'drag-over' : ''}`}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        tabIndex={0}
        onClick={handleClick}
        onContextMenu={handleContextMenuLocal}
        onKeyDown={(e) => {
          if (e.key === 'F2') {
            e.preventDefault()
            e.stopPropagation()
            onRenameStart?.(entry.path)
          }
        }}
        draggable={true}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {entry.isDirectory ? (
          <>
            <span className="tree-chevron">
              {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </span>
            {isExpanded ? (
              <FolderOpen size={16} className="tree-icon folder-open" />
            ) : (
              <Folder size={16} className="tree-icon folder" />
            )}
          </>
        ) : (
          <>
            <span className="tree-chevron" style={{ visibility: 'hidden' }}>
              <ChevronRight size={14} />
            </span>
            <File
              size={16}
              className="tree-icon file"
              style={{ color: getFileIconColor(entry.name) }}
            />
          </>
        )}

        {isRenaming ? (
          <input
            ref={renameRef}
            className="inline-input tree-rename-input"
            type="text"
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onRenameSubmit?.(entry.path, renameValue)
              if (e.key === 'Escape') onCancelRename?.()
            }}
            onBlur={() => {
              if (renameValue.trim() && renameValue !== entry.name) {
                onRenameSubmit?.(entry.path, renameValue)
              } else {
                onCancelRename?.()
              }
            }}
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className="tree-label truncate">{entry.name}</span>
        )}
      </div>

      {isExpanded && entry.isDirectory && (
        <div className="tree-children">
          {children.map((child) => (
            <FileTreeItem
              key={child.path}
              entry={child}
              depth={depth + 1}
              onFileClick={onFileClick}
              loadDirectory={loadDirectory}
              onContextMenu={onContextMenu}
              renamingPath={renamingPath}
              onRenameStart={onRenameStart}
              onRenameSubmit={onRenameSubmit}
              onCancelRename={onCancelRename}
              refreshTree={refreshTree}
            />
          ))}
        </div>
      )}
    </div>
  )
}
