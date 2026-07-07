import { app, BrowserWindow, ipcMain, dialog, Menu, globalShortcut } from 'electron'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import chokidar, { FSWatcher } from 'chokidar'
import { GoogleGenAI } from '@google/genai'
import Groq from 'groq-sdk'
import dotenv from 'dotenv'

dotenv.config()

const __dirname = path.dirname(fileURLToPath(import.meta.url))

process.env.DIST_ELECTRON = path.join(__dirname)
process.env.DIST = path.join(__dirname, '../dist')
process.env.VITE_PUBLIC = process.env.VITE_DEV_SERVER_URL
  ? path.join(__dirname, '../public')
  : process.env.DIST

import windowStateKeeper from 'electron-window-state'
import { LspManager } from './lspManager'

let lspManager: LspManager;

const activeWindows = new Set<BrowserWindow>()
const windowInitialPaths = new WeakMap<BrowserWindow, string>()
let isFirstWindow = true
let splashWindow: BrowserWindow | null = null
const VITE_DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL

// ─── Window Creation ───────────────────────────────────────────
function createWindow(projectPath?: string) {
  const stateFilename = projectPath ? `window-state-${Buffer.from(projectPath).toString('base64').replace(/[/+=]/g, '')}.json` : 'window-state-default.json'
  const mainWindowState = windowStateKeeper({
    defaultWidth: 1400,
    defaultHeight: 900,
    file: stateFilename
  })

  // Create Splash Screen
  if (isFirstWindow && !splashWindow) {
    splashWindow = new BrowserWindow({
      width: 400,
      height: 300,
      transparent: true,
      frame: false,
      alwaysOnTop: true,
      show: false,
      icon: path.join(process.env.VITE_PUBLIC!, 'icon.png'),
    })

    splashWindow.loadFile(path.join(__dirname, '../electron/splash.html'))
    splashWindow.once('ready-to-show', () => {
      splashWindow?.show()
    })
  }

  // Create Main Window
  const mainWindow = new BrowserWindow({
    x: mainWindowState.x,
    y: mainWindowState.y,
    width: mainWindowState.width,
    height: mainWindowState.height,
    minWidth: 800,
    minHeight: 600,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#0a0a0f',
    icon: path.join(process.env.VITE_PUBLIC!, 'icon.png'),
    show: false, // Don't show until ready
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  activeWindows.add(mainWindow)
  if (projectPath) {
    windowInitialPaths.set(mainWindow, projectPath)
  }

  mainWindowState.manage(mainWindow)

  // Remove default menu
  Menu.setApplicationMenu(null)

  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.control && input.shift && input.key.toLowerCase() === 'i') {
      mainWindow.webContents.toggleDevTools()
      event.preventDefault()
    }
    if (input.key === 'F12' && !input.shift && !input.alt && !input.control) {
      mainWindow.webContents.toggleDevTools()
      event.preventDefault()
    }
  })

  mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
    if (level >= 2) { // warnings and errors
      console.log(`[Frontend Console] ${level === 2 ? 'WARN' : 'ERROR'}: ${message} (${sourceId}:${line})`)
    }
  })

  if (VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(VITE_DEV_SERVER_URL)
  } else {
    mainWindow.loadFile(path.join(process.env.DIST!, 'index.html'))
  }

  mainWindow.once('ready-to-show', () => {
    if (splashWindow) {
      splashWindow.close()
      splashWindow = null
    }
    mainWindow.show()
  })

  mainWindow.on('closed', () => {
    activeWindows.delete(mainWindow)
  })
  
  isFirstWindow = false
}

// ─── IPC Handlers: Window Controls ────────────────────────────
ipcMain.on('window:minimize', (event) => BrowserWindow.fromWebContents(event.sender)?.minimize())
ipcMain.on('window:maximize', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (win?.isMaximized()) {
    win.unmaximize()
  } else {
    win?.maximize()
  }
})
ipcMain.on('window:close', (event) => BrowserWindow.fromWebContents(event.sender)?.close())
ipcMain.handle('window:isMaximized', (event) => BrowserWindow.fromWebContents(event.sender)?.isMaximized())

