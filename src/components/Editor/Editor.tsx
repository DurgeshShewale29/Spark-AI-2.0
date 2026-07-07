import { useRef, useEffect } from 'react'
import MonacoEditor from '@monaco-editor/react'
import * as monaco from 'monaco-editor'
import { useEditorStore } from '../../stores/editorStore'
import { useUIStore } from '../../stores/uiStore'
import { useNotificationStore } from '../../stores/notificationStore'
import { DiffEditorPane } from './DiffEditorPane'
import { LspClient } from '../../lsp/LspClient'
import './editor.css'

export function Editor({ pane = 'left' }: { pane?: 'left' | 'right' }) {
  const { activeFilePath, activeFilePathRight, openFiles, updateFileContent, minimapEnabled, stickyScrollEnabled } = useEditorStore()
  const { theme } = useUIStore()
  const editorRef = useRef<any>(null)

  const currentActivePath = pane === 'left' ? activeFilePath : activeFilePathRight

  useEffect(() => {
    const handleApplyCode = (e: Event) => {
      const code = (e as CustomEvent).detail
      if (editorRef.current && code) {
        const editor = editorRef.current
        const position = editor.getPosition()
        
        editor.executeEdits('apply-code', [{
          range: {
            startLineNumber: position.lineNumber,
            startColumn: position.column,
            endLineNumber: position.lineNumber,
            endColumn: position.column
          },
          text: code,
          forceMoveMarkers: true
        }])
        editor.focus()
      }
    }

    const handleGoToLine = (e: Event) => {
      const { path, line, column } = (e as CustomEvent).detail
      if (editorRef.current && (activeFilePath === path || activeFilePathRight === path)) {
        const editor = editorRef.current
        editor.revealLineInCenter(line)
        editor.setPosition({ lineNumber: line, column: column || 1 })
        editor.focus()
      }
    }

    window.addEventListener('apply-code', handleApplyCode)
    window.addEventListener('go-to-line', handleGoToLine)
    return () => {
      window.removeEventListener('apply-code', handleApplyCode)
      window.removeEventListener('go-to-line', handleGoToLine)
    }
  }, [activeFilePath, activeFilePathRight])

  const activeFile = openFiles.find((f) => f.path === currentActivePath)

  useEffect(() => {
    if (activeFile?.language) {
      LspClient.start(activeFile.language).catch(console.error)
    }
  }, [activeFile?.language])

  if (!activeFile) return null

  if (activeFile.viewDiff) {
    return (
      <DiffEditorPane 
        original={activeFile.originalContent}
        modified={activeFile.content}
        language={activeFile.language}
        filePath={activeFile.path}
      />
    )
  }

  return (
    <div className="editor-container">
      <MonacoEditor
        key={activeFile.path}
        height="100%"
        language={activeFile.language}
        value={activeFile.content}
        path={activeFile.path.startsWith('file://') ? activeFile.path : monaco.Uri.file(activeFile.path).toString()}
        theme={theme === 'dark' ? 'spark-dark' : 'vs'}
        onMount={(editor, monaco) => {
          editorRef.current = editor

          editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, async () => {
            // Trigger format
            await editor.getAction('editor.action.formatDocument')?.run()
            
            // Save to disk
            const content = editor.getValue()
            const success = await window.electronAPI.writeFile(activeFile.path, content)
            
            if (success) {
              useNotificationStore.getState().addToast({
                title: 'Saved',
                message: `Formatted and saved ${activeFile.name}`,
                type: 'success'
              })
            } else {
              useNotificationStore.getState().addToast({
                title: 'Save Failed',
                message: `Failed to save ${activeFile.name}`,
                type: 'error'
              })
            }
          })
        }}
        onChange={(value) => {
          if (value !== undefined) {
            updateFileContent(activeFile.path, value)
          }
        }}
        beforeMount={(monaco) => {
          // Delegate semantic validation to the external LSP
          ;(monaco.languages as any).typescript.typescriptDefaults.setDiagnosticsOptions({
            noSemanticValidation: true,
            noSyntaxValidation: false,
          })
          ;(monaco.languages as any).typescript.javascriptDefaults.setDiagnosticsOptions({
            noSemanticValidation: true,
            noSyntaxValidation: false,
          })

          // Define custom dark theme
          monaco.editor.defineTheme('spark-dark', {
            base: 'vs-dark',
            inherit: true,
            rules: [
              { token: 'comment', foreground: '5c6370', fontStyle: 'italic' },
              { token: 'keyword', foreground: 'c678dd' },
              { token: 'string', foreground: '98c379' },
              { token: 'number', foreground: 'd19a66' },
              { token: 'type', foreground: 'e5c07b' },
              { token: 'variable', foreground: 'e06c75' },
              { token: 'function', foreground: '61afef' },
              { token: 'operator', foreground: '56b6c2' },
              { token: 'constant', foreground: 'd19a66' },
              { token: 'tag', foreground: 'e06c75' },
              { token: 'attribute.name', foreground: 'd19a66' },
              { token: 'attribute.value', foreground: '98c379' },
            ],
            colors: {
              'editor.background': '#0c0c14',
              'editor.foreground': '#abb2bf',
              'editor.lineHighlightBackground': '#1a1a2e',
              'editor.selectionBackground': '#3E4451',
              'editor.inactiveSelectionBackground': '#2c313a',
              'editorCursor.foreground': '#6c5ce7',
              'editorLineNumber.foreground': '#3a3a52',
              'editorLineNumber.activeForeground': '#6c5ce7',
              'editor.selectionHighlightBackground': '#2c313a',
              'editorBracketMatch.background': '#2c313a',
              'editorBracketMatch.border': '#6c5ce7',
              'editorIndentGuide.background': '#1a1a2e',
              'editorIndentGuide.activeBackground': '#2a2a48',
              'editorWhitespace.foreground': '#1a1a2e',
              'editorWidget.background': '#12121e',
              'editorWidget.border': '#1a1a2e',
              'editorSuggestWidget.background': '#12121e',
              'editorSuggestWidget.border': '#1a1a2e',
              'editorSuggestWidget.selectedBackground': '#2a2a48',
              'editorHoverWidget.background': '#12121e',
              'editorHoverWidget.border': '#1a1a2e',
              'scrollbar.shadow': '#00000000',
              'scrollbarSlider.background': '#4a4a59',
              'scrollbarSlider.hoverBackground': '#5a5a69',
              'scrollbarSlider.activeBackground': '#6a6a79',
            },
          })

          if (!(window as any).__sparkInlineProviderRegistered) {
            ;(window as any).__sparkInlineProviderRegistered = true
            let debounceTimer: any = null
            
            monaco.languages.registerInlineCompletionsProvider('*', {
              provideInlineCompletions: async (model, position, context, token) => {
                return new Promise((resolve) => {
                  if (debounceTimer) clearTimeout(debounceTimer)
                  debounceTimer = setTimeout(async () => {
                    if (token.isCancellationRequested) {
                      resolve({ items: [] })
                      return
                    }

                    const textBeforeCursor = model.getValueInRange({
                      startLineNumber: 1,
                      startColumn: 1,
                      endLineNumber: position.lineNumber,
                      endColumn: position.column
                    })
                    
                    const textAfterCursor = model.getValueInRange({
                      startLineNumber: position.lineNumber,
                      startColumn: position.column,
                      endLineNumber: model.getLineCount(),
                      endColumn: model.getLineMaxColumn(model.getLineCount())
                    })

                    try {
                      const completion = await window.electronAPI.getCompletion({
                        textBeforeCursor,
                        textAfterCursor,
                        language: model.getLanguageId()
                      })

                      if (token.isCancellationRequested || !completion) {
                        resolve({ items: [] })
                        return
                      }

                      resolve({
                        items: [{
                          insertText: completion,
                          range: new monaco.Range(position.lineNumber, position.column, position.lineNumber, position.column)
                        }]
                      })
                    } catch {
                      resolve({ items: [] })
                    }
                  }, 400) // 400ms debounce
                })
              },
              disposeInlineCompletions: () => {} // For Monaco 0.52+
            })
          }
        }}
        options={{
          fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
          fontSize: 14,
          lineHeight: 22,
          fontLigatures: true,
          minimap: { enabled: minimapEnabled, maxColumn: 80 },
          scrollBeyondLastLine: false,
          smoothScrolling: true,
          cursorBlinking: 'smooth',
          cursorSmoothCaretAnimation: 'on',
          renderLineHighlight: 'all',
          bracketPairColorization: { enabled: true },
          guides: { bracketPairs: true, indentation: true },
          padding: { top: 12 },
          wordWrap: 'off',
          automaticLayout: true,
          inlineSuggest: { enabled: true },
          suggest: {
            preview: true,
            showMethods: true,
            showFunctions: true,
            showSnippets: true,
          },
          tabSize: 2,
          insertSpaces: true,
          renderWhitespace: 'selection',
          occurrencesHighlight: 'singleFile',
          linkedEditing: true,
          stickyScroll: { enabled: stickyScrollEnabled },
          fixedOverflowWidgets: true,
        }}
      />
    </div>
  )
}
