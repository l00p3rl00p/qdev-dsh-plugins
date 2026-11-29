import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Every test file gets its own empty git configuration. See test/git-isolation.setup.ts.
  test: { setupFiles: ['./test/git-isolation.setup.ts'] },
})
