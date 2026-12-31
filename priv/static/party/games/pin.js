// Put a Pin in It: an island on a souvenir tea towel, with a sign at each edge.
// Most cards are about somebody at the table: they pin the truth, the others
// try to land near it. On a few nobody knows the truth, and the aim is to land
// near each other. The last card happens to everybody at once.
//
// A place on the map is {x, y} from 0 to 100, y growing downwards.
import {html, raw, Nope} from '../kit.js'
import {face} from '../faces.js'
import {disasters, roles, endings} from '../content/pin.js'

// CLOSE is what counts as close. The phone draws it round your pin and the TV
// round the truth, so nobody has to guess it.
export const COAST = 45, BOG = 18, CLOSE = 22, NEAR = 100, CORNER = 50, LAST = 200
const MID = 50
const tenth = n => Math.round(n * 10) / 10
export const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

// Where a pin ends up. One in the sea is washed up on the beach; one in the bog
// comes out on the side it was leaning to.
export function land(v, rand) {
  if (!Number.isFinite(v?.x) || !Number.isFinite(v?.y)) throw new Nope('Put the pin on the island first.')
  const x = v.x * 100 - MID, y = v.y * 100 - MID, far = Math.hypot(x, y)
  const way = far < .5 ? rand() * Math.PI * 2 : Math.atan2(y, x), r = Math.max(BOG, Math.min(COAST, far))
  return {x: tenth(MID + Math.cos(way) * r), y: tenth(MID + Math.sin(way) * r), bog: far < BOG}
}

