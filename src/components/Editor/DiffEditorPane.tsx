import { useRef } from 'react'
import { DiffEditor } from '@monaco-editor/react'
import { useUIStore } from '../../stores/uiStore'
import { useEditorStore } from '../../stores/editorStore'

interface DiffEditorPaneProps {
  original: string
  modified: string
  language: string
  filePath: string
}

export function DiffEditorPane({ original, modified, language, filePath }: DiffEditorPaneProps) {
  const { theme } = useUIStore()
  const { minimapEnabled, stickyScrollEnabled } = useEditorStore()

  return (
    <div className="editor-container" style={{ height: '100%' }}>
      <DiffEditor
        height="100%"
        language={language}
        original={original}
        modified={modified}
        theme={theme === 'dark' ? 'spark-dark' : 'vs'}
        options={{
          fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
          fontSize: 14,
          lineHeight: 22,
          fontLigatures: true,
          minimap: { enabled: minimapEnabled, maxColumn: 80 },
          stickyScroll: { enabled: stickyScrollEnabled },
          scrollBeyondLastLine: false,
          smoothScrolling: true,
          renderSideBySide: true,
          readOnly: true, // Typically diff editors are read-only for safety
        }}
      />
    </div>
  )
}