// ─── IPC Handlers: LSP ─────────────────────────────────────────
ipcMain.handle('lsp:getPort', () => lspManager?.getPort() || 0)
ipcMain.handle('lsp:start', async (_event, lang: string, cwd: string) => {
  const p = await lspManager?.getOrStartServer(lang, cwd || process.cwd())
  return !!p
})

ipcMain.handle('window:getInitialPath', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  return win ? windowInitialPaths.get(win) || null : null
})

ipcMain.handle('window:openNew', async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  const result = await dialog.showOpenDialog(win!, {
    properties: ['openDirectory'],
  })
  if (!result.canceled && result.filePaths[0]) {
    createWindow(result.filePaths[0])
    return true
  }
  return false
})

// ─── IPC Handlers: File System ─────────────────────────────────
ipcMain.handle('fs:openFolder', async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  const result = await dialog.showOpenDialog(win!, {
    properties: ['openDirectory'],
  })
  if (result.canceled) return null
  return result.filePaths[0]
})

ipcMain.handle('fs:readDirectory', async (_event, dirPath: string) => {
  try {
    const entries = await fs.promises.readdir(dirPath, { withFileTypes: true })
    const items = entries
      .filter((entry) => !entry.name.startsWith('.'))
      .map((entry) => ({
        name: entry.name,
        path: path.join(dirPath, entry.name),
        isDirectory: entry.isDirectory(),
      }))
      .sort((a, b) => {
        // Directories first, then alphabetical
        if (a.isDirectory && !b.isDirectory) return -1
        if (!a.isDirectory && b.isDirectory) return 1
        return a.name.localeCompare(b.name)
      })
    return items
  } catch (err) {
    console.error('Error reading directory:', err)
    return []
  }
})

ipcMain.handle('fs:readFile', async (_event, filePath: string) => {
  try {
    const content = await fs.promises.readFile(filePath, 'utf-8')
    return content
  } catch (err) {
    console.error('Error reading file:', err)
    return null
  }
})

ipcMain.handle('fs:writeFile', async (_event, filePath: string, content: string) => {
  try {
    await fs.promises.writeFile(filePath, content, 'utf-8')
    return true
  } catch (err) {
    console.error('Error writing file:', err)
    return false
  }
})

ipcMain.handle('fs:createFile', async (_event, filePath: string) => {
  try {
    await fs.promises.writeFile(filePath, '', 'utf-8')
    return true
  } catch (err) {
    console.error('Error creating file:', err)
    return false
  }
})

ipcMain.handle('fs:createDirectory', async (_event, dirPath: string) => {
  try {
    await fs.promises.mkdir(dirPath, { recursive: true })
    return true
  } catch (err) {
    console.error('Error creating directory:', err)
    return false
  }
})

ipcMain.handle('fs:delete', async (_event, targetPath: string) => {
  try {
    const stat = await fs.promises.stat(targetPath)
    if (stat.isDirectory()) {
      await fs.promises.rm(targetPath, { recursive: true })
    } else {
      await fs.promises.unlink(targetPath)
    }
    return true
  } catch (err) {
    console.error('Error deleting:', err)
    return false
  }
})

ipcMain.handle('fs:rename', async (_event, oldPath: string, newPath: string) => {
  try {
    await fs.promises.rename(oldPath, newPath)
    return true
  } catch (err) {
    console.error('Error renaming:', err)
    return false
  }
})

ipcMain.handle('fs:getFileInfo', async (_event, filePath: string) => {
  try {
    const stat = await fs.promises.stat(filePath)
    return {
      size: stat.size,
      modified: stat.mtime.toISOString(),
      created: stat.birthtime.toISOString(),
      isDirectory: stat.isDirectory(),
    }
  } catch {
    return null
  }
})

// ─── IPC Handlers: Terminal (PTY) ──────────────────────────────
let ptyProcesses: Map<string, any> = new Map()

