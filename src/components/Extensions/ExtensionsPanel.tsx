import { Search, Download, Star, Blocks } from 'lucide-react'
import './extensions.css'

const FEATURED_EXTENSIONS = [
  {
    name: 'Python',
    author: 'Spark AI',
    description: 'Rich Python language support with IntelliSense',
    installs: '45.2M',
    rating: 4.8,
    color: '#3572A5',
  },
  {
    name: 'ESLint',
    author: 'Microsoft',
    description: 'Integrates ESLint into the editor',
    installs: '32.1M',
    rating: 4.6,
    color: '#4B32C3',
  },
  {
    name: 'Prettier',
    author: 'Prettier',
    description: 'Code formatter using Prettier',
    installs: '28.5M',
    rating: 4.5,
    color: '#56b6c2',
  },
  {
    name: 'GitLens',
    author: 'GitKraken',
    description: 'Supercharge Git in your editor',
    installs: '19.8M',
    rating: 4.7,
    color: '#98c379',
  },
  {
    name: 'Tailwind CSS',
    author: 'Tailwind Labs',
    description: 'Intelligent Tailwind CSS tooling',
    installs: '12.3M',
    rating: 4.9,
    color: '#06B6D4',
  },
  {
    name: 'Docker',
    author: 'Microsoft',
    description: 'Build, manage, and deploy containers',
    installs: '15.7M',
    rating: 4.4,
    color: '#0db7ed',
  },
]

export function ExtensionsPanel() {
  return (
    <div className="extensions-panel">
      <div className="extensions-search">
        <Search size={14} />
        <input
          className="extensions-search-input"
          type="text"
          placeholder="Search extensions..."
        />
      </div>

      <div className="extensions-section">
        <span className="extensions-section-title">POPULAR</span>
        <div className="extensions-list">
          {FEATURED_EXTENSIONS.map((ext) => (
            <div key={ext.name} className="extension-card">
              <div className="extension-icon" style={{ background: ext.color }}>
                <Blocks size={18} color="white" />
              </div>
              <div className="extension-info">
                <div className="extension-header">
                  <span className="extension-name">{ext.name}</span>
                  <div className="extension-rating">
                    <Star size={10} fill="var(--color-warning)" color="var(--color-warning)" />
                    <span>{ext.rating}</span>
                  </div>
                </div>
                <span className="extension-desc truncate">{ext.description}</span>
                <div className="extension-meta">
                  <span className="extension-author">{ext.author}</span>
                  <span className="extension-installs">
                    <Download size={10} />
                    {ext.installs}
                  </span>
                </div>
              </div>
              <button className="extension-install-btn">Install</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
