# ⚡ Spark AI IDE — Master Task List

> **Status Legend:** `[x]` Done · `[/]` In Progress · `[ ]` Not Started · `[~]` Partial

---

## Phase 1: Foundation — "The Shell" ✅ COMPLETE
> Desktop app with basic editing, file management, and terminal.

### 1A. Application Shell & Window Management
- [x] Electron desktop app with custom frameless window
- [x] Custom title bar with window controls (minimize, maximize, close)
- [x] IPC bridge via `contextBridge` (preload.ts)
- [x] Vite + vite-plugin-electron build pipeline
- [x] TypeScript configuration (tsconfig.json, tsconfig.node.json)
- [x] Multi-window support (open project in new window)
- [x] Window state persistence (size, position, maximized)
- [x] Splash screen on startup

### 1B. Code Editor Engine
- [x] Monaco Editor integration with custom theme ("spark-dark")
- [x] Multi-tab editing with tab bar
- [x] File open/edit/save (Ctrl+S)
- [x] Dirty file indicators (dot on unsaved tabs)
- [x] Tab close, switch tabs
- [x] Welcome tab with quick actions
- [x] Split view (horizontal/vertical editor splits)
- [x] Drag-and-drop tab reordering
- [x] Tab context menu (close others, close all, close to right)
- [x] Editor breadcrumbs (file path + symbol navigation)
- [x] Zen mode / focus mode (Ctrl+K Z)
- [x] Diff editor (side-by-side comparison view)
- [x] Minimap toggle in settings
- [x] Sticky scroll (pin parent scopes)

### 1C. File System & Workspace
- [x] File explorer tree view with recursive rendering
- [x] Color-coded file icons by extension
- [x] Open folder dialog
- [x] File click to open in editor
- [x] Context menu (new file, new folder, rename, delete)
- [x] Inline rename in file tree
- [x] Refresh button
- [x] Project-wide text search with results
- [x] Search with case-sensitive / regex toggles
- [x] Click search result to open file at line
- [x] File watcher (auto-refresh on external changes) — chokidar integration
  - [x] Install chokidar as IPC service in main process
  - [x] Watch root folder recursively for add/change/unlink/addDir/unlinkDir events
  - [x] Debounce rapid changes (e.g., npm install) before refreshing
  - [x] Emit `fs:changed` IPC event to renderer
  - [x] Auto-refresh file explorer tree on external changes
  - [x] Auto-reload editor content if open file changes externally
  - [x] Show "File changed on disk" prompt with reload/keep options
- [x] Drag and drop files/folders in tree
- [x] Multi-root workspace support
- [x] Recent files/projects list
- [x] Quick file open (Ctrl+P fuzzy finder)
- [x] Search & replace (with replace in files)
- [x] Glob pattern filters for search
- [x] File type association / language detection

### 1D. Integrated Terminal
- [x] xterm.js terminal with custom One Dark theme
- [x] node-pty bridge via IPC
- [x] Multi-terminal tabs (create, close, switch)
- [x] ResizeObserver for auto-fitting
- [x] electronAPI guard for graceful failure
- [x] Split terminal (horizontal/vertical)
- [x] Terminal profiles (PowerShell, cmd, Git Bash, WSL)
- [x] Terminal search (Ctrl+F in terminal)
- [x] Link detection (clickable URLs and file paths)
- [x] Copy/paste clipboard integration
- [x] Terminal rename
- [x] Background tasks with status tracking

### 1E. UI Framework
- [x] Global CSS design system with theme variables
- [x] Dark theme (One Dark inspired)
- [x] Light theme
- [x] Theme toggle (status bar)
- [x] Activity bar with panel switching
- [x] Sidebar with collapsible panel
- [x] Status bar with file info
- [x] Command palette (Ctrl+Shift+P)
- [x] Settings panel (appearance, editor, AI)
- [x] Extensions panel (marketplace placeholder)
- [x] Drag-to-resize sidebar width
- [x] Drag-to-resize terminal height
- [x] Drag-to-resize chat panel width
- [x] Notification/toast system
  - [x] Toast component (top-right, auto-dismiss)
  - [x] Toast types: success, error, warning, info
  - [x] Toast queue (stack multiple notifications)
  - [x] Persistent notification (no auto-dismiss, manual close)
  - [x] Toast with action button (e.g., "Reload" / "Undo")
  - [x] Notification center (history of all past toasts)
  - [x] Progress toast (for long-running operations)
