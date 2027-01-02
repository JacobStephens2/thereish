// Put a Pin in It: an island on a souvenir tea towel, with a sign at each edge.
// A card is about somebody at the table. They pin the truth, the others guess,
// and a pin is a sentence: "Ana slides under the table and makes a speech".
// After every card the worst guess has to be defended out loud, by everybody who
// made it, and is forgiven or banished. At the end there is a vote for the best
// excuse of the night.
//
// A place on the map is {x, y, on}: x and y from 0 to 100, y growing downwards,
// and `on` the one or two signs it means, or none in the bog.
import {html, raw, Nope} from '../kit.js'
import {face} from '../faces.js'
import {lean} from '../controls.js'
import {disasters, roles, endings, openers, leads, nearly, rested, regulars, solved} from '../content/pin.js'

// One rule: a sign guessed right is worth more than any excuse for a wrong one.
export const COAST = 45, BOG = 15, SIGN = 100, MERCY = 50
const MID = 50, SUNK = 'falls in the bog'
const tenth = n => Math.round(n * 10) / 10
export const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

// Where a pin ends up. One in the sea is washed up on the beach. What it means
// is settled by where the finger was, which is what the phone read out.
export function land(v) {
  if (!Number.isFinite(v?.x) || !Number.isFinite(v?.y)) throw new Nope('Put the pin on the island first.')
  const x = v.x * 100 - MID, y = v.y * 100 - MID, far = Math.hypot(x, y), k = far > COAST ? COAST / far : 1
  return {x: tenth(MID + x * k), y: tenth(MID + y * k), on: far < BOG ? [] : lean(x, y)}
}

// How many signs a guess got right. The bog has no signs, so it scores nothing.
export const right = (guess, truth) => truth.on.filter(k => guess.on.includes(k)).length
const same = (a, b) => a.on.join() === b.on.join()
// A sign right is worth one, and a wrong one next to it takes back half: two
// signs are a bet, not a free second go.
export const worth = (guess, truth) => { const n = right(guess, truth); return n && n < guess.on.length ? n - .5 : n }

// A subject earns as much as the best guess about them, so it pays to be found.
export function score(pins, who, sign = SIGN) {
  const out = {}
  for (const id of Object.keys(pins)) if (id !== who && worth(pins[id], pins[who])) out[id] = sign * worth(pins[id], pins[who])
  return Object.keys(out).length ? {...out, [who]: Math.max(...Object.values(out))} : {}
}

// Who has to explain: the worst guess, and everybody who made it. Of guesses as
// bad as each other it is the one whose people have been tried least. Somebody
// who was on trial a card ago, or twice already, is let off when there is
// another mistake to hear about, and then `spared` says who got away with it and
// `why`. Nobody is ever tried for getting it exactly right, so now and then
// nobody is tried at all.
const ENOUGH = 2
export function accuse({pins, who, tried = [], last = []}) {
  const truth = pins[who], none = {dock: [], spared: [], why: null}
  if (!truth) return none
  const ids = Object.keys(pins).filter(id => id !== who && (!truth.on.length || !same(pins[id], truth)))
  if (!ids.length) return none
  const times = id => tried.filter(t => t === id).length, least = ids => Math.min(...ids.map(times))
  const all = []
  for (const id of ids) { const g = all.find(g => same(pins[g[0]], pins[id])); g ? g.push(id) : all.push([id]) }
  const good = g => worth(pins[g[0]], truth), far = g => apart(pins[g[0]], truth)
  all.sort((a, b) => good(a) - good(b) || least(a) - least(b) || pins[a[0]].on.length - pins[b[0]].on.length || far(b) - far(a))
  const fresh = g => g.every(id => last.includes(id)), often = g => least(g) >= ENOUGH
  const dock = all.find(g => !fresh(g) && !often(g)) ?? all[0], off = all.filter(g => good(g) < good(dock))
  return {dock, spared: off.flat(), why: !off.length ? null : off.every(fresh) ? 'rested' : off.every(often) ? 'regulars' : 'both'}
}

// Five cards, or six where that comes out even: two small disasters, something
// stranger, and then the island itself. Who each is about is settled as it is
// dealt.
export function plan(n, passing) {
  const long = passing ? 4 : n === 4 || n === 5 ? 5 : 6
  return Array.from({length: long}, (_, i) => ({who: null, deck: i < 2 ? 'disasters' : i === long - 1 || i > 3 ? 'endings' : 'roles'}))
}

// Who the next card is about: whoever has had fewest, and never the same person
// twice running. The last card counts double, for the guessers and for whoever
// it is about, so it never goes to somebody in front, who has theirs before it.
export function subject({order, here, had, points, last, left}) {
  const pts = id => points[id] || 0, top = Math.max(...here.map(pts)), or = (a, b) => a.length ? a : b
  let pool = or(here.filter(id => id !== last), here)
  if (left === 1) pool = or(pool.filter(id => pts(id) < top), pool)
  const times = id => had.filter(h => h === id).length, sign = left === 1 ? 1 : left === 2 ? -1 : 0
  return pool.sort((a, b) => times(a) - times(b) || sign * (pts(a) - pts(b)) || order.indexOf(a) - order.indexOf(b))[0]
}

