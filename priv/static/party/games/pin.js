// Put a Pin in It: an island on a souvenir tea towel, with a sign at each edge.
// A card is about somebody at the table: they pin the truth, the others guess.
// Whoever gets it wrong has to explain themselves, and is forgiven or banished.
// Once a game everybody answers in secret and one pin is held up, and the last
// card happens to everybody at once.
//
// A place on the map is {x, y} from 0 to 100, y growing downwards.
import {html, raw, Nope} from '../kit.js'
import {face} from '../faces.js'
import {disasters, roles, secrets, endings} from '../content/pin.js'

// CLOSE is what counts as close. The phone draws it round your pin and the TV
// round the truth, so nobody has to guess it.
export const COAST = 45, BOG = 18, CLOSE = 22, NEAR = 100, CORNER = 50, LAST = 300, MERCY = 100
const MID = 50
const tenth = n => Math.round(n * 10) / 10
export const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

// Where a pin ends up. One in the sea is washed up on the beach; one in the bog
// is spat out on the side it was leaning to, and `from` is where it went in.
export function land(v, rand) {
  if (!Number.isFinite(v?.x) || !Number.isFinite(v?.y)) throw new Nope('Put the pin on the island first.')
  const x = v.x * 100 - MID, y = v.y * 100 - MID, far = Math.hypot(x, y)
  const way = far < .5 ? rand() * Math.PI * 2 : Math.atan2(y, x), r = Math.max(BOG, Math.min(COAST, far))
  return {x: tenth(MID + Math.cos(way) * r), y: tenth(MID + Math.sin(way) * r), from: far < BOG ? {x: tenth(MID + x), y: tenth(MID + y)} : null}
}

// The one or two signs a pin is standing by, in the order they read aloud. Only
// a pin dead on the line between two of them is about one thing alone.
export function sides(p) {
  const dx = p.x - MID, dy = p.y - MID, up = Math.abs(dy), across = Math.abs(dx)
  return [up > 5 || up >= across ? (dy < 0 ? 'n' : 's') : null, across > 5 || across > up ? (dx < 0 ? 'w' : 'e') : null].filter(Boolean)
}
const corner = p => [p.y < MID ? 'n' : 's', p.x < MID ? 'w' : 'e']

// What a guess is worth: more for close, something for the same answers.
export const worth = (guess, truth) => apart(guess, truth) <= CLOSE ? NEAR : sides(truth).every(k => corner(guess).includes(k)) ? CORNER : 0
const mutual = (a, b) => Math.min(worth(a, b), worth(b, a))

// A subject earns as much as the best guess about them, so it pays to be found.
export function scorePerson(pins, who) {
  const out = {}
  for (const id of Object.keys(pins)) if (id !== who && worth(pins[id], pins[who])) out[id] = worth(pins[id], pins[who])
  return Object.keys(out).length ? {...out, [who]: Math.max(...Object.values(out))} : {}
}
// On the last card each pin is worth its best company.
export function scoreTogether(pins) {
  const ids = Object.keys(pins), out = {}
  for (const id of ids) {
    const best = Math.max(0, ...ids.filter(b => b !== id).map(b => mutual(pins[id], pins[b])))
    if (best) out[id] = best
  }
  return out
}

// The largest group who gave the same answers, or failing that who stood close.
export function crowd(pins) {
  const ids = Object.keys(pins)
  const by = [...ids.map(id => ids.filter(b => String(corner(pins[b])) === String(corner(pins[id])))), ...ids.map(id => ids.filter(b => apart(pins[id], pins[b]) <= CLOSE))]
  return by.sort((a, b) => b.length - a.length)[0]?.length > 1 ? by[0] : null
}

// Who has some explaining to do, and for what. Nobody believes the subject when
// most of the table agreed on something else ('liar'); otherwise it is whoever
// was furthest off ('wrong'). When a trial is owed and everybody was right, it
// is whoever knew it best ('knows'). Somebody new is tried before anybody
// twice, and `quiet` people, who get no card of their own, before the rest.
export function accuse({pins, gain, who, tried = [], must = false, quiet = []}) {
  const ids = Object.keys(pins).filter(id => id !== who)
  if (!pins[who] || !ids.length || ids.length < 2 && !must) return null
  const far = id => apart(pins[id], pins[who]), fresh = id => !tried.includes(id), other = id => id !== tried.at(-1)
  const wrong = ids.filter(id => !gain[id]).sort((a, b) => quiet.includes(b) - quiet.includes(a) || far(b) - far(a)).map(lone => ({lone, charge: 'wrong'}))
  const most = crowd(Object.fromEntries(ids.map(id => [id, pins[id]])))
  const guilty = [...(wrong.length === ids.length && most?.length * 2 > ids.length ? [{lone: who, charge: 'liar'}] : []), ...wrong]
  const knows = ids.filter(id => gain[id]).sort((a, b) => far(a) - far(b)).map(lone => ({lone, charge: 'knows'}))
  const pick = (list, ok) => list.find(c => ok(c.lone))
  return pick(guilty, fresh) ?? (must ? pick(knows, fresh) ?? pick(guilty, other) ?? pick(knows, other) : null) ?? null
}

