import { useEffect, useRef } from 'react'
import { X, ArrowRightToLine, Ban } from 'lucide-react'
import { useEditorStore } from '../../stores/editorStore'
import './tabContextMenu.css'

interface TabContextMenuProps {
  x: number
  y: number
  filePath: string
  onClose: () => void
}

export function TabContextMenu({ x, y, filePath, onClose }: TabContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null)
  const { closeFile, closeOtherFiles, closeFilesToRight, closeAllFiles } = useEditorStore()

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose()
      }
    }

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }

    // Add listeners with a slight delay to avoid capturing the right-click that opened the menu
    setTimeout(() => {
      document.addEventListener('click', handleClickOutside)
      document.addEventListener('contextmenu', handleClickOutside)
      document.addEventListener('keydown', handleEscape)
    }, 10)

    return () => {
      document.removeEventListener('click', handleClickOutside)
      document.removeEventListener('contextmenu', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [onClose])

  // Ensure menu stays within viewport bounds
  const style: React.CSSProperties = {
    left: Math.min(x, window.innerWidth - 180),
    top: Math.min(y, window.innerHeight - 150)
  }

  return (
    <div className="tab-context-menu" style={style} ref={menuRef}>
      <button 
        className="tab-context-menu-item" 
        onClick={() => { closeFile(filePath); onClose() }}
      >
        <X size={14} /> Close
      </button>
      <div className="tab-context-menu-divider" />
      <button 
        className="tab-context-menu-item" 
        onClick={() => { useEditorStore.getState().toggleDiff(filePath); onClose() }}
      >
        <Ban size={14} /> Toggle Diff View
      </button>
      <div className="tab-context-menu-divider" />
      <button 
        className="tab-context-menu-item" 
        onClick={() => { closeOtherFiles(filePath); onClose() }}
      >
        <Ban size={14} /> Close Others
      </button>
      <button 
        className="tab-context-menu-item" 
        onClick={() => { closeFilesToRight(filePath); onClose() }}
      >
        <ArrowRightToLine size={14} /> Close to Right
      </button>
      <div className="tab-context-menu-divider" />
      <button 
        className="tab-context-menu-item" 
        onClick={() => { useEditorStore.getState().splitRight(filePath); onClose() }}
      >
        <ArrowRightToLine size={14} /> Split Right
      </button>
      <div className="tab-context-menu-divider" />
      <button 
        className="tab-context-menu-item" 
        onClick={() => { closeAllFiles(); onClose() }}
      >
        <X size={14} /> Close All
      </button>
    </div>
  )
}
