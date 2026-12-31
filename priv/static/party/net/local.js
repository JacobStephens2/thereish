// Everybody in one page. Used by the one-phone mode, the preview and the tests.
export function localNet() {
  let host
  const phones = new Map()
  return {
    kind: 'local',
    async host(handlers) { host = handlers; return {code: '', url: ''} },
    send(id, msg) { phones.get(id)?.(structuredClone(msg)) },
    phone(id, onMessage) {
      phones.set(id, onMessage)
      host.online(id, true)
      return {send: msg => host.message(id, structuredClone(msg)), close: () => { phones.delete(id); host.online(id, false) }}
    },
  }
}
