/// <reference types="vite/client" />

interface FileEntry {
  name: string
  path: string
  isDirectory: boolean
  children?: FileEntry[]
}

interface FileInfo {
  size: number
  modified: string
  created: string
  isDirectory: boolean
}

interface ElectronAPI {
  // Window
  minimize: () => void
  maximize: () => void
  close: () => void
  isMaximized: () => Promise<boolean>
  openInNewWindow: () => Promise<boolean>
  getInitialPath: () => Promise<string | null>

  // LSP
  getLspPort: () => Promise<number>
  startLsp: (lang: string, cwd?: string) => Promise<boolean>

  // File System
  openFolder: () => Promise<string | null>
  readDirectory: (dirPath: string) => Promise<FileEntry[]>
  readFile: (filePath: string) => Promise<string | null>
  writeFile: (filePath: string, content: string) => Promise<boolean>
  createFile: (filePath: string) => Promise<boolean>
  createDirectory: (dirPath: string) => Promise<boolean>
  deleteItem: (targetPath: string) => Promise<boolean>
  renameItem: (oldPath: string, newPath: string) => Promise<boolean>
  getFileInfo: (filePath: string) => Promise<FileInfo | null>
  watchFolder: (dirPaths: string[]) => void
  onFsChanged: (callback: (data: { event: string; path: string }) => void) => () => void

  // Terminal
  createTerminal: (id: string, cwd: string, profile?: string) => Promise<boolean>
  writeTerminal: (id: string, data: string) => void
  resizeTerminal: (id: string, cols: number, rows: number) => void
  killTerminal: (id: string) => void
  onTerminalData: (callback: (data: { id: string; data: string }) => void) => () => void
  onTerminalExit: (callback: (data: { id: string; exitCode: number }) => void) => () => void

  // Search
  searchFiles: (rootPath: string, query: string, options?: { caseSensitive?: boolean; regex?: boolean; glob?: string }) => Promise<SearchResult[]>

  // Git
  gitStatus: (rootPath: string) => Promise<GitStatus>

  // AI Chat
  sendChatMessage: (
    prompt: string,
    model: string,
    conversationId: string,
    context?: { activeFile?: { path: string; content: string }; rootPath?: string }
  ) => void
  getCompletion: (context: { textBeforeCursor: string; textAfterCursor: string; language: string }) => Promise<string>
  
  onChatStreamChunk: (callback: (data: { conversationId: string; text: string }) => void) => () => void
  onChatStreamEnd: (callback: (data: { conversationId: string }) => void) => () => void
  onActionApprovalRequested: (callback: (data: { actionId: string; toolName: string; args: any }) => void) => () => void
  sendActionApprovalResponse: (actionId: string, approved: boolean) => void
}

interface SearchResult {
  filePath: string
  fileName: string
  line: number
  content: string
  column: number
}

interface GitFileStatus {
  path: string
  status: string
  fullPath: string
}

interface GitStatus {
  branch: string
  files: GitFileStatus[]
  isRepo: boolean
}

interface Window {
  electronAPI: ElectronAPI
}