- [x] Progress indicator (loading bar)
- [x] Output panel (separate from terminal)
- [x] Problems panel (errors/warnings list)

### 1F. State Management
- [x] Editor store (open files, active tab, dirty state)
- [x] File store (root path, expanded dirs)
- [x] UI store (theme, sidebar, panels, command palette)
- [x] Chat store (conversations, messages, model selection)
- [x] Settings store (persisted to disk)
- [x] Keybindings store (customizable shortcuts)

---

## Phase 2: Language Intelligence (LSP)
> Smart code editing with LSP-powered features.

### 2A. LSP Client Manager
- [x] LSP client framework (start/stop/manage language servers)
- [x] Language server auto-download and installation
- [x] Language server process lifecycle management
- [x] Multi-root workspace support in LSP
### 2B. TypeScript/JavaScript LSP
- [x] tsserver integration
- [x] Auto-complete with documentation
- [x] Hover information (type info, docs)
- [x] Go to definition (Ctrl+Click / F12)
- [x] Find all references (Shift+F12)
- [x] Rename symbol (F2)
- [x] Code actions (quick fix, refactor)
- [x] Real-time diagnostics (error squiggles)
- [x] Signature help (parameter hints)
- [x] Document outline / symbols
- [x] Auto-import suggestions

### 2C. Python LSP
- [ ] Pyright / Pylsp integration
- [ ] Python auto-complete
- [ ] Python diagnostics
- [ ] Virtual environment detection

### 2D. Additional Language Servers
- [ ] Rust (rust-analyzer)
- [ ] Go (gopls)
- [ ] C/C++ (clangd)
- [ ] HTML/CSS (vscode-html-languageservice)
- [ ] JSON (vscode-json-languageservice)
- [ ] YAML (yaml-language-server)
- [ ] Markdown (marksman)

### 2E. Editor Intelligence Features
- [x] Code formatting on save (Prettier, Black, rustfmt)
- [ ] Semantic highlighting (AST-based)
- [ ] Breadcrumb navigation (file path + symbols)
- [ ] Code folding controls
- [ ] Call hierarchy (incoming/outgoing)
- [ ] Type hierarchy
- [ ] Linting integration (ESLint, Pylint)
- [ ] Code lens (inline references count)

---

## Phase 3: Git Integration
> Full Git workflow without leaving the IDE.

### 3A. Source Control Panel
- [x] Git status panel (changed files list)
- [x] File status badges (M, A, D, U, R)
- [x] Git branch display in status bar
- [x] Click file to open
- [x] Refresh button
- [ ] Staged / unstaged file groups
- [ ] Stage / unstage individual files
- [ ] Stage / unstage individual hunks
- [ ] Commit with message input
- [ ] Amend last commit

### 3B. Git Operations
- [ ] Push / Pull / Fetch buttons
- [ ] Branch create / switch / delete
- [ ] Branch merge
- [ ] Stash save / apply / drop
- [ ] Cherry-pick
- [ ] Rebase interactive

### 3C. Diff & History
- [ ] Inline gutter change indicators (added/modified/deleted lines)
- [ ] Side-by-side diff viewer
- [ ] Inline diff viewer
- [ ] Git blame annotations (per-line)
- [ ] Commit history / log view
- [ ] Visual branch/merge graph
- [ ] File history (per-file log)

### 3D. Merge & Conflict
- [ ] 3-way merge conflict editor
- [ ] Accept current / incoming / both buttons
- [ ] Conflict markers highlighting

### 3E. Remote Integration
- [ ] GitHub PR creation from IDE
- [ ] PR review (view diffs, add comments)
- [ ] Issue linking
- [ ] GitLab / Bitbucket support

---

## Phase 4: AI Agent Core ⭐ CRITICAL
> The heart of the product — what makes it an AI IDE.

### 4A. Multi-Model API Client
- [ ] API client for Gemini (Google)
- [ ] API client for Claude (Anthropic)
- [ ] API client for GPT-4o (OpenAI)
- [ ] API client for open-source models (Ollama, LM Studio)
- [ ] API key management (secure storage)
- [ ] Token counting per model
- [ ] Usage tracking / budget limits
- [ ] Fallback routing (retry with alternate model)
- [ ] Rate limiting and retry logic

