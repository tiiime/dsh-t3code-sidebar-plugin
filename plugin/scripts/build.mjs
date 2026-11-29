import fs from 'node:fs'
import path from 'node:path'
import { build } from 'esbuild'

const root = path.resolve(import.meta.dirname, '..')
const raw = path.join(root, '.client.raw.js')
await build({
  entryPoints: [path.join(root, 'src/client/index.jsx')],
  outfile: raw,
  bundle: true,
  platform: 'browser',
  format: 'cjs',
  target: 'es2020',
  jsx: 'automatic',
  sourcemap: false,
  logLevel: 'info',
  external: ['react', 'react-dom', 'react/jsx-runtime', '@deepseek-ai/*'],
})
const code = fs.readFileSync(raw, 'utf8').replace(/\/\/# sourceMappingURL=.*$/m, '')
const wrapped = 'window.__ModuleLoader__.load({id:"dsh-t3code-sidebar-plugin",factory:require=>{'
  + 'var module={exports:{}};var exports=module.exports;'
  + code
  + '\n;return module.exports}});\n'
fs.writeFileSync(path.join(root, 'client.js'), wrapped)
fs.rmSync(raw, { force: true })
console.log('built client.js', wrapped.length)
