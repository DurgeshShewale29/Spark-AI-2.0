import { useState, useRef } from 'react'
import { X } from 'lucide-react'
import { useEditorStore } from '../../stores/editorStore'
import { TabContextMenu } from './TabContextMenu'
import './editor.css'

export function EditorTabs({ pane = 'left' }: { pane?: 'left' | 'right' }) {
  const { openFiles, activeFilePath, activeFilePathRight, activePane, setActiveFile, closeFile, reorderFile } = useEditorStore()
  const [contextMenu, setContextMenu] = useState<{ x: number, y: number, filePath: string } | null>(null)

  const draggedIndexRef = useRef<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)

  if (openFiles.length === 0) return null

  const currentActivePath = pane === 'left' ? activeFilePath : activeFilePathRight
  const isPaneActive = activePane === pane

  return (
    <div className={`editor-tabs ${isPaneActive ? 'pane-active' : 'pane-inactive'}`}>
      <div className="tabs-scroll">
        {openFiles.map((file, index) => (
          <div
            key={file.path}
            draggable
            onDragStart={(e) => {
              draggedIndexRef.current = index
              e.dataTransfer.effectAllowed = 'move'
              // Slight delay to allow the drag ghost to generate before adding styles
              setTimeout(() => {
                const target = e.target as HTMLElement
                target.classList.add('dragging')
              }, 0)
            }}
            onDragEnd={(e) => {
              const target = e.target as HTMLElement
              target.classList.remove('dragging')
              draggedIndexRef.current = null
              setDragOverIndex(null)
            }}
            onDragOver={(e) => {
              e.preventDefault()
              e.dataTransfer.dropEffect = 'move'
              if (dragOverIndex !== index) {
                setDragOverIndex(index)
              }
            }}
            onDragLeave={() => {
              if (dragOverIndex === index) {
                setDragOverIndex(null)
              }
            }}
            onDrop={(e) => {
              e.preventDefault()
              if (draggedIndexRef.current !== null && draggedIndexRef.current !== index) {
                reorderFile(draggedIndexRef.current, index)
              }
              draggedIndexRef.current = null
              setDragOverIndex(null)
            }}
            className={`editor-tab ${file.path === currentActivePath ? 'active' : ''} ${dragOverIndex === index ? 'drag-over' : ''}`}
            onClick={(e) => {
              useEditorStore.getState().setActivePane(pane)
              setActiveFile(file.path)
            }}
            onContextMenu={(e) => {
              e.preventDefault()
              setContextMenu({ x: e.clientX, y: e.clientY, filePath: file.path })
            }}
          >
            <span className="tab-dot-container">
              {file.isDirty && <span className="tab-dirty-dot" />}
            </span>
            <span className="tab-name truncate">{file.name}</span>
            <button
              className="tab-close"
              onClick={(e) => {
                e.stopPropagation()
                closeFile(file.path)
              }}
              title="Close"
            >
              <X size={12} />
            </button>
          </div>
        ))}
      </div>

      {contextMenu && (
        <TabContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          filePath={contextMenu.filePath}
          onClose={() => setContextMenu(null)}
        />
      )}
    </div>
  )
}