### 4B. Streaming Response Handler
- [ ] SSE (Server-Sent Events) streaming client
- [ ] Real-time token-by-token display
- [ ] Streaming cancellation (stop generation)
- [ ] Partial response recovery

### 4C. Context Engine
- [ ] Open file context (current file, cursor position)
- [ ] Related files context (imports, references)
- [ ] Project structure context (directory tree, config files)
- [ ] Recent edits context (what the user changed recently)
- [ ] Terminal output context
- [ ] Smart context truncation (fit within model context window)
- [ ] Context caching for performance

### 4D. Tool Execution Runtime
- [ ] Tool definition framework (JSON schema for each tool)
- [ ] `view_file` tool — read file contents
- [ ] `write_file` tool — create new files
- [ ] `replace_file_content` tool — edit existing files
- [ ] `run_command` tool — execute terminal commands
- [ ] `grep_search` tool — search files with ripgrep
- [ ] `list_dir` tool — list directory contents
- [ ] `search_web` tool — web search integration
- [ ] `read_url` tool — fetch webpage content
- [ ] `generate_image` tool — AI image generation
- [ ] Tool output formatting and truncation
- [ ] Timeout and resource limits per tool
- [ ] Error handling and recovery

### 4E. Permission System
- [ ] User approval dialog for file writes
- [ ] User approval for terminal commands
- [ ] Auto-approve for read-only operations
- [ ] Permission presets (strict / balanced / auto)
- [ ] Command allowlist/blocklist

### 4F. Agentic Loop (Plan → Act → Observe)
- [ ] Multi-turn conversation with tool calls
- [ ] Agent loop: receive response → detect tool call → execute → feed back
- [ ] Parallel tool execution support
- [ ] Max iterations guard (prevent infinite loops)
- [ ] Error recovery and retry logic
- [ ] Conversation branching (fork a conversation)

### 4G. Code Edit Engine
- [ ] Search & replace with exact matching
- [ ] Multi-chunk edits (non-contiguous changes in one file)
- [ ] Diff preview before applying changes
- [ ] Undo/redo integration with editor
- [ ] Conflict detection (user edited same region)

### 4H. Checkpoint System
- [ ] Save workspace snapshot before AI changes
- [ ] Restore checkpoint (undo all AI changes)
- [ ] Checkpoint history list
- [ ] Per-file change tracking within checkpoint

### 4I. Background Task Manager
- [ ] Long-running AI task execution
- [ ] Task progress tracking
- [ ] Task cancellation
- [ ] Task queue management

---

## Phase 5: AI Code Completion (Copilot-style)
> Ghost text suggestions as you type.

### 5A. Inline Completion Provider
- [ ] Monaco inline completion provider registration
- [ ] Ghost text rendering (dimmed suggestion text)
- [ ] Tab to accept, Esc to dismiss
- [ ] Partial accept (word-by-word with Ctrl+Right)
- [ ] Multi-line completion support

### 5B. Completion Backend
- [ ] Dedicated fast model client (Gemini Flash / Codestral)
- [ ] Debounce requests (300ms delay after typing stops)
- [ ] Response caching (same prefix = cached result)
- [ ] Fill-in-the-Middle (FIM) support
- [ ] Context gathering (surrounding code, imports, recent edits)
- [ ] Completion scoring and filtering

### 5C. Quality & Performance
- [ ] Latency tracking (<500ms target)
- [ ] Acceptance rate tracking
- [ ] A/B testing infrastructure for models
- [ ] Toggle on/off per language

---

## Phase 6: Chat Interface & UX Polish
> Beautiful, responsive AI chat panel.

### 6A. Chat Panel UI
- [x] Collapsible right sidebar chat panel
- [x] Message input with send button (Enter to send)
- [x] User / assistant message bubbles with avatars
- [x] Thinking/typing indicator (bouncing dots)
- [x] Model selector dropdown
- [x] New conversation button
- [x] Conversation history list
- [x] Suggestion chips for quick actions
- [x] Close / toggle chat button
- [ ] Resizable chat panel (drag to resize)
- [ ] Chat panel detach to floating window
- [ ] Message edit / retry / delete

