import { useCallback, useEffect, useState, useRef } from 'react'
import { FolderOpen, FolderPlus, FilePlus, RefreshCw } from 'lucide-react'
import { FileTreeItem } from './FileTreeItem'
import { ContextMenu, ContextMenuItem } from './ContextMenu'
import { useFileStore } from '../../stores/fileStore'
import { useEditorStore } from '../../stores/editorStore'
import './fileExplorer.css'

export function FileExplorer() {
  const { workspaces, setRootPath } = useFileStore()

  const handleOpenFolder = async () => {
    const folderPath = await window.electronAPI.openFolder()
    if (folderPath) {
      useFileStore.getState().addWorkspace(folderPath)
    }
  }

  if (workspaces.length === 0) {
    return (
      <div className="file-explorer-empty">
        <div className="empty-state">
          <FolderOpen size={48} strokeWidth={1} className="empty-icon" />
          <p className="empty-title">No Folder Open</p>
          <p className="empty-desc">Open a folder to start editing</p>
          <button className="open-folder-btn" onClick={handleOpenFolder}>
            <FolderPlus size={16} />
            Open Folder
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="file-explorer">
      <div className="file-explorer-toolbar">
        <span className="project-name truncate">Workspaces</span>
        <div className="toolbar-actions">
          <button
            className="toolbar-btn"
            title="Add Folder to Workspace"
            onClick={handleOpenFolder}
          >
            <FolderPlus size={14} />
          </button>
        </div>
      </div>

      <div className="file-tree">
        {workspaces.map(workspace => (
          <WorkspaceRoot key={workspace.path} workspace={workspace} />
        ))}
      </div>
    </div>
  )
}

function WorkspaceRoot({ workspace }: { workspace: { path: string, name: string } }) {
  const [entries, setEntries] = useState<FileEntry[]>([])
  const [contextMenu, setContextMenu] = useState<{ x: number, y: number, entry: FileEntry | null } | null>(null)
  const [creatingItem, setCreatingItem] = useState<{ parentPath: string, type: 'file' | 'folder' } | null>(null)
  const [renamingPath, setRenamingPath] = useState<string | null>(null)

  const { expandedDirs, toggleDir } = useFileStore()
  const isExpanded = expandedDirs.has(workspace.path)

  const loadDirectory = useCallback(async (dirPath: string) => {
    return await window.electronAPI.readDirectory(dirPath)
  }, [])

  const loadRoot = useCallback(async () => {
    const items = await loadDirectory(workspace.path)
    setEntries(items)
  }, [workspace.path, loadDirectory])

  useEffect(() => {
    if (isExpanded) {
      loadRoot()
    }
  }, [isExpanded, loadRoot])

  useEffect(() => {
    const unsubscribe = window.electronAPI.onFsChanged((data) => {
      if (data.path.startsWith(workspace.path)) {
        useFileStore.getState().triggerRefresh()
        if (isExpanded) loadRoot()
      }
    })
    return () => unsubscribe()
  }, [workspace.path, isExpanded, loadRoot])

  const handleFileClick = async (filePath: string, fileName: string) => {
    const content = await window.electronAPI.readFile(filePath)
    if (content !== null) {
      useEditorStore.getState().openFile(filePath, fileName, content)
    }
  }

  const handleContextMenu = (e: React.MouseEvent, entry: FileEntry | null) => {
    e.preventDefault()
    e.stopPropagation()
    setContextMenu({ x: e.clientX, y: e.clientY, entry })
  }

  const handleNewFile = (parentPath: string) => {
    setCreatingItem({ parentPath, type: 'file' })
    useFileStore.getState().expandDir(parentPath)
    setContextMenu(null)
  }

  const handleNewFolder = (parentPath: string) => {
    setCreatingItem({ parentPath, type: 'folder' })
    useFileStore.getState().expandDir(parentPath)
    setContextMenu(null)
  }

  const handleCreateItem = async (name: string) => {
    if (!creatingItem || !name.trim()) {
      setCreatingItem(null)
      return
    }
    const fullPath = `${creatingItem.parentPath}${
      creatingItem.parentPath.endsWith('\\') || creatingItem.parentPath.endsWith('/') ? '' : '\\'
    }${name}`

    if (creatingItem.type === 'file') {
      await window.electronAPI.createFile(fullPath)
    } else {
      await window.electronAPI.createDirectory(fullPath)
    }
    setCreatingItem(null)
    loadRoot()
  }

  const handleDelete = async (targetPath: string) => {
    const ok = confirm(`Delete "${targetPath.split(/[\\/]/).pop()}"?`)
    if (!ok) return
    await window.electronAPI.deleteItem(targetPath)
    useEditorStore.getState().closeFile(targetPath)
    setContextMenu(null)
    loadRoot()
  }

  const handleRename = (targetPath: string) => {
    setRenamingPath(targetPath)
    setContextMenu(null)
  }

  const handleRenameSubmit = async (oldPath: string, newName: string) => {
    if (!newName.trim()) {
      setRenamingPath(null)
      return
    }
    const parts = oldPath.split(/[\\/]/)
    parts.pop()
    const newPath = [...parts, newName].join('\\')
    await window.electronAPI.renameItem(oldPath, newPath)
    setRenamingPath(null)
    loadRoot()
  }

  const handleDropRoot = async (e: React.DragEvent) => {
    e.preventDefault()
    const draggedPath = e.dataTransfer.getData('text/plain')
    if (!draggedPath) return
    const fileName = draggedPath.split(/[\\/]/).pop()
    if (!fileName) return
    const targetPath = `${workspace.path}\\${fileName}`
    if (draggedPath === targetPath) return
    await window.electronAPI.renameItem(draggedPath, targetPath)
    useFileStore.getState().triggerRefresh()
    loadRoot()
  }

  return (
    <div className="workspace-root">
      <div 
        className="tree-item root-item" 
        onClick={() => toggleDir(workspace.path)}
        onContextMenu={(e) => handleContextMenu(e, null)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDropRoot}
      >
        <span className="tree-chevron">
          {isExpanded ? <FolderOpen size={14} /> : <FolderOpen size={14} />}
        </span>
        <span className="tree-label truncate bold">{workspace.name}</span>
        <div className="root-actions" onClick={e => e.stopPropagation()}>
          <button className="toolbar-btn" onClick={() => handleNewFile(workspace.path)}><FilePlus size={14}/></button>
          <button className="toolbar-btn" onClick={() => handleNewFolder(workspace.path)}><FolderPlus size={14}/></button>
          <button className="toolbar-btn" onClick={() => useFileStore.getState().removeWorkspace(workspace.path)}><RefreshCw size={14} className="close-ws-icon" /></button>
        </div>
      </div>

      {isExpanded && (
        <div className="tree-children">
          {creatingItem && creatingItem.parentPath === workspace.path && (
            <InlineInput
              type={creatingItem.type}
              onSubmit={handleCreateItem}
              onCancel={() => setCreatingItem(null)}
            />
          )}
          {entries.map((entry) => (
            <FileTreeItem
              key={entry.path}
              entry={entry}
              depth={1}
              onFileClick={handleFileClick}
              loadDirectory={loadDirectory}
              onContextMenu={handleContextMenu}
              renamingPath={renamingPath}
              onRenameStart={handleRename}
              onRenameSubmit={handleRenameSubmit}
              onCancelRename={() => setRenamingPath(null)}
              refreshTree={loadRoot}
            />
          ))}
        </div>
      )}

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          onClose={() => setContextMenu(null)}
          items={getContextMenuItems(contextMenu.entry, workspace.path, handleNewFile, handleNewFolder, handleDelete, handleRename)}
        />
      )}
    </div>
  )
}

