// Picks how the phones reach the TV. A page that can reach a party server uses
// it; a page shown inside Claude uses the room it shares with its viewers.
export const inClaude = () => typeof globalThis.claude?.use === 'function'

export const tvNet = async () => inClaude() ? (await import('./claude.js')).claudeNet() : (await import('./phoenix.js')).phoenixNet()
export const phonePort = async (code, id, handlers) =>
  inClaude() ? (await import('./claude.js')).claudePhone(code, id, handlers) : (await import('./phoenix.js')).phoenixPhone(code, id, handlers)