// "slides under the table", said to the person: "slide under the table".
const YOU = {is: 'are', has: 'have', does: 'do', goes: 'go', lies: 'lie', ties: 'tie', dies: 'die'}
const verb = v => YOU[v] ?? (/ies$/.test(v) ? v.slice(0, -3) + 'y' : /(ss|sh|ch|x|zz)es$/.test(v) ? v.slice(0, -2) : v.replace(/s$/, ''))
export const you = t => t.replace(/^\w+/, verb)
// "{x} is a spy" on that person's own phone: "You are a spy".
export const toYou = what => what.replace(/^\{x\}'s/, 'Your').replace(/^\{x\} (\w+)/, (_, v) => 'You ' + verb(v)).replaceAll("{x}'s", 'your').replaceAll('{x}', 'you')

const final = s => s.i === s.rounds.length - 1
const sign = s => final(s) ? 2 * SIGN : SIGN
function begin(s, g) {
  if (s.i >= s.rounds.length) return s.trials.length > 1 ? 'excuse' : 'end'
  const now = s.rounds[s.i], past = s.rounds.slice(0, s.i).map(r => r.who)
  now.who = subject({order: s.order, here: s.here?.length ? [...s.here] : [...g.ids], had: past, points: s.points, last: past.at(-1), left: s.rounds.length - s.i})
  const card = g.deal(now.deck)[0]
  Object.assign(s, {who: now.who, pins: {}, gain: {}, dock: [], spared: [], why: null, votes: {}, plea: {}, mercy: null, lost: 0, before: {...s.points}})
  s.card = {...card, you: toYou(card.what), what: card.what.replaceAll('{x}', g.name(s.who))}
  return 'place'
}
const onward = (s, g) => { s.i++; return begin(s, g) }
const pay = (s, gain) => { s.gain = gain; for (const [id, n] of Object.entries(gain)) s.points[id] = (s.points[id] || 0) + n }
const pinned = s => Object.keys(s.pins)
const guessers = (s, g) => g.ids.filter(id => id !== s.who && s.pins[id])
const voted = (s, v) => Object.keys(s.votes).filter(id => s.votes[id] === v)
// Three people are two sides and nobody in between, so there the person it was
// about decides. So they do with one phone, which cannot go round twice, and
// when everybody else is in the dock.
const bench = (s, g) => g.passing || g.ids.length === 3 ? [s.who] : g.ids.filter(id => !s.dock.includes(id))
// One judge could banish a rival to get ahead, so then only the hat is at stake.
const sole = (s, g) => bench(s, g).length === 1

// How often somebody got a sign right about somebody else, out of how often
// they tried, in either direction.
function remember(s, g) {
  const truth = s.pins[s.who]
  if (!truth.on.length) return
  for (const a of guessers(s, g)) {
    let k = s.kin.find(k => k.a === a && k.b === s.who || k.a === s.who && k.b === a)
    if (!k) s.kin.push(k = {a, b: s.who, yes: 0, n: 0})
    k.n++
    if (right(s.pins[a], truth)) k.yes++
    s.read[a] = [(s.read[a]?.[0] || 0) + right(s.pins[a], truth) / truth.on.length, (s.read[a]?.[1] || 0) + 1]
  }
}

// ---- What the screens show ----

const ends = t => /[.?]$/.test(t) ? t : t + '.'
const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1)
const some = (ids, g) => ids.length > 3 ? `${ids.length} of you` : and(ids.map(g.name))
const each = (ids, n) => `+${n}${ids.length > 1 ? ' each' : ''}`
const says = (card, p, say = t => t) => and(p.on.map(k => say(card[k]))) || say(SUNK)
const does = (name, card, p) => `${name} ${says(card, p)}`
const quote = (s, g) => `“${does(g.name(s.who), s.card, s.pins[s.dock[0]])}”`

// Everybody's face has to be seen, so faces close together step apart, but never
// out of the slice of the island that they are in: a pin still means what it
// did. Names step aside after that.
const FACE = 5.4, TALL = 6.2, WIDE = 10.2
const inside = p => {
  const dx = p.x - MID, dy = p.y - MID, far = Math.hypot(dx, dy)
  if (!p.on.length) { const k = far > 11 ? 11 / far : 1; p.x = MID + dx * k; p.y = MID + dy * k; return }
  const mid = Math.atan2(p.on.includes('s') - p.on.includes('n'), p.on.includes('e') - p.on.includes('w'))
  let turn = Math.atan2(dy, dx) - mid
  turn = Math.max(-.36, Math.min(.36, Math.atan2(Math.sin(turn), Math.cos(turn))))
  const r = Math.max(BOG + 5, Math.min(COAST, far))
  p.x = MID + Math.cos(mid + turn) * r; p.y = MID + Math.sin(mid + turn) * r
}
export function spread(list) {
  const at = list.map(p => ({x: p.x, y: p.y, on: p.on ?? lean(p.x - MID, p.y - MID)}))
  for (let round = 0; round < 160; round++) {
    let moved = false
    at.forEach((a, i) => at.forEach((b, j) => {
      if (j <= i) return
      let dx = b.x - a.x, dy = b.y - a.y
      if (Math.hypot(dx, dy) < .1) { dx = Math.cos(i + j * 2.4); dy = Math.sin(i + j * 2.4) }
      const d = Math.hypot(dx, dy), m = (WIDE - Math.hypot(b.x - a.x, b.y - a.y)) / 2 / d
      if (m <= .002) return
      moved = true
      // A little to one side each time, or a row of faces jams against the coast.
      const skew = .9 * Math.sin(round * 1.7 + i * 3 + j) * (1 - round / 160), px = (dx - dy * skew) * m, py = (dy + dx * skew) * m
      a.x -= px; a.y -= py; b.x += px; b.y += py
      inside(a); inside(b)
    }))
    if (!moved) break
  }
  // The bottom left is where the monster sits.
  const spots = [], hit = (a, b, w, h) => Math.max(0, w - Math.abs(a.x - b.x)) * Math.max(0, h - Math.abs(a.y - b.y))
  list.forEach((p, i) => {
    const w = p.long * 2.2 + 3
    let best = null
    for (let r = 8; r < 64; r += 2) for (let a = 0; a < 24; a++) {
      const way = Math.PI / 2 + (a % 2 ? 1 : -1) * Math.ceil(a / 2) * Math.PI / 12, spot = {x: at[i].x + Math.cos(way) * r * 1.3, y: at[i].y + Math.sin(way) * r, w}
      const out = Math.max(0, w / 2 - spot.x) + Math.max(0, spot.x + w / 2 - 100) + Math.max(0, 3 - spot.y) + Math.max(0, spot.y - 92) + (spot.y > 70 ? Math.max(0, 8 - spot.x + w / 2) : 0)
      const cost = r + a * .15 + out * 30 + 30 * at.reduce((n, f) => n + hit(spot, f, w / 2 + FACE, TALL / 2 + FACE), 0) + 30 * spots.reduce((n, s) => n + hit(spot, s, (w + s.w) / 2 + .6, TALL + .4), 0)
      if (!best || cost < best.cost) best = {...spot, cost}
    }
    spots.push(best)
  })
  return list.map((p, i) => ({x: tenth(at[i].x), y: tenth(at[i].y), lx: tenth(spots[i].x - at[i].x), ly: tenth(spots[i].y - at[i].y), w: spots[i].w}))
}

