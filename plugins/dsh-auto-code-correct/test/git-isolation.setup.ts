/** Cut tests off from the developer's real git setup.
 * Temporary repositories otherwise inherit a global core.hooksPath, so installing a
 * hook "in a temp repo" rewrites the developer's real global pre-commit hook.
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll } from 'vitest'

const sandbox = mkdtempSync(join(tmpdir(), 'acc-git-config-'))
const globalConfig = join(sandbox, 'gitconfig')
writeFileSync(globalConfig, '')

// Inherited GIT_* values (GIT_DIR, GIT_CONFIG_COUNT, ...) could point back at real repositories.
for (const key of Object.keys(process.env)) {
  if (key.startsWith('GIT_')) delete process.env[key]
}
// Child processes started without an explicit env inherit these.
process.env.GIT_CONFIG_GLOBAL = globalConfig
process.env.GIT_CONFIG_NOSYSTEM = '1'

afterAll(() => rmSync(sandbox, { recursive: true, force: true }))