// Six cards, or seven for a big table: small disasters, then stranger ones, one
// answered in secret, one for double points, and then the end of the world.
export function plan(ids, passing, shuffle) {
  const mixed = shuffle(ids), out = Array.from({length: !passing && ids.length >= 6 ? 5 : 4}, (_, i) => ({who: mixed[i % mixed.length], odd: i > 1}))
  out.at(-1).x = 2
  // With one phone, naming the culprit would take a second trip round the room.
  if (!passing) out.splice(3, 0, {secret: true})
  return [...out, {last: true}]
}

// "{x} is a spy" on that person's own phone: "You are a spy".
export function toYou(what) {
  const verb = {is: 'are', has: 'have', goes: 'go'}
  return what.replace(/^\{x\}'s/, 'Your').replace(/^\{x\} (\w+)/, (_, v) => 'You ' + (verb[v] ?? v.replace(/s$/, ''))).replaceAll("{x}'s", 'your').replaceAll('{x}', 'you')
}

function begin(s, g) {
  // A card about somebody who has wandered off goes to somebody who has had
  // none, or waits while there is another to play, and is dropped in the end.
  const gone = r => r.who && s.here?.length && !s.here.includes(r.who)
  while (s.i < s.rounds.length && gone(s.rounds[s.i])) {
    const spare = s.here.find(id => !s.rounds.some(r => r.who === id)), k = s.rounds.findIndex((r, j) => j > s.i && r.who && !gone(r))
    if (spare) s.rounds[s.i].who = spare
    else if (k < 0) s.rounds.splice(s.i, 1)
    else [s.rounds[s.i].who, s.rounds[k].who] = [s.rounds[k].who, s.rounds[s.i].who]
  }
  if (s.i >= s.rounds.length) return 'end'
  const now = s.rounds[s.i]
  Object.assign(s, {who: now.who ?? null, secret: !!now.secret, last: !!now.last, x: now.x ?? 1, pins: {}, bog: {}, gain: {}, lone: null, charge: null, votes: {}, plea: null, judge: null})
  const card = g.deal(s.last ? 'endings' : s.secret ? 'secrets' : now.odd ? 'roles' : 'disasters')[0]
  s.card = {...card, you: toYou(card.what), what: card.what.replaceAll('{x}', g.name(s.who))}
  return 'place'
}
const onward = (s, g) => { s.i++; return begin(s, g) }
const pay = (s, gain) => { s.gain = gain; for (const [id, n] of Object.entries(gain)) s.points[id] = (s.points[id] || 0) + n }
const pinned = s => Object.keys(s.pins)
const guessers = (s, g) => g.ids.filter(id => id !== s.who && s.pins[id])
const eaten = s => pinned(s).filter(id => !s.gain[id])
const voted = (s, v) => Object.keys(s.votes).filter(id => s.votes[id] === v)
const court = (s, g) => {
  if (!s.lone) return onward(s, g)
  s.tried.push(s.lone)
  // With one phone there is a single counter of hands instead of a queue.
  s.judge = g.passing ? g.ids.find(id => id !== s.lone) : null
  return 'trial'
}
function sentence(s, mercy) {
  s.mercy = mercy
  if (mercy) pay(s, {[s.lone]: MERCY})
  else {
    s.lost = Math.min(MERCY, s.points[s.lone] || 0)
    s.points[s.lone] = (s.points[s.lone] || 0) - s.lost
    s.gain = {}
    if (!s.weeds.includes(s.lone)) s.weeds.push(s.lone)
  }
  return 'verdict'
}
// One of you, for everybody to name: somebody without a card of their own if
// there is one, and then whoever stands most alone.
function suspect(s) {
  const ids = pinned(s), quiet = ids.filter(id => !s.rounds.some(r => r.who === id))
  const alone = id => Math.min(...ids.filter(b => b !== id).map(b => apart(s.pins[id], s.pins[b])))
  return (quiet.length ? quiet : ids).reduce((a, b) => alone(b) > alone(a) ? b : a)
}
// How often each two people stood side by side on the map, out of how often
// they could have. It is what the table saw, whatever it was worth.
function remember(s) {
  const ids = pinned(s)
  ids.forEach((a, i) => ids.slice(i + 1).forEach(b => {
    let k = s.kin.find(k => k.a === a && k.b === b || k.a === b && k.b === a)
    if (!k) s.kin.push(k = {a, b, yes: 0, n: 0})
    k.n++
    if (apart(s.pins[a], s.pins[b]) <= CLOSE) k.yes++
  }))
}

// ---- What the screens show ----

const ends = t => /[.?]$/.test(t) ? t : t + '.'
const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1)
const some = (ids, g) => ids.length > 2 ? `${ids.length} of you` : and(ids.map(g.name))
const each = (ids, n) => `+${n}${ids.length > 1 ? ' each' : ''}`
const says = (card, p) => and(sides(p).map(k => card[k]))
const does = (name, card, p) => `${name} ${sides(p).length < 2 && !says(card, p).startsWith('is ') ? 'simply ' : ''}${says(card, p)}`

