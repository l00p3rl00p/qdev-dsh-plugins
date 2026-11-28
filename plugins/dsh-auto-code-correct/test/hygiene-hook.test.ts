import { afterEach, describe, expect, it } from 'vitest'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { DEFAULT_HYGIENE, gitLocations, readEffectiveHygiene, syncGitHygiene } from '../src/hygiene-hook.js'

// The built CLI that ships with the plugin (committed under lib/).
const shippedCli = fileURLToPath(new URL('../lib/cli.js', import.meta.url))
const roots: string[] = []

function git(cwd: string, args: string[], env = process.env) {
  return spawnSync('git', args, { cwd, env, encoding: 'utf8' })
}
/** A temporary repository, refused unless its hooks live inside it. */
function repository(): string {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'acc-git-hygiene-')))
  roots.push(root)
  const result = git(root, ['init', '-q'])
  if (result.status !== 0) throw new Error(result.stderr || 'git init failed')
  // Fail before writing anything if git configuration isolation is ever lost.
  const hookDir = gitLocations(root)!.hookDir
  if (!hookDir.startsWith(root + sep)) throw new Error(`Refusing to touch hooks outside the test: ${hookDir}`)
  return root
}
function existingHook(root: string, body: string): string {
  const hookDir = gitLocations(root)!.hookDir
  mkdirSync(hookDir, { recursive: true })
  const hook = join(hookDir, 'pre-commit')
  writeFileSync(hook, `#!/bin/sh\n${body}\n`, { mode: 0o755 })
  return hook
}
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true })
})

describe('default-on Git hygiene projection and native pre-commit integration', () => {
  it('uses Gitleaks, ShellCheck and staged Git diff checks by default', () => {
    expect(DEFAULT_HYGIENE).toEqual(['git-diff', 'gitleaks', 'shellcheck'])
    expect(readEffectiveHygiene(repository())).toEqual({
      enabled: true,
      checks: ['git-diff', 'gitleaks', 'shellcheck'],
    })
  })
  it('installs a managed executable hook and a private generated policy', () => {
    const root = repository()
    syncGitHygiene(root, { enabled: true, checks: [...DEFAULT_HYGIENE] })
    const { gitDir, hookDir } = gitLocations(root)!
    const policy = join(gitDir, 'acc-hygiene-effective.json')
    const hook = join(hookDir, 'pre-commit')
    expect(existsSync(policy)).toBe(true)
    expect(readFileSync(policy, 'utf8')).toContain('"gitleaks"')
    expect(readFileSync(hook, 'utf8')).toContain('acc-tools hygiene')
    const original = readFileSync(hook, 'utf8')
    syncGitHygiene(root, { enabled: true, checks: [...DEFAULT_HYGIENE] })
    expect(readFileSync(hook, 'utf8')).toBe(original)
  })
  it('retains existing hooks and allows a persisted off switch', () => {
    const root = repository()
    const hook = existingHook(root, 'echo previous-hook')
    syncGitHygiene(root, { enabled: true, checks: [...DEFAULT_HYGIENE] })
    const content = readFileSync(hook, 'utf8')
    expect(content).toContain('echo previous-hook')
    expect(content.indexOf('acc-tools hygiene')).toBeLessThan(content.indexOf('echo previous-hook'))
    syncGitHygiene(root, { enabled: false, checks: [...DEFAULT_HYGIENE] })
    expect(readEffectiveHygiene(root).enabled).toBe(false)
    expect(readFileSync(hook, 'utf8')).toBe(content)
  })
  it('blocks a bad commit with the shipped CLI, then runs the older hook on a clean one', () => {
    const root = repository()
    existingHook(root, 'echo original > original-ran')
    // git-diff only, so the test needs no tool beyond git and node.
    syncGitHygiene(root, { enabled: true, checks: ['git-diff'] })
    // Put the shipped CLI on PATH as acc-tools, the name the hook looks for.
    const bin = join(root, '.git', 'test-bin')
    mkdirSync(bin)
    writeFileSync(join(bin, 'acc-tools'), `#!/bin/sh\nexec '${process.execPath}' '${shippedCli}' "$@"\n`, {
      mode: 0o755,
    })
    const env = { ...process.env, PATH: bin + delimiter + (process.env.PATH ?? '') }
    const commit = () =>
      git(
        root,
        ['-c', 'user.name=ACC Test', '-c', 'user.email=acc@example.invalid', 'commit', '-m', 'test'],
        env,
      )

    writeFileSync(join(root, 'example.txt'), 'trailing space \n')
    expect(git(root, ['add', 'example.txt']).status).toBe(0)
    const blocked = commit()
    expect(blocked.status).not.toBe(0)
    expect(blocked.stdout + blocked.stderr).toContain('trailing whitespace')
    expect(existsSync(join(root, 'original-ran'))).toBe(false)

    writeFileSync(join(root, 'example.txt'), 'clean\n')
    expect(git(root, ['add', 'example.txt']).status).toBe(0)
    const accepted = commit()
    expect(accepted.status, accepted.stderr).toBe(0)
    expect(accepted.stdout + accepted.stderr).toContain('PASS git-diff')
    expect(existsSync(join(root, 'original-ran'))).toBe(true)
  }, 30000)
  it('uses a repository-configured hooksPath', () => {
    const root = repository()
    expect(git(root, ['config', 'core.hooksPath', '.custom-hooks']).status).toBe(0)
    syncGitHygiene(root, { enabled: true, checks: [...DEFAULT_HYGIENE] })
    expect(existsSync(join(root, '.custom-hooks', 'pre-commit'))).toBe(true)
  })
})
