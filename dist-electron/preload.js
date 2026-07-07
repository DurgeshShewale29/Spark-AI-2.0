"use strict";
const electron = require("electron");
electron.contextBridge.exposeInMainWorld("electronAPI", {
  // Window controls
  minimize: () => electron.ipcRenderer.send("window:minimize"),
  maximize: () => electron.ipcRenderer.send("window:maximize"),
  close: () => electron.ipcRenderer.send("window:close"),
  isMaximized: () => electron.ipcRenderer.invoke("window:isMaximized"),
  openInNewWindow: () => electron.ipcRenderer.invoke("window:openNew"),
  getInitialPath: () => electron.ipcRenderer.invoke("window:getInitialPath"),
  getCompletion: (context) => electron.ipcRenderer.invoke("ai:completion", context),
  // LSP
  getLspPort: () => electron.ipcRenderer.invoke("lsp:getPort"),
  startLsp: (lang, cwd) => electron.ipcRenderer.invoke("lsp:start", lang, cwd),
  // File system
  openFolder: () => electron.ipcRenderer.invoke("fs:openFolder"),
  readDirectory: (dirPath) => electron.ipcRenderer.invoke("fs:readDirectory", dirPath),
  readFile: (filePath) => electron.ipcRenderer.invoke("fs:readFile", filePath),
  writeFile: (filePath, content) => electron.ipcRenderer.invoke("fs:writeFile", filePath, content),
  createFile: (filePath) => electron.ipcRenderer.invoke("fs:createFile", filePath),
  createDirectory: (dirPath) => electron.ipcRenderer.invoke("fs:createDirectory", dirPath),
  deleteItem: (targetPath) => electron.ipcRenderer.invoke("fs:delete", targetPath),
  renameItem: (oldPath, newPath) => electron.ipcRenderer.invoke("fs:rename", oldPath, newPath),
  getFileInfo: (filePath) => electron.ipcRenderer.invoke("fs:getFileInfo", filePath),
  watchFolder: (dirPath) => electron.ipcRenderer.send("fs:watch", dirPath),
  onFsChanged: (callback) => {
    const handler = (_event, data) => callback(data);
    electron.ipcRenderer.on("fs:changed", handler);
    return () => electron.ipcRenderer.removeListener("fs:changed", handler);
  },
  // Terminal
  createTerminal: (id, cwd, profile) => electron.ipcRenderer.invoke("terminal:create", id, cwd, profile),
  writeTerminal: (id, data) => electron.ipcRenderer.send("terminal:write", id, data),
  resizeTerminal: (id, cols, rows) => electron.ipcRenderer.send("terminal:resize", id, cols, rows),
  killTerminal: (id) => electron.ipcRenderer.send("terminal:kill", id),
  onTerminalData: (callback) => {
    const handler = (_event, data) => callback(data);
    electron.ipcRenderer.on("terminal:data", handler);
    return () => electron.ipcRenderer.removeListener("terminal:data", handler);
  },
  onTerminalExit: (callback) => {
    const handler = (_event, data) => callback(data);
    electron.ipcRenderer.on("terminal:exit", handler);
    return () => electron.ipcRenderer.removeListener("terminal:exit", handler);
  },
  // Search
  searchFiles: (rootPath, query, options) => electron.ipcRenderer.invoke("search:files", rootPath, query, options),
  // Git
  gitStatus: (rootPath) => electron.ipcRenderer.invoke("git:status", rootPath),
  // AI Chat
  sendChatMessage: (prompt, model, conversationId, context) => electron.ipcRenderer.send("ai:chat", { prompt, model, conversationId, context }),
  onChatStreamChunk: (callback) => {
    const handler = (_event, data) => callback(data);
    electron.ipcRenderer.on("ai:stream-chunk", handler);
    return () => electron.ipcRenderer.removeListener("ai:stream-chunk", handler);
  },
  onChatStreamEnd: (callback) => {
    const handler = (_event, data) => callback(data);
    electron.ipcRenderer.on("ai:stream-end", handler);
    return () => electron.ipcRenderer.removeListener("ai:stream-end", handler);
  },
  onActionApprovalRequested: (callback) => {
    const handler = (_event, data) => callback(data);
    electron.ipcRenderer.on("ai:action-approval-requested", handler);
    return () => electron.ipcRenderer.removeListener("ai:action-approval-requested", handler);
  },
  sendActionApprovalResponse: (actionId, approved) => electron.ipcRenderer.send("ai:action-approval-response", { actionId, approved })
});