// A face, and for the banished what the sea monster left on it.
const WEED = raw('<svg class="weed" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="#0d3f42" stroke-width="12" stroke-linecap="round"><path d="M14 20q-12 14-2 28t-4 26M26 14q-8 12 0 22M86 20q12 14 2 28t4 20M73 14q9 10 1 20"/></g><path d="M8 24Q8 4 28 6 38-8 52 1 68-8 76 6 94 6 93 25 72 14 50 17 28 14 8 24Z" fill="#2f9a55" stroke="#0d3f42" stroke-width="4" stroke-linejoin="round"/><g fill="none" stroke="#2f9a55" stroke-width="6.5" stroke-linecap="round"><path d="M14 20q-12 14-2 28t-4 26M26 14q-8 12 0 22M86 20q12 14 2 28t4 20M73 14q9 10 1 20"/></g><path d="M66-9l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#e8674c" stroke="#0d3f42" stroke-width="3" stroke-linejoin="round"/></svg>')
const mug = (s, g, id, mood, size) => html`<span class="mug">${face(g.color(id), mood, size)}${s.weeds.includes(id) ? WEED : ''}</span>`

// `set` pins are already standing; the others fall, each after its own wait.
function pinsOn(s, g, {ids = pinned(s), set = () => true, wait = () => 0, mood = () => 'calm', mark = () => '', paid = false} = {}) {
  const pins = s.pins, every = Object.keys(pins), places = spread(every.map(id => ({...pins[id], long: g.name(id).length + (s.gain[id] ? 5 : 0)})))
  return every.map((id, i) => {
    if (!ids.includes(id)) return ''
    const p = places[i], long = tenth(Math.hypot(p.lx, p.ly))
    const style = `left:${p.x}%;top:${p.y}%;--lx:${p.lx};--ly:${p.ly};--wait:${wait(id)}s;z-index:${Math.round(p.y) + 5};--gx:${tenth(-4 - p.x)};--gy:${tenth(92 - p.y)}`
    // The line to a name lies under every pin, so it never crosses out a score.
    return html`${long > 10 ? html`<i class="rod ${set(id) ? '' : 'fall'} ${mark(id)}" style="left:${p.x}%;top:${p.y}%;--long:${long};--turn:${tenth(Math.atan2(p.ly, p.lx) * 57.296)}deg;--wait:${wait(id)}s"></i>` : ''}<div class="pn ${set(id) ? 'set' : 'fall'} ${pins[id].on.length ? '' : 'sunk'} ${mark(id)}" data-key="${id}" style="${style}"><i class="sh"></i><div class="up"><span class="hd">${mug(s, g, id, mood(id), 60)}</span><b class="tag"><span>${g.name(id)}</span>${paid && s.gain[id] ? html`<em>+${s.gain[id]}</em>` : ''}</b></div></div>`
  })
}

