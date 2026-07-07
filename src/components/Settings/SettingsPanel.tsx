import { useState } from 'react'
import {
  Settings,
  Palette,
  Type,
  Monitor,
  Keyboard,
  Sparkles,
  ChevronRight,
} from 'lucide-react'
import { useUIStore } from '../../stores/uiStore'
import { useEditorStore } from '../../stores/editorStore'
import './settings.css'

interface SettingItem {
  id: string
  label: string
  description: string
  type: 'toggle' | 'select' | 'number'
  value: any
  options?: string[]
  onChange: (value: any) => void
}

export function SettingsPanel() {
  const { theme, toggleTheme } = useUIStore()
  const { minimapEnabled, stickyScrollEnabled, setMinimapEnabled, setStickyScrollEnabled } = useEditorStore()
  const [activeSection, setActiveSection] = useState('appearance')

  const sections = [
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'editor', label: 'Editor', icon: Type },
    { id: 'terminal', label: 'Terminal', icon: Monitor },
    { id: 'keybindings', label: 'Keybindings', icon: Keyboard },
    { id: 'ai', label: 'AI Assistant', icon: Sparkles },
  ]

  return (
    <div className="settings-panel">
      <div className="settings-nav">
        {sections.map((section) => {
          const Icon = section.icon
          return (
            <button
              key={section.id}
              className={`settings-nav-item ${activeSection === section.id ? 'active' : ''}`}
              onClick={() => setActiveSection(section.id)}
            >
              <Icon size={14} />
              <span>{section.label}</span>
              <ChevronRight size={12} className="settings-nav-arrow" />
            </button>
          )
        })}
      </div>

      <div className="settings-content">
        {activeSection === 'appearance' && (
          <div className="settings-section">
            <h3 className="settings-section-title">Appearance</h3>

            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">Color Theme</span>
                <span className="setting-desc">Controls the color theme of the editor</span>
              </div>
              <div className="setting-control">
                <button
                  className={`theme-btn ${theme === 'dark' ? 'active' : ''}`}
                  onClick={() => { if (theme !== 'dark') toggleTheme() }}
                >
                  Dark
                </button>
                <button
                  className={`theme-btn ${theme === 'light' ? 'active' : ''}`}
                  onClick={() => { if (theme !== 'light') toggleTheme() }}
                >
                  Light
                </button>
              </div>
            </div>

            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">Font Size</span>
                <span className="setting-desc">Controls the font size in pixels</span>
              </div>
              <div className="setting-control">
                <input type="number" className="setting-number" defaultValue={14} min={8} max={32} />
              </div>
            </div>

            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">Font Family</span>
                <span className="setting-desc">Controls the font family for the editor</span>
              </div>
              <div className="setting-control">
                <select className="setting-select" defaultValue="JetBrains Mono">
                  <option>JetBrains Mono</option>
                  <option>Fira Code</option>
                  <option>Cascadia Code</option>
                  <option>Consolas</option>
                  <option>Source Code Pro</option>
                </select>
              </div>
            </div>

            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">Minimap</span>
                <span className="setting-desc">Show minimap on the side of the editor</span>
              </div>
              <div className="setting-control">
                <label className="toggle-switch">
                  <input type="checkbox" checked={minimapEnabled} onChange={(e) => setMinimapEnabled(e.target.checked)} />
                  <span className="toggle-slider" />
                </label>
              </div>
            </div>

            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">Sticky Scroll</span>
                <span className="setting-desc">Pin parent scopes to the top as you scroll</span>
              </div>
              <div className="setting-control">
                <label className="toggle-switch">
                  <input type="checkbox" checked={stickyScrollEnabled} onChange={(e) => setStickyScrollEnabled(e.target.checked)} />
                  <span className="toggle-slider" />
                </label>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'editor' && (
          <div className="settings-section">
            <h3 className="settings-section-title">Editor</h3>

            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">Tab Size</span>
                <span className="setting-desc">Number of spaces per tab</span>
              </div>
              <div className="setting-control">
                <select className="setting-select" defaultValue="2">
                  <option value="2">2</option>
                  <option value="4">4</option>
                  <option value="8">8</option>
                </select>
              </div>
            </div>

            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">Word Wrap</span>
                <span className="setting-desc">Controls how lines should wrap</span>
              </div>
              <div className="setting-control">
                <select className="setting-select" defaultValue="off">
                  <option value="off">Off</option>
                  <option value="on">On</option>
                  <option value="wordWrapColumn">Word Wrap Column</option>
                  <option value="bounded">Bounded</option>
                </select>
              </div>
            </div>

            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">Auto Save</span>
                <span className="setting-desc">Automatically save files after a delay</span>
              </div>
              <div className="setting-control">
                <label className="toggle-switch">
                  <input type="checkbox" />
                  <span className="toggle-slider" />
                </label>
              </div>
            </div>

            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">Format on Save</span>
                <span className="setting-desc">Format the file when saving</span>
              </div>
              <div className="setting-control">
                <label className="toggle-switch">
                  <input type="checkbox" defaultChecked />
                  <span className="toggle-slider" />
                </label>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'ai' && (
          <div className="settings-section">
            <h3 className="settings-section-title">AI Assistant</h3>

            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">Default Model</span>
                <span className="setting-desc">Select the default AI model for chat</span>
              </div>
              <div className="setting-control">
                <select className="setting-select" defaultValue="gemini-2.5-pro">
                  <option value="gemini-2.5-pro">Gemini 2.5 Pro</option>
                  <option value="claude-sonnet-4">Claude Sonnet 4</option>
                  <option value="gpt-4o">GPT-4o</option>
                  <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
                </select>
              </div>
            </div>

            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">Inline Suggestions</span>
                <span className="setting-desc">Show AI code suggestions as you type</span>
              </div>
              <div className="setting-control">
                <label className="toggle-switch">
                  <input type="checkbox" defaultChecked />
                  <span className="toggle-slider" />
                </label>
              </div>
            </div>

            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">API Key</span>
                <span className="setting-desc">Your API key for the AI provider</span>
              </div>
              <div className="setting-control">
                <input type="password" className="setting-text" placeholder="sk-..." />
              </div>
            </div>
          </div>
        )}

        {(activeSection === 'terminal' || activeSection === 'keybindings') && (
          <div className="settings-section">
            <h3 className="settings-section-title">{sections.find(s => s.id === activeSection)?.label}</h3>
            <div className="settings-coming-soon">
              <Settings size={32} strokeWidth={1} />
              <p>Settings for this section coming soon</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
