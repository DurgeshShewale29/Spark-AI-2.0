import { useEffect, useRef, useState, CSSProperties } from 'react'
import { Plus, X, Terminal as TerminalIcon, SplitSquareHorizontal, ChevronDown, Search, ArrowUp, ArrowDown, EyeOff } from 'lucide-react'
import { useUIStore } from '../../stores/uiStore'
import { useTerminalStore } from '../../stores/terminalStore'
import { useEditorStore } from '../../stores/editorStore'
import { useFileStore } from '../../stores/fileStore'
import './terminal.css'

interface TerminalPanelProps {
  style?: CSSProperties
}

const PROFILES = [
  { id: 'powershell', name: 'PowerShell' },
  { id: 'cmd', name: 'Command Prompt' },
  { id: 'wsl', name: 'WSL' },
  { id: 'gitbash', name: 'Git Bash' }
]

export function TerminalPanel({ style }: TerminalPanelProps) {
  const { 
    groups, 
    activeGroupId, 
    setActiveGroupId, 
    createTerminalGroup, 
    closeGroup, 
    closeInstance, 
    splitActiveTerminal,
    renameGroup,
    toggleBackground
  } = useTerminalStore()
  
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null)
  const [editingTitle, setEditingTitle] = useState('')

  const foregroundGroups = groups.filter(g => !g.isBackground)

  return (
    <div className="terminal-panel" style={style}>
      <div className="terminal-header">
        <div className="terminal-tabs-bar">
          {foregroundGroups.map((group) => (
            <div
              key={group.id}
              className={`terminal-tab ${group.id === activeGroupId ? 'active' : ''}`}
              onClick={() => {
                if (editingGroupId !== group.id) setActiveGroupId(group.id)
              }}
              onDoubleClick={() => {
                setEditingGroupId(group.id)
                setEditingTitle(group.title)
              }}
            >
              <TerminalIcon size={12} />
              
              {editingGroupId === group.id ? (
                <input
                  className="terminal-rename-input"
                  value={editingTitle}
                  onChange={(e) => setEditingTitle(e.target.value)}
                  onBlur={() => {
                    if (editingTitle.trim()) renameGroup(group.id, editingTitle.trim())
                    setEditingGroupId(null)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      if (editingTitle.trim()) renameGroup(group.id, editingTitle.trim())
                      setEditingGroupId(null)
                    } else if (e.key === 'Escape') {
                      setEditingGroupId(null)
                    }
                  }}
                  autoFocus
                />
              ) : (
                <span className="truncate">{group.title}</span>
              )}

              <button
                className="terminal-tab-close"
                onClick={(e) => {
                  e.stopPropagation()
                  toggleBackground(group.id)
                }}
                title="Send to Background"
              >
                <EyeOff size={10} />
              </button>
              <button
                className="terminal-tab-close"
                onClick={(e) => {
                  e.stopPropagation()
                  closeGroup(group.id)
                }}
                title="Close Terminal"
              >
                <X size={10} />
              </button>
            </div>
          ))}
        </div>
        <div className="terminal-add-container" style={{ position: 'relative' }}>
          <button className="terminal-add-btn" onClick={() => createTerminalGroup('powershell')} title="New Terminal">
            <Plus size={14} />
          </button>
          <button className="terminal-add-btn dropdown-btn" onClick={() => setShowProfileMenu(!showProfileMenu)}>
            <ChevronDown size={14} />
          </button>
          {showProfileMenu && (
            <div className="profile-menu">
              {PROFILES.map(p => (
                <div key={p.id} className="profile-item" onClick={() => {
                  createTerminalGroup(p.id)
                  setShowProfileMenu(false)
                }}>
                  {p.name}
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="terminal-panel-actions">
          <button 
            className="terminal-panel-action-btn"
            onClick={splitActiveTerminal}
            title="Split Terminal"
          >
            <SplitSquareHorizontal size={14} />
          </button>
          <button 
            className="terminal-panel-action-btn terminal-panel-close" 
            onClick={() => useUIStore.getState().togglePanel()}
            title="Close Panel (Ctrl+`)"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      <div className="terminal-body">
        {groups.map((group) => (
          <div
            key={group.id}
            className="terminal-group-container"
            style={{ 
              display: (group.id === activeGroupId && !group.isBackground) ? 'flex' : 'none' 
            }}
          >
            {group.instances.map((inst, index) => (
              <div key={inst.id} className="terminal-split-pane">
                {group.instances.length > 1 && (
                  <div className="terminal-split-header">
                    <span className="terminal-split-title">{inst.profile}</span>
                    <button className="terminal-split-close" onClick={() => closeInstance(group.id, inst.id)}>
                      <X size={12} />
                    </button>
                  </div>
                )}
                <TerminalView id={inst.id} profile={inst.profile} />
                {index < group.instances.length - 1 && <div className="terminal-split-divider" />}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

function TerminalView({ id, profile }: { id: string, profile: string }) {
  const termRef = useRef<HTMLDivElement>(null)
  const xtermRef = useRef<any>(null)
  const fitAddonRef = useRef<any>(null)
  const searchAddonRef = useRef<any>(null)
  const initialized = useRef(false)
  
  const [showSearch, setShowSearch] = useState(false)
  const [searchText, setSearchText] = useState('')

  useEffect(() => {
    if (initialized.current || !termRef.current) return
    initialized.current = true

    const initTerminal = async () => {
      try {
        if (!window.electronAPI) return

        const { Terminal } = await import('@xterm/xterm')
        const { FitAddon } = await import('@xterm/addon-fit')
        const { WebLinksAddon } = await import('@xterm/addon-web-links')
        const { SearchAddon } = await import('@xterm/addon-search')

        await import('@xterm/xterm/css/xterm.css')

        const fitAddon = new FitAddon()
        const webLinksAddon = new WebLinksAddon()
        const searchAddon = new SearchAddon()

        const terminal = new Terminal({
          fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
          fontSize: 13,
          lineHeight: 1.4,
          cursorBlink: true,
          cursorStyle: 'bar',
          macOptionIsMeta: true,
          theme: {
            background: '#0a0a12',
            foreground: '#abb2bf',
            cursor: '#6c5ce7',
            cursorAccent: '#0a0a12',
            selectionBackground: 'rgba(108, 92, 231, 0.3)',
            black: '#1e1e2e',
            red: '#e06c75',
            green: '#98c379',
            yellow: '#e5c07b',
            blue: '#61afef',
            magenta: '#c678dd',
            cyan: '#56b6c2',
            white: '#abb2bf',
            brightBlack: '#5c6370',
            brightRed: '#e06c75',
            brightGreen: '#98c379',
            brightYellow: '#e5c07b',
            brightBlue: '#61afef',
            brightMagenta: '#c678dd',
            brightCyan: '#56b6c2',
            brightWhite: '#ffffff',
          },
        })

        terminal.loadAddon(fitAddon)
        terminal.loadAddon(webLinksAddon)
        terminal.loadAddon(searchAddon)
        
        // Link detection for absolute/relative file paths
        terminal.registerLinkProvider({
          provideLinks: (y: number, callback: (links: any[] | undefined) => void) => {
            const line = terminal.buffer.active.getLine(y - 1)
            if (!line) {
              callback(undefined)
              return
            }
            const text = line.translateToString(true)
            const links: any[] = []
            
            // Regex matches C:\... or /Users/... or ./src/... etc
            const pathRegex = /([a-zA-Z]:\\[^\s"']+|(?:\.\/|\.\.\/|\/)[^\s"']+)/g
            let match: RegExpExecArray | null
            while ((match = pathRegex.exec(text)) !== null) {
              const matchedPath = match[0]
              const matchIndex = match.index
              links.push({
                range: {
                  start: { x: matchIndex + 1, y },
                  end: { x: matchIndex + matchedPath.length, y }
                },
                text: matchedPath,
                activate: async () => {
                  let path = matchedPath
                  const content = await window.electronAPI.readFile(path)
                  if (content !== null) {
                    const name = path.split(/[/\\]/).pop() || 'Unknown'
                    useEditorStore.getState().openFile(path, name, content)
                  }
                }
              })
            }
            callback(links)
          }
        })
        
        terminal.open(termRef.current!)
        fitAddon.fit()

        xtermRef.current = terminal
        fitAddonRef.current = fitAddon
        searchAddonRef.current = searchAddon

        // Custom Key Handler for Ctrl+C / Ctrl+V and Search
        terminal.attachCustomKeyEventHandler((e) => {
          if (e.ctrlKey) {
            if (e.key === 'c' || e.key === 'C') {
              if (terminal.hasSelection() && e.type === 'keydown') {
                navigator.clipboard.writeText(terminal.getSelection())
                terminal.clearSelection()
                return false // prevent sending ^C to process
              }
            } else if (e.key === 'v' || e.key === 'V') {
              if (e.type === 'keydown') {
                navigator.clipboard.readText().then(text => {
                  window.electronAPI.writeTerminal(id, text)
                })
                return false // handled natively
              }
            } else if (e.key === 'f' || e.key === 'F') {
              if (e.type === 'keydown') {
                setShowSearch(prev => !prev)
              }
              return false
            }
          }
          return true
        })

        const workspaces = useFileStore.getState().workspaces
        const cwd = workspaces.length > 0 ? workspaces[0].path : '.'
        await window.electronAPI.createTerminal(id, cwd, profile)

        terminal.onData((data) => window.electronAPI.writeTerminal(id, data))

        const cleanup = window.electronAPI.onTerminalData(({ id: termId, data }) => {
          if (termId === id) terminal.write(data)
        })

        const resizeObserver = new ResizeObserver(() => {
          try {
            fitAddon.fit()
            window.electronAPI.resizeTerminal(id, terminal.cols, terminal.rows)
          } catch (e) {
            // ignore resize errors when hidden
          }
        })
        resizeObserver.observe(termRef.current!)

        return () => {
          cleanup()
          resizeObserver.disconnect()
          terminal.dispose()
        }
      } catch (err) {
        console.error('Failed to initialize terminal:', err)
      }
    }

    initTerminal()
  }, [id, profile])

  const findNext = () => searchAddonRef.current?.findNext(searchText)
  const findPrevious = () => searchAddonRef.current?.findPrevious(searchText)

  return (
    <div className="terminal-view-wrapper">
      {showSearch && (
        <div className="terminal-search-bar">
          <input 
            type="text" 
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') findNext()
              if (e.key === 'Escape') setShowSearch(false)
            }}
            placeholder="Find in terminal..."
            autoFocus
          />
          <button onClick={findPrevious}><ArrowUp size={14}/></button>
          <button onClick={findNext}><ArrowDown size={14}/></button>
          <button onClick={() => setShowSearch(false)}><X size={14}/></button>
        </div>
      )}
      <div ref={termRef} className="xterm-container" />
    </div>
  )
}