async function createPty(id: string, cwd: string, profile: string = 'default', sender?: Electron.WebContents) {
  try {
    const pty = await import('node-pty')
    let shell = process.platform === 'win32' ? 'powershell.exe' : 'bash'
    
    if (process.platform === 'win32') {
      if (profile === 'cmd') shell = 'cmd.exe'
      else if (profile === 'wsl') shell = 'wsl.exe'
      else if (profile === 'gitbash') {
        const fs = await import('fs')
        if (fs.existsSync('C:\\Program Files\\Git\\bin\\bash.exe')) {
          shell = 'C:\\Program Files\\Git\\bin\\bash.exe'
        }
      }
    }

    const ptyProcess = pty.spawn(shell, [], {
      name: 'xterm-256color',
      cols: 80,
      rows: 24,
      cwd: cwd || process.env.HOME || process.env.USERPROFILE || '/',
      env: process.env as Record<string, string>,
    })

    ptyProcesses.set(id, ptyProcess)

    ptyProcess.onData((data: string) => {
      if (sender && !sender.isDestroyed()) {
        sender.send('terminal:data', { id, data })
      }
    })

    ptyProcess.onExit(({ exitCode }: { exitCode: number }) => {
      if (sender && !sender.isDestroyed()) {
        sender.send('terminal:exit', { id, exitCode })
      }
      ptyProcesses.delete(id)
    })

    return true
  } catch (err) {
    console.error('Failed to create PTY:', err)
    return false
  }
}

ipcMain.handle('terminal:create', async (event, id: string, cwd: string, profile: string) => {
  return createPty(id, cwd, profile, event.sender)
})

ipcMain.on('terminal:write', (_event, id: string, data: string) => {
  const pty = ptyProcesses.get(id)
  if (pty) pty.write(data)
})

ipcMain.on('terminal:resize', (_event, id: string, cols: number, rows: number) => {
  const pty = ptyProcesses.get(id)
  if (pty) pty.resize(cols, rows)
})

ipcMain.on('terminal:kill', (_event, id: string) => {
  const pty = ptyProcesses.get(id)
  if (pty) {
    pty.kill()
    ptyProcesses.delete(id)
  }
})

// ─── IPC Handlers: Search ──────────────────────────────────────
ipcMain.handle(
  'search:files',
  async (_event, rootPath: string, query: string, options?: { caseSensitive?: boolean; regex?: boolean; glob?: string }) => {
    if (!query || !rootPath) return []

    const results: Array<{ filePath: string; fileName: string; line: number; content: string; column: number }> = []
    const maxResults = 200
    const skipDirs = new Set(['node_modules', '.git', 'dist', 'build', '.next', '__pycache__', '.vscode', 'coverage'])

    const flags = options?.caseSensitive ? '' : 'i'
    let pattern: RegExp
    try {
      pattern = options?.regex ? new RegExp(query, flags) : new RegExp(escapeRegex(query), flags)
    } catch {
      return []
    }

    // Convert simple glob to regex (e.g. *.ts -> ^.*\.ts$)
    let globRegex: RegExp | null = null
    if (options?.glob) {
      try {
        let regexStr = options.glob
          .split(',')
          .map(g => {
            const trimmed = g.trim()
            if (!trimmed) return ''
            return '^' + escapeRegex(trimmed).replace(/\\\*/g, '.*').replace(/\\\?/g, '.') + '$'
          })
          .filter(Boolean)
          .join('|')
        
        if (regexStr) {
          globRegex = new RegExp(regexStr, 'i')
        }
      } catch {
        // ignore invalid glob
      }
    }

    async function searchDir(dirPath: string) {
      if (results.length >= maxResults) return
      try {
        const entries = await fs.promises.readdir(dirPath, { withFileTypes: true })
        for (const entry of entries) {
          if (results.length >= maxResults) return
          if (entry.name.startsWith('.') && skipDirs.has(entry.name)) continue
          if (skipDirs.has(entry.name)) continue

          const fullPath = path.join(dirPath, entry.name)
          if (entry.isDirectory()) {
            await searchDir(fullPath)
          } else {
            // Apply glob filter if exists
            if (globRegex) {
              const relPath = fullPath.substring(rootPath.length).replace(/\\/g, '/')
              // Match against just the filename OR the relative path
              if (!globRegex.test(entry.name) && !globRegex.test(relPath)) {
                continue
              }
            }
            // Only search text files (skip binary by extension)
            const ext = path.extname(entry.name).toLowerCase()
            const binaryExts = new Set(['.png', '.jpg', '.jpeg', '.gif', '.ico', '.svg', '.woff', '.woff2', '.ttf', '.eot', '.mp3', '.mp4', '.zip', '.tar', '.gz', '.exe', '.dll', '.so', '.dylib', '.pdf'])
            if (binaryExts.has(ext)) continue

            try {
              const content = await fs.promises.readFile(fullPath, 'utf-8')
              const lines = content.split('\n')
              for (let i = 0; i < lines.length; i++) {
                if (results.length >= maxResults) return
                const match = pattern.exec(lines[i])
                if (match) {
                  results.push({
                    filePath: fullPath,
                    fileName: entry.name,
                    line: i + 1,
                    content: lines[i].trim().substring(0, 200),
                    column: match.index,
                  })
                }
              }
            } catch {
              // Skip files that can't be read
            }
          }
        }
      } catch {
        // Skip directories that can't be read
      }
    }

    await searchDir(rootPath)
    return results
  }
)

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// ─── IPC Handlers: Git ─────────────────────────────────────────
ipcMain.handle('git:status', async (_event, rootPath: string) => {
  try {
    const { execSync } = await import('child_process')
    const output = execSync('git status --porcelain', { cwd: rootPath, encoding: 'utf-8' })
    const branch = execSync('git branch --show-current', { cwd: rootPath, encoding: 'utf-8' }).trim()

    const files = output
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        const status = line.substring(0, 2).trim()
        const filePath = line.substring(3)
        let statusLabel = 'modified'
        if (status === '??') statusLabel = 'untracked'
        else if (status === 'A') statusLabel = 'added'
        else if (status === 'D') statusLabel = 'deleted'
        else if (status === 'R') statusLabel = 'renamed'
        else if (status === 'M' || status === 'MM') statusLabel = 'modified'
        return { path: filePath, status: statusLabel, fullPath: path.join(rootPath, filePath) }
      })

    return { branch, files, isRepo: true }
  } catch {
    return { branch: '', files: [], isRepo: false }
  }
})