const GULL = '<path d="M2 14Q12 2 22 12 32 0 44 10 32 8 23 18 13 10 2 14Z" fill="#fffaf0" stroke="#0d3f42" stroke-width="2.2" stroke-linejoin="round"/>'
const SEA = raw(`<svg class="sea" viewBox="-60 -20 220 140" aria-hidden="true">
<path class="blob" d="M50-15C84-19 112-6 134 6 154 17 152 40 149 58 153 82 138 100 112 108 86 118 66 113 48 115 24 118-6 114-22 103-38 92-39 70-38 50-41 26-32 10-14-1 6-14 26-12 50-15Z"/>
<g class="rip"><path d="M-26 30q4-4 8 0M-30 74q4-4 8 0t8 0 8 0M118 84q4-4 8 0t8 0M112 22q4-4 8 0M-22 96q4-4 8 0t8 0M96 104q4-4 8 0t8 0M-8 6q4-4 8 0"/></g>
<g class="boat b1"><path d="M112 96h20l-4 7h-12z" fill="#c23f28"/><path d="M121 94V78l10 14z" fill="#fffaf0"/><path d="M119 94V82l-7 11z" fill="#f3b8a2"/><path d="M120 96V76" stroke="#0d3f42" stroke-width="1"/></g>
<g class="boat b2"><path d="M-22 16h15l-3 5h-9z" fill="#0f5c56"/><path d="M-15 15V4l8 10z" fill="#fffaf0"/><path d="M-15.500 16V3" stroke="#0d3f42" stroke-width=".9"/></g>
<g transform="translate(12 1)"><g class="light"><path d="M101-1l24-8v14z" fill="#fff3c4" class="beam"/><path d="M88 17q10-7 20 0z" fill="#0d3f42"/><path d="M94 14l2-16h5l2 16z" fill="#fffaf0"/><path d="M94.700 9l.5-4.500h6.700l.6 4.500zM95.700 1l.3-3h5l.3 3z" fill="#c23f28"/><path d="M95.500-2h6v-3.500h-6z" fill="#ffd768"/><path d="M94.500-5.500h8l-4-4z" fill="#0d3f42"/></g></g>
<g class="gull g1"><g transform="translate(4 -14) scale(.3)">${GULL}</g></g><g class="gull g2"><g transform="translate(140 -4) scale(.26)">${GULL}</g></g><g class="gull g3"><g transform="translate(-30 26) scale(.22)">${GULL}</g></g>
</svg>`)
const MONSTER = raw(`<svg class="monster" viewBox="0 0 120 100" aria-hidden="true"><g class="deep"><g class="rise">
<path d="M70 100q0-26 14-26t14 26zM98 100q0-16 9-16t9 16z" fill="#0f7a6d" stroke="#0d3f42" stroke-width="2.500"/>
<path d="M36 100C42 78 30 66 32 46 34 22 60 12 76 24L92 30Q98 34 92 39L70 44C58 47 62 62 64 78Q65 90 64 100Z" fill="#0f7a6d" stroke="#0d3f42" stroke-width="2.500" stroke-linejoin="round"/>
<path d="M40 100C46 80 36 66 39 50Q44 60 48 74 52 88 50 100Z" fill="#8fd6bd"/>
<path class="jaw" d="M66 45L90 46Q95 50 88 53L68 54Z" fill="#c23f28" stroke="#0d3f42" stroke-width="2.500" stroke-linejoin="round"/>
<path d="M32 44l-10-3 9-6-7-8 11 0-3-10 11 5 2-11 9 9" fill="#e8674c" stroke="#0d3f42" stroke-width="2.500" stroke-linejoin="round"/>
<circle cx="62" cy="29" r="6.500" fill="#fffaf0" stroke="#0d3f42" stroke-width="2"/><circle cx="64" cy="29.500" r="3" fill="#0d3f42"/></g></g>
<path d="M8 96q8-7 16 0t16 0 16 0 16 0 16 0 16 0 16 0v10H8z" fill="#8fd0c0" class="wash"/></svg>`)
const PERCH = raw(`<svg class="perch" viewBox="0 0 60 50" aria-hidden="true"><path d="M8 26C14 14 28 14 34 20 36 8 50 8 50 18L58 21 50 23C50 38 34 42 22 38L2 40Z" fill="#fffaf0" stroke="#0d3f42" stroke-width="2.500" stroke-linejoin="round"/><path d="M12 27Q24 20 34 28 26 38 6 35Z" fill="#b9cfc9" stroke="#0d3f42" stroke-width="2"/><path d="M50 18L58 21 50 23Z" fill="#e8674c"/><circle cx="45" cy="16" r="2" fill="#0d3f42"/><path d="M24 39v8M31 38v9" stroke="#c23f28" stroke-width="2.500"/></svg>`)

// The goose shows where a pin goes.
const GOOSE = raw('<svg class="goose" viewBox="0 0 60 60" aria-hidden="true"><path d="M24 50v7M33 50v7" stroke="#e8674c" stroke-width="3" stroke-linecap="round"/><path d="M4 34Q14 30 22 32 34 34 37 24 35 8 45 6 55 6 54 16 50 20 48 24 50 48 30 51 10 52 4 34Z" fill="#fffaf0" stroke="#0d3f42" stroke-width="2.500" stroke-linejoin="round"/><path d="M12 38Q22 34 32 38 26 47 15 44Z" fill="#d9e6df" stroke="#0d3f42" stroke-width="2" stroke-linejoin="round"/><path d="M53 10L60 15 52 18Z" fill="#e8674c" stroke="#0d3f42" stroke-width="2" stroke-linejoin="round"/><circle cx="47" cy="12" r="2.200" fill="#0d3f42"/></svg>')
const SHOW = {n: 'honks', s: 'hisses', w: 'takes a nap', e: 'steals your chips'}

// A long word shrinks its sign rather than breaking it.
const fit = words => Math.min(1, 8.4 / Math.max(...words.split(' ').map(w => w.length))).toFixed(2)

// As large as the panel allows: the longest word has to fit across it.
const big = t => {
  const word = Math.max(...t.split(' ').map(w => w.length))
  return html`<h1 style="--fs:${tenth(Math.min(65 / word, t.length <= 11 ? 10.5 : t.length <= 20 ? 9 : t.length <= 32 ? 7.4 : 6.2))}">${t}</h1>`
}

// The monster is there from the first card, and a little more of it on each.
function scene(s, {card = s.card, panel, on, extra, lit = [], cls = ''}) {
  const sky = {roles: 'dawn', endings: 'doom'}[s.rounds[s.i]?.deck] ?? (s.rounds[s.i] ? '' : 'night')
  return html`<div class="towel ${cls} ${sky}" style="--sink:${Math.round(57 * Math.max(0, 1 - s.i / (s.rounds.length - 1 || 1)))}px"><i class="hem"></i><div class="map">${SEA}<div class="isle"></div><p class="bogname">The Bog</p>${MONSTER}
    ${card ? ['n', 's', 'w', 'e'].map(k => html`<p class="sign ${k} ${lit.includes(k) ? 'lit' : ''}" style="--fit:${fit(card[k])}"><span>${card[k]}</span></p>`) : ''}
    ${on}${extra || ''}</div>
    <div class="panel">${panel}</div></div>`
}
const hero = (s, g, ids, mood) => html`<div class="hero ${ids.length > 3 ? 'mob' : ids.length > 1 ? 'two' : ''}">${ids.map(id => mug(s, g, id, mood, 150))}</div>`
const stakes = (s, g) => sole(s, g) ? ['no hat', 'a seaweed hat'] : [`+${MERCY}${s.dock.length > 1 ? ' each' : ''}`, `−${MERCY} and a seaweed hat`]
// The dock on the map: whoever is in it stands out.
const docked = (s, g, mood, more = {}) => pinsOn({...s, gain: {}}, g, {mood: id => s.dock.includes(id) ? mood : 'calm', mark: id => s.dock.includes(id) ? 'lone' : 'dim', ...more})