// The one or two signs a pin is standing by, in the order they read aloud.
export function sides(p) {
  const dx = p.x - MID, dy = p.y - MID, up = Math.abs(dy), across = Math.abs(dx)
  return [up > 9 || up >= across ? (dy < 0 ? 'n' : 's') : null, across > 9 || across > up ? (dx < 0 ? 'w' : 'e') : null].filter(Boolean)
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
// With no right answer, each pin is worth its best company.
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

// How far off somebody is: from the truth, or from anybody at all.
const gap = (pins, who, id) => who ? apart(pins[id], pins[who]) : Math.min(...Object.keys(pins).filter(b => b !== id).map(b => apart(pins[id], pins[b])))
const FAR = 50, ALONE = 35

// Who has some explaining to do. A pin that scored nothing and is miles off is
// tried whenever there is one, and nobody is tried twice. Every game gets one
// trial, so if none has come by the last chance, the furthest pin will do.
export function outcast({pins, gain, who, tried = [], first, final, most = 2}) {
  const ids = Object.keys(pins)
  if (first || ids.length < 3 || tried.length >= most) return null
  const able = ids.filter(id => id !== who && !tried.includes(id)).sort((a, b) => gap(pins, who, b) - gap(pins, who, a))
  const lost = able.find(id => !gain[id] && gap(pins, who, id) >= (who ? FAR : ALONE))
  return lost ?? (final && !tried.length ? able.find(id => !gain[id]) ?? able[0] : null) ?? null
}

// About eight cards: people telling the truth, now and then one nobody knows
// the truth of, and then the end of the world.
export function plan(ids, passing, shuffle) {
  const n = ids.length
  const people = passing ? shuffle(ids).slice(0, 4) : n === 3 ? [...shuffle(ids), ...shuffle(ids)] : shuffle(ids)
  const extra = !passing && (n === 4 || n === 5) ? 2 : 1
  const out = people.map(who => ({who}))
  for (let k = extra; k > 0; k--) {
    const at = Math.ceil(people.length * k / (extra + 1)), near = [people[at - 1], people[at]]
    out.splice(at, 0, {who: people.find(id => !near.includes(id)) ?? people[0], open: true})
  }
  return [...out, {last: true}]
}

function begin(s, g) {
  // Somebody who has wandered off would waste a card about them, so theirs is
  // put off for as long as there is another to play, and then dropped.
  const gone = r => r.who && s.here?.length && !s.here.includes(r.who)
  while (s.i < s.rounds.length && gone(s.rounds[s.i])) {
    const k = s.rounds.findIndex((r, j) => j > s.i && !r.last && !gone(r))
    if (k < 0) s.rounds.splice(s.i, 1)
    else [s.rounds[s.i], s.rounds[k]] = [s.rounds[k], s.rounds[s.i]]
  }
  if (s.i >= s.rounds.length) return 'end'
  const now = s.rounds[s.i]
  Object.assign(s, {who: now.who ?? null, open: !!now.open, last: !!now.last, pins: {}, sunk: {}, gain: {}, lone: null, votes: {}, plea: null, judge: null})
  s.card = g.deal(s.last ? 'endings' : s.open ? 'roles' : 'disasters')[0]
  s.card.what = s.card.what.split('{x}').join(g.name(s.who))
  return s.open ? 'turn' : 'place'
}
const onward = (s, g) => { s.i++; return begin(s, g) }
const pay = (s, gain) => { s.gain = gain; for (const [id, n] of Object.entries(gain)) s.points[id] = (s.points[id] || 0) + n }
const pinned = s => Object.keys(s.pins).length
const guessers = (s, g) => g.ids.filter(id => id !== s.who && s.pins[id])
const eaten = s => Object.keys(s.pins).filter(id => !s.gain[id])
const forgiven = s => { const v = Object.values(s.votes); return v.filter(x => x === 'forgive').length * 2 >= v.length }
const court = (s, g) => {
  if (!s.lone) return onward(s, g)
  s.tried.push(s.lone)
  // With one phone there is a single counter of hands instead of a queue.
  s.judge = g.passing ? g.ids.find(id => id !== s.lone) : null
  return 'trial'
}

// How often each two people could have landed together, and how often they did.
function remember(s) {
  const ids = Object.keys(s.pins), truth = s.who && !s.open
  ids.forEach((a, i) => ids.slice(i + 1).forEach(b => {
    if (truth && a !== s.who && b !== s.who) return
    const met = truth ? worth(s.pins[a === s.who ? b : a], s.pins[s.who]) : mutual(s.pins[a], s.pins[b])
    const k = [a, b].sort().join('|'), [yes, n] = s.kin[k] || [0, 0]
    s.kin[k] = [yes + (met ? 1 : 0), n + 1]
  }))
}

// ---- What the screens show ----

const ends = t => t.endsWith('.') ? t : t + '.'
const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1)
const some = (ids, g) => ids.length > 2 ? `${ids.length} of you` : and(ids.map(g.name))
const each = (ids, n) => `+${n}${ids.length > 1 ? ' each' : ''}`
const does = (name, card, p) => `${name} ${and(sides(p).map(k => card[k]))}`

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
  const spots = [], hit = (a, b, w, h) => Math.max(0, w - Math.abs(a.x - b.x)) * Math.max(0, h - Math.abs(a.y - b.y))
  list.forEach((p, i) => {
    const w = p.long * 2.2 + 3
    let best = null
    for (let r = 8; r < 64; r += 2) for (let a = 0; a < 24; a++) {
      const way = Math.PI / 2 + (a % 2 ? 1 : -1) * Math.ceil(a / 2) * Math.PI / 12, spot = {x: at[i].x + Math.cos(way) * r * 1.3, y: at[i].y + Math.sin(way) * r, w}
      const out = Math.max(0, w / 2 - spot.x) + Math.max(0, spot.x + w / 2 - 100) + Math.max(0, 3 - spot.y) + Math.max(0, spot.y - 97)
      const cost = r + a * .15 + out * 30 + 30 * at.reduce((n, f) => n + hit(spot, f, w / 2 + FACE, TALL / 2 + FACE), 0) + 30 * spots.reduce((n, s) => n + hit(spot, s, (w + s.w) / 2 + .6, TALL + .4), 0)
      if (!best || cost < best.cost) best = {...spot, cost}
    }
    spots.push(best)
  })
  return list.map((p, i) => ({x: tenth(at[i].x), y: tenth(at[i].y), lx: tenth(spots[i].x - at[i].x), ly: tenth(spots[i].y - at[i].y), w: spots[i].w}))
}