### 6B. Markdown Rendering
- [x] Code block rendering with syntax highlighting
- [x] Copy button on code blocks
- [x] Inline code styling
- [x] Bold text rendering
- [ ] Full markdown support (lists, headings, links, images, tables)
- [ ] Mermaid diagram rendering
- [ ] LaTeX / math rendering
- [ ] Syntax highlighting in code blocks (language-specific)

### 6C. Code Actions from Chat
- [ ] "Apply" button on code blocks (insert into editor)
- [ ] "Apply Diff" button (apply as edit to existing file)
- [ ] Diff preview in chat (show what will change)
- [ ] File link references (clickable file:line links)
- [ ] Symbol references (clickable function/class links)

### 6D. Advanced Chat Features
- [ ] @ mentions — reference files (@file.ts)
- [ ] @ mentions — reference symbols (@MyClass)
- [ ] @ mentions — reference folders (@src/components)
- [ ] Slash commands (/explain, /fix, /test, /refactor)
- [ ] Image input (paste screenshot for context)
- [ ] Drag-and-drop files into chat
- [ ] Artifact viewer (implementation plans, walkthroughs)
- [ ] Conversation search
- [ ] Export conversation as markdown

---

## Phase 7: Browser Automation & Preview
> Embedded browser and AI-controlled web actions.

### 7A. Embedded Browser
- [ ] Chromium BrowserView panel within IDE
- [ ] URL bar with navigation (back, forward, reload)
- [ ] Dev server auto-detection (detect ports)
- [ ] Port forwarding for dev servers

### 7B. Live Preview
- [ ] Hot-reload preview for web projects
- [ ] Split view: editor + browser side by side
- [ ] Auto-refresh on file save
- [ ] Mobile/tablet viewport simulation

### 7C. AI Browser Agent
- [ ] Playwright/Puppeteer integration
- [ ] AI-controlled click, type, navigate actions
- [ ] Screenshot capture for AI context
- [ ] DOM element inspection and extraction
- [ ] Session recording (WebP video)
- [ ] Browser console log capture

---

## Phase 8: Debugging
> DAP-based debugging with breakpoints and inspection.

### 8A. Debug Adapter Protocol (DAP)
- [ ] DAP client implementation
- [ ] Node.js debug adapter
- [ ] Python debug adapter (debugpy)
- [ ] Chrome DevTools debug adapter
- [ ] Launch configuration system (launch.json)

### 8B. Debug UI
- [ ] Breakpoint management (set, toggle, conditional)
- [ ] Logpoints (log without stopping)
- [ ] Call stack panel
- [ ] Variable inspector (locals, globals, watch)
- [ ] Hover evaluation (hover over variable to see value)
- [ ] Debug console (REPL)
- [ ] Step over / Step into / Step out / Continue buttons
- [ ] Inline variable values display
- [ ] Exception breakpoints

---

## Phase 9: Extension System
> Third-party extension support.

### 9A. Extension Architecture
- [ ] Extension API design (public API surface)
- [ ] Extension host process (isolated worker)
- [ ] Extension manifest format (package.json)
- [ ] Activation events (onLanguage, onCommand, etc.)
- [ ] Contribution points (commands, views, themes, languages)
- [ ] Extension sandboxing (security boundaries)

### 9B. Extension Marketplace
- [ ] Browse extensions catalog
- [ ] Install / uninstall extensions
- [ ] Update extensions
- [ ] Extension search and filtering
- [ ] Extension ratings and reviews

### 9C. VS Code Compatibility
- [ ] Partial VS Code extension API compatibility
- [ ] TextMate grammar support (syntax highlighting)
- [ ] Theme compatibility (VS Code color themes)
- [ ] Snippet compatibility
- [ ] Keybinding compatibility

---

## Phase 10: Advanced AI Features
> Power-user AI capabilities.

### 10A. Implementation Planning
- [ ] AI generates implementation plan artifacts
- [ ] Plan review / approval workflow
- [ ] Plan-to-code execution pipeline
- [ ] Task breakdown from plan

### 10B. Knowledge Base (per-repo)
- [ ] Knowledge item creation and storage
- [ ] Auto-generated KIs from conversations
- [ ] KI search and retrieval
- [ ] KI versioning and staleness detection

### 10C. Embeddings & RAG Pipeline
- [ ] Code embeddings generation (Gemini / OpenAI)
- [ ] Vector store (SQLite-vec or Qdrant)
- [ ] Semantic code search
- [ ] Retrieval-augmented generation for codebase Q&A
- [ ] Incremental re-indexing on file changes