// The first pin takes three beats to be read; then one lands on every second.
const BEAT = .26
const fallsAt = i => tenth((2 + i * 2) * BEAT * 10) / 10

// ---- A waltz for a tired accordion ----

const CHORDS = {C: [36, '60+64+67'], G: [43, '59+62+67'], F: [41, '60+65+69'], D: [38, '60+66+69'], A: [45, '60+64+69']}
const BARS = 'C C G G G G C C F F C A D G C C'.split(' ')
// Six quavers to a bar, sixteen bars.
const TUNE = ['76 . 79 . 76 .', '72 . 76 . 72 .', '74 . . 71 74 .', '77 . 74 . . .', '74 . 77 . 74 .', '71 . 74 . 71 .', '72 . . 71 72 .', '76 . . . . .', '77 . 81 . 77 .', '72 . 77 . 81 .', '79 . 76 . 72 .', '76 . 73 . 76 .', '74 . 78 . 81 .', '79 . 77 . 74 71', '72 . 67 . 64 .', '72 . . . . .']
const tune = shift => TUNE.join(' ').split(' ').map(n => (n === '.' ? n : String(Number(n) + shift)) + ' .').join(' ')
const music = {bpm: 104, swing: .08, voices: [
  {type: 'triangle', gain: .34, len: 3.4, cut: 700, notes: BARS.map(b => CHORDS[b][0] + ' . . . . . . . . . . .').join(' ')},
  {type: 'sawtooth', gain: .035, len: 1.7, cut: 1500, attack: .02, notes: BARS.map(b => `. . . . ${CHORDS[b][1]} . . . ${CHORDS[b][1]} . . .`).join(' ')},
  // Two reeds a hair out of tune with each other are what make it an accordion.
  {type: 'sawtooth', gain: .06, len: 3.2, cut: 2400, attack: .03, notes: tune(0)},
  {type: 'sawtooth', gain: .05, len: 3.2, cut: 2400, attack: .03, notes: tune(.14)},
], drums: {kick: 'x...........', hat: '....x...x...', wood: '......................x.'}}

// The finale has night behind the shell's own words, so they turn cream.
const DARK = 'pin-dark'

