import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import electron from 'vite-plugin-electron'
import electronRenderer from 'vite-plugin-electron-renderer'
import path from 'path'

const themeRedirectPlugin = () => {
  return {
    name: 'theme-redirect',
    configureServer(server: any) {
      server.middlewares.use((req: any, res: any, next: any) => {
        if (req.url?.startsWith('/node_modules/.vite/deps/resources/')) {
          req.url = req.url.replace(
            '/node_modules/.vite/deps/resources/',
            '/node_modules/@codingame/monaco-vscode-theme-defaults-default-extension/resources/'
          )
        }
        next()
      })
    }
  }
}

export default defineConfig({
  plugins: [
    themeRedirectPlugin(),
    react(),
    electron([
      {
        entry: 'electron/main.ts',
        vite: {
          build: {
            outDir: 'dist-electron',
            rollupOptions: {
              external: ['node-pty', 'bufferutil', 'utf-8-validate'],
            },
          },
        },
      },
      {
        entry: 'electron/preload.ts',
        onstart(args) {
          args.reload()
        },
        vite: {
          build: {
            outDir: 'dist-electron',
          },
        },
      },
    ]),
    electronRenderer(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      'vscode': '@codingame/monaco-vscode-extension-api'
    },
  },
  build: {
    rollupOptions: {
      external: ['node-pty'],
    },
  },

  optimizeDeps: {
    exclude: ['bufferutil', 'utf-8-validate', '@codingame/monaco-vscode-theme-defaults-default-extension'],
    include: [
      'monaco-languageclient',
      '@codingame/monaco-vscode-api',
      '@codingame/monaco-vscode-extension-api',
      '@codingame/monaco-vscode-editor-api'
    ]
  },
})
