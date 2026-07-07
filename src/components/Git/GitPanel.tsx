import { useState, useEffect, useCallback } from 'react'
import {
  GitBranch,
  RefreshCw,
  FileText,
  FilePlus2,
  FileX2,
  FilePen,
  FileQuestion,
  Loader2,
} from 'lucide-react'
import { useFileStore } from '../../stores/fileStore'
import { useEditorStore } from '../../stores/editorStore'
import './git.css'

const statusIcons: Record<string, { icon: typeof FileText; color: string; label: string }> = {
  modified: { icon: FilePen, color: '#e5c07b', label: 'M' },
  added: { icon: FilePlus2, color: '#98c379', label: 'A' },
  deleted: { icon: FileX2, color: '#e06c75', label: 'D' },
  untracked: { icon: FileQuestion, color: '#56b6c2', label: 'U' },
  renamed: { icon: FileText, color: '#61afef', label: 'R' },
}

export function GitPanel() {
  const { rootPath } = useFileStore()
  const [gitStatus, setGitStatus] = useState<GitStatus | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const loadStatus = useCallback(async () => {
    if (!rootPath) return
    setIsLoading(true)
    try {
      const status = await window.electronAPI.gitStatus(rootPath)
      setGitStatus(status)
    } catch (err) {
      console.error('Git status error:', err)
    } finally {
      setIsLoading(false)
    }
  }, [rootPath])

  useEffect(() => {
    loadStatus()
  }, [loadStatus])

  const handleFileClick = async (file: GitFileStatus) => {
    const content = await window.electronAPI.readFile(file.fullPath)
    if (content !== null) {
      const name = file.path.split(/[\\/]/).pop() || file.path
      useEditorStore.getState().openFile(file.fullPath, name, content)
    }
  }

  if (!rootPath) {
    return (
      <div className="git-panel-empty">
        <GitBranch size={32} strokeWidth={1} />
        <p>Open a folder to view source control</p>
      </div>
    )
  }

  if (gitStatus && !gitStatus.isRepo) {
    return (
      <div className="git-panel-empty">
        <GitBranch size={32} strokeWidth={1} />
        <p>Not a Git repository</p>
        <span className="git-hint">Initialize a repository to track changes</span>
      </div>
    )
  }

  return (
    <div className="git-panel">
      <div className="git-header">
        <div className="git-branch-info">
          <GitBranch size={14} />
          <span className="git-branch-name">{gitStatus?.branch || 'main'}</span>
        </div>
        <button
          className="git-refresh-btn"
          onClick={loadStatus}
          disabled={isLoading}
          title="Refresh"
        >
          {isLoading ? (
            <Loader2 size={14} className="git-spinner" />
          ) : (
            <RefreshCw size={14} />
          )}
        </button>
      </div>

      {gitStatus && gitStatus.files.length === 0 && (
        <div className="git-clean">
          <span>✓ Working tree clean</span>
        </div>
      )}

      {gitStatus && gitStatus.files.length > 0 && (
        <div className="git-changes">
          <div className="git-section-header">
            <span>Changes</span>
            <span className="git-change-count">{gitStatus.files.length}</span>
          </div>
          <div className="git-file-list">
            {gitStatus.files.map((file) => {
              const statusInfo = statusIcons[file.status] || statusIcons.modified
              const StatusIcon = statusInfo.icon
              return (
                <div
                  key={file.path}
                  className="git-file-item"
                  onClick={() => handleFileClick(file)}
                >
                  <StatusIcon size={14} style={{ color: statusInfo.color }} />
                  <span className="git-file-path truncate">{file.path}</span>
                  <span
                    className="git-status-badge"
                    style={{ color: statusInfo.color }}
                  >
                    {statusInfo.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
