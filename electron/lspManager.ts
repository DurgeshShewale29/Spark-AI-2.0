import { spawn, ChildProcess } from 'child_process'
import path from 'path'
import fs from 'fs'
import os from 'os'
import { WebSocketServer } from 'ws'
import http from 'http'
import { IWebSocket, WebSocketMessageReader, WebSocketMessageWriter } from 'vscode-ws-jsonrpc'
import { createConnection, forward } from 'vscode-ws-jsonrpc/server'
import { StreamMessageReader, StreamMessageWriter } from 'vscode-jsonrpc/node'

export class LspManager {
  private activeServers: Map<string, ChildProcess> = new Map()
  private wsServer: WebSocketServer | null = null
  private httpServer: http.Server | null = null
  private port: number = 0

  constructor() {
    this.startBridgeServer()
  }

  private startBridgeServer() {
    this.httpServer = http.createServer()
    this.wsServer = new WebSocketServer({ server: this.httpServer })

    this.wsServer.on('connection', (socket, request) => {
      // Url format: /?lang=typescript&cwd=encoded_path
      const url = new URL(request.url || '', `http://localhost`)
      const lang = url.searchParams.get('lang')
      const cwd = url.searchParams.get('cwd') || process.cwd()
      console.log(`[LSP Manager] Incoming WS connection: ${request.url}, lang=${lang}, cwd=${cwd}`)
      
      if (!lang) {
        socket.close()
        return
      }

      const socketWrapper: IWebSocket = {
        send: content => socket.send(content, error => {
          if (error) throw error
        }),
        onMessage: cb => socket.on('message', data => cb(data)),
        onError: cb => socket.on('error', cb),
        onClose: cb => socket.on('close', cb),
        dispose: () => socket.close()
      }

      this.connectLsp(lang, cwd, socketWrapper)
    })

    this.httpServer.listen(0, () => {
      const address = this.httpServer?.address()
      if (address && typeof address === 'object') {
        this.port = address.port
        console.log(`LSP WebSocket Bridge listening on port ${this.port}`)
      }
    })
  }

  public async getPort(): Promise<number> {
    if (this.port !== 0) return this.port
    return new Promise(resolve => {
      const check = setInterval(() => {
        if (this.port !== 0) {
          clearInterval(check)
          resolve(this.port)
        }
      }, 50)
    })
  }

  private async connectLsp(lang: string, cwd: string, socket: IWebSocket) {
    const process = await this.getOrStartServer(lang, cwd)
    if (!process || !process.stdin || !process.stdout) {
      socket.dispose()
      return
    }

    const reader = new WebSocketMessageReader(socket)
    const writer = new WebSocketMessageWriter(socket)
    
    // Create connection to the WS client
    const socketConnection = createConnection(reader, writer, () => socket.dispose())

    // Create connection to the LSP process
    const processReader = new StreamMessageReader(process.stdout)
    const processWriter = new StreamMessageWriter(process.stdin)
    const processConnection = createConnection(processReader, processWriter, () => process.kill())

    socketConnection.forward(processConnection, message => {
      // 3. Client -> Server: Rename executeCommand back to the original so the TS Server understands it
      if ('method' in message && message.method === 'workspace/executeCommand') {
        const params = (message as any).params
        if (params && params.command === '_external_typescript.applyRefactoring') {
          params.command = '_typescript.applyRefactoring'
        }
      }
      return message
    })

    processConnection.forward(socketConnection, message => {
      if ('id' in message && 'result' in message) {
        const result = (message as any).result
        
        // 1. Server -> Client: Rename command in capabilities so Monaco doesn't crash on boot
        if (result?.capabilities?.executeCommandProvider) {
          const commands = result.capabilities.executeCommandProvider.commands || []
          result.capabilities.executeCommandProvider.commands = commands.map(
            (c: string) => c === '_typescript.applyRefactoring' ? '_external_typescript.applyRefactoring' : c
          )
        }
        
        // 2. Server -> Client: Rename command inside the CodeAction responses
        if (Array.isArray(result)) {
          for (const item of result) {
            // CodeActions often have a nested command object
            if (item.command && item.command.command === '_typescript.applyRefactoring') {
              item.command.command = '_external_typescript.applyRefactoring'
            }
          }
        }
      }
      return message
    })

    // socketConnection.listen() and processConnection.listen() are not needed/exist in vscode-ws-jsonrpc createConnection
  }

  public async getOrStartServer(lang: string, cwd: string): Promise<ChildProcess | null> {
    if (this.activeServers.has(lang)) {
      return this.activeServers.get(lang)!
    }

    let cmd = ''
    let args: string[] = []
    let useShell = process.platform === 'win32'

    if (lang === 'typescript' || lang === 'javascript' || lang === 'typescriptreact' || lang === 'javascriptreact') {
      cmd = 'node'
      args = [path.join(__dirname, '../node_modules/typescript-language-server/lib/cli.mjs'), '--stdio']
      useShell = false // Crucial: avoid cmd.exe parsing spaces in 'C:\\Spark AI 2.0' incorrectly
    } else if (lang === 'html') {
      // Test auto-download with a brand new language server
      cmd = process.platform === 'win32' ? 'npx.cmd' : 'npx'
      args = ['--yes', 'vscode-html-languageserver-bin', '--stdio']
    } else {
      console.warn(`Unsupported language server for: ${lang}`)
      return null
    }

    try {
      const serverProcess = spawn(cmd, args, {
        cwd: cwd,
        env: process.env,
        shell: useShell
      })

      // Log stderr so we can debug LSP crashes
      if (serverProcess.stderr) {
        serverProcess.stderr.on('data', (data: Buffer) => {
          console.log(`[LSP:${lang}:stderr] ${data.toString().trim()}`)
        })
      }

      serverProcess.on('exit', (code) => {
        console.log(`[LSP:${lang}] Process exited with code ${code}`)
        this.activeServers.delete(lang)
      })

      serverProcess.on('error', (err) => {
        console.error(`Failed to start LSP for ${lang}:`, err)
        this.activeServers.delete(lang)
      })

      // Wait for the process to be alive: either it starts writing to stdout
      // (meaning the JSON-RPC server is ready) or it exits (meaning it crashed).
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          // If nothing happened after 10s, assume it's ready (npx download can be slow)
          resolve()
        }, 10000)

        if (serverProcess.stdout) {
          serverProcess.stdout.once('readable', () => {
            clearTimeout(timeout)
            resolve()
          })
        }

        serverProcess.once('exit', (code) => {
          clearTimeout(timeout)
          if (code !== 0 && code !== null) {
            reject(new Error(`LSP process for ${lang} exited with code ${code}`))
          }
        })
      })

      this.activeServers.set(lang, serverProcess)
      return serverProcess
    } catch (e) {
      console.error(`Spawn error for ${lang} LSP:`, e)
      return null
    }
  }

  public stopAll() {
    this.activeServers.forEach(process => process.kill())
    this.activeServers.clear()
    this.wsServer?.close()
    this.httpServer?.close()
  }
}