// `set` pins are already standing; the others fall, each after its own wait.
function pinsOn(s, g, {pins = s.pins, ids = Object.keys(pins), set = () => true, wait = () => 0, mood = () => 'calm', mark = () => '', paid = false} = {}) {
  const all = Object.keys(pins), places = spread(all.map(id => ({...pins[id], long: g.name(id).length + (s.gain[id] ? 5 : 0)})))
  return all.map((id, i) => {
    if (!ids.includes(id)) return ''
    const p = places[i], long = tenth(Math.hypot(p.lx, p.ly))
    const style = `left:${p.x}%;top:${p.y}%;--lx:${p.lx};--ly:${p.ly};--wait:${wait(id)}s;z-index:${Math.round(p.y) + 5};--gx:${tenth(10 - p.x)};--gy:${tenth(88 - p.y)}`
    // The line to a name lies under every pin, so it never crosses out a score.
    return html`${long > 10 ? html`<i class="rod ${set(id) ? '' : 'fall'} ${mark(id)}" style="left:${p.x}%;top:${p.y}%;--long:${long};--turn:${tenth(Math.atan2(p.ly, p.lx) * 57.296)}deg;--wait:${wait(id)}s"></i>` : ''}<div class="pn ${set(id) ? 'set' : 'fall'} ${mark(id)}" data-key="${id}" style="${style}"><i class="sh"></i><div class="up"><span class="hd">${face(g.color(id), mood(id), 60)}</span><b class="tag"><span>${g.name(id)}</span>${paid && s.gain[id] ? html`<em>+${s.gain[id]}</em>` : ''}</b></div></div>`
  })
}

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
const MONSTER = raw(`<svg class="monster" viewBox="0 0 120 100" aria-hidden="true"><g class="rise">
<path d="M70 100q0-26 14-26t14 26zM98 100q0-16 9-16t9 16z" fill="#0f7a6d" stroke="#0d3f42" stroke-width="2.500"/>
<path d="M36 100C42 78 30 66 32 46 34 22 60 12 76 24L92 30Q98 34 92 39L70 44C58 47 62 62 64 78Q65 90 64 100Z" fill="#0f7a6d" stroke="#0d3f42" stroke-width="2.500" stroke-linejoin="round"/>
<path d="M40 100C46 80 36 66 39 50Q44 60 48 74 52 88 50 100Z" fill="#8fd6bd"/>
<path class="jaw" d="M66 45L90 46Q95 50 88 53L68 54Z" fill="#c23f28" stroke="#0d3f42" stroke-width="2.500" stroke-linejoin="round"/>
<path d="M32 44l-10-3 9-6-7-8 11 0-3-10 11 5 2-11 9 9" fill="#e8674c" stroke="#0d3f42" stroke-width="2.500" stroke-linejoin="round"/>
<circle cx="62" cy="29" r="6.500" fill="#fffaf0" stroke="#0d3f42" stroke-width="2"/><circle cx="64" cy="29.500" r="3" fill="#0d3f42"/></g>
<path d="M8 96q8-7 16 0t16 0 16 0 16 0 16 0 16 0 16 0v10H8z" fill="#8fd0c0"/></svg>`)
const PERCH = raw(`<svg class="perch" viewBox="0 0 60 50" aria-hidden="true"><path d="M8 26C14 14 28 14 34 20 36 8 50 8 50 18L58 21 50 23C50 38 34 42 22 38L2 40Z" fill="#fffaf0" stroke="#0d3f42" stroke-width="2.500" stroke-linejoin="round"/><path d="M12 27Q24 20 34 28 26 38 6 35Z" fill="#b9cfc9" stroke="#0d3f42" stroke-width="2"/><path d="M50 18L58 21 50 23Z" fill="#e8674c"/><circle cx="45" cy="16" r="2" fill="#0d3f42"/><path d="M24 39v8M31 38v9" stroke="#c23f28" stroke-width="2.500"/></svg>`)

