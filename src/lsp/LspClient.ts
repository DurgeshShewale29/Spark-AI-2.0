import * as monaco from 'monaco-editor'
import { MonacoLanguageClient } from 'monaco-languageclient'
import { CloseAction, ErrorAction, MessageTransports } from 'vscode-languageclient/browser.js'
import { toSocket, WebSocketMessageReader, WebSocketMessageWriter } from 'vscode-ws-jsonrpc'

import { useFileStore } from '../stores/fileStore'
import { useEditorStore } from '../stores/editorStore'
import '@codingame/monaco-vscode-extension-api/localExtensionHost'

import { MonacoVscodeApiWrapper } from 'monaco-languageclient/vscodeApiWrapper'
import * as vscode from '@codingame/monaco-vscode-extension-api'

const w = window as any
w.__lspClients = w.__lspClients || new Map<string, MonacoLanguageClient>()
w.__lspStartingClients = w.__lspStartingClients || new Set<string>()
w.__lspServicesInitialized = w.__lspServicesInitialized || false

export class LspClient {
  private static get clients() { return w.__lspClients as Map<string, MonacoLanguageClient> }
  private static get startingClients() { return w.__lspStartingClients as Set<string> }
  private static get servicesInitialized() { return w.__lspServicesInitialized as boolean }
  private static set servicesInitialized(val: boolean) { w.__lspServicesInitialized = val }

  private static getNormalizedLanguageId(lang: string): string {
    if (['typescript', 'javascript', 'typescriptreact', 'javascriptreact'].includes(lang)) {
      return 'typescript'
    }
    return lang
  }

  private static getLanguageGroup(lang: string): string[] {
    if (['typescript', 'javascript', 'typescriptreact', 'javascriptreact'].includes(lang)) {
      return ['typescript', 'javascript', 'typescriptreact', 'javascriptreact']
    }
    return [lang]
  }

  public static async start(lang: string) {
    const lspId = this.getNormalizedLanguageId(lang)
    console.log(`[LspClient.start] Starting LSP for ${lspId}...`)

    if (this.clients.has(lspId) || this.startingClients.has(lspId)) {
      console.log(`[LspClient.start] Already started or starting! clients.has: ${this.clients.has(lspId)}, startingClients.has: ${this.startingClients.has(lspId)}`)
      return
    }
    this.startingClients.add(lspId)

    try {
      console.log(`[LspClient.start] Checking services initialized... ${this.servicesInitialized}`)
      if (!this.servicesInitialized) {
        const apiWrapper = new MonacoVscodeApiWrapper({
          $type: 'extended',
          viewsConfig: {
            $type: 'EditorService',
            openEditorFunc: async (modelRef: any, options: any) => {
              const uri = modelRef.object.textEditorModel.uri
              const filePath = uri.fsPath || uri.path
              if (filePath) {
                const editorStore = useEditorStore.getState()
                if (!editorStore.openFiles.find((f: any) => f.path === filePath)) {
                  // If not already open, open it
                  try {
                    const content = await window.electronAPI.readFile(filePath)
                    if (content === null) throw new Error('File not found')
                    const name = filePath.split('\\').pop() || filePath.split('/').pop() || 'Unknown'
                    editorStore.openFile(filePath, name, content)
                  } catch (e) {
                    console.error('[LspClient] Failed to open file for Go To Definition', e)
                  }
                }
                // Wait a tick for the UI to render the new editor
                setTimeout(() => {
                  window.dispatchEvent(new CustomEvent('go-to-line', {
                    detail: {
                      path: filePath,
                      line: options?.selection?.startLineNumber || 1,
                      column: options?.selection?.startColumn || 1
                    }
                  }))
                }, 50)
              }
              return undefined // We handled it externally
            }
          },
          userConfiguration: {
            json: JSON.stringify({
              'workbench.colorTheme': 'Default Dark Modern'
            })
          }
        })
        console.log(`[LspClient.start] Awaiting apiWrapper.start()...`)
        await apiWrapper.start()
        console.log(`[LspClient.start] apiWrapper started successfully!`)
        this.servicesInitialized = true
      }

      const workspaces = useFileStore.getState().workspaces
      const cwd = workspaces.length > 0 ? workspaces[0].path : ''
      
      console.log(`[LspClient.start] Invoking startLsp(${lspId}, ${cwd})...`)
      const started = await window.electronAPI.startLsp(lspId, cwd)
      console.log(`[LspClient.start] startLsp returned: ${started}`)
      if (!started) {
        this.startingClients.delete(lspId)
        return
      }

      console.log(`[LspClient.start] Invoking getLspPort()...`)
      const port = await window.electronAPI.getLspPort()
      console.log(`[LspClient.start] getLspPort returned: ${port}`)
      if (!port) {
        this.startingClients.delete(lspId)
        return
      }
      
      const encodedCwd = cwd ? encodeURIComponent(cwd) : ''
      const url = `ws://localhost:${port}/?lang=${lspId}${encodedCwd ? `&cwd=${encodedCwd}` : ''}`
      console.log(`[LspClient.start] Creating WebSocket to ${url}...`)
      
      const webSocket = new WebSocket(url)

      webSocket.onopen = () => {
        const socket = toSocket(webSocket)
        const reader = new WebSocketMessageReader(socket)
        const writer = new WebSocketMessageWriter(socket)

        const languageClient = this.createLanguageClient(lspId, { reader, writer })
        languageClient.start()
        this.clients.set(lspId, languageClient)
        this.startingClients.delete(lspId)

        reader.onClose(() => {
          try {
            languageClient.stop()
          } catch {
            // Client may not be running yet — ignore
          }
          this.clients.delete(lspId)
        })
      }
    } catch (e) {
      this.startingClients.delete(lspId)
      throw e
    }
  }