### 10D. Skills / Plugin System for AI
- [ ] Skill definition format (SKILL.md)
- [ ] Skill auto-detection based on task
- [ ] Skill scripts and resources
- [ ] Custom skill creation UI

### 10E. Sub-Agent System
- [ ] Spawn child agents for parallel work
- [ ] Sub-agent task delegation
- [ ] Sub-agent result aggregation
- [ ] Resource limits per sub-agent

### 10F. Automation
- [ ] Web search integration (search and summarize)
- [ ] Image generation integration
- [ ] Scheduled tasks / cron jobs
- [ ] Goal mode (autonomous long-running execution)
- [ ] Commit message generation
- [ ] PR description generation
- [ ] Test generation from code

---

## Phase 11: Performance & Polish
> Make everything fast, reliable, and accessible.

### 11A. Performance Optimization
- [ ] Startup time optimization (<3 seconds target)
- [ ] Memory profiling and leak detection
- [ ] Lazy loading all panels and features
- [ ] Virtualized lists for large file trees
- [ ] Worker thread offloading for heavy computation
- [ ] IPC message batching
- [ ] File content caching

### 11B. Reliability
- [ ] Crash recovery (restore session after crash)
- [ ] Auto-save (periodic and on focus loss)
- [ ] Graceful degradation (features fail independently)
- [ ] Error boundary components (React)
- [ ] Telemetry and error reporting

### 11C. Accessibility & i18n
- [ ] Keyboard navigation for all UI elements
- [ ] Screen reader support (ARIA labels)
- [ ] High contrast theme
- [ ] Font size scaling
- [ ] Internationalization (English, Spanish, French, etc.)
- [ ] RTL layout support

### 11D. UI Polish
- [ ] Smooth animations and transitions everywhere
- [ ] Loading skeletons for async content
- [ ] Keyboard shortcut cheatsheet (Ctrl+K Ctrl+S)
- [ ] Onboarding / first-run tutorial
- [ ] Custom icon pack

---

## Phase 12: Production Readiness
> Ship it to users.

### 12A. Distribution
- [ ] Electron auto-updater (Squirrel / electron-updater)
- [ ] Windows installer (NSIS)
- [ ] macOS DMG
- [ ] Linux AppImage / .deb / .rpm
- [ ] Code signing (Windows & macOS)
- [ ] Crash reporting (Sentry)

### 12B. Authentication & Licensing
- [ ] User accounts (sign up / login)
- [ ] License key validation
- [ ] Free / Pro tier feature gating
- [ ] Usage-based billing for AI tokens
- [ ] Subscription management

### 12C. Cloud Services
- [ ] Settings sync across devices
- [ ] Conversation history sync
- [ ] Knowledge base sync
- [ ] Cloud-hosted workspaces (optional)

### 12D. DevOps & CI/CD
- [ ] CI pipeline (GitHub Actions)
- [ ] Automated testing (unit + integration + e2e)
- [ ] Cross-platform build matrix (Win/Mac/Linux)
- [ ] Release automation (changelog, version bump)
- [ ] Security audit

### 12E. Marketing & Docs
- [ ] Product landing page
- [ ] Documentation site
- [ ] API reference docs
- [ ] Video tutorials
- [ ] Community forum / Discord

---

## Phase 13: Settings & Configuration (Module 13)
> Full settings management with persistence, profiles, and keybinding editor.

### 13A. Settings Persistence
- [ ] Settings store backed by JSON file on disk (`~/.sparkide/settings.json`)
- [ ] Load settings on app startup
- [ ] Auto-save settings on change (debounced)
- [ ] Settings migration / versioning (schema upgrades)
- [ ] Reset to defaults option

### 13B. Settings UI (Expanded)
- [ ] Searchable settings editor (type to filter settings)
- [ ] Raw JSON settings editing mode (toggle)
- [ ] Settings scope indicator (User vs Workspace)
- [ ] Workspace settings override (`.sparkide/settings.json` in project root)
- [ ] Settings import / export

### 13C. Keybinding Editor
- [ ] Full keybindings list UI (searchable)
- [ ] Record new shortcut (press keys to capture)
- [ ] Detect and warn on conflicts
- [ ] Reset individual keybinding to default
- [ ] `keybindings.json` raw editor
- [ ] When / context conditions for keybindings

