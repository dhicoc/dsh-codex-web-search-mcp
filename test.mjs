import { spawnSync } from 'node:child_process'
import { readFileSync, existsSync } from 'node:fs'
import assert from 'node:assert/strict'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))

// 1. package.json must declare a dsh.bundle manifest — a client-only plugin is
//    not installable via `dsh plugin add`.
assert.ok(pkg.dsh?.bundle, 'package.json must declare dsh.bundle')
assert.equal(typeof pkg.dsh.bundle.patch, 'string', 'dsh.bundle.patch must be a string')

// 2. The referenced patch file exists and is non-empty.
const patch = pkg.dsh.bundle.patch
assert.ok(existsSync(new URL(patch, import.meta.url)), `bundle patch file missing: ${patch}`)
const patchText = readFileSync(new URL(patch, import.meta.url), 'utf8')
assert.ok(patchText.trim(), 'bundle patch must not be empty')

// 3. The patch inserts the expected dsh MCP client wiring.
assert.match(patchText, /-?\s*id:\s*mcp-codex-web-search/, 'patch must insert id mcp-codex-web-search')
assert.match(patchText, /name:\s*'?@deepseek-ai\/dsh-mcp-client'?/, 'patch must load @deepseek-ai/dsh-mcp-client')
assert.match(patchText, /serverName:\s*codex-web-search/, 'patch must set serverName codex-web-search')

// 4. Check the actual native server and its stdio tool list.
assert.match(patchText, /command: !!js .*resolveCommand\(\)/)
const { resolveCommand } = await import('./index.js')
const messages = [
  { id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'smoke', version: '1' } } },
  { method: 'notifications/initialized', params: {} },
  { id: 2, method: 'tools/list', params: {} },
]
const run = spawnSync(resolveCommand(), [], {
  input: messages.map(m => JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n').join(''),
  encoding: 'utf8', timeout: 10000, windowsHide: true,
})
assert.equal(run.status, 0, run.error?.message || run.stderr)
const list = run.stdout.trim().split('\n').map(line => JSON.parse(line)).find(m => m.id === 2)
assert.deepEqual(list.result.tools.map(t => t.name).sort(), ['codex_web_research', 'codex_web_search', 'web_fetch'])
console.log('ok: DSH bundle and native MCP tool list')
