import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { File, Search } from 'lucide-react'
import { useFileStore } from '../../stores/fileStore'
import { useEditorStore } from '../../stores/editorStore'
import './quickOpen.css'

interface FileItem {
  name: string
  path: string
  relativePath: string
}

export function QuickOpen({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('')
  const [allFiles, setAllFiles] = useState<FileItem[]>([])
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const inputRef = useRef<HTMLInputElement>(null)
  const { rootPath } = useFileStore()

  // Recursively collect all files on mount
  useEffect(() => {
    if (!rootPath || !window.electronAPI) return

    const skipDirs = new Set([
      'node_modules', '.git', 'dist', 'build', '.next',
      '__pycache__', '.vscode', 'coverage', 'dist-electron',
    ])

    const files: FileItem[] = []

    async function collectFiles(dirPath: string) {
      try {
        const entries = await window.electronAPI.readDirectory(dirPath)
        for (const entry of entries) {
          if (entry.isDirectory) {
            if (!skipDirs.has(entry.name) && !entry.name.startsWith('.')) {
              await collectFiles(entry.path)
            }
          } else {
            const relativePath = entry.path
              .replace(rootPath!, '')
              .replace(/^[\\/]/, '')
            files.push({
              name: entry.name,
              path: entry.path,
              relativePath,
            })
          }
        }
      } catch { /* skip unreadable dirs */ }
    }

    collectFiles(rootPath).then(() => {
      setAllFiles(files)
      setIsLoading(false)
    })
  }, [rootPath])

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  // Fuzzy filter
  const filtered = useMemo(() => {
    if (!query.trim()) return allFiles.slice(0, 50)

    const lowerQuery = query.toLowerCase()
    const scored = allFiles
      .map((file) => {
        const lowerName = file.name.toLowerCase()
        const lowerPath = file.relativePath.toLowerCase()

        let score = 0
        // Exact name match
        if (lowerName === lowerQuery) score += 100
        // Name starts with query
        else if (lowerName.startsWith(lowerQuery)) score += 50
        // Name contains query
        else if (lowerName.includes(lowerQuery)) score += 30
        // Path contains query
        else if (lowerPath.includes(lowerQuery)) score += 10
        // Fuzzy match on characters
        else {
          let qi = 0
          for (let i = 0; i < lowerPath.length && qi < lowerQuery.length; i++) {
            if (lowerPath[i] === lowerQuery[qi]) qi++
          }
          if (qi === lowerQuery.length) score += 5
        }

        return { file, score }
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 50)

    return scored.map((s) => s.file)
  }, [query, allFiles])

  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  const openFile = useCallback(
    async (file: FileItem) => {
      const content = await window.electronAPI.readFile(file.path)
      if (content !== null) {
        useEditorStore.getState().openFile(file.path, file.name, content)
      }
      onClose()
    },
    [onClose]
  )

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((i) => Math.min(i + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (filtered[selectedIndex]) openFile(filtered[selectedIndex])
    } else if (e.key === 'Escape') {
      onClose()
    }
  }

  // File icon color
  const getIconColor = (name: string) => {
    const ext = name.split('.').pop()?.toLowerCase() || ''
    const colors: Record<string, string> = {
      ts: '#3178c6', tsx: '#3178c6', js: '#f7df1e', jsx: '#f7df1e',
      py: '#3572A5', rs: '#dea584', go: '#00ADD8', html: '#e34c26',
      css: '#563d7c', json: '#a3be8c', md: '#519aba', yml: '#cb171e',
      yaml: '#cb171e', sql: '#e38c00', sh: '#89e051',
    }
    return colors[ext] || 'var(--text-muted)'
  }

  if (!rootPath) {
    onClose()
    return null
  }

  return (
    <div className="quick-open-overlay" onClick={onClose}>
      <div className="quick-open" onClick={(e) => e.stopPropagation()}>
        <div className="quick-open-input-wrapper">
          <Search size={16} className="quick-open-icon" />
          <input
            ref={inputRef}
            className="quick-open-input"
            type="text"
            placeholder="Search files by name..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
          />
        </div>

        <div className="quick-open-results">
          {isLoading ? (
            <div className="quick-open-loading">Indexing files...</div>
          ) : filtered.length === 0 ? (
            <div className="quick-open-empty">No files found</div>
          ) : (
            filtered.map((file, index) => (
              <div
                key={file.path}
                className={`quick-open-item ${index === selectedIndex ? 'selected' : ''}`}
                onClick={() => openFile(file)}
                onMouseEnter={() => setSelectedIndex(index)}
              >
                <File size={14} style={{ color: getIconColor(file.name), flexShrink: 0 }} />
                <span className="quick-open-name">{file.name}</span>
                <span className="quick-open-path truncate">{file.relativePath}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
