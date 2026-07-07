import {
  Minus,
  Square,
  X,
  Sparkles,
} from 'lucide-react'
import './titlebar.css'

export function TitleBar() {
  return (
    <div className="titlebar">
      <div className="titlebar-logo">
        <Sparkles size={18} className="logo-icon" />
        <span>SPARK AI</span>
      </div>

      <div className="titlebar-center">
        <button className="titlebar-project">
          Spark AI IDE — Editor
        </button>
      </div>

      <div className="titlebar-controls">
        <button
          className="titlebar-btn"
          onClick={() => window.electronAPI.minimize()}
          title="Minimize"
        >
          <Minus size={14} />
        </button>
        <button
          className="titlebar-btn"
          onClick={() => window.electronAPI.maximize()}
          title="Maximize"
        >
          <Square size={12} />
        </button>
        <button
          className="titlebar-btn close"
          onClick={() => window.electronAPI.close()}
          title="Close"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  )
}
