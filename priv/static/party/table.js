// The table: who is here, which game is on, whose turn it is and how long is
// left. It owns the clock and the seats. A game owns only its own rules.
//
// Everything lives in one plain object that survives JSON, so the TV can be
// refreshed or crash in the middle of a round and come back to the same second.
// Nothing here touches the page, the network or the real clock: callers pass
// `now` in, which is what lets a whole evening run in a test in milliseconds.
//
// GAME CONTRACT (see games/README.md for the long version)
//   {id, name, tagline, min, max, minutes, how: [3 lines], decks: {name: [...]},
//    setup(g) -> s,                       s.step names the first step
//    steps: {name: {
//      secs: number | (s,g) => number,    a step with no `wait` is a reveal beat
//      wait?: (s,g) => [player ids still to act],
//      act?: (s,g,pid,{name,value}) => void,   throw new Nope('why') to refuse
//      next: (s,g) => 'step' | 'end',     everyone is in, or time is up
//      phone: (s,g,pid) => view, tv: (s,g) => view }},
//    results: (s,g) => {points: {pid: n}, title?, lines?: []}}
import {Nope, roll, shuffled, line, plain} from './kit.js'

export const COLORS = ['#ff5a4e', '#2f7bff', '#ffc21a', '#19b37a', '#a258ff', '#ff7ac0', '#12b5cb', '#ff8a1f']
export const MAX_SEATS = 8
const AWAY_MS = 20000

export const newTable = ({seed = 1, code = '', passing = false} = {}) => ({
  v: 1, code, seed, passing, phase: 'lobby', players: [], bench: [], game: null, s: null, stepNo: 0,
  due: null, left: null, seen: {}, wins: {}, options: {family: true, pace: 1}, last: null,
})