// ─── IPC Handlers: File Watcher (Chokidar) ──────────────────────
const fileWatchers = new Map<number, FSWatcher>()
const watchDebounceTimers = new Map<number, NodeJS.Timeout>()

ipcMain.on('fs:watch', (event, paths: string | string[]) => {
  const windowId = event.sender.id

  if (fileWatchers.has(windowId)) {
    fileWatchers.get(windowId)!.close()
  }

  if (!paths || (Array.isArray(paths) && paths.length === 0)) return

  const watcher = chokidar.watch(paths, {
    ignored: [/(^|[\/\\])\../, /node_modules/, /\.git/, /dist/, /build/],
    persistent: true,
    ignoreInitial: true,
  })

  fileWatchers.set(windowId, watcher)

  watcher.on('all', (eventStr: string, filePath: string) => {
    if (watchDebounceTimers.has(windowId)) clearTimeout(watchDebounceTimers.get(windowId)!)
    const timer = setTimeout(() => {
      if (!event.sender.isDestroyed()) {
        event.sender.send('fs:changed', { event: eventStr, path: filePath })
      }
    }, 300)
    watchDebounceTimers.set(windowId, timer)
  })
})

// ─── IPC Handlers: AI Chat ──────────────────────────────────────
const getGroqKeys = () => {
  return Object.keys(process.env)
    .filter(k => k.startsWith('API_KEY_ALT_'))
    .map(k => process.env[k]!)
    .filter(Boolean)
}