// Faces are drawn where they are scored, or two people would look closer than
// they were. Only names and points step aside to stay readable; faces in the
// very same spot shuffle by a hair, so that both can be seen.
const FACE = 5.4, TALL = 6.2
export function spread(list) {
  const at = list.map(p => ({x: p.x, y: p.y}))
  for (let round = 0; round < 60; round++) at.forEach((a, i) => at.forEach((b, j) => {
    if (j <= i) return
    let dx = b.x - a.x, dy = b.y - a.y
    if (!dx && !dy) { dx = Math.cos(i + j * 2.4); dy = Math.sin(i + j * 2.4) }
    const d = Math.hypot(dx, dy), m = (5 - d) / 2 / Math.max(d, .1)
    if (d >= 5) return
    for (const [p, k, o] of [[a, -1, list[i]], [b, 1, list[j]]]) {
      p.x += dx * m * k; p.y += dy * m * k
      const off = Math.hypot(p.x - o.x, p.y - o.y)
      if (off > 3) { p.x = o.x + (p.x - o.x) * 3 / off; p.y = o.y + (p.y - o.y) * 3 / off }
    }
  }))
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
// One that fell in the bog is spat out again.
function pinsOn(s, g, {ids = pinned(s), set = () => true, wait = () => 0, mood = () => 'calm', mark = () => '', paid = false} = {}) {
  const pins = s.pins, all = Object.keys(pins), places = spread(all.map(id => ({...pins[id], long: g.name(id).length + (s.gain[id] ? 5 : 0)})))
  return all.map((id, i) => {
    if (!ids.includes(id)) return ''
    const p = places[i], long = tenth(Math.hypot(p.lx, p.ly)), from = !set(id) && s.bog[id]
    const style = `left:${p.x}%;top:${p.y}%;--lx:${p.lx};--ly:${p.ly};--wait:${wait(id)}s;z-index:${Math.round(p.y) + 5};--gx:${tenth(10 - p.x)};--gy:${tenth(88 - p.y)}${from ? `;--fx:${tenth(from.x - p.x)};--fy:${tenth(from.y - p.y)}` : ''}`
    // The line to a name lies under every pin, so it never crosses out a score.
    return html`${long > 10 ? html`<i class="rod ${set(id) ? '' : 'fall'} ${mark(id)}" style="left:${p.x}%;top:${p.y}%;--long:${long};--turn:${tenth(Math.atan2(p.ly, p.lx) * 57.296)}deg;--wait:${tenth(wait(id) + (from ? .8 : 0))}s"></i>` : ''}<div class="pn ${set(id) ? 'set' : 'fall'} ${from ? 'spat' : ''} ${mark(id)}" data-key="${id}" style="${style}"><i class="sh"></i><div class="up"><span class="hd">${mug(s, g, id, mood(id), 60)}</span><b class="tag"><span>${g.name(id)}</span>${paid && s.gain[id] ? html`<em>+${s.gain[id]}</em>` : ''}</b></div></div>`
  })
}
const spat = (s, g, ids) => { const b = ids.filter(id => s.bog[id]); return b.length ? `The bog spat out ${some(b, g)}.` : '' }

// Close, drawn on the land: a ring round the truth, or a rope between friends.
// Somebody with the same answers but further off gets a thinner one.
const ring = p => html`<circle class="ring" cx="${p.x}" cy="${p.y}" r="${CLOSE}"/>`
function ropes({pins}) {
  const ids = Object.keys(pins), line = (a, b, cls) => html`<path class="${cls}" d="M${pins[a].x} ${pins[a].y}L${pins[b].x} ${pins[b].y}"/>`
  return html`<g class="ropes">${ids.map((a, i) => {
    const near = ids.filter(b => b !== a && mutual(pins[a], pins[b])).sort((b, c) => apart(pins[a], pins[b]) - apart(pins[a], pins[c]))
    const close = near.filter(b => apart(pins[a], pins[b]) <= CLOSE)
    return close.length ? close.filter(b => ids.indexOf(b) > i).map(b => line(a, b, 'thick')) : near[0] ? line(a, near[0], 'thin') : ''
  })}</g>`
}

const GULL = '<path d="M2 14Q12 2 22 12 32 0 44 10 32 8 23 18 13 10 2 14Z" fill="#fffaf0" stroke="#0d3f42" stroke-width="2.2" stroke-linejoin="round"/>'
const SEA = raw(`<svg class="sea" viewBox="-60 -20 220 140" aria-hidden="true">
<path class="blob" d="M50-15C84-19 112-6 134 6 154 17 152 40 149 58 153 82 138 100 112 108 86 118 66 113 48 115 24 118-6 114-22 103-38 92-39 70-38 50-41 26-32 10-14-1 6-14 26-12 50-15Z"/>
<g class="rip"><path d="M-26 30q4-4 8 0M-30 74q4-4 8 0t8 0 8 0M118 84q4-4 8 0t8 0M112 22q4-4 8 0M-22 96q4-4 8 0t8 0M96 104q4-4 8 0t8 0M-8 6q4-4 8 0"/></g>
<g class="boat b1"><path d="M112 96h20l-4 7h-12z" fill="#c23f28"/><path d="M121 94V78l10 14z" fill="#fffaf0"/><path d="M119 94V82l-7 11z" fill="#f3b8a2"/><path d="M120 96V76" stroke="#0d3f42" stroke-width="1"/></g>
<g class="boat b2"><path d="M-22 16h15l-3 5h-9z" fill="#0f5c56"/><path d="M-15 15V4l8 10z" fill="#fffaf0"/><path d="M-15.500 16V3" stroke="#0d3f42" stroke-width=".9"/></g>
<g class="light"><path d="M101-1l24-8v14z" fill="#fff3c4" class="beam"/><path d="M88 17q10-7 20 0z" fill="#0d3f42"/><path d="M94 14l2-16h5l2 16z" fill="#fffaf0"/><path d="M94.700 9l.5-4.500h6.700l.6 4.500zM95.700 1l.3-3h5l.3 3z" fill="#c23f28"/><path d="M95.500-2h6v-3.500h-6z" fill="#ffd768"/><path d="M94.500-5.500h8l-4-4z" fill="#0d3f42"/></g>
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

// The goose shows where a pin goes, and settles every tie.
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
const SINK = [57, 52, 44, 36, 24, 14, 0]
function scene(s, {card = s.card, panel, on, rings, extra, lit = [], cls = ''}) {
  return html`<div class="towel ${cls} ${s.secret ? 'night' : s.last ? 'doom' : s.x > 1 ? 'dawn' : ''}" style="--sink:${s.last ? 0 : SINK[s.i] ?? 0}px"><i class="hem"></i><div class="map">${SEA}<div class="isle"></div><p class="bogname">The Bog</p>${MONSTER}
    ${['n', 's', 'w', 'e'].map(k => html`<p class="sign ${k} ${lit.includes(k) ? 'lit' : ''}" style="--fit:${fit(card[k])}"><span>${card[k]}</span></p>`)}
    ${rings ? html`<svg class="rings" viewBox="0 0 100 100">${rings}</svg>` : ''}${on}${extra || ''}</div>
    <div class="panel">${panel}</div></div>`
}
const standings = (s, g) => html`<ol class="tally">${[...g.players].sort((a, b) => (s.points[b.id] || 0) - (s.points[a.id] || 0)).map(p => html`<li>${mug(s, g, p.id, 'calm', 40)}<b>${p.name}</b><span>${s.points[p.id] || 0}</span></li>`)}</ol>`
const round = (s, more) => html`<p class="round">${s.i + 1} of ${s.rounds.length}${more ? html`<b class="plate">${more}</b>` : ''}</p>`

// The first pin takes three beats to be read; then one lands on every third.
const BEAT = .26
const fallsAt = i => tenth((2 + i * 3) * BEAT * 10) / 10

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

const without = (s, id) => Object.fromEntries(Object.entries(s.gain).filter(([k]) => k !== id))
const paidAt = (gain, n) => Object.keys(gain).filter(id => gain[id] === n)

// The shell's own words have to be read on the dark card too.
const dark = s => s.secret ? 'pin-dark' : ''
// What everybody is asked, in the same words on the phones and the TV.
const ALONE = 'Do not end up alone', FOUND = 'The truth. One of you will be found out.'
// What the rest of them said, when nobody believes the subject.
const theySay = (s, g) => { const ids = guessers(s, g), most = crowd(Object.fromEntries(ids.map(id => [id, s.pins[id]]))); return `${most.length === ids.length ? (ids.length > 2 ? 'Everybody else says' : 'The others say') : 'Most of you say'}: ${says(s.card, s.pins[most[0]])}.` }
const sheet = (s, g, id) => html`<span class="bench">${voted(s, id).map(v => mug(s, g, v, id === 'forgive' ? 'win' : 'calm', 60))}</span>`

export default {
  id: 'pin', name: 'Put a Pin in It', tagline: 'A goose is in the kitchen. What does Jo do?',
  min: 3, max: 8, minutes: 7, music,
  decks: {disasters, roles, secrets, endings},
  setup(g) {
    const s = {rounds: plan(g.ids, g.passing, g.shuffle), i: 0, points: {}, kin: [], read: {}, tried: [], weeds: [], quotes: [], here: null}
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
      secs: 40,
      wait: (s, g) => g.ids.filter(id => !s.pins[id]),
      act(s, g, pid, {name, value}) {
        if (name !== 'at' || s.pins[pid]) return
        const {from, ...at} = land(value, g.rand)
        s.pins[pid] = at
        if (from) s.bog[pid] = from
      },
      next(s, g) {
        s.here = pinned(s)
        if (!s.here.length || (s.who && !s.pins[s.who]) || (s.secret && s.here.length < 2)) return 'missed'
        remember(s)
        if (s.secret) { s.lone = suspect(s); return 'who' }
        if (s.last) {
          pay(s, Object.fromEntries(Object.keys(scoreTogether(s.pins)).map(id => [id, LAST])))
          return 'drop'
        }
        const worths = scorePerson(s.pins, s.who), left = s.rounds.slice(s.i + 1).some(r => r.who)
        pay(s, Object.fromEntries(Object.entries(worths).map(([id, n]) => [id, n * s.x])))
        for (const id of guessers(s, g)) s.read[id] = [(s.read[id]?.[0] || 0) + (worths[id] || 0), (s.read[id]?.[1] || 0) + 1]
        // The first card only shows how it goes. Then there are two or three trials.
        if (s.i && s.tried.length < (g.passing ? 2 : 3)) {
          Object.assign(s, accuse({pins: s.pins, gain: s.gain, who: s.who, tried: s.tried, must: !s.tried.length || (!left && s.tried.length < 2), quiet: g.ids.filter(id => !s.rounds.some(r => r.who === id))}))
        }
        return guessers(s, g).length ? 'guesses' : 'truth'
      },
      phone(s, g, pid) {
        if (s.pins[pid]) return s.bog[pid] ? {say: 'Glug', hint: 'That was the bog. It spat your pin out. Look up.'} : {say: 'Pinned', hint: 'Now look up.'}
        const name = g.name(s.who), what = ends(s.card.what)
        const controls = [{kind: 'pad', name: 'at', words: {n: s.card.n, s: s.card.s, e: s.card.e, w: s.card.w}, color: g.color(pid)}]
        if (s.last) return {title: ALONE, say: `${what} What do you do?`, controls}
        if (s.secret) return {title: FOUND, say: `${what} What do you do?`, controls}
        return pid === s.who ? {title: 'This one is about you. The truth.', say: `${ends(s.card.you)} What do you do?`, controls}
          : {title: `Guess. ${name} pins the truth.`, say: `${what} What does ${name} do?`, controls}
      },
      tv(s, g) {
        const name = g.name(s.who)
        const panel = s.last ? html`${round(s, `Last card: +${LAST}`)}${big(s.card.what)}<p class="kick">What do you do?</p><p class="kick hot">${ALONE}</p>`
          : s.secret ? html`${round(s, 'All of you')}${big(s.card.what)}<p class="kick">What do you do?</p><p class="sub">${FOUND}</p>`
          : html`${round(s, s.x > 1 && 'Double points')}<div class="hero">${mug(s, g, s.who, 'wow', 150)}</div>${big(s.card.what)}<p class="kick">What does ${name} do?</p><p class="sub">${name} pins the truth. The rest of you guess.</p>`
        return {sfx: s.last ? ['boom', 'creak'] : s.secret ? 'ghost' : 'boom', look: dark(s), body: scene(s, {cls: 'placing', panel})}
      },
    },

    missed: {secs: 3.5, next: onward, phone: () => ({}), tv: (s, g) => ({sfx: 'aww', look: dark(s), body: scene(s, {panel: s.who
      ? html`<p class="kick">${s.card.what}</p>${big(`${g.name(s.who)} never said`)}<p class="sub">We may never know.</p>`
      : html`${big('Nobody is saying')}<p class="sub">We may never know.</p>`})})},

    // ---- The truth about somebody ----
    guesses: {secs: (s, g) => fallsAt(guessers(s, g).length) + .9, next: () => 'truth', phone: () => ({}), tv(s, g) {
      const ids = guessers(s, g)
      return {sfx: ['whoosh', 'tick', ...ids.flatMap(id => ['thunk', s.bog[id] ? 'splat' : 'tick', 'tick'])], body: scene(s, {
        on: pinsOn(s, g, {ids, set: () => false, wait: id => fallsAt(ids.indexOf(id))}),
        panel: html`<div class="hero">${mug(s, g, s.who, 'calm', 150)}</div>${big(s.card.what)}<p class="kick">${spat(s, g, ids) || 'This is what you think.'}</p>`})}
    }},

    truth: {secs: 9, next: court, phone: () => ({}), tv(s, g) {
      const ids = guessers(s, g), others = without(s, s.who), near = paidAt(others, NEAR * s.x), same = paidAt(others, CORNER * s.x), at = s.pins[s.who], name = g.name(s.who)
      const why = [near.length && `${some(near, g)} landed close: ${each(near, NEAR * s.x)}.`, same.length && `${some(same, g)} had it right, further off: ${each(same, CORNER * s.x)}.`, s.gain[s.who] && `${name} was found: +${s.gain[s.who]}.`].filter(Boolean).join(' ')
      const off = ids.filter(id => !s.gain[id]).sort((a, b) => apart(s.pins[b], at) - apart(s.pins[a], at))
      const ask = s.lone ? `And then there is ${g.name(s.lone)}.` : !ids.length ? '' : !off.length ? `${name}, you are an open book.` : off.length === ids.length ? `${name}, who are you?` : `${g.name(off[0])}, what was that?`
      return {music: null, sfx: ['drum', 'tick', 'tick', 'tick', 'tick', 'tick', 'thunk', 'boom', why ? 'tada' : 'aww'], body: scene(s, {cls: g.players.length > 4 ? 'telling many' : 'telling', rings: ring(at), lit: sides(at),
        on: pinsOn(s, g, {set: id => id !== s.who, wait: () => 1.5, mood: id => id === s.who || s.gain[id] ? 'win' : 'wow', mark: id => id === s.who ? 'star' : s.gain[id] ? 'hot' : '', paid: true}),
        panel: html`<p class="kick">${s.card.what}</p><div class="hush" aria-hidden="true">${mug(s, g, s.who, 'calm', 150)}${big(`And ${name}?`)}</div><div class="told">${big(does(name, s.card, at))}<p class="sub">${why || (ids.length ? 'Nobody saw that coming. No points.' : 'Nobody guessed.')}</p><p class="kick hot late">${ask}</p>${s.lone ? '' : standings(s, g)}</div>`})}
    }},

    // ---- The trial ----
    trial: {
      secs: 35, share: true,
      wait: (s, g) => s.judge ? (s.votes[s.judge] ? [] : [s.judge]) : g.ids.filter(id => id === s.lone ? !s.plea : !s.votes[id]),
      act(s, g, pid, {name, value}) {
        if (pid === s.lone) { if (!s.plea && value === true && (name === 'done' || name === 'quiet')) s.plea = name; return }
        if (name !== 'verdict' || s.votes[pid] || (s.judge && pid !== s.judge)) return
        if (value !== 'forgive' && value !== 'banish' && !(s.judge && value === 'tie')) throw new Nope('Forgive or banish?')
        s.votes[pid] = value
      },
      next(s, g) {
        const yes = voted(s, 'forgive').length, no = voted(s, 'banish').length
        if (s.charge === 'wrong') s.quotes.push(does(`${g.name(s.lone)} said ${g.name(s.who)}`, s.card, s.pins[s.lone]))
        if (yes === no) { s.mercy = g.rand() < .5; return 'goose' }
        return sentence(s, yes > no)
      },
      phone(s, g, pid) {
        const name = g.name(s.lone), about = g.name(s.who), line = says(s.card, s.pins[s.lone]), quote = `“${does(about, s.card, s.pins[s.lone])}”`
        if (pid === s.lone) return s.plea ? {say: s.plea === 'done' ? 'Well said' : 'Fair enough', hint: 'Let us see.'} : {title: 'You are on trial. Out loud.',
          say: s.charge === 'liar' ? `You said this is you: “${line}”. Nobody believes it. Explain.` : s.charge === 'knows' ? `How do you know ${about} so well?` : `Why would you say ${does(about, s.card, s.pins[s.lone])}?`,
          controls: [{kind: 'button', name: 'done', label: 'That is my case'}, {kind: 'button', name: 'quiet', label: 'No comment', quiet: true}]}
        if (s.votes[pid]) return {say: s.votes[pid] === 'forgive' ? 'How kind' : 'Out to sea'}
        const options = [{id: 'forgive', label: 'Forgive', sub: `+${MERCY} for ${name}`}, {id: 'banish', label: 'Banish', sub: `−${MERCY} and a seaweed hat`}]
        return s.judge ? {say: 'Hands up to forgive', hint: `Hear ${name} out first. Forgive: +${MERCY}. Banish: −${MERCY} and a seaweed hat.`, controls: [{kind: 'choose', name: 'verdict', options: [{id: 'forgive', label: 'Forgive'}, {id: 'banish', label: 'Banish'}, {id: 'tie', label: 'A tie'}]}]}
          : {title: `${name} is on trial`, hint: `Hear ${name} out first.`, controls: [{kind: 'choose', name: 'verdict', options}],
            say: s.charge === 'knows' ? `How does ${name} know ${pid === s.who ? 'you' : about} so well?` : s.charge === 'wrong' && pid === s.who ? `${name} says this is you: “${line}”` : quote}
      },
      tv(s, g) {
        const name = g.name(s.lone), about = g.name(s.who), truth = does(about, s.card, s.pins[s.who])
        const quote = s.charge === 'knows' ? `How do you know ${about} so well?` : `“${does(about, s.card, s.pins[s.lone])}”?`, other = s.charge === 'knows' ? '' : s.charge === 'liar' ? theySay(s, g) : `The truth: ${truth}.`
        // The face makes way when there is a lot to read.
        return {sfx: 'ghost', music: null, bare: g.passing, body: scene(s, {cls: 'placing trial', lit: sides(s.pins[s.lone]),
          on: pinsOn({...s, gain: {}}, g, {mood: id => id === s.lone ? 'wow' : 'calm', mark: id => id === s.lone ? 'lone' : 'dim'}),
          panel: html`${(quote + other).length + name.length * 2 > 106 ? '' : html`<div class="hero">${mug(s, g, s.lone, s.plea === 'quiet' ? 'calm' : 'wow', 150)}</div>`}${big(s.plea === 'quiet' ? 'No comment' : s.plea ? 'What do we think?' : `Explain, ${name}`)}<p class="kick">${quote}</p>${other ? html`<p class="sub">${other}</p>` : ''}<p class="deal"><b>Forgive</b> +${MERCY}</p><p class="deal"><b>Banish</b> −${MERCY} and a seaweed hat</p>`})}
      },
    },

    // As many for as against, which with three players is often.
    goose: {secs: 4.2, next: s => sentence(s, s.mercy), phone: () => ({}), tv: (s, g) => ({
      sfx: ['honk', 'tick', 'tick', 'tick', 'honk', 'drum'], music: null, body: scene(s, {cls: 'trial',
        on: pinsOn({...s, gain: {}}, g, {mood: id => id === s.lone ? 'wow' : 'calm', mark: id => id === s.lone ? 'lone' : 'dim'}),
        extra: html`<div class="land strut" style="left:${s.pins[s.lone].x}%;top:${s.pins[s.lone].y}%">${GOOSE}</div>`,
        panel: html`<p class="kick">${Object.values(s.votes).every(v => v === 'tie') ? (s.judge ? 'A tie.' : 'Nobody dares to say.') : `${voted(s, 'forgive').length} to ${voted(s, 'banish').length}. A tie.`}</p>${big('The goose decides')}`}),
    })},

    verdict: {secs: 6.5, next: onward, phone: () => ({}), tv(s, g) {
      const ok = s.mercy, name = g.name(s.lone), yes = voted(s, 'forgive'), no = voted(s, 'banish'), tie = yes.length === no.length
      return {sfx: ok ? ['gavel', 'tick', 'honk', 'tada'] : ['gavel', 'tick', 'tick', 'whoosh', 'tick', 'tick', 'splat', 'laugh'], body: scene(s, {cls: ok ? 'mercy' : 'gulp',
        on: pinsOn(s, g, {mood: id => id === s.lone ? (ok ? 'win' : 'wow') : 'calm', mark: id => id === s.lone ? (ok ? 'kept' : 'eaten') : 'dim', paid: ok}),
        extra: ok ? html`<div class="land" style="left:${s.pins[s.lone].x}%;top:${s.pins[s.lone].y}%">${PERCH}</div>` : '',
        panel: html`${tie ? html`<p class="kick">The goose has spoken.</p>` : ''}<div class="hero">${mug(s, g, s.lone, ok ? 'win' : 'sad', 150)}</div>${big(ok ? 'Forgiven' : 'Banished')}<p class="sub">${ok ? `+${MERCY} for ${name}.` : s.lost ? `The monster ate ${s.lost} points and gave ${name} a hat.` : `${name} had no points to eat. The monster left a hat.`}</p>${s.judge || !yes.length && !no.length ? '' : html`<p class="deal"><b>Forgive</b>${sheet(s, g, 'forgive')}</p><p class="deal"><b>Banish</b>${sheet(s, g, 'banish')}</p>`}`})}
    }},

    // ---- One of you ----
    who: {
      secs: 30,
      wait: (s, g) => g.ids.filter(id => !s.votes[id]),
      act(s, g, pid, {name, value}) {
        if (name !== 'name' || s.votes[pid]) return
        if (value === pid || !Object.hasOwn(s.pins, String(value))) throw new Nope('Pick a name.')
        s.votes[pid] = value
      },
      next(s, g) {
        const votes = Object.keys(s.votes).filter(id => id !== s.lone), right = votes.filter(id => s.votes[id] === s.lone)
        s.fooled = votes.length - right.length
        pay(s, {...Object.fromEntries(right.map(id => [id, NEAR])), ...(s.fooled > right.length ? {[s.lone]: NEAR} : {})})
        return 'caught'
      },
      phone(s, g, pid) {
        if (s.votes[pid]) return {say: 'Noted', hint: 'Look at their faces.'}
        const controls = [{kind: 'choose', name: 'name', options: pinned(s).filter(id => id !== pid).map(id => ({id, label: g.name(id), color: g.color(id)}))}]
        return pid === s.lone ? {title: 'That is your pin. Keep a straight face.', say: 'Who will you blame?', controls} : {title: 'It is one of you', say: `Who ${says(s.card, s.pins[s.lone])}?`, controls}
      },
      tv: s => ({sfx: ['whoosh', 'tick', 'thunk', 'ghost'], look: dark(s), body: scene(s, {cls: 'placing', lit: sides(s.pins[s.lone]),
        on: html`<div class="pn fall star" style="left:${s.pins[s.lone].x}%;top:${s.pins[s.lone].y}%;--wait:.5s"><i class="sh"></i><div class="up"><span class="hd"><b class="what">?</b></span></div></div>`,
        panel: html`${round(s)}<p class="kick">${s.card.what}</p>${big(`Who ${says(s.card, s.pins[s.lone])}?`)}<p class="plate">It is one of you</p>`})}),
    },

    caught: {secs: 9.5, next: onward, phone: () => ({}), tv(s, g) {
      const name = g.name(s.lone), right = Object.keys(s.gain).filter(id => id !== s.lone), blamed = s.votes[s.lone]
      return {music: null, look: dark(s), sfx: ['drum', 'tick', 'tick', 'tick', 'tick', 'tick', 'thunk', 'boom', 'laugh'], body: scene(s, {cls: g.players.length > 4 ? 'telling many' : 'telling', lit: sides(s.pins[s.lone]),
        on: pinsOn(s, g, {set: () => false, wait: id => id === s.lone ? 1.5 : 3.2, mood: id => id === s.lone ? 'wow' : s.gain[id] ? 'win' : 'calm', mark: id => id === s.lone ? 'star' : s.gain[id] ? 'hot' : 'faint', paid: true}),
        panel: html`<p class="kick">${s.card.what}</p><div class="hush" aria-hidden="true">${big('It was')}</div><div class="told">${big(does(name, s.card, s.pins[s.lone]))}<p class="sub">${right.length ? `${some(right, g)} knew: ${each(right, NEAR)}.` : 'Nobody knew.'}${s.gain[s.lone] ? ` ${name} got away with it: +${NEAR}.` : ''}</p>${blamed ? html`<p class="kick hot late">${name} blamed ${g.name(blamed)}.</p>` : ''}${standings(s, g)}</div>`})}
    }},

    // ---- The last card ----
    drop: {secs: 3.4, next: () => 'fate', phone: () => ({}), tv: (s, g) => ({
      sfx: ['whoosh', 'tick', 'thunk', 'thunk'],
      body: scene(s, {on: pinsOn(s, g, {set: () => false, wait: () => .5}), panel: html`${big(s.card.what)}<p class="kick">${spat(s, g, pinned(s)) || ALONE}</p>`}),
    })},

    // Everybody alone goes in, one after another.
    fate: {secs: s => 8 + eaten(s).length * .4, next: onward, phone: () => ({}), tv(s, g) {
      const gone = eaten(s), safe = Object.keys(s.gain)
      return {music: null, sfx: gone.length ? ['drum', 'tick', 'tick', 'tick', 'tick', 'whoosh', ...gone.flatMap(() => ['splat', 'tick']), 'laugh'] : ['drum', 'tick', 'tick', 'tick', 'tada', 'win'], body: scene(s, {cls: gone.length ? 'feast' : '', rings: ropes(s),
        on: pinsOn(s, g, {mood: id => s.gain[id] ? 'win' : 'wow', wait: id => tenth(Math.max(0, gone.indexOf(id)) * .52), mark: id => s.gain[id] ? 'hot' : 'eaten', paid: true}),
        panel: html`${big(!gone.length ? 'Everybody lives' : !safe.length ? 'The monster is full' : `Goodbye, ${gone.length > 2 ? `${gone.length} of you` : and(gone.map(g.name))}`)}<p class="sub">${safe.length ? `${some(safe, g)} stuck together: ${each(safe, LAST)}.` : 'Nobody stuck together.'}</p>${standings(s, g)}`})}
    }},
  },
  // Each line is said only when the evening bears it out.
  results(s, g) {
    const named = k => and([k.a, k.b].map(g.name)), best = [...s.kin].filter(k => k.yes > 1).sort((a, b) => b.yes - a.yes || a.n - b.n)[0], worst = [...s.kin].filter(k => k.n > 2 && !k.yes).sort((a, b) => b.n - a.n)[0]
    const reads = Object.entries(s.read).filter(([, [, n]]) => n >= 2).map(([id, [sum, n]]) => [sum / n, id]).sort((a, b) => b[0] - a[0])
    const lines = [
      s.quotes.length && `For the record, ${s.quotes.at(-1)}.`,
      reads[0]?.[0] >= CORNER && reads[0][0] > (reads[1]?.[0] ?? 0) && `${g.name(reads[0][1])} knows you all best.`,
      worst && `${named(worst)} were never once in the same place, and should not plan a trip together.`,
      best && `${named(best)} stood side by side ${best.yes} times.`,
    ].filter(Boolean).slice(0, 2)
    return {points: Object.fromEntries(g.ids.map(id => [id, s.points[id] || 0])), lines}
  },
}
