import { chmodSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'

// Resolve relative to the package that owns the platform dependencies (pnpm).
export function resolveCommand() {
  const require = createRequire(import.meta.url)
  const fromServer = createRequire(require.resolve('codex-web-search-mcp/package.json'))
  const platform = process.platform === 'darwin' ? 'darwin-universal' : process.platform + '-' + process.arch
  const binary = process.platform === 'win32' ? 'codex-web-search-mcp.exe' : 'codex-web-search-mcp'
  const command = fromServer.resolve('@dhicoc/codex-web-search-mcp-' + platform + '/bin/' + binary)
  if (process.platform !== 'win32') {
    // The 2.3.1 Unix tarballs ship the binary with mode 0644.
    const mode = statSync(command).mode
    if (!(mode & 0o100)) chmodSync(command, (mode & 0o777) | 0o100)
  }
  return command
}
