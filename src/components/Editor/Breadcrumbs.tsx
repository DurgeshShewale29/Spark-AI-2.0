import { ChevronRight } from 'lucide-react'
import { useEditorStore } from '../../stores/editorStore'
import './editor.css'

export function Breadcrumbs({ pane = 'left' }: { pane?: 'left' | 'right' }) {
  const { activeFilePath, activeFilePathRight } = useEditorStore()
  
  const currentPath = pane === 'left' ? activeFilePath : activeFilePathRight

  if (!currentPath) return null

  // Normalize path separators to forward slash for display
  const normalizedPath = currentPath.replace(/\\/g, '/')
  const segments = normalizedPath.split('/').filter(Boolean)

  return (
    <div className="editor-breadcrumbs">
      {segments.map((segment, index) => (
        <span key={index} className="breadcrumb-segment">
          {segment}
          {index < segments.length - 1 && <ChevronRight size={14} className="breadcrumb-separator" />}
        </span>
      ))}
    </div>
  )
}