const AI_TOOLS = [
  {
    type: 'function' as const,
    function: {
      name: 'read_file',
      description: 'Reads the entire content of a file from the disk.',
      parameters: {
        type: 'object',
        properties: { path: { type: 'string', description: 'The absolute or relative path to the file' } },
        required: ['path'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'search_files',
      description: 'Searches for a specific filename within the workspace directory.',
      parameters: {
        type: 'object',
        properties: { filename: { type: 'string', description: 'The name of the file to search for' } },
        required: ['filename'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'edit_file',
      description: 'Edits or replaces the content of a file.',
      parameters: {
        type: 'object',
        properties: { path: { type: 'string', description: 'The absolute or relative path to the file' }, content: { type: 'string', description: 'The entire new content of the file' } },
        required: ['path', 'content'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'run_terminal_command',
      description: 'Executes a command in the terminal and returns the output.',
      parameters: {
        type: 'object',
        properties: { command: { type: 'string', description: 'The terminal command to execute' } },
        required: ['command'],
      },
    },
  }
]

const waitForApproval = (actionId: string, event: Electron.IpcMainEvent, toolName: string, args: any): Promise<boolean> => {
  return new Promise((resolve) => {
    event.sender.send('ai:action-approval-requested', { actionId, toolName, args })
    
    const handler = (e: any, response: { actionId: string, approved: boolean }) => {
      if (response.actionId === actionId) {
        ipcMain.removeListener('ai:action-approval-response', handler)
        resolve(response.approved)
      }
    }
    
    ipcMain.on('ai:action-approval-response', handler)
  })
}

function generateWorkspaceTree(dirPath: string, currentDepth = 0, maxDepth = 3): string {
  if (currentDepth > maxDepth) return '  '.repeat(currentDepth) + '...\n'
  let result = ''
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true })
    entries.sort((a, b) => {
      if (a.isDirectory() && !b.isDirectory()) return -1
      if (!a.isDirectory() && b.isDirectory()) return 1
      return a.name.localeCompare(b.name)
    })
    for (const entry of entries) {
      if (['node_modules', '.git', 'dist', 'build'].includes(entry.name)) continue
      const indent = '  '.repeat(currentDepth)
      result += `${indent}${entry.name}${entry.isDirectory() ? '/' : ''}\n`
      if (entry.isDirectory()) {
        result += generateWorkspaceTree(path.join(dirPath, entry.name), currentDepth + 1, maxDepth)
      }
    }
  } catch (error) {
    console.error(`Error reading dir ${dirPath}:`, error)
  }
  return result
}

ipcMain.on('ai:chat', async (
  event,
  payload: {
    prompt: string
    model: string
    conversationId: string
    context?: { activeFile?: { path: string; content: string }; rootPath?: string }
  }
) => {
  let systemPrompt = `You are Spark AI, a powerful coding assistant built directly into the IDE. You help the user write, debug, and understand code. When using tools, you must output valid JSON arguments without any markdown wrapping.\n`
  if (payload.context) {
    systemPrompt += `\nHere is the user's current context:\n`
    if (payload.context.rootPath) {
      systemPrompt += `\n[WORKSPACE DIRECTORY STRUCTURE]\n${generateWorkspaceTree(payload.context.rootPath)}\n`
    }
    if (payload.context.activeFile) {
      systemPrompt += `\n[ACTIVE FILE: ${payload.context.activeFile.path}]\n\`\`\`\n${payload.context.activeFile.content}\n\`\`\`\n`
    }
  }

  const isGroqModel = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'mixtral-8x7b-32768'].includes(payload.model)

  if (isGroqModel) {
    const groqKeys = getGroqKeys()
    if (groqKeys.length === 0) {
      event.sender.send('ai:stream-chunk', { conversationId: payload.conversationId, text: '\n\n**Error**: No Groq API keys found (API_KEY_ALT_*).' })
      event.sender.send('ai:stream-end', { conversationId: payload.conversationId })
      return
    }

    let messages: any[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: payload.prompt }
    ]

    let finalSuccess = false
    let recursionCount = 0
    const maxRecursion = 3

    while (!finalSuccess && recursionCount < maxRecursion) {
      let success = false
      let currentKeyIndex = Math.floor(Math.random() * groqKeys.length)
      let attempts = 0
      let toolCallsMap: Record<number, any> = {}

      let disableTools = false

      while (!success && attempts < groqKeys.length) {
        try {
          const groq = new Groq({ apiKey: groqKeys[currentKeyIndex] })
          
          const options: any = {
            messages,
            model: payload.model,
            stream: true,
          }
          if (!disableTools) {
            options.tools = AI_TOOLS
            options.tool_choice = 'auto'
            options.parallel_tool_calls = false
          }

          const stream = await groq.chat.completions.create(options) as any

          for await (const chunk of stream) {
            const delta = chunk.choices[0]?.delta

            if (delta?.content) {
              event.sender.send('ai:stream-chunk', { conversationId: payload.conversationId, text: delta.content })
            }

            if (delta?.tool_calls) {
              for (const tc of delta.tool_calls) {
                if (!toolCallsMap[tc.index]) {
                  toolCallsMap[tc.index] = { id: tc.id, type: 'function', function: { name: tc.function?.name || '', arguments: '' } }
                }
                if (tc.function?.arguments) {
                  toolCallsMap[tc.index].function.arguments += tc.function.arguments
                }
              }
            }
          }
          success = true
        } catch (error: any) {
          attempts++
          const isRateLimit = error?.status === 429
          const isFailedGeneration = error?.status === 400 || error?.message?.includes('failed_generation')
          
          if (isRateLimit && attempts < groqKeys.length) {
            console.warn(`Rate limit hit for key index ${currentKeyIndex}. Retrying with next key...`)
            currentKeyIndex = (currentKeyIndex + 1) % groqKeys.length
          } else if (isFailedGeneration && !disableTools) {
            console.warn(`Groq tool generation failed. Retrying without tools...`)
            disableTools = true
            // we intentionally do NOT decrement attempts here so it doesn't loop infinitely
          } else {
            console.error('Groq Chat Error:', error)
            event.sender.send('ai:stream-chunk', { conversationId: payload.conversationId, text: `\n\n**API Error**: ${error.message}` })
            break
          }
        }
      }
      
      if (!success) {
        if (attempts >= groqKeys.length) {
          event.sender.send('ai:stream-chunk', { conversationId: payload.conversationId, text: `\n\n**Error**: All backup keys exhausted or rate limited.` })
        }
        break // exit the recursion loop on unrecoverable error
      }

      // Process completed tool calls
      const toolCalls = Object.values(toolCallsMap)
      if (toolCalls.length > 0) {
        event.sender.send('ai:stream-chunk', { conversationId: payload.conversationId, text: `\n\n*Spark AI is using tools to gather information...*\n\n` })
        
        messages.push({
          role: 'assistant',
          content: null,
          tool_calls: toolCalls
        })

        for (const tc of toolCalls as any[]) {
          const funcName = tc.function.name
          let args: any = {}
          try {
            args = JSON.parse(tc.function.arguments)
          } catch (e) {
            console.error('Failed to parse tool args', tc.function.arguments)
          }

          let result = ''
          if (funcName === 'read_file') {
            const fullPath = path.isAbsolute(args.path) ? args.path : path.join(payload.context?.rootPath || process.cwd(), args.path)
            try {
              result = fs.readFileSync(fullPath, 'utf8')
            } catch (e: any) {
              result = `Error reading file: ${e.message}`
            }
          } else if (funcName === 'search_files') {
            try {
              const root = payload.context?.rootPath || process.cwd()
              // simple shallow search for V1
              const entries = fs.readdirSync(root, { recursive: true, withFileTypes: true })
              const matches = entries.filter(e => e.isFile() && e.name.includes(args.filename)).map(e => path.join(e.path, e.name))
              result = matches.length > 0 ? `Found matching files:\n${matches.join('\n')}` : `No files found matching ${args.filename}`
            } catch (e: any) {
               result = `Search error: ${e.message}`
            }
          } else if (funcName === 'edit_file' || funcName === 'run_terminal_command') {
            let diffHunks: any[] | null = null
            const fullPath = funcName === 'edit_file' ? (path.isAbsolute(args.path) ? args.path : path.join(payload.context?.rootPath || process.cwd(), args.path)) : ''

            if (funcName === 'edit_file') {
              try {
                const { diffLines } = await import('diff')
                if (fs.existsSync(fullPath)) {
                  const oldContent = fs.readFileSync(fullPath, 'utf8')
                  diffHunks = diffLines(oldContent, args.content)
                } else {
                  diffHunks = diffLines('', args.content)
                }
              } catch (e) {
                console.error('Failed to compute diff:', e)
              }
            }

            const actionId = `action_${Date.now()}_${Math.random().toString(36).substring(7)}`
            const approved = await waitForApproval(actionId, event, funcName, { ...args, diffHunks })
            
            if (!approved) {
              result = `User rejected the tool call.`
            } else {
              if (funcName === 'edit_file') {
                const fullPath = path.isAbsolute(args.path) ? args.path : path.join(payload.context?.rootPath || process.cwd(), args.path)
                try {
                  fs.writeFileSync(fullPath, args.content, 'utf8')
                  result = `File successfully updated.`
                } catch (e: any) {
                  result = `Error writing file: ${e.message}`
                }
              } else if (funcName === 'run_terminal_command') {
                try {
                  const { execSync } = await import('child_process')
                  const root = payload.context?.rootPath || process.cwd()
                  const stdout = execSync(args.command, { cwd: root, encoding: 'utf-8' })
                  result = `Command executed successfully.\nOutput:\n${stdout}`
                } catch (e: any) {
                  result = `Command failed: ${e.message}\nOutput:\n${e.stdout || e.stderr || ''}`
                }
              }
            }
          } else {
            result = 'Unknown function'
          }

          messages.push({
            tool_call_id: tc.id,
            role: 'tool',
            name: funcName,
            content: result.slice(0, 15000) // cap tool response size
          })
        }
        recursionCount++
      } else {
        finalSuccess = true // No tool calls, AI is done responding
      }
    }
    
    event.sender.send('ai:stream-end', { conversationId: payload.conversationId })
    return
  }

  // Fallback to Google Gemini
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    event.sender.send('ai:stream-chunk', { conversationId: payload.conversationId, text: '\n\n**Error**: GEMINI_API_KEY environment variable is not set. Please create a .env file.' })
    event.sender.send('ai:stream-end', { conversationId: payload.conversationId })
    return
  }

  try {
    const ai = new GoogleGenAI({ apiKey })
    let modelName = 'gemini-2.5-pro'
    if (payload.model === 'gemini-2.5-flash') {
      modelName = 'gemini-2.5-flash'
    }

    const responseStream = await ai.models.generateContentStream({
      model: modelName,
      contents: payload.prompt,
      config: {
        systemInstruction: systemPrompt,
      }
    })

    for await (const chunk of responseStream) {
      if (chunk.text) {
        event.sender.send('ai:stream-chunk', { conversationId: payload.conversationId, text: chunk.text })
      }
    }
  } catch (error: any) {
    console.error('AI Chat Error:', error)
    event.sender.send('ai:stream-chunk', { conversationId: payload.conversationId, text: `\n\n**API Error**: ${error.message}` })
  } finally {
    event.sender.send('ai:stream-end', { conversationId: payload.conversationId })
  }
})