export function makeTable(games, t) {
  const byId = Object.fromEntries(games.map(g => [g.id, g]))
  const game = () => byId[t.game]
  const step = () => game().steps[t.s.step]
  const seat = id => t.players.find(p => p.id === id)
  const rand = () => roll(t)

  // What a game is allowed to see and use.
  const g = {
    get players() { return t.playing.map(id => seat(id) || t.gone[id]).filter(Boolean) },
    get ids() { return t.playing },
    get passing() { return t.passing },
    get family() { return t.options.family },
    name: id => (seat(id) || t.gone[id])?.name ?? '',
    color: id => (seat(id) || t.gone[id])?.color ?? '#888',
    rand,
    shuffle: a => shuffled(a, rand),
    pick: a => a[Math.floor(rand() * a.length)],
    // Deals cards this table has not seen, and starts the deck again only when
    // it runs dry. Cards marked {adult: true} stay out of a family game.
    deal(deck, n = 1) {
      const all = game().decks[deck]
      const key = t.game + '/' + deck
      const ok = all.map((c, i) => i).filter(i => !(t.options.family && all[i]?.adult))
      let seen = new Set(t.seen[key] || [])
      let fresh = ok.filter(i => !seen.has(i))
      const out = []
      while (out.length < n && ok.length) {
        if (!fresh.length) { seen = new Set(out); fresh = ok.filter(i => !seen.has(i)); if (!fresh.length) fresh = ok }
        const i = fresh.splice(Math.floor(rand() * fresh.length), 1)[0]
        seen.add(i); out.push(i)
      }
      t.seen[key] = [...seen]
      return out.map(i => structuredClone(all[i]))
    },
  }

  const waiting = now => {
    if (t.phase !== 'play') return []
    const w = step().wait
    if (!w) return []
    return w(t.s, g).filter(id => seat(id) && (t.passing || seat(id).online || now - seat(id).seenAt < AWAY_MS))
  }

  const enter = (name, now) => {
    if (name === 'end') return finish()
    if (!game().steps[name]) throw new Error(`${t.game} has no step "${name}"`)
    t.s.step = name
    t.stepNo++
    const st = step()
    const secs = typeof st.secs === 'function' ? st.secs(t.s, g) : st.secs
    // Typing and thinking get longer on a relaxed table; reveal beats do not.
    const ms = secs ? secs * 1000 * (st.wait ? t.options.pace : 1) : null
    // Passing one phone round cannot race a clock.
    t.due = ms && !(t.passing && st.wait) ? now + ms : null
    t.span = ms
    t.left = null
  }

  const settle = now => {
    // A step whose players are all in moves on by itself. The bound is there so
    // that a game with a loop in its steps fails loudly instead of hanging a TV.
    for (let i = 0; i < 50; i++) {
      if (t.phase !== 'play' || t.left !== null || !step().wait || waiting(now).length) return
      enter(step().next(t.s, g), now)
    }
    throw new Error(`${t.game} never stopped at a step`)
  }

  const finish = () => {
    const r = game().results(t.s, g)
    const best = Math.max(...t.playing.map(id => r.points?.[id] ?? 0))
    const winners = r.winners ?? t.playing.filter(id => (r.points?.[id] ?? 0) === best)
    for (const id of winners) t.wins[id] = (t.wins[id] || 0) + 1
    t.last = {game: t.game, ...r, winners, names: Object.fromEntries(g.players.map(p => [p.id, {name: p.name, color: p.color}]))}
    t.phase = 'over'
    t.due = null
    t.s = null
    t.players.push(...t.bench.splice(0).slice(0, MAX_SEATS - t.players.length))
  }

  const api = {
    get state() { return t },
    get game() { return t.game ? game() : null },
    games,
    waiting,

    join({id, name}, now) {
      const old = seat(id) || t.bench.find(p => p.id === id)
      name = line(name, 12)
      if (old) { old.online = true; old.seenAt = now; if (name && t.phase !== 'play') old.name = name; return old }
      if (!name) throw new Nope('Type a name first.')
      const twin = [...t.players, ...t.bench].find(p => plain(p.name) === plain(name))
      // A second phone typing a name that has walked off is that person back
      // again on another phone, unless their first phone is still here.
      if (twin && !twin.online) { swap(twin.id, id); twin.online = true; twin.seenAt = now; return twin }
      if (twin) throw new Nope('Someone here is already called that.')
      if (t.players.length + t.bench.length >= MAX_SEATS) throw new Nope('This table is full. Eight is the most.')
      const used = new Set([...t.players, ...t.bench].map(p => p.color))
      const p = {id, name, color: COLORS.find(c => !used.has(c)) || COLORS[0], online: true, seenAt: now}
      ;(t.phase === 'play' ? t.bench : t.players).push(p)
      return p
    },

    presence(id, online, now) {
      const p = seat(id) || t.bench.find(x => x.id === id)
      if (p) { p.online = online; p.seenAt = now }
    },

    remove(id, now) {
      const p = seat(id)
      t.bench = t.bench.filter(x => x.id !== id)
      if (!p) return
      // Their answers stay in the round; the game just stops waiting for them.
      if (t.phase === 'play') t.gone[id] = {...p, online: false}
      t.players = t.players.filter(x => x.id !== id)
      settle(now)
    },

    start(id, now) {
      const next = byId[id]
      if (!next) throw new Nope('That game is not here.')
      if (t.players.length < next.min) throw new Nope(`${next.name} needs ${next.min} players.`)
      t.game = id
      t.phase = 'play'
      t.playing = shuffled(t.players.map(p => p.id), rand)
      t.gone = {}
      t.s = next.setup(g)
      enter(t.s.step, now)
      settle(now)
    },

    act(id, action, now) {
      if (t.phase !== 'play') return
      if (!t.playing.includes(id)) throw new Nope('You are in from the next game.')
      const st = step()
      if (!st.act) return
      st.act(t.s, g, id, action)
      settle(now)
    },

    // Time passing. Returns true if anything moved.
    tick(now) {
      if (t.phase !== 'play' || t.left !== null) return false
      const before = t.stepNo
      if (t.due !== null && now >= t.due) enter(step().next(t.s, g), now)
      settle(now)
      return before !== t.stepNo || t.phase !== 'play'
    },

    // The person running the table can always move it on.
    skip(now) {
      if (t.phase !== 'play') return
      t.left = null
      enter(step().next(t.s, g), now)
      settle(now)
    },

    pause(now) {
      if (t.phase !== 'play') return
      if (t.left === null) { t.left = t.due === null ? -1 : Math.max(0, t.due - now); t.due = null }
      else { t.due = t.left < 0 ? null : now + t.left; t.left = null; settle(now) }
    },

    lobby() {
      if (t.phase === 'play') t.players.push(...t.bench.splice(0).slice(0, MAX_SEATS - t.players.length))
      t.phase = 'lobby'; t.game = null; t.s = null; t.due = null; t.left = null
    },

    // The TV was off for a while: give back the time that was left.
    resume(now, savedAt) {
      if (t.due !== null) t.due += Math.max(0, now - savedAt)
      for (const p of t.players) { p.online = false; p.seenAt = now }
    },

    set(option, value) {
      if (option === 'family') t.options.family = !!value
      if (option === 'pace') t.options.pace = value === 1.6 ? 1.6 : 1
    },

    tv: () => step().tv(t.s, g),

    phone(id, now) {
      const v = step().phone(t.s, g, id) || {}
      return {...v, id: `${t.game}:${v.id ?? t.stepNo}:${id}`, turn: waiting(now).includes(id)}
    },
  }

  // Moves a seat to another phone, everywhere the old phone's id is written.
  function swap(from, to) {
    const text = JSON.stringify(t).replaceAll(JSON.stringify(from), JSON.stringify(to))
    const fresh = JSON.parse(text)
    for (const k of Object.keys(t)) delete t[k]
    Object.assign(t, fresh)
  }

  return api
}
