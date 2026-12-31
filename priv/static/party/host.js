// The table as it runs on a TV: the clock, the saved copy, and what each phone
// is sent. The TV screen and the one-phone mode both sit on top of this.
import {makeTable, newTable} from './table.js'
import {Nope} from './kit.js'
import {games} from './games/index.js'

const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* a full or closed store only costs the saved copy */ } },
}

export function runHost({net, key, passing = false, onChange}) {
  const saved = store.get(key)
  const t = saved?.t?.v === 1 && Date.now() - saved.at < 12 * 3600e3 ? saved.t : newTable({seed: (Math.random() * 2 ** 31) | 0, passing})
  t.passing = passing
  // Cards already seen outlast the evening, so next week's are new.
  t.seen = {...store.get('party:seen'), ...t.seen}
  // A game that changed or left the pack since then cannot be resumed.
  if (t.game && !games.some(g => g.id === t.game && (!t.s || g.steps[t.s.step]))) { t.phase = 'lobby'; t.game = null; t.s = null; t.due = null }
  const table = makeTable(games, t)
  if (saved) table.resume(Date.now(), saved.at)

  let link = saved?.link, closed = false
  const sent = new Map()
  const now = () => Date.now()
  const chief = () => (t.players.find(p => p.online) || t.players[0])?.id

  function phoneState(id) {
    const me = [...t.players, ...t.bench].find(p => p.id === id)
    const base = {t: 'view', phase: t.phase, me: me && {name: me.name, color: me.color}, chief: id === chief(), chiefName: t.players.find(p => p.id === chief())?.name, paused: t.left !== null, family: t.options.family, pace: t.options.pace}
    if (!me) return {...base, phase: 'join'}
    if (t.phase === 'play') {
      if (!t.playing.includes(id)) return {...base, phase: 'bench'}
      return {...base, game: t.game, view: table.phone(id, now()), left: t.due ? t.due - now() : null}
    }
    return {...base, people: t.players.length, games: games.map(g => ({id: g.id, name: g.name, tagline: g.tagline, min: g.min, max: g.max})), // A phone's id is all it takes to be that phone, so people go by colour.
      roster: id === chief() ? t.players.map(p => ({id: p.color, name: p.name})) : undefined, won: t.last?.winners.includes(id), last: t.phase === 'over' ? t.last.game : null}
  }

  function changed() {
    if (closed) return
    store.set(key, {t, at: now(), link})
    store.set('party:seen', t.seen)
    for (const p of [...t.players, ...t.bench]) if (p.online) tell(p.id)
    onChange?.(table)
  }
  // Only what differs from last time goes out: a pointer moving twelve times a
  // second must not redraw seven other phones.
  function tell(id, force) {
    const v = phoneState(id), {left, ...rest} = v, text = JSON.stringify(rest)
    if (!force && sent.get(id) === text) return
    sent.set(id, text)
    net.send(id, v)
  }

  const guard = (id, fn) => {
    try { fn(); changed() } catch (e) {
      if (!(e instanceof Nope)) console.error(e)
      net.send(id, {t: 'nope', text: e instanceof Nope ? e.message : 'That did not work. Try once more.'})
    }
  }

  const commands = {
    start: m => table.start(m.game, now()),
    skip: () => table.skip(now()),
    pause: () => table.pause(now()),
    lobby: () => table.lobby(),
    remove: m => table.remove(t.players.find(p => p.color === m.id)?.id, now()),
    set: m => table.set(m.option, m.value),
  }

  const handlers = {
    message(id, m) {
      if (m?.t === 'join') return guard(id, () => { table.join({id, name: m.name}, now()); sent.delete(id) })
      if (m?.t === 'hello') return tell(id, true)
      if (m?.t === 'act' && t.phase === 'play') {
        // A tap that left the phone before the step changed is not an answer
        // to the new question.
        if (m.view !== table.phone(id, now()).id) return tell(id, true)
        return guard(id, () => table.act(id, {name: String(m.name), value: m.value}, now()))
      }
      if (m?.t === 'host' && id === chief() && Object.hasOwn(commands, m.cmd)) return guard(id, () => commands[m.cmd](m))
    },
    online(id, on) {
      table.presence(id, on, now())
      sent.delete(id)
      changed()
    },
  }

  const clock = setInterval(() => { if (table.tick(now())) changed() }, 200)

  return {
    table, handlers, changed, phoneState,
    saved: link, link(v) { link = v; changed() },
    // The same table opened in another window: that one has the saved copy now.
    close() { closed = true; clearInterval(clock) },
    do(cmd, m = {}) { try { commands[cmd](m); changed() } catch (e) { if (e instanceof Nope) return e.message; throw e } },
  }
}