// ─── IPC Handlers: Auto-Completion ─────────────────────────────
ipcMain.handle('ai:completion', async (_event, payload: { textBeforeCursor: string; textAfterCursor: string; language: string }) => {
  const groqKeys = getGroqKeys()
  if (groqKeys.length === 0) return ''

  // Use the fastest model available for inline completion
  const model = 'llama-3.1-8b-instant'
  
  // Truncate context to keep latency extremely low (last 2000 chars)
  const prefix = payload.textBeforeCursor.slice(-2000)
  
  const systemPrompt = `You are an expert AI coding assistant. Your task is to provide the inline code completion that strictly follows the user's cursor.
Only output the code that comes NEXT. Do not wrap the code in markdown blocks. Do not explain anything. Do not output the entire file. Just output the exact text to insert.`

  const prompt = `Language: ${payload.language}\n\nCode before cursor:\n${prefix}\n\nCode after cursor:\n${payload.textAfterCursor.slice(0, 500)}\n\nProvide the code that belongs exactly at the cursor.`

  try {
    const groq = new Groq({ apiKey: groqKeys[Math.floor(Math.random() * groqKeys.length)] })
    
    const response = await groq.chat.completions.create({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt }
      ],
      model: model,
      temperature: 0.2,
      max_tokens: 64, // Keep it short for inline autocomplete
      stream: false
    })

    let completion = response.choices[0]?.message?.content || ''
    
    // Clean up markdown wrapping if the model accidentally included it
    if (completion.startsWith('\`\`\`')) {
      completion = completion.replace(/^\`\`\`[a-z]*\n/, '').replace(/\n\`\`\`$/, '')
    }

    return completion
  } catch (error) {
    console.error('Auto-completion error:', error)
    return ''
  }
})

// ─── App Lifecycle ─────────────────────────────────────────────
app.whenReady().then(() => {
  lspManager = new LspManager()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  // Kill all PTY processes
  ptyProcesses.forEach((pty) => pty.kill())
  ptyProcesses.clear()

  fileWatchers.forEach(watcher => watcher.close())
  fileWatchers.clear()
  watchDebounceTimers.forEach(timer => clearTimeout(timer))
  watchDebounceTimers.clear()
  lspManager?.stopAll()

  if (process.platform !== 'darwin') {
    app.quit()
  }
})

