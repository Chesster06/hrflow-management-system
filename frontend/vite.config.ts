import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { defineConfig, loadEnv, type Connect } from 'vite'
import { pageDefinitions, pageFromPath } from './src/config/PageDefinitions.ts'
import react from '@vitejs/plugin-react'

function missingPages(html: () => Promise<string>): Connect.NextHandleFunction {
  return (request, response, next) => {
    const path = request.url?.split('?')[0] ?? '/'
    if (!['GET', 'HEAD'].includes(request.method ?? '') ||
        !request.headers.accept?.includes('text/html') ||
        /^\/(api|tests)(\/|$)/.test(path) || pageFromPath(path)) return next()
    html().then(content => {
      response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
      response.end(content)
    }).catch(next)
  }
}

export default defineConfig(({ mode }) => ({
  server: {
    strictPort: true,
    proxy: {
      '^/api(?:/|$|\\?)': {
        target: loadEnv(mode, '.', 'API_').API_TARGET || 'http://127.0.0.1:4000',
        xfwd: true,
      },
    },
  },
  plugins: [react(), {
    name: 'hrflow-page-status',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'routes.json', source: JSON.stringify(Object.keys(pageDefinitions)) })
    },
    configureServer(server) {
      server.middlewares.use(missingPages(async () =>
        server.transformIndexHtml('/index.html', await readFile(resolve(server.config.root, 'index.html'), 'utf8'))))
    },
    configurePreviewServer(server) {
      const index = resolve(server.config.root, server.config.build.outDir, 'index.html')
      server.middlewares.use(missingPages(() => readFile(index, 'utf8')))
    },
  }],
}))
