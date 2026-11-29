/**
 * Adopt this local sidebar bundle into the desktop profile without pnpm.
 *
 * The desktop profile's node_modules was created by pnpm 10, while DSH's
 * Plugin Manager currently runs pnpm 11 and refuses that store
 * (ERR_PNPM_UNEXPECTED_STORE). A local, dependency-free bundle does not need
 * package installation: a node_modules symlink plus the bundle selection is
 * enough. The script backs up package.json, adds both, and reports the restart.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const packageName = JSON.parse(fs.readFileSync(path.join(repo, 'package.json'), 'utf8')).name
const legacyNames = ['dsh-t3-sidebar']
const profile = process.env.DSH_PROFILE_DIR || path.join(os.homedir(), '.dsh', 'profiles', 'desktop')
const pkgPath = path.join(profile, 'package.json')
if (!fs.existsSync(pkgPath)) {
  console.error('profile not found:', profile)
  process.exit(1)
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-')
const backup = pkgPath + '.bak.' + stamp
fs.copyFileSync(pkgPath, backup)

let pkg
try {
  pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
} catch (error) {
  console.error('cannot read profile package.json:', error.message)
  process.exit(1)
}

try {
  const previous = JSON.stringify(pkg, null, 2) + '\n'
  pkg.dependencies = pkg.dependencies || {}
  pkg.dependencies[packageName] = 'link:' + repo
  for (const name of legacyNames) delete pkg.dependencies[name]
  pkg.dsh = pkg.dsh || {}
  pkg.dsh.profile = pkg.dsh.profile || {}
  pkg.dsh.profile.bundles = (pkg.dsh.profile.bundles || []).filter(name => !legacyNames.includes(name))
  if (!pkg.dsh.profile.bundles.includes(packageName)) pkg.dsh.profile.bundles.push(packageName)
  const next = JSON.stringify(pkg, null, 2) + '\n'
  if (next !== previous) fs.writeFileSync(pkgPath, next)

  const nodeModules = path.join(profile, 'node_modules')
  fs.mkdirSync(nodeModules, { recursive: true })
  for (const name of legacyNames) {
    try { fs.rmSync(path.join(nodeModules, name), { recursive: false, force: true }) } catch {}
  }
  const linkPath = path.join(nodeModules, packageName)
  let existing = null
  try { existing = fs.lstatSync(linkPath) } catch {}
  if (existing !== null) {
    if (!existing.isSymbolicLink()) {
      throw new Error(linkPath + ' already exists and is not a symlink; remove it first')
    }
    fs.unlinkSync(linkPath)
  }
  fs.symlinkSync(repo, linkPath, 'dir')
  console.log('linked:', linkPath, '->', repo)
  console.log('selected bundle:', packageName)
  console.log('backup:', backup)
  console.log('\nRestart DeepSeek Harness to load the sidebar.')
} catch (error) {
  try { fs.copyFileSync(backup, pkgPath) } catch {}
  console.error('install failed:', error.message)
  console.error('restored package.json; backup:', backup)
  process.exit(1)
}
