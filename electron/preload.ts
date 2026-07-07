import { contextBridge, ipcRenderer } from 'electron'

// ─── File System API ───────────────────────────────────────────
contextBridge.exposeInMainWorld('electronAPI', {
  // Window controls
  minimize: () => ipcRenderer.send('window:minimize'),
  maximize: () => ipcRenderer.send('window:maximize'),
  close: () => ipcRenderer.send('window:close'),
  isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
  openInNewWindow: () => ipcRenderer.invoke('window:openNew'),
  getInitialPath: () => ipcRenderer.invoke('window:getInitialPath'),

  getCompletion: (context: { textBeforeCursor: string; textAfterCursor: string; language: string }) =>
    ipcRenderer.invoke('ai:completion', context),

  // LSP
  getLspPort: () => ipcRenderer.invoke('lsp:getPort'),
  startLsp: (lang: string, cwd?: string) => ipcRenderer.invoke('lsp:start', lang, cwd),

  // File system
  openFolder: () => ipcRenderer.invoke('fs:openFolder'),
  readDirectory: (dirPath: string) => ipcRenderer.invoke('fs:readDirectory', dirPath),
  readFile: (filePath: string) => ipcRenderer.invoke('fs:readFile', filePath),
  writeFile: (filePath: string, content: string) =>
    ipcRenderer.invoke('fs:writeFile', filePath, content),
  createFile: (filePath: string) => ipcRenderer.invoke('fs:createFile', filePath),
  createDirectory: (dirPath: string) => ipcRenderer.invoke('fs:createDirectory', dirPath),
  deleteItem: (targetPath: string) => ipcRenderer.invoke('fs:delete', targetPath),
  renameItem: (oldPath: string, newPath: string) =>
    ipcRenderer.invoke('fs:rename', oldPath, newPath),
  getFileInfo: (filePath: string) => ipcRenderer.invoke('fs:getFileInfo', filePath),
  watchFolder: (dirPath: string) => ipcRenderer.send('fs:watch', dirPath),
  onFsChanged: (callback: (data: { event: string; path: string }) => void) => {
    const handler = (_event: any, data: any) => callback(data)
    ipcRenderer.on('fs:changed', handler)
    return () => ipcRenderer.removeListener('fs:changed', handler)
  },

  // Terminal
  createTerminal: (id: string, cwd: string, profile?: string) => ipcRenderer.invoke('terminal:create', id, cwd, profile),
  writeTerminal: (id: string, data: string) => ipcRenderer.send('terminal:write', id, data),
  resizeTerminal: (id: string, cols: number, rows: number) =>
    ipcRenderer.send('terminal:resize', id, cols, rows),
  killTerminal: (id: string) => ipcRenderer.send('terminal:kill', id),
  onTerminalData: (callback: (data: { id: string; data: string }) => void) => {
    const handler = (_event: any, data: { id: string; data: string }) => callback(data)
    ipcRenderer.on('terminal:data', handler)
    return () => ipcRenderer.removeListener('terminal:data', handler)
  },
  onTerminalExit: (callback: (data: { id: string; exitCode: number }) => void) => {
    const handler = (_event: any, data: { id: string; exitCode: number }) => callback(data)
    ipcRenderer.on('terminal:exit', handler)
    return () => ipcRenderer.removeListener('terminal:exit', handler)
  },

  // Search
  searchFiles: (rootPath: string, query: string, options?: { caseSensitive?: boolean; regex?: boolean; glob?: string }) =>
    ipcRenderer.invoke('search:files', rootPath, query, options),

  // Git
  gitStatus: (rootPath: string) => ipcRenderer.invoke('git:status', rootPath),

  // AI Chat
  sendChatMessage: (
    prompt: string,
    model: string,
    conversationId: string,
    context?: { activeFile?: { path: string; content: string }; rootPath?: string }
  ) => ipcRenderer.send('ai:chat', { prompt, model, conversationId, context }),
  onChatStreamChunk: (callback: (data: { conversationId: string, text: string }) => void) => {
    const handler = (_event: any, data: any) => callback(data)
    ipcRenderer.on('ai:stream-chunk', handler)
    return () => ipcRenderer.removeListener('ai:stream-chunk', handler)
  },
  onChatStreamEnd: (callback: (data: { conversationId: string }) => void) => {
    const handler = (_event: any, data: any) => callback(data)
    ipcRenderer.on('ai:stream-end', handler)
    return () => ipcRenderer.removeListener('ai:stream-end', handler)
  },
  onActionApprovalRequested: (callback: (data: { actionId: string; toolName: string; args: any }) => void) => {
    const handler = (_event: any, data: any) => callback(data)
    ipcRenderer.on('ai:action-approval-requested', handler)
    return () => ipcRenderer.removeListener('ai:action-approval-requested', handler)
  },
  sendActionApprovalResponse: (actionId: string, approved: boolean) => 
    ipcRenderer.send('ai:action-approval-response', { actionId, approved }),
})