### 13D. Profile System
- [ ] Create named profiles (e.g., "Python Dev", "Web Dev")
- [ ] Switch between profiles instantly
- [ ] Per-profile settings, keybindings, and extensions
- [ ] Export / import profiles
- [ ] Default profile on first launch

### 13E. Environment Variables
- [ ] Global env vars manager UI
- [ ] Per-workspace env vars (`.env` file integration)
- [ ] Inject env vars into terminal sessions
- [ ] Inject env vars into debug sessions
- [ ] Secret masking in logs/output

---

## Phase 14: Collaboration (Module 14)
> Real-time multi-user editing and communication.

### 14A. Real-Time Co-Editing
- [ ] CRDT library integration (Y.js or Automerge)
- [ ] Shared document state synchronization
- [ ] Presence awareness (who is in the file)
- [ ] Remote cursor display (colored cursors with username)
- [ ] Remote selection highlight
- [ ] Conflict-free merge of concurrent edits
- [ ] Offline mode with re-sync on reconnect

### 14B. Shared Terminal
- [ ] Share terminal session with collaborators
- [ ] Read-only vs read-write terminal sharing modes
- [ ] Terminal session invite link
- [ ] Collaborator input indication

### 14C. Presence & Awareness
- [ ] Collaborator list panel (who's online)
- [ ] Follow mode (follow another user's cursor/view)
- [ ] File-level presence (show who has each file open)
- [ ] Typing indicators in chat

### 14D. Voice & Video (Optional)
- [ ] WebRTC-based voice chat
- [ ] Video thumbnails panel
- [ ] Push-to-talk mode
- [ ] Screen share

### 14E. Collaboration Infrastructure
- [ ] WebSocket server for real-time sync
- [ ] Room / session management
- [ ] End-to-end encryption for sessions
- [ ] Session recording and playback

---

## Phase 15: Cloud & Remote Development (Module 15)
> Develop on remote machines and cloud environments.

### 15A. Remote SSH
- [ ] SSH connection manager UI (add/edit/delete hosts)
- [ ] SSH key authentication support
- [ ] Password authentication with secure storage
- [ ] Remote file system browsing via SFTP
- [ ] Remote terminal over SSH
- [ ] Port forwarding for remote dev servers
- [ ] Remote LSP server support
- [ ] Connection status indicator in status bar

### 15B. Dev Containers (Docker)
- [ ] Detect `devcontainer.json` in project root
- [ ] Build and start dev container
- [ ] Attach IDE to running container
- [ ] Container terminal integration
- [ ] Forward container ports to host
- [ ] Volume mounting for project files
- [ ] Container rebuild / recreate commands

### 15C. Cloud Workspaces
- [ ] Cloud workspace provisioning API
- [ ] Start / stop / hibernate cloud workspace
- [ ] Persistent cloud storage
- [ ] Cloud workspace templates
- [ ] Connect to existing cloud workspace URL

### 15D. WSL Support (Windows)
- [ ] Detect WSL installations (WSL1/WSL2)
- [ ] Open WSL terminal session
- [ ] Browse WSL file system
- [ ] Run LSP servers inside WSL
- [ ] WSL port forwarding

### 15E. GitHub Codespaces
- [ ] Authenticate with GitHub
- [ ] List and open Codespaces
- [ ] Create Codespace from repo
- [ ] Forward Codespace ports

---

## Phase 16: Project Intelligence (Module 16)
> Smart project understanding, task running, and testing.

### 16A. Code Indexing
- [ ] Fast full-text file indexing on project open
- [ ] Symbol indexing (functions, classes, variables)
- [ ] Incremental re-indexing on file change
- [ ] Index persistence across sessions (SQLite)
- [ ] Index progress indicator

### 16B. Embeddings & Semantic Search
- [ ] Vector embeddings generation per file/chunk
- [ ] Vector store (SQLite-vec / Qdrant local)
- [ ] Semantic search UI ("find code that does X")
- [ ] Embedding model selection (local vs cloud)
- [ ] Incremental re-embedding on changes

### 16C. Dependency Analysis
- [ ] Parse `package.json` / `requirements.txt` / `Cargo.toml` / `go.mod`
- [ ] Dependency graph visualization (interactive)
- [ ] Detect unused dependencies
- [ ] Check for outdated packages
- [ ] Security vulnerability scan (audit)
- [ ] One-click dependency update

### 16D. Task Runner
- [ ] Auto-detect npm scripts from `package.json`
- [ ] Auto-detect Makefile targets
- [ ] Task list UI (run, stop, view output)
- [ ] Run task in integrated terminal
- [ ] Task output panel (dedicated, color-coded)
- [ ] Task shortcuts (assign keyboard shortcut to task)
- [ ] Background task with status in status bar

### 16E. Test Runner
- [ ] Auto-detect test framework (Jest, Vitest, Pytest, Go test, etc.)
- [ ] Discover and list all test files and test cases
- [ ] Run all tests / run single test / run file
- [ ] Inline test status indicators (pass ✅ / fail ❌ / skip ⚠️)
- [ ] Test results panel with error details
- [ ] Code coverage visualization (gutter + summary)
- [ ] Watch mode (re-run on file change)
- [ ] Debug single test

### 16F. Build System Integration
- [ ] Detect build tool (Vite, Webpack, Gradle, CMake, Cargo, etc.)
- [ ] Build / clean / watch commands in UI
- [ ] Build output panel with error parsing
- [ ] Build error navigation (click error → jump to file:line)
- [ ] Build time tracking

### 16G. Project Templates & Scaffolding
- [ ] Built-in project templates (React, Next.js, Python, Rust, Go, etc.)
- [ ] Template selection UI on new project
- [ ] Custom template creation and import
- [ ] Template variable substitution (project name, author, etc.)
- [ ] Post-scaffold setup (install deps, git init, open in IDE)

---

## 📊 Progress Summary

| Phase | Status | Items Done | Total Items |
|---|---|---|---|
| Phase 1: Foundation | ✅ ~80% | ~40 | ~60 |
| Phase 2: LSP | 🔲 Not Started | 0 | ~30 |
| Phase 3: Git | 🟡 Partial | 5 | ~25 |
| Phase 4: AI Agent | 🔲 Not Started | 0 | ~40 |
| Phase 5: Copilot | 🔲 Not Started | 0 | ~15 |
| Phase 6: Chat UI | 🟡 Partial | 10 | ~25 |
| Phase 7: Browser | 🔲 Not Started | 0 | ~12 |
| Phase 8: Debugging | 🔲 Not Started | 0 | ~15 |
| Phase 9: Extensions | 🔲 Not Started | 0 | ~15 |
| Phase 10: Adv. AI | 🔲 Not Started | 0 | ~20 |
| Phase 11: Polish | 🔲 Not Started | 0 | ~18 |
| Phase 12: Production | 🔲 Not Started | 0 | ~20 |
| Phase 13: Settings | 🔲 Not Started | 0 | ~20 |
| Phase 14: Collaboration | 🔲 Not Started | 0 | ~18 |
| Phase 15: Cloud & Remote | 🔲 Not Started | 0 | ~22 |
| Phase 16: Project Intel | 🔲 Not Started | 0 | ~32 |
| **Total** | | **~55** | **~397** |

---

## 🎯 Recommended Next Steps (Priority Order)

1. **Phase 1 Remaining** — Drag-to-resize panels, quick file open (Ctrl+P), file watcher, toast system
2. **Phase 4A-4F** — AI Agent Core (the differentiator — connect real LLM APIs, build tool system)
3. **Phase 6B-6D** — Enhanced chat (full markdown, apply code, @ mentions)
4. **Phase 5** — Copilot inline completions (ghost text)
5. **Phase 2** — LSP for TypeScript/Python (real auto-complete and diagnostics)
6. **Phase 3** — Full Git (commit, push, pull, diff viewer, blame)
7. **Phase 13** — Settings persistence and keybinding editor
8. **Phase 16** — Project Intelligence (task runner, test runner, templates)
9. **Phase 7** — Browser automation and live preview
10. **Phase 8** — Debugging (DAP)
11. **Phase 9** — Extension system
12. **Phase 10** — Advanced AI (RAG, knowledge base, sub-agents)
13. **Phase 11** — Performance & Polish
14. **Phase 12** — Production readiness
15. **Phase 14** — Collaboration (CRDT, shared terminal)
16. **Phase 15** — Cloud & Remote Development (SSH, Dev Containers)