// The banished wear this beside their name.
const PAL = raw('<svg class="pal" viewBox="18 4 80 52" aria-label="friend of the monster"><path d="M30 56C28 24 58 12 76 24L92 30Q98 34 92 39L70 44Q60 46 60 56Z" fill="#0f7a6d"/><path d="M32 44l-10-3 9-6-7-8 11 0-3-10 11 5 2-11 9 9" fill="#e8674c"/><circle cx="62" cy="29" r="7" fill="#fffaf0"/><circle cx="64" cy="29.500" r="3.500" fill="#0d3f42"/></svg>')

// A long word shrinks its sign rather than breaking it.
const fit = words => Math.min(1, 8.4 / Math.max(...words.split(' ').map(w => w.length))).toFixed(2)

// As large as the panel allows: the longest word has to fit across it.
const big = t => {
  const word = Math.max(...t.split(' ').map(w => w.length))
  return html`<h1 style="--fs:${tenth(Math.min(71 / word, t.length <= 11 ? 10.5 : t.length <= 20 ? 9 : t.length <= 32 ? 7.4 : 6.2))}">${t}</h1>`
}

function scene({card, panel, on, rings, extra, lit = [], cls = ''}) {
  return html`<div class="towel ${cls}"><i class="hem"></i><div class="map">${SEA}<div class="isle"></div><p class="bogname">The Bog</p>
    ${card ? ['n', 's', 'w', 'e'].map(k => html`<p class="sign ${k} ${lit.includes(k) ? 'lit' : ''}" style="--fit:${fit(card[k])}"><span>${card[k]}</span></p>`) : ''}
    ${rings ? html`<svg class="rings" viewBox="0 0 100 100">${rings}</svg>` : ''}${on}${extra || ''}</div>
    <div class="panel">${panel}</div></div>`
}
const standings = (s, g) => html`<ol class="tally">${[...g.players].sort((a, b) => (s.points[b.id] || 0) - (s.points[a.id] || 0)).map(p => html`<li>${face(p.color, 'calm', 40)}${s.pals.includes(p.id) ? PAL : ''}<b>${p.name}</b><span>${s.points[p.id] || 0}</span></li>`)}</ol>`
const round = s => html`<p class="round">${s.i + 1} of ${s.rounds.length}</p>`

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

const goodbye = (s, g) => html`<p class="sub late">And then there is ${g.name(s.lone)}.</p>`
const without = (s, id) => Object.fromEntries(Object.entries(s.gain).filter(([k]) => k !== id))
const paidAt = (gain, n) => Object.keys(gain).filter(id => gain[id] === n)

