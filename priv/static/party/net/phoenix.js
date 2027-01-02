// Phones and TV meeting on thereish.app. The server passes messages between a
// TV and the phones at its table and knows nothing about the games.
import {Socket} from '../vendor/phoenix.js'

const socketUrl = () => (globalThis.PARTY_SERVER || location.origin).replace(/^http/, 'ws') + '/party/socket'

// A line can go quiet without closing, so the browser's own word counts too, and
// the check that finds a silent one runs every ten seconds rather than thirty.
function open(trouble) {
  const socket = new Socket(socketUrl(), {heartbeatIntervalMs: 10000})
  let done = false
  socket.onError(() => trouble?.(true))
  socket.onClose(() => { if (!done) trouble?.(true) })
  const {disconnect} = socket
  socket.disconnect = (...a) => { done = true; return disconnect.apply(socket, a) }
  addEventListener('offline', () => trouble?.(true))
  addEventListener('online', () => { if (!socket.isConnected()) socket.connect(); else trouble?.(false) })
  socket.connect()
  return socket
}

// A refused join is over. Left connected, the library would go on asking for the
// same table behind the screen that says there is none.
const join = (socket, channel) => new Promise((ok, no) =>
  channel.join().receive('ok', ok).receive('error', no).receive('timeout', () => no({reason: 'slow'})))
  .catch(e => { socket.disconnect(); throw e })

export function phoenixNet() {
  let channel
  return {
    kind: 'phoenix',
    // `saved` is {code, key} from last time, so a refreshed TV keeps its table.
    async host(handlers, saved) {
      const socket = open(handlers.trouble)
      channel = socket.channel('party:host', saved ? {code: saved.code, key: saved.key} : {})
      channel.on('up', m => handlers.message(m.from, m.msg))
      channel.on('seat', m => handlers.online(m.id, m.online))
      let got = await join(socket, channel)
      // A rejoin after a dropped connection must ask for the same table.
      channel.joinPush.payload = () => ({code: got.code, key: got.key})
      channel.joinPush.receive('ok', now => {
        if (now.code !== got.code) handlers.moved?.(now)
        got = now
        handlers.trouble?.(false)
      })
      channel.onClose(() => handlers.replaced?.())
      return got
    },
    send(id, msg) { channel.push('down', {to: id, msg}) },
  }
}

export async function phoenixPhone(code, id, handlers) {
  const socket = open(handlers.trouble)
  const channel = socket.channel('party:' + code.toLowerCase(), {id})
  channel.on('down', m => handlers.message(m.msg))
  channel.on('tv', m => handlers.tv(m.online))
  await join(socket, channel)
  handlers.trouble(false)
  channel.joinPush.receive('ok', () => handlers.trouble(false))
  // Phones sleep. Coming back is the moment to find out the line is dead.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !socket.isConnected()) socket.connect()
  })
  return {send: msg => channel.push('up', {msg}).receive('error', () => handlers.refused?.()), close: () => socket.disconnect()}
}
