import { useState, useCallback, useRef } from 'react'
import {
  Search,
  X,
  FileText,
  CaseSensitive,
  Regex,
  Loader2,
} from 'lucide-react'
import { useFileStore } from '../../stores/fileStore'
import { useEditorStore } from '../../stores/editorStore'
import './search.css'

interface GroupedResults {
  [filePath: string]: {
    fileName: string
    matches: SearchResult[]
  }
}

export function SearchPanel() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [caseSensitive, setCaseSensitive] = useState(false)
  const [useRegex, setUseRegex] = useState(false)
  const [globFilter, setGlobFilter] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [expandedFiles, setExpandedFiles] = useState<Set<string>>(new Set())
  const { workspaces } = useFileStore()
  const debounceRef = useRef<ReturnType<typeof setTimeout>>()

  const performSearch = useCallback(
    async (searchQuery: string, currentGlob = globFilter) => {
      if (!searchQuery.trim() || workspaces.length === 0) {
        setResults([])
        return
      }

      setIsSearching(true)
      try {
        const allResults: SearchResult[] = []
        for (const workspace of workspaces) {
          const searchResults = await window.electronAPI.searchFiles(workspace.path, searchQuery, {
            caseSensitive,
            regex: useRegex,
            glob: currentGlob.trim(),
          })
          allResults.push(...searchResults)
        }
        
        setResults(allResults)
        // Auto-expand all file groups
        const files = new Set(allResults.map((r) => r.filePath))
        setExpandedFiles(files)
      } catch (err) {
        console.error('Search error:', err)
        setResults([])
      } finally {
        setIsSearching(false)
      }
    },
    [workspaces, caseSensitive, useRegex, globFilter]
  )

  const handleInputChange = (value: string) => {
    setQuery(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => performSearch(value), 300)
  }

  const handleGlobChange = (value: string) => {
    setGlobFilter(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => performSearch(query, value), 300)
  }

  const handleResultClick = async (result: SearchResult) => {
    const content = await window.electronAPI.readFile(result.filePath)
    if (content !== null) {
      useEditorStore.getState().openFile(result.filePath, result.fileName, content)
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('go-to-line', { 
          detail: { path: result.filePath, line: result.line, column: result.column + 1 }
        }))
      }, 100) // Small delay to ensure editor is mounted and file is active
    }
  }

  const toggleFile = (filePath: string) => {
    setExpandedFiles((prev) => {
      const next = new Set(prev)
      if (next.has(filePath)) next.delete(filePath)
      else next.add(filePath)
      return next
    })
  }

  // Group results by file
  const grouped: GroupedResults = {}
  for (const result of results) {
    if (!grouped[result.filePath]) {
      grouped[result.filePath] = { fileName: result.fileName, matches: [] }
    }
    grouped[result.filePath].matches.push(result)
  }

  const fileCount = Object.keys(grouped).length

  if (workspaces.length === 0) {
    return (
      <div className="search-panel-empty">
        <p>Open a folder to search</p>
      </div>
    )
  }

  return (
    <div className="search-panel">
      <div className="search-input-area">
        <div className="search-input-wrapper">
          <Search size={14} className="search-icon" />
          <input
            className="search-input"
            type="text"
            placeholder="Search files..."
            value={query}
            onChange={(e) => handleInputChange(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && performSearch(query)}
          />
          {query && (
            <button className="search-clear" onClick={() => { setQuery(''); setResults([]) }}>
              <X size={12} />
            </button>
          )}
        </div>
        <div className="search-options">
          <button
            className={`search-option-btn ${caseSensitive ? 'active' : ''}`}
            onClick={() => setCaseSensitive(!caseSensitive)}
            title="Match Case"
          >
            <CaseSensitive size={14} />
          </button>
          <button
            className={`search-option-btn ${useRegex ? 'active' : ''}`}
            onClick={() => setUseRegex(!useRegex)}
            title="Use Regular Expression"
          >
            <Regex size={14} />
          </button>
          <button
            className={`search-option-btn ${showFilters ? 'active' : ''}`}
            onClick={() => setShowFilters(!showFilters)}
            title="Toggle Search Filters"
          >
            ...
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="search-filter-area">
          <input
            className="search-input"
            type="text"
            placeholder="files to include (e.g. *.ts, src/)"
            value={globFilter}
            onChange={(e) => handleGlobChange(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && performSearch(query)}
          />
        </div>
      )}

      {isSearching && (
        <div className="search-status">
          <Loader2 size={14} className="search-spinner" />
          <span>Searching...</span>
        </div>
      )}

      {!isSearching && query && results.length === 0 && (
        <div className="search-status muted">No results found</div>
      )}

      {!isSearching && results.length > 0 && (
        <div className="search-summary">
          {results.length} results in {fileCount} files
        </div>
      )}

      <div className="search-results">
        {Object.entries(grouped).map(([filePath, group]) => (
          <div key={filePath} className="search-file-group">
            <div className="search-file-header" onClick={() => toggleFile(filePath)}>
              <FileText size={14} className="search-file-icon" />
              <span className="search-file-name truncate">{group.fileName}</span>
              <span className="search-match-count">{group.matches.length}</span>
            </div>
            {expandedFiles.has(filePath) &&
              group.matches.map((match, idx) => (
                <div
                  key={idx}
                  className="search-result-line"
                  onClick={() => handleResultClick(match)}
                >
                  <span className="result-line-num">{match.line}</span>
                  <span className="result-content">{match.content}</span>
                </div>
              ))}
          </div>
        ))}
      </div>
    </div>
  )
}