export default {
  id: 'pin', name: 'Put a Pin in It', tagline: 'A goose is in the kitchen. What does Jo do?',
  min: 3, max: 8, minutes: 7, music,
  decks: {disasters, roles, endings},
  setup(g) {
    const s = {rounds: plan(g.ids, g.passing, g.shuffle), i: 0, points: {}, kin: {}, read: {}, tried: [], pals: [], here: null}
    s.step = begin(s, g)
    return s
  },
  steps: {
    // The aim changes here, so it gets a moment to itself.
    turn: {secs: 5, next: () => 'place', phone: () => ({say: 'Land near each other', hint: 'This time there is no right answer.'}), tv(s, g) {
      const spots = [{x: 70, y: 30}, {x: 80, y: 36}, {x: 70, y: 42}], pins = Object.fromEntries(g.ids.slice(0, 3).map((id, i) => [id, spots[i]]))
      return {sfx: ['bell', 'tick', 'thunk', 'thunk', 'thunk'], body: scene({cls: 'placing', on: pinsOn(s, g, {pins, set: () => false, wait: id => .52 + g.ids.indexOf(id) * .26, mood: () => 'win'}),
        panel: html`<p class="plate">All change</p>${big('Land near each other')}<p class="sub">This time there is no right answer. Pin what the others will say about ${g.name(s.who)}.</p>`})}
    }},

    place: {
      secs: 40,
      wait: (s, g) => g.ids.filter(id => !s.pins[id]),
      act(s, g, pid, {name, value}) {
        if (name !== 'at' || s.pins[pid]) return
        const {bog, ...at} = land(value, g.rand)
        // Kept, so that somebody still in the bog when time runs out has a pin.
        if (bog) { s.sunk[pid] = at; throw new Nope('Glug. That is the bog. Pick a side.') }
        s.pins[pid] = at
      },
      next(s, g) {
        s.pins = {...s.sunk, ...s.pins}
        s.here = Object.keys(s.pins)
        const truth = s.who && !s.open
        if (!pinned(s) || (truth && !s.pins[s.who])) return 'missed'
        remember(s)
        if (s.last) {
          const safe = scoreTogether(s.pins)
          pay(s, Object.fromEntries(s.here.filter(id => safe[id] || s.pals.includes(id)).map(id => [id, LAST])))
          return 'drop'
        }
        pay(s, truth ? scorePerson(s.pins, s.who) : scoreTogether(s.pins))
        s.lone = outcast({pins: s.pins, gain: s.gain, who: truth ? s.who : null, tried: s.tried, first: !s.i, final: !!s.rounds[s.i + 1]?.last, most: g.ids.length === 3 ? 1 : 2})
        if (!truth) return 'drop'
        for (const id of guessers(s, g)) s.read[id] = [(s.read[id]?.[0] || 0) + (s.gain[id] || 0), (s.read[id]?.[1] || 0) + 1]
        return guessers(s, g).length ? 'guesses' : 'truth'
      },
      phone(s, g, pid) {
        if (s.pins[pid]) return {say: 'Pinned', hint: 'Now look up.'}
        const name = g.name(s.who), what = ends(s.card.what)
        const controls = [{kind: 'pad', name: 'at', words: {n: s.card.n, s: s.card.s, e: s.card.e, w: s.card.w}, color: g.color(pid)}]
        if (s.last) return {title: s.pals.includes(pid) ? 'The monster knows you. You are safe.' : `Do not end up alone. +${LAST}`, say: `${what} What do you do?`, controls}
        if (s.open) return {title: 'Land near each other', say: `${what} What will everyone say?`, controls}
        return pid === s.who ? {title: 'Pin the truth. They try to find it.', say: `${what} What do you do?`, controls}
          : {title: `${name} pins the truth. Land near it.`, say: `${what} What does ${name} do?`, controls}
      },
      tv(s, g) {
        const name = g.name(s.who), hero = html`<div class="hero">${face(g.color(s.who), 'wow', 150)}</div>`
        const panel = s.last ? html`<p class="plate">Last card: +${LAST}</p>${big(s.card.what)}<p class="kick">What will everyone do?</p><p class="sub">Pin yourself. Do not end up alone.</p>`
          : s.open ? html`${hero}${big(s.card.what)}<p class="kick">What will everyone say?</p><p class="plate">Land near each other</p>`
          : html`${hero}${big(s.card.what)}<p class="kick">What does ${name} do?</p><p class="sub">${name} pins the truth. Land near it.</p>`
        return {sfx: s.last ? ['boom', 'creak'] : s.open ? 'pop' : 'boom', body: scene({cls: s.last ? 'placing lurk doom' : 'placing', card: s.card, extra: s.last ? MONSTER : '', panel: html`${s.last ? '' : round(s)}${panel}`})}
      },
    },

    missed: {secs: 3.5, next: onward, phone: () => ({}), tv: (s, g) => ({sfx: 'aww', body: scene({card: s.card, panel: s.who && !s.open
      ? html`<p class="kick">${s.card.what}</p>${big(`${g.name(s.who)} never said`)}<p class="sub">We may never know.</p>`
      : html`${big('Nobody pinned it')}<p class="sub">It is still out there.</p>`})})},

    // ---- Landing near each other ----
    drop: {secs: 3.2, next: s => s.last ? 'fate' : 'close', phone: () => ({}), tv: (s, g) => ({
      sfx: ['whoosh', 'tick', 'thunk', 'thunk'],
      body: scene({card: s.card, cls: s.last ? 'lurk doom' : '', extra: s.last ? MONSTER : '', on: pinsOn(s, g, {set: () => false, wait: () => .5}),
        panel: html`${s.last ? '' : html`<div class="hero">${face(g.color(s.who), 'wow', 150)}</div>`}${big(s.card.what)}<p class="kick">${s.last ? 'What will everyone do?' : 'This is what you say.'}</p>`}),
    })},

    close: {
      secs: 7.5, next: court, phone: () => ({}),
      tv(s, g) {
        const top = crowd(s.pins), near = paidAt(s.gain, NEAR), same = paidAt(s.gain, CORNER)
        const mean = k => top.reduce((n, id) => n + s.pins[id][k], 0) / top.length, at = top && {x: mean('x'), y: mean('y')}
        return {sfx: top ? ['pop', 'tada'] : 'aww', body: scene({card: s.card, rings: ropes(s), lit: at ? sides(at) : [],
          on: pinsOn(s, g, {mood: id => s.gain[id] ? 'win' : 'calm', mark: id => s.gain[id] ? 'hot' : '', paid: true}),
          panel: html`<p class="kick">${s.card.what}</p>${big(at ? does(g.name(s.who), s.card, at) : 'Nobody agrees')}<p class="sub">${near.length ? `${some(near, g)} landed close: ${each(near, NEAR)}. ` : ''}${same.length ? `${some(same, g)} gave the same answers, further apart: ${each(same, CORNER)}.` : ''}${at ? '' : 'Not even nearly. No points.'}</p>${s.lone ? goodbye(s, g) : standings(s, g)}`})}
      },
    },

    // ---- The trial ----
    trial: {
      secs: 25, share: true,
      wait: (s, g) => s.judge ? (s.votes[s.judge] ? [] : [s.judge]) : g.ids.filter(id => id === s.lone ? !s.plea : !s.votes[id]),
      act(s, g, pid, {name, value}) {
        if (pid === s.lone) { if (!s.plea && value === true && (name === 'done' || name === 'quiet')) s.plea = name; return }
        if (name !== 'verdict' || s.votes[pid] || (s.judge && pid !== s.judge)) return
        if (value !== 'forgive' && value !== 'banish') throw new Nope('Forgive or banish?')
        s.votes[pid] = value
      },
      next(s) { if (forgiven(s)) pay(s, {[s.lone]: NEAR}); else { s.gain = {}; s.pals.push(s.lone) } return 'verdict' },
      phone(s, g, pid) {
        const name = g.name(s.lone), says = does(g.name(s.who), s.card, s.pins[s.lone])
        if (pid === s.lone) return s.plea ? {say: s.plea === 'done' ? 'Well said' : 'Fair enough', hint: 'Let us see.'} : {title: 'You are on trial. Out loud, if you like.', say: `Why would you say ${says}?`, hint: `Forgiven: +${NEAR}. Banished: the sea monster takes you in, and cannot eat you on the last card.`, controls: [{kind: 'button', name: 'done', label: 'That is my case'}, {kind: 'button', name: 'quiet', label: 'No comment', quiet: true}]}
        if (s.votes[pid]) return {say: s.votes[pid] === 'forgive' ? 'How kind' : 'Out to sea'}
        const options = [{id: 'forgive', label: 'Forgive', sub: `${name} gets +${NEAR}`}, {id: 'banish', label: 'Banish', sub: `The sea monster takes ${name} in, and cannot eat ${name} on the last card`}]
        return s.judge ? {say: 'Hands up to forgive', hint: `Hear ${name} out first, or not. A tie forgives.`, controls: [{kind: 'choose', name: 'verdict', options}]}
          : {title: `${name} is on trial`, say: `“${says}”?`, hint: `Hear ${name} out. A tie forgives.`, controls: [{kind: 'choose', name: 'verdict', options}]}
      },
      tv(s, g) {
        const name = g.name(s.lone), far = gap(s.pins, s.open ? null : s.who, s.lone) >= (s.open ? ALONE : FAR)
        return {sfx: 'ghost', music: null, bare: g.passing, body: scene({cls: 'placing lurk trial', card: s.card, extra: MONSTER, lit: sides(s.pins[s.lone]),
          on: pinsOn({...s, gain: {}}, g, {mood: id => id === s.lone ? 'wow' : 'calm', mark: id => id === s.lone ? 'lone' : 'dim'}),
          panel: html`<div class="hero">${face(g.color(s.lone), s.plea === 'quiet' ? 'calm' : 'wow', 150)}</div>${big(s.plea === 'quiet' ? 'No comment' : s.plea ? 'What do we think?' : `Explain, ${name}`)}<p class="kick">“${does(g.name(s.who), s.card, s.pins[s.lone])}”?</p><p class="sub">${far ? `${name} was a long way from ${s.open ? 'the rest' : 'the truth'}.` : `Somebody has to explain, and it is ${name}.`}</p><p class="deal"><b>Forgive</b> +${NEAR} for ${name}</p><p class="deal"><b>Banish</b> Joins the monster, and is safe on the last card</p>`})}
      },
    },

    verdict: {secs: 7, next: onward, phone: () => ({}), tv(s, g) {
      const ok = forgiven(s), v = Object.values(s.votes), yes = v.filter(x => x === 'forgive').length, name = g.name(s.lone)
      const tally = s.judge || !v.length ? '' : `${Math.max(yes, v.length - yes)} to ${Math.min(yes, v.length - yes)}. `
      return {sfx: ok ? ['gavel', 'tick', 'honk', 'tada'] : ['gavel', 'tick', 'tick', 'whoosh', 'tick', 'tick', 'splat', 'laugh'], body: scene({card: s.card, cls: ok ? 'mercy' : 'lurk gulp',
        on: pinsOn(s, g, {mood: id => id === s.lone ? (ok ? 'win' : 'wow') : 'calm', mark: id => id === s.lone ? (ok ? 'kept' : 'eaten') : 'dim', paid: ok}),
        extra: ok ? html`<div class="land" style="left:${s.pins[s.lone].x}%;top:${s.pins[s.lone].y}%">${PERCH}</div>` : MONSTER,
        panel: html`${big(ok ? 'Forgiven' : 'Banished')}<p class="sub">${ok ? `${tally}${tally && yes * 2 === v.length ? 'A tie forgives' : 'Fair point'}: +${NEAR} for ${name}.` : `${tally}${name} lives with the monster now. It cannot eat ${name} on the last card.`}</p>${standings(s, g)}`})}
    }},

    // ---- The last card ----
    // Everybody alone goes in, one after another. A friend of the monster does not.
    fate: {secs: s => 8 + eaten(s).length * .4, next: onward, phone: () => ({}), tv(s, g) {
      const together = scoreTogether(s.pins), gone = eaten(s), safe = Object.keys(s.gain).filter(id => together[id]), spared = Object.keys(s.gain).filter(id => !together[id])
      return {music: null, sfx: gone.length ? ['drum', 'tick', 'tick', 'tick', 'tick', 'whoosh', ...gone.flatMap(() => ['splat', 'tick']), 'laugh'] : ['drum', 'tick', 'tick', 'tick', 'tada', 'win'], body: scene({card: s.card, cls: gone.length ? 'lurk doom feast' : 'lurk doom', extra: MONSTER, rings: ropes(s),
        on: pinsOn(s, g, {mood: id => s.gain[id] ? 'win' : 'wow', wait: id => tenth(Math.max(0, gone.indexOf(id)) * .52), mark: id => s.gain[id] ? 'hot' : 'eaten', paid: true}),
        panel: html`${big(!gone.length ? 'Everybody lives' : !Object.keys(s.gain).length ? 'The monster is full' : `Goodbye, ${gone.length > 2 ? `${gone.length} of you` : and(gone.map(g.name))}`)}<p class="sub">${safe.length ? `${some(safe, g)} stuck together: +${LAST} each.` : 'Nobody stuck together.'}</p>${spared.length ? html`<p class="sub">The monster knows ${and(spared.map(g.name))}: ${each(spared, LAST)}.</p>` : ''}${standings(s, g)}`})}
    }},

    // ---- The truth about somebody ----
    guesses: {secs: (s, g) => fallsAt(guessers(s, g).length) + .9, next: () => 'truth', phone: () => ({}), tv(s, g) {
      const ids = guessers(s, g)
      return {sfx: ['whoosh', 'tick', ...ids.flatMap(() => ['thunk', 'tick', 'tick'])], body: scene({card: s.card,
        on: pinsOn(s, g, {ids, set: () => false, wait: id => fallsAt(ids.indexOf(id))}),
        panel: html`<div class="hero">${face(g.color(s.who), 'calm', 150)}</div>${big(s.card.what)}<p class="kick">This is what you think.</p>`})}
    }},

    truth: {secs: 9, next: court, phone: () => ({}), tv(s, g) {
      const others = without(s, s.who), near = paidAt(others, NEAR), same = paidAt(others, CORNER), at = s.pins[s.who], name = g.name(s.who)
      const why = [near.length && `${some(near, g)} landed close: ${each(near, NEAR)}.`, same.length && `${some(same, g)} had it right, further off: ${each(same, CORNER)}.`, s.gain[s.who] && `${name} was found: +${s.gain[s.who]}.`].filter(Boolean).join(' ')
      return {music: null, sfx: ['drum', 'tick', 'tick', 'tick', 'tick', 'tick', 'thunk', 'boom', why ? 'tada' : 'aww'], body: scene({card: s.card, cls: 'telling', rings: ring(at), lit: sides(at),
        on: pinsOn(s, g, {set: id => id !== s.who, wait: () => 1.5, mood: id => id === s.who || s.gain[id] ? 'win' : 'wow', mark: id => id === s.who ? 'star' : s.gain[id] ? 'hot' : '', paid: true}),
        panel: html`<p class="kick">${s.card.what}</p><div class="hush" aria-hidden="true">${face(g.color(s.who), 'calm', 150)}${big(`And ${name}?`)}</div><div class="told">${big(does(name, s.card, at))}<p class="sub">${why || (guessers(s, g).length ? 'Nobody saw that coming. No points.' : 'Nobody guessed.')}</p>${s.lone ? goodbye(s, g) : standings(s, g)}</div>`})}
    }},
  },
  // Each line is said only when the evening bears it out.
  results(s, g) {
    const lines = [], pairs = Object.entries(s.kin).map(([k, [yes, n]]) => ({yes, n, names: and(k.split('|').map(g.name))}))
    const best = pairs.filter(p => p.yes > 1).sort((a, b) => b.yes - a.yes || a.n - b.n)[0], worst = pairs.filter(p => p.n > 1 && !p.yes).sort((a, b) => b.n - a.n)[0]
    const said = [best && `${best.names} landed together ${best.yes} times. Same island.`, worst && `${worst.names} never once did, and should not plan a trip together.`].filter(Boolean)
    if (!best && worst) said[0] = `${worst.names} never once agreed, and should not plan a trip together.`
    if (said.length) lines.push(said.join(' '))
    const reads = Object.entries(s.read).filter(([, [, n]]) => n >= 2).map(([id, [sum, n]]) => [sum / n, id]).sort((a, b) => b[0] - a[0])
    if (reads[0]?.[0] >= CORNER && reads[0][0] > (reads[1]?.[0] ?? 0)) lines.push(`${g.name(reads[0][1])} knows you all best.`)
    return {points: Object.fromEntries(g.ids.map(id => [id, s.points[id] || 0])), lines}
  },
}