export default {
  id: 'pin', name: 'Put a Pin in It', tagline: 'A goose is in the kitchen. What does Jo do?',
  min: 3, max: 8, minutes: 8, music,
  decks: {disasters, roles, endings, openers, leads, nearly, rested, regulars, solved},
  setup(g) {
    const s = {rounds: plan(g.ids.length, g.passing), order: g.shuffle(g.ids), i: 0, points: {}, kin: [], read: {}, tried: [], last: [], weeds: [], trials: [], here: null}
    begin(s, g)
    s.step = 'show'
    return s
  },
  steps: {
    // A goose walks from one sign to the gap between two: that is the lesson.
    show: {secs: 7.5, next: () => 'place', phone: () => ({}), tv: s => ({
      sfx: ['pop', 'tick', 'thunk', 'honk', ...Array(8).fill('tick'), 'whoosh', 'tick', 'tick', 'thunk', 'laugh'],
      body: scene(s, {card: SHOW, cls: 'show', on: html`<div class="pn demo"><i class="sh"></i><span class="hd">${GOOSE}</span></div>`,
        panel: html`<div class="says"><div class="one">${big('The goose honks')}</div><div class="two">${big('The goose honks and steals your chips')}</div></div>`}),
    })},

    place: {
      secs: 45,
      wait: (s, g) => g.ids.filter(id => !s.pins[id]),
      act(s, g, pid, {name, value}) { if (name === 'at' && !s.pins[pid]) s.pins[pid] = land(value) },
      next(s, g) {
        s.here = pinned(s)
        if (!s.pins[s.who]) return 'missed'
        remember(s, g)
        pay(s, score(s.pins, s.who, sign(s)))
        Object.assign(s, accuse({pins: s.pins, who: s.who, tried: s.tried, last: s.last}))
        s.again = s.dock.length > 0 && s.dock.every(id => s.last.includes(id))
        // Words this table has not had yet, tonight or in the game before.
        s.words = {opener: g.deal('openers')[0], lead: g.deal(!s.dock.length ? 'solved' : s.gain[s.dock[0]] ? 'nearly' : 'leads')[0], spare: s.why === 'both' ? '{x} {was} worse, but somebody else gets a turn.' : s.why ? g.deal(s.why)[0] : ''}
        return guessers(s, g).length ? 'guesses' : 'truth'
      },
      phone(s, g, pid) {
        if (s.pins[pid]) return {say: 'Pinned', hint: 'Now look up.'}
        const own = pid === s.who, name = g.name(s.who), {n, s: south, e, w} = s.card, say = own ? you : t => t
        const controls = [{kind: 'pad', name: 'at', words: {n, s: south, e, w}, color: g.color(pid), says: {idle: 'Pin one sign, or a corner for two.', name: own ? 'You' : name, n: say(n), s: say(south), e: say(e), w: say(w), mid: own ? `${you(SUNK)}. Nobody scores there` : `${SUNK}. The bog scores nothing`, bog: BOG / 100}}]
        return own ? {title: 'About you. Be honest.', say: `${ends(s.card.you)} What do you do?`, controls}
          : {title: `Right +${sign(s)}, wrong second −${sign(s) / 2}`, say: `${ends(s.card.what)} What does ${name} do?`, controls}
      },
      tv(s, g) {
        const name = g.name(s.who)
        return {sfx: 'boom', body: scene(s, {cls: 'placing', panel: html`<p class="round">${final(s) ? 'Last card, worth double' : `${s.i + 1} of ${s.rounds.length}`}</p>${hero(s, g, [s.who], 'wow')}${big(s.card.what)}<p class="kick">What does ${name} do?</p><p class="sub">${s.i ? '' : 'Guess one sign or two. '}Right sign +${sign(s)}, wrong second sign −${sign(s) / 2}.</p>`})}
      },
    },

    missed: {secs: 3.5, next(s, g) { s.last = []; return onward(s, g) }, phone: () => ({}), tv: (s, g) => ({sfx: 'aww', body: scene(s, {panel: html`<p class="kick">${s.card.what}</p>${big(`${g.name(s.who)} never said`)}<p class="sub">We may never know.</p>`})})},

    guesses: {secs: (s, g) => fallsAt(guessers(s, g).length) + .8, next: () => 'truth', phone: () => ({}), tv(s, g) {
      const ids = guessers(s, g), wet = ids.filter(id => !s.pins[id].on.length)
      return {sfx: ['whoosh', 'tick', ...ids.flatMap(id => [wet.includes(id) ? 'splat' : 'thunk', 'tick'])], body: scene(s, {
        on: pinsOn(s, g, {ids, set: () => false, wait: id => fallsAt(ids.indexOf(id))}),
        panel: html`${hero(s, g, [s.who], 'calm')}${big(s.card.what)}<p class="kick">${wet.length ? `${some(wet, g)} went in the bog.` : 'What everybody else thinks.'}</p>`})}
    }},

    truth: {secs: s => s.spared.length ? 10.5 : 9, next: s => { s.last = s.dock; s.tried.push(...s.dock); return s.dock.length ? 'trial' : 'scores' }, phone: () => ({}), tv(s, g) {
      const ids = guessers(s, g), at = s.pins[s.who], name = g.name(s.who), paid = n => ids.filter(id => s.gain[id] && worth(s.pins[id], at) === n), got = at.on.length ? paid(at.on.length) : [], half = at.on.length > 1 ? paid(1) : [], bet = paid(.5)
      const why = [got.length && `${some(got, g)} got it: ${each(got, sign(s) * at.on.length)}.`, half.length && `${some(half, g)} got half: ${each(half, sign(s))}.`, bet.length && `${some(bet, g)} added a wrong sign: ${each(bet, sign(s) / 2)}.`, s.gain[s.who] && `${name} was found: +${s.gain[s.who]}.`].filter(Boolean).join(' ')
      const many = s.spared.length > 1, off = s.spared.length ? s.words.spare.replaceAll('{x}', s.spared.length > 2 ? `${s.spared.length} of you` : some(s.spared, g)).replace('{was}', many ? 'were' : 'was').replace('{has}', many ? 'have' : 'has') : ''
      return {music: null, sfx: ['drum', 'tick', 'tick', 'tick', 'tick', 'tick', 'thunk', 'boom', why ? 'tada' : 'aww'], body: scene(s, {cls: 'telling', lit: at.on,
        on: pinsOn(s, g, {set: id => id !== s.who, wait: () => 1.5, mood: id => id === s.who || s.gain[id] ? 'win' : 'wow', mark: id => id === s.who ? 'star' : s.gain[id] ? 'hot' : '', paid: true}),
        panel: html`${off ? '' : html`<p class="kick">${s.card.what}</p>`}<div class="hush" aria-hidden="true">${mug(s, g, s.who, 'calm', 150)}${big(`And ${name}?`)}</div><div class="told">${big(does(name, s.card, at))}<p class="sub">${why || (!at.on.length ? 'Nobody scores in the bog.' : ids.length ? 'Nobody saw that coming.' : 'Nobody guessed.')}</p>${ids.length ? html`<p class="kick hot late">${!s.dock.length ? s.words.lead.replace('{x}', name) : `${off} ${(off ? 'So it falls to {x}.' : s.again ? 'Back so soon, {x}.' : s.words.lead).replace('{x}', some(s.dock, g))}`}</p>` : ''}</div>`})}
    }},

    // ---- The trial ----
    // Nobody can vote until the case is made.
    trial: {
      secs: 45, share: true,
      wait: s => s.dock.filter(id => !s.plea[id]),
      act(s, g, pid, {name, value}) { if (s.dock.includes(pid) && !s.plea[pid] && value === true && (name === 'done' || name === 'quiet')) s.plea[pid] = name },
      next(s, g) { s.trials.push({ids: s.dock, what: s.card.what, line: does(g.name(s.who), s.card, s.pins[s.dock[0]])}); return 'vote' },
      phone(s, g, pid) {
        const about = g.name(s.who), n = s.dock.length, rest = s.dock.filter(id => !s.plea[id] && id !== pid)
        if (!s.dock.includes(pid)) return {say: `Hear ${some(s.dock, g)} out`, hint: !sole(s, g) ? 'Then you vote.' : pid === s.who ? 'Then you decide.' : `Then ${about} decides.`}
        if (s.plea[pid]) return {say: s.plea[pid] === 'quiet' ? 'Fair enough' : 'Well said', hint: `Now ${some(rest, g)}.`}
        const line = does(about, s.card, s.pins[pid]), all = n > 2 ? 'you all' : n > 1 ? 'you both' : 'you'
        return {title: n > 1 ? 'On trial together. Out loud.' : 'You are on trial. Out loud.', say: `Why would ${all} say ${line}?`, hint: `Stuck? Try ${s.words.opener.replaceAll('{x}', about)}`,
          controls: [{kind: 'button', name: 'done', label: 'That is my case'}, {kind: 'button', name: 'quiet', label: 'No comment', quiet: true}]}
      },
      tv(s, g) {
        const about = g.name(s.who), n = s.dock.length
        return {sfx: 'ghost', music: null, bare: true, body: scene(s, {cls: 'placing trial', lit: s.pins[s.dock[0]].on, on: docked(s, g, 'wow'),
          panel: html`${hero(s, g, s.dock, 'wow')}${big(`Explain, ${n > 3 ? `all ${n} of you` : and(s.dock.map(g.name))}`)}<p class="kick">${quote(s, g)}</p><p class="sub">The truth: ${does(about, s.card, s.pins[s.who])}.</p>`})}
      },
    },

    vote: {
      secs: 20, share: true,
      wait: (s, g) => bench(s, g).filter(id => !s.votes[id]),
      act(s, g, pid, {name, value}) {
        if (name !== 'verdict' || s.votes[pid] || !bench(s, g).includes(pid)) return
        if (value !== 'forgive' && value !== 'banish') throw new Nope('Forgive or banish?')
        s.votes[pid] = value
      },
      next(s, g) {
        const yes = voted(s, 'forgive').length, no = voted(s, 'banish').length, paid = !sole(s, g)
        // As many for as against: the person it was about decides.
        s.mercy = yes === no ? s.votes[s.who] !== 'banish' : yes > no
        if (s.mercy) pay(s, paid ? Object.fromEntries(s.dock.map(id => [id, MERCY])) : {})
        else {
          s.gain = {}
          s.worn = s.dock.every(id => s.weeds.includes(id))
          for (const id of s.dock) {
            const bite = paid ? Math.min(MERCY, s.points[id] || 0) : 0
            s.points[id] = (s.points[id] || 0) - bite
            s.lost += bite
            if (!s.weeds.includes(id)) s.weeds.push(id)
          }
        }
        return 'verdict'
      },
      phone(s, g, pid) {
        const name = some(s.dock, g), n = s.dock.length, [good, bad] = stakes(s, g)
        if (s.dock.includes(pid)) return {say: s.plea[pid] === 'quiet' ? 'Fair enough' : 'Well said', hint: 'Let us see.'}
        if (!bench(s, g).includes(pid)) return {say: `${g.name(s.who)} decides`, hint: 'Shouting is allowed.'}
        if (s.votes[pid]) return {say: s.votes[pid] === 'forgive' ? 'You voted to forgive' : 'You voted to banish'}
        return {title: sole(s, g) ? 'You are the judge' : `${name} ${n > 1 ? 'are' : 'is'} on trial`, say: pid === s.who ? `${name} ${n > 1 ? 'say' : 'says'} you ${says(s.card, s.pins[s.dock[0]], you)}.` : quote(s, g),
          controls: [{kind: 'choose', name: 'verdict', options: [{id: 'forgive', label: 'Forgive', sub: sole(s, g) ? 'No hat' : n > 1 ? good : `${good} for ${name}`}, {id: 'banish', label: 'Banish', sub: sole(s, g) ? 'A seaweed hat' : bad}]}]}
      },
      tv(s, g) {
        const shy = s.dock.every(id => s.plea[id] === 'quiet'), one = sole(s, g), [good, bad] = stakes(s, g)
        return {sfx: shy ? 'aww' : 'gavel', music: null, bare: one, body: scene(s, {cls: 'placing trial', lit: s.pins[s.dock[0]].on, on: docked(s, g, 'wow'),
          panel: html`${hero(s, g, s.dock, shy ? 'calm' : 'wow')}<p class="kick">${quote(s, g)}${shy ? ' No comment.' : ''}</p>${big(one ? `${g.name(s.who)} decides` : 'Forgive or banish?')}<p class="deal"><b>Forgive</b> ${good}</p><p class="deal"><b>Banish</b> ${bad}</p>`})}
      },
    },

    verdict: {secs: 5.5, next: () => 'scores', phone: () => ({}), tv(s, g) {
      const ok = s.mercy, n = s.dock.length, name = some(s.dock, g), one = sole(s, g), yes = voted(s, 'forgive'), no = voted(s, 'banish'), tie = yes.length === no.length, at = s.pins[s.dock[0]]
      const how = !yes.length && !no.length ? 'Nobody objects.' : one ? `${g.name(s.who)} has spoken.` : tie ? (s.votes[s.who] ? `${yes.length} to ${no.length}, so ${g.name(s.who)} decides.` : `${yes.length} to ${no.length}. That will do.`) : `${Math.max(yes.length, no.length)} to ${Math.min(yes.length, no.length)}.`
      const hat = s.worn ? (n > 1 ? 'put crabs in the hats' : 'put a crab in the hat') : n > 1 ? 'handed out hats' : `gave ${name} a hat`
      const then = ok ? (one ? `${name} ${n > 1 ? 'stay' : 'stays'} dry.` : `${each(s.dock, MERCY)} for ${name}.`) : one ? `The monster ${hat}.` : s.lost ? `The monster ate ${s.lost} points and ${hat}.` : `Zero points is not much of a meal. The monster ${hat}.`
      const sheet = ids => html`<span class="bench">${ids.map(v => mug(s, g, v, 'calm', 60))}</span>`
      return {sfx: ok ? ['gavel', 'tick', 'honk', 'tada'] : ['gavel', 'tick', 'tick', 'whoosh', 'tick', 'tick', 'splat', 'laugh'], body: scene(s, {cls: ok ? 'mercy' : 'gulp',
        on: docked({...s}, g, ok ? 'win' : 'wow', {mark: id => s.dock.includes(id) ? (ok ? 'kept' : 'eaten') : 'dim'}),
        extra: ok ? html`<div class="land" style="left:${at.x}%;top:${at.y}%">${PERCH}</div>` : '',
        panel: html`<p class="kick">${how}</p>${hero(s, g, s.dock, ok ? 'win' : 'sad')}${big(ok ? 'Forgiven' : 'Banished')}<p class="sub">${then}</p>${one || tie && !yes.length ? '' : html`<p class="deal"><b>Forgive</b>${sheet(yes)}</p><p class="deal"><b>Banish</b>${sheet(no)}</p>`}`})}
    }},

    scores: {secs: 4.5, next: onward, phone: () => ({}), tv(s, g) {
      const list = [...g.players].sort((a, b) => (s.points[b.id] || 0) - (s.points[a.id] || 0)), left = s.rounds.length - s.i - 1
      return {sfx: ['tick', 'pop'], body: scene(s, {card: null, cls: 'table', panel: html`<p class="kick">${left > 1 ? `${left} cards to go` : left ? 'One card to go, worth double' : 'One vote to go'}</p><ol class="tally">${list.map(p => { const up = (s.points[p.id] || 0) - (s.before[p.id] || 0); return html`<li>${mug(s, g, p.id, 'calm', 40)}<b>${p.name}</b><em class="${up < 0 ? 'down' : ''}">${up ? (up > 0 ? '+' : '−') + Math.abs(up) : ''}</em><span>${s.points[p.id] || 0}</span></li>` })}</ol>`})}
    }},

    // ---- The way home ----
    // Every trial of the night comes back, with its question, and so do the
    // excuses. Nobody votes for a trial of their own.
    excuse: {
      secs: 40, share: true,
      wait: (s, g) => g.passing ? (Object.keys(s.picks ?? {}).length ? [] : [s.here?.[0] ?? g.ids[0]]) : g.ids.filter(id => !s.picks?.[id] && s.trials.some(t => !t.ids.includes(id))),
      act(s, g, pid, {name, value}) {
        if (name !== 'best' || s.picks?.[pid]) return
        const t = s.trials.find((_, i) => value === 't' + i)
        if (!t || (t.ids.includes(pid) && !g.passing)) throw new Nope('Pick somebody else.')
        s.picks = {...s.picks, [pid]: value}
      },
      next(s, g) {
        const got = s.trials.map((_, i) => Object.values(s.picks ?? {}).filter(v => v === 't' + i).length), gain = {}
        s.best = got.flatMap((n, i) => n && n === Math.max(...got) ? [i] : [])
        s.trials.forEach((t, i) => { if (got[i]) for (const id of t.ids) gain[id] = (gain[id] || 0) + MERCY * got[i] * (g.passing ? 2 : 1) })
        pay(s, gain)
        return 'past'
      },
      phone(s, g, pid) {
        if (s.picks?.[pid]) return {say: 'Good choice'}
        const options = s.trials.flatMap((t, i) => g.passing || !t.ids.includes(pid) ? [{id: 't' + i, label: some(t.ids, g), sub: `${ends(t.what)} “${t.line}”`, color: g.color(t.ids[0])}] : [])
        return options.length ? {title: g.passing ? 'All point at once' : `+${MERCY} a vote`, say: 'Which was the best excuse?', controls: [{kind: 'choose', name: 'best', wide: true, options}]} : {say: 'You were in all of them'}
      },
      tv: (s, g) => ({sfx: ['boom', 'creak'], look: DARK, bare: g.passing, body: scene(s, {card: null, cls: 'placing parade',
        on: html`<ul class="quotes ${s.trials.length > 4 ? 'many' : ''}">${s.trials.map(t => html`<li><span class="saidby">${t.ids.slice(0, 3).map(id => mug(s, g, id, 'calm', 60))}</span><p><b>${some(t.ids, g)} <small>${t.what}</small></b>“${t.line}”</p></li>`)}</ul>`,
        panel: html`<p class="kick">The monster blocks the way home. It wants one good excuse.</p>${big('Which was the best?')}<p class="sub">+${MERCY} a vote.</p>`})}),
    },

    past: {secs: 9, next: () => 'end', phone: () => ({}), tv(s, g) {
      const best = s.best, who = [...new Set(best.flatMap(i => s.trials[i].ids))], one = best.length === 1 && s.trials[best[0]]
      return {music: null, look: DARK, sfx: best.length ? ['drum', 'tick', 'tick', 'tick', 'tick', 'tick', 'whoosh', 'tick', 'tada', 'win'] : ['drum', 'tick', 'tick', 'tick', 'tick', 'tick', 'splat', 'laugh'], body: scene(s, {card: null, cls: 'ride',
        on: best.length ? html`<div class="riders">${who.slice(0, 3).map(id => mug(s, g, id, 'win', 150))}</div>` : '',
        panel: best.length ? html`${big(`The monster believes ${some(who, g)}`)}${one ? html`<p class="kick">${ends(one.what)} “${one.line}”</p>` : ''}<p class="sub">${Object.entries(s.gain).sort((a, b) => b[1] - a[1]).map(([id, n]) => `${g.name(id)} +${n}`).join(', ')}.</p>` : html`${big('The monster believes nobody')}<p class="sub">You live here now.</p>`})}
    }},
  },
  // Each line is said only when the evening bears it out.
  results(s, g) {
    const worst = [...s.kin].filter(k => k.n > 1 && !k.yes).sort((a, b) => b.n - a.n)[0]
    const reads = Object.entries(s.read).filter(([, [, n]]) => n >= 2).map(([id, [sum, n]]) => [sum / n, id]).sort((a, b) => b[0] - a[0])
    const lines = [
      worst ? `${and([worst.a, worst.b].map(g.name))} got nothing right about each other, and should not plan a trip together.`
        : reads[0]?.[0] >= .5 && reads[0][0] > (reads[1]?.[0] ?? 0) && `${g.name(reads[0][1])} knows you all best.`,
      s.weeds.length && (s.weeds.length === g.ids.length ? 'Everybody goes home in seaweed.' : `${and(s.weeds.map(g.name))} ${s.weeds.length > 1 ? 'go' : 'goes'} home in seaweed.`),
    ].filter(Boolean)
    return {points: Object.fromEntries(g.ids.map(id => [id, s.points[id] || 0])), lines, marked: s.weeds}
  },
}