function getContextMenuItems(
  entry: FileEntry | null,
  rootPath: string,
  onNewFile: (path: string) => void,
  onNewFolder: (path: string) => void,
  onDelete: (path: string) => void,
  onRename: (path: string) => void
): ContextMenuItem[] {
  if (!entry) {
    return [
      { label: 'New File', action: () => onNewFile(rootPath) },
      { label: 'New Folder', action: () => onNewFolder(rootPath) },
    ]
  }

  const items: ContextMenuItem[] = []

  if (entry.isDirectory) {
    items.push({ label: 'New File', action: () => onNewFile(entry.path) })
    items.push({ label: 'New Folder', action: () => onNewFolder(entry.path) })
    items.push({ type: 'separator' })
  }

  items.push({ label: 'Rename', action: () => onRename(entry.path) })
  items.push({ label: 'Delete', action: () => onDelete(entry.path), danger: true })

  return items
}

function InlineInput({
  type,
  onSubmit,
  onCancel,
}: {
  type: 'file' | 'folder'
  onSubmit: (name: string) => void
  onCancel: () => void
}) {
  const [value, setValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  return (
    <div className="inline-input-row" style={{ paddingLeft: '24px' }}>
      <input
        ref={inputRef}
        className="inline-input"
        type="text"
        placeholder={type === 'file' ? 'filename' : 'foldername'}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onSubmit(value)
          if (e.key === 'Escape') onCancel()
        }}
        onBlur={() => {
          if (value.trim()) onSubmit(value)
          else onCancel()
        }}
      />
    </div>
  )
}
