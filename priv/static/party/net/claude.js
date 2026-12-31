// The private preview: TV and phones are the same page, opened on several
// screens. Everybody in the room can hear every message, so this is for trying
// the games among friends and not for sale.
const need = async () => {
  const room = await globalThis.claude.use('room')
  if (!room) throw new Error('This page cannot reach other screens here.')
  return room
}
const LETTERS = 'BCDFGHJKLMNPRSTVWZ'

// The room takes four kilobytes a message and may lose one. A drawing is cut
// into pieces that wait their turn, and whatever is not acknowledged goes again.
// A newer message with the same `key` replaces one still on its way.
const PIECE = 3000
function line(room, out, into, me, heard) {
  const queue = [], open = new Map(), half = new Map(), done = new Set()
  let busy = false
  const next = () => {
    const m = queue.shift()
    busy = !!m
    if (!m) return
    room.emit(...m).catch(() => {})
    setTimeout(next, 30)
  }
  const put = (topic, m) => { queue.push([topic, m]); if (!busy) next() }
  const post = o => o.parts.forEach((part, i) => { if (!o.got.includes(i)) put(out, {...o.head, id: o.id, i, of: o.parts.length, part}) })

  setInterval(() => {
    for (const [key, o] of open) if (Date.now() - o.at > 1500) { if (++o.tries > 8) open.delete(key); else { o.at = Date.now(); post(o) } }
  }, 500)

  room.on(into, m => {
    const d = m.data
    if (!d || !me(d)) return
    if (d.ack) {
      for (const [key, o] of open) if (o.id === d.ack) d.got ? (o.got = d.got) : open.delete(key)
      return
    }
    if (!(d.of >= 1 && d.of <= 200)) return
    const back = {code: d.code, from: d.to, to: d.from, ack: d.id}
    if (done.has(d.id)) return put(out, back)
    const got = half.get(d.id) || new Map()
    half.set(d.id, got.set(d.i, String(d.part)))
    if (got.size < d.of) { if (d.i === d.of - 1) put(out, {...back, got: [...got.keys()]}); return }
    half.delete(d.id); done.add(d.id)
    put(out, back)
    try { heard(d.from, JSON.parse(decodeURIComponent(Array.from({length: d.of}, (_, i) => got.get(i)).join('')))) } catch (e) { console.error(e) }
  })

  return (head, key, msg) => {
    const all = encodeURIComponent(JSON.stringify(msg))
    const o = {head, id: Math.random().toString(36).slice(2, 10), parts: all.match(new RegExp(`[^]{1,${PIECE}}`, 'g')), got: [], at: Date.now(), tries: 0}
    open.set(key, o); post(o)
  }
}

export function claudeNet() {
  let code, post
  const beat = new Map(), sent = new Map()
  return {
    kind: 'claude',
    async host(handlers, saved) {
      const room = await need()
      code = saved?.code || Array.from({length: 4}, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('')
      const alive = id => { if (!beat.has(id)) handlers.online(id, true); beat.set(id, Date.now()) }
      post = line(room, 'down', 'up', d => {
        if (d.code !== code || typeof d.from !== 'string') return false
        alive(d.from)
        return !d.beat
      }, (id, msg) => {
        if (msg.t === 'bye') { beat.delete(id); return handlers.online(id, false) }
        handlers.message(id, msg)
      })
      setInterval(() => {
        room.emit('tv', {code}).catch(() => {})
        for (const [id, at] of beat) if (Date.now() - at > 12000) { beat.delete(id); handlers.online(id, false) }
      }, 3000)
      return {code, url: ''}
    },
    send(id, msg) {
      const no = (sent.get(id) || 0) + 1
      sent.set(id, no)
      post({code, from: 'tv', to: id}, id + msg.t, {no, msg})
    },
  }
}

export async function claudePhone(code, id, handlers) {
  code = code.toUpperCase()
  const room = await need()
  let seen = 0, on = true, last = 0
  await new Promise((ok, fail) => {
    room.on('tv', m => {
      if (m.data?.code !== code) return
      seen = Date.now()
      if (!on) { on = true; handlers.tv(true) }
      ok()
    })
    setTimeout(() => fail({reason: 'no_table'}), 9000)
  })
  // A TV that was reopened counts from one again, so a big step back is new.
  const post = line(room, 'up', 'down', d => d.code === code && d.to === id, (_, m) => {
    if (m.no < last && last - m.no < 20) return
    last = m.no; handlers.message(m.msg)
  })
  const send = msg => post({code, from: id, to: 'tv'}, msg.t + (msg.name || ''), msg)
  setInterval(() => {
    room.emit('up', {code, from: id, beat: 1}).catch(() => {})
    if (on && Date.now() - seen > 14000) { on = false; handlers.tv(false) }
  }, 3000)
  return {send, close: () => send({t: 'bye'})}
}