  private static createLanguageClient(lspId: string, transports: MessageTransports): MonacoLanguageClient {
    const workspaces = useFileStore.getState().workspaces
    const workspaceFolders = workspaces.map((w, index) => ({
      name: w.name,
      uri: monaco.Uri.file(w.path),
      index
    }))

    console.log(`[LspClient] Initializing ${lspId} server with workspace folders:`, workspaceFolders)

    // Sync IDE workspaces with the VS Code API so the LSP picks them up as multi-root
    const vscodeFolders = workspaces.map((w, index) => ({
      name: w.name,
      uri: vscode.Uri.file(w.path),
      index
    }))
    const currentCount = vscode.workspace.workspaceFolders?.length || 0
    vscode.workspace.updateWorkspaceFolders(0, currentCount, ...vscodeFolders)
    console.log(`[LspClient] vscode.workspace.workspaceFolders updated to:`, vscode.workspace.workspaceFolders)

    return new MonacoLanguageClient({
      name: `${lspId} Language Client`,
      clientOptions: {
        documentSelector: this.getLanguageGroup(lspId),
        errorHandler: {
          error: () => ({ action: ErrorAction.Continue }),
          closed: () => ({ action: CloseAction.DoNotRestart })
        },
        middleware: {
          didOpen: (document, next) => {
            if (document.uri.path.endsWith('.tsx') || document.uri.path.endsWith('.jsx')) {
              const proxy = new Proxy(document, {
                get: (target: any, prop: string) => {
                  if (prop === 'languageId') return document.uri.path.endsWith('.tsx') ? 'typescriptreact' : 'javascriptreact'
                  return target[prop]
                }
              })
              return next(proxy)
            }
            return next(document)
          },
          provideHover: async (document, position, token, next) => {
            console.log(`[LSP Hover] Requesting hover for ${document.uri.toString()} at line ${position.line} char ${position.character}`)
            try {
              const result = await next(document, position, token)
              console.log(`[LSP Hover] Result from server:`, result)
              return result
            } catch (e) {
              console.error(`[LSP Hover] Error:`, e)
              throw e
            }
          }
        }
      },
      messageTransports: transports
    })
  }
}
