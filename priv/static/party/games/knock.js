// Knock Once. Two ghosts share one teaspoon on a table of picture symbols and
// lead the living, who shout, to a secret word. The spoon hangs between the two
// pulls and means nothing there. Only when both ghosts rest on the same picture
// does it land, with a knock, and is the picture written down. So they have to
// agree, without a sound, and neither can be made to say what they did not mean.
// Late in the night, for one word, each ghost has a different word: only one of
// them need be found, and it pays its own ghost double.
//
// One candle burns through the whole game. Every spirit costs it some wax,
// least when the word is found. Once it is out, each word missed lets a freed
// spirit back in, so the number of words never changes and everybody haunts
// equally often.
import {html, raw, list, count, Nope} from '../kit.js'
import {face} from '../faces.js'
import {symbols, things, moments, feelings} from '../content/knock.js'

const DECKS = ['things', 'moments', 'feelings']
const KINDS = ['A person, place or thing', 'Something that happens', 'A feeling or a mood']
const PRIZE = 100, HIDDEN = 50 // more, when Aunt Maud has hidden the easy picture

// Who haunts when, as seats. Everyone is a ghost equally often, and from five
// players up never twice running. (With four that would fix the pairs for good.)
// With five or six the sum only comes out if somebody haunts alone once.
const PAIRS = {
  4: '01 23 02 13 03 12 01 23',
  5: '01 23 04 12 34 02 3 14',
  6: '01 23 45 0 12 5 34',
  7: '01 23 45 60 12 34 56',
  8: '01 23 45 67 02 13 46 57',
}
// One ghost at a time: three players would leave a single guesser, and one
// phone has room for one finger.
const SOLO = {3: 6, 4: 8, 5: 5, 6: 6, 7: 7, 8: 8}

const shifts = g => {
  const n = g.ids.length
  if (n > 3 && !g.passing) return PAIRS[n].split(' ').map(p => [...p].map(i => g.ids[i]))
  return Array.from({length: SOLO[n]}, (_, i) => [g.ids[i % n]])
}

// Where everything lies on the table, as shares of its width and height. Phones
// and the TV both read this, so a finger on the tooth is the spoon on the tooth.
const FIXED = [['Yes', .08, .1], ['No', .92, .1], ['Nearly', .09, .9], ['Way off', .91, .9], ['Bigger', .09, .5], ['Smaller', .91, .5]]
const SPOTS = [[.29, .1], [.5, .1], [.71, .1], [.1, .3], [.3, .3], [.5, .3], [.7, .3], [.9, .3], [.29, .5], [.71, .5], [.1, .7], [.3, .7], [.5, .7], [.7, .7], [.9, .7], [.29, .9], [.5, .9], [.71, .9]]
const PLACES = [...FIXED.map(([, x, y]) => [x, y]), ...SPOTS]
const WIDE = 1.35 // the table is this much wider than it is high
const far = (a, b) => Math.hypot((a[0] - b[0]) * WIDE, a[1] - b[1])
const near = at => {
  const best = PLACES.reduce((b, p, i) => far(p, at) < far(PLACES[b], at) ? i : b, 0)
  return far(PLACES[best], at) < .095 ? best : null
}

// ---- Rules

const job = s => s.jobs[s.i]
const partner = (s, pid) => job(s).ghosts.find(id => id !== pid)
const living = (s, g) => g.ids.filter(id => !job(s).ghosts.includes(id))
const dark = s => s.wax <= 0

function deal(s, g) {
  s.i++
  const {help: helps, bar} = job(s)
  const others = g.shuffle(Object.keys(symbols).filter(k => !helps.includes(k) && !bar.includes(k)))
  Object.assign(s, {
    board: g.shuffle([...helps, ...others.slice(0, SPOTS.length - helps.length)]),
    at: [.5, .5], pull: {}, pick: {}, from: {}, on: null, beats: 0, alone: {}, trail: [], claim: null, done: false, back: false, ears: [], cameBack: false,
    samples: 0, shown: null,
  })
}

// Where a ghost is shown: on the picture once it has picked one, or its finger.
const place = (s, id) => s.pick[id] == null ? s.pull[id] : PLACES[s.pick[id]]

// A finger picks a picture by resting on it, which the phone reports, and lets
// go of it by leaving. The spoon lands when every ghost has picked the same one.
function drag(s, g, pid, value) {
  const x = value?.x, y = value?.y
  if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Nope('Put a finger on the table.')
  const cut = v => Math.round(Math.max(0, Math.min(1, v)) * 1000) / 1000
  const {ghosts} = job(s), here = [cut(x), cut(y)], over = near(here), before = s.pick[pid] ?? null
  s.pull[pid] = here
  if (value.rest === true) s.pick[pid] = over
  else if (over !== before) s.pick[pid] = null

  // A partner who has left must not strike the other dumb. Their phone may say
  // so; if not, their silence does, sooner when they never touched the table.
  if (value.rest === true && over !== before) for (const id of ghosts) if (id !== pid) s.alone[id] = (s.alone[id] || 0) + 1
  s.alone[pid] = 0
  const present = id => id === pid || (g.players.find(p => p.id === id)?.online && (s.alone[id] || 0) < (s.pull[id] ? 5 : 3))
  const need = ghosts.filter(present), pulls = need.filter(id => s.pull[id])
  for (const id of ghosts) if (!need.includes(id)) { delete s.pull[id]; delete s.pick[id] }
  const picks = need.map(id => s.pick[id] ?? null)
  const on = picks.every(p => p === picks[0]) ? picks[0] : null
  if (on !== null && on !== s.on) {
    s.beats++
    if (s.trail.at(-1) !== on) s.trail = [...s.trail, on].slice(-7)
  }
  const news = on !== s.on || before !== s.pick[pid]
  s.on = on
  s.at = on !== null ? PLACES[on] : [0, 1].map(k => cut(pulls.reduce((sum, id) => sum + s.pull[id][k], 0) / pulls.length))
  // The TV moves with every sample. The ghosts' phones hear of one in four, and
  // of everything that matters: a pointer is not worth a flood of messages.
  if (s.samples++ % 4 === 0 || news || value.rest === true) s.shown = {at: s.at, pull: Object.fromEntries(pulls.map(id => [id, place(s, id)])), on, beats: s.beats}
}

// One ghost asks to give up and the other agrees. A ghost alone needs nobody.
function giveUp(s, pid) {
  if (s.claim) { if (s.claim.by !== pid) s.done = true; return }
  s.claim = {by: pid, what: 'pass'}
  if (job(s).ghosts.length === 1) s.done = true
}

// Whoever the ghost named, as a list: one of them, or all of them at once.
const named = (s, g, value) => {
  const alive = living(s, g)
  if (value !== 'all' && !alive.includes(value)) throw new Nope('Pick somebody who was shouting.')
  return value === 'all' ? alive : [value]
}

// Wax is counted out of 100 for a game of any length. A game with every word
// found ends on a stump of 40; two in three found ends about when it goes out.
const burn = (s, n) => { s.was = s.wax; s.wax = Math.max(0, Math.round(s.wax - n * 10 / s.jobs.length)) }

function free(s, g) {
  const {ghosts, twin} = job(s), prize = PRIZE + (hidden(s) ? HIDDEN : 0), {ears} = s
  s.gains = [
    ...ears.map(id => ({id, n: ears.length > 1 ? prize / 2 : prize, why: ears.length > 1 ? 'shared it' : 'said it first'})),
    ...ghosts.map(id => twin && id === s.claim.by ? {id, n: prize, why: 'own word, double'} : {id, n: prize / 2, why: 'was a ghost'}),
  ]
  if (ears.length === 1) s.heard[ears[0]] = (s.heard[ears[0]] || 0) + 1
  for (const {id, n} of s.gains) s.points[id] += n
  s.freed++
  // Found in the dark, a word lights the candle again.
  if (dark(s)) burn(s, -12); else burn(s, 6)
}

function lose(s) {
  if (dark(s) && s.freed) { s.freed--; s.cameBack = true }
  burn(s, s.claim?.what === 'pass' ? 14 : 20)
}

const onward = (s, g) => {
  if (s.i + 1 >= s.jobs.length) return 'dawn'
  deal(s, g)
  return 'call'
}

// ---- Pictures

const svg = Object.fromEntries(Object.entries(symbols).map(([id, [, fill, stroke, cut]]) =>
  [id, raw(`<svg viewBox="0 0 100 100" aria-hidden="true"><path class="f" d="${fill}"/><path class="l" d="${stroke}"/><path class="c" d="${cut}"/></svg>`)]))

const MOTH = '<svg viewBox="0 0 40 30"><g class="wings"><path d="M20 14C12 0 2 2 1 8C1 16 10 18 18 17C10 20 9 27 14 28C18 27 20 22 20 18C20 22 22 27 26 28C31 27 30 20 22 17C30 18 39 16 39 8C38 2 28 0 20 14Z"/></g></svg>'
const SPOON = raw('<svg viewBox="0 0 60 260"><defs><linearGradient id="brass"><stop offset="0" stop-color="#7a5418"/><stop offset=".35" stop-color="#ffe3a0"/><stop offset=".6" stop-color="#d59a35"/><stop offset="1" stop-color="#6b4712"/></linearGradient></defs><path d="M30 2C50 2 57 26 55 46C53 68 42 78 35 84L34 214C44 222 46 246 30 257C14 246 16 222 26 214L25 84C18 78 7 68 5 46C3 26 10 2 30 2Z" fill="url(#brass)" stroke="#3a2608" stroke-width="2.5"/><path d="M30 12C43 12 48 30 46 45C44 60 36 68 30 70C24 68 16 60 14 45C12 30 17 12 30 12Z" fill="#8a611f"/><path d="M20 26C22 19 27 17 31 18" fill="none" stroke="#fff3cf" stroke-width="4" stroke-linecap="round"/><path d="M30 224L34 234 30 246 26 234Z" fill="#7a5418"/></svg>')

const MOUTH = {stern: 'M50 97H70', pleased: 'M50 95Q60 102 70 95', cross: 'M50 99Q60 92 70 99'}
// Aunt Maud. Her eyes follow the spoon, and in the dark they are all there is.
const maud = (look = [-.4, .5], mood = 'stern') => html`<div class="maud"><svg viewBox="0 0 120 160" aria-hidden="true">
  <ellipse cx="60" cy="72" rx="58" ry="70" fill="#b98a35"/><ellipse cx="60" cy="72" rx="53" ry="65" fill="#5d4013"/><ellipse cx="60" cy="72" rx="50" ry="62" fill="#e2b557"/><ellipse cx="60" cy="72" rx="47" ry="59" fill="#10251b"/>
  <clipPath id="oval"><ellipse cx="60" cy="72" rx="47" ry="59"/></clipPath>
  <g class="sitter" clip-path="url(#oval)"><path d="M4 140C8 116 34 110 48 106H72C86 110 112 116 116 140Z" fill="#070b09"/><path d="M50 92H70V112H50Z" fill="#a9b790"/><path d="M42 106Q46 112 51 107Q55 113 60 108Q65 113 69 107Q74 112 78 106L74 116Q60 124 46 116Z" fill="#dfe3c4"/>
  <circle cx="60" cy="19" r="12" fill="#39423a"/><path d="M29 66C24 34 42 24 60 24S96 34 91 66C88 54 82 44 60 38C38 44 32 54 29 66Z" fill="#39423a"/><path d="M34 60C34 44 46 38 60 38S86 44 86 60C86 88 74 106 60 106S34 88 34 60Z" fill="#c9d2a8"/><path d="M60 26V38M44 32Q40 40 36 52M76 32Q80 40 84 52" stroke="#1d241e" stroke-width="1.6" fill="none"/>
  <path d="M42 56Q48 50 55 54M65 54Q72 50 78 56" stroke="#39423a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M60 66L56 84Q60 87 64 84" stroke="#74805a" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="${MOUTH[mood]}" stroke="#5a2f2a" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M42 80Q45 86 44 92M78 80Q75 86 76 92" stroke="#94a075" stroke-width="1.6" fill="none"/><ellipse cx="60" cy="120" rx="6" ry="7" fill="#e2b557"/><ellipse cx="60" cy="120" rx="3.4" ry="4.4" fill="#6f1f1c"/></g>
  <g class="eyes"><ellipse cx="49" cy="66" rx="7" ry="5.4" fill="#fbf7dd"/><ellipse cx="71" cy="66" rx="7" ry="5.4" fill="#fbf7dd"/><g class="pupils" style="transform:translate(${(look[0] * 4).toFixed(1)}px,${(look[1] * 2.6).toFixed(1)}px)"><circle cx="49" cy="66" r="3" fill="#0b120d"/><circle cx="71" cy="66" r="3" fill="#0b120d"/></g></g>
  <path d="M34 140H86L90 148 86 156H34L30 148Z" fill="#b98a35"/></svg><b>Aunt Maud</b></div>`

const candle = (from, to, secs, cls = '') => html`<div class="candle ${to <= 0 && (from <= 0 || !secs) ? 'out' : ''} ${cls}" style="--from:${from / 100};--to:${to / 100};--secs:${secs || 1.4}s"><i class="glow"></i><i class="moth a">${raw(MOTH)}</i><i class="moth b">${raw(MOTH)}</i><i class="flame"></i><i class="wax"></i><i class="stick"></i></div>`

const HATS = ['<path d="M34 22H66L63 2H37ZM24 22H76V28H24Z"/>', '<path d="M22 34C22 8 78 8 78 34C66 24 34 24 22 34Z"/><path d="M62 10L74 2 72 16Z"/>', '<path d="M26 26C34 4 62 0 90 22C76 20 72 20 72 28Z"/><circle cx="91" cy="24" r="5"/>', '<path d="M30 60Q40 52 50 60Q60 52 70 60Q62 70 50 64Q38 70 30 60Z"/>']
const spirit = i => html`<svg class="spirit" viewBox="0 0 100 120" aria-hidden="true"><path class="sheet" d="M18 112V52C18 28 32 14 50 14S82 28 82 52V112L71 100 60 112 50 100 40 112 29 100Z"/><circle cx="39" cy="46" r="5"/><circle cx="61" cy="46" r="5"/><ellipse cx="50" cy="${i % 4 === 3 ? 74 : 62}" rx="4" ry="5"/><g class="hat">${raw(HATS[i % 4])}</g></svg>`

const spook = (g, id, size = 90) => html`<figure class="spook" data-key="${id}" style="--c:${g.color(id)}"><svg viewBox="0 0 100 60" aria-hidden="true"><path d="M8 0H92C92 26 84 34 88 58C76 40 68 40 62 56C56 38 46 38 40 56C34 40 26 40 14 58C18 34 8 26 8 0Z"/></svg>${face(g.color(id), 'calm', size)}<figcaption>${g.name(id)}</figcaption></figure>`

// Every point has a name, a reason and a running total beside it.
const gained = (s, g) => html`<ul class="gains ${s.gains.length > 4 ? 'many' : ''}">${s.gains.map(({id, n, why}) => html`<li>${face(g.color(id), 'done', 60)}<b>${g.name(id)}</b><span>${why}</span><em>+${n}</em><small>${s.points[id]} in all</small></li>`)}</ul>`
const standing = (s, g) => html`<ul class="standing">${[...g.ids].sort((a, b) => s.points[b] - s.points[a]).map(id => html`<li>${face(g.color(id), 'calm', 40)}<b>${g.name(id)}</b><em>${s.points[id]}</em></li>`)}</ul>`

// The living, by name, for a ghost to press. The order never changes, so a
// thumb can learn it.
const shouters = (s, g, label, not) => {
  const alive = living(s, g), others = alive.filter(id => id !== not)
  return {kind: 'choose', name: 'who', label, options: [...others.map(id => ({id, label: g.name(id), color: g.color(id)})), {id: 'all', label: alive.length === 2 ? 'Both at once' : 'All at once'}]}
}

// The parlour itself: candle on the left, Aunt Maud on the right, and whatever
// is happening in between.
const parlour = (middle, {light, side = '', look, mood, cls = ''} = {}) => html`<div class="room ${cls}">${light}<div class="middle">${middle}</div><aside class="wall">${maud(look, mood)}${side}</aside></div>`
const still = s => candle(s.wax, s.wax)

const WINDOW = '<path class="night" d="M10 10H130V150H10Z"/><circle class="moon" cx="100" cy="42" r="17"/><path class="frame" d="M4 4H136V156H4ZM12 12V74H66V12ZM74 12V74H128V12ZM12 82V148H128V82Z"/><path class="frame" d="M0 154H140V166H0Z"/>'
const CHAIR = '<path class="wing" d="M14 160V84C6 82 2 70 8 62C14 56 24 58 26 66V30C26 8 114 8 114 30V66C116 58 126 56 132 62C138 70 134 82 126 84V160H112V150H28V160Z"/><path class="seat" d="M32 98H108V128H32Z"/>'

// With two words on the table, the one that counts is that of the ghost who
// heard it.
const wordOf = (s, pid) => job(s).twin && pid === job(s).ghosts[1] ? job(s).twin.word : job(s).word
const word = s => wordOf(s, s.claim?.by)
const hidden = s => job(s).bar.length > 0
const size = s => job(s).twin ? 'two different words' : ['', 'one word', 'two words', 'three words', 'four words', 'five words'][word(s).split(/[ -]/).length]
const names = (g, ids) => list(ids.map(g.name))
const called = (g, ids) => ids.length < 2 ? names(g, ids) : ids.length === 2 ? 'both of them' : 'all of them'

// Adrift it lies along the row; once it lands it lies beside its picture, in the gap between two rows.
// A word is wider than a picture, so what sits at a picture's corner has to sit
// above a word.
const onWord = at => { const i = near(at); return i !== null && i < FIXED.length }
const hung = ([x, y], on) => html`<i class="spoon ${on ? 'landed' : 'adrift'}" style="left:${x * 100}%;top:${y * 100}%;rotate:${on ? (x > .5 ? 1 : -1) * (y > .8 ? 116 : 64) : 90 + Math.round((x - .5) * 30)}deg">${SPOON}</i>`

function table(s, g) {
  const ghosts = job(s).ghosts, landed = s.on !== null
  const pulls = ghosts.filter(id => s.pull[id]), spot = Object.fromEntries(ghosts.map(id => [id, place(s, id) || s.at]))
  const strain = pulls.length > 1 && far(s.pull[pulls[0]], s.pull[pulls[1]]) > .5
  return html`<div class="board">
    ${FIXED.map(([label, px, py], i) => html`<b class="m ${s.on === i ? 'lit' : ''}" style="left:${px * 100}%;top:${py * 100}%">${label}</b>`)}
    ${s.board.map((id, i) => html`<i class="m ${s.on === i + FIXED.length ? 'lit' : ''}" style="left:${SPOTS[i][0] * 100}%;top:${SPOTS[i][1] * 100}%">${svg[id]}</i>`)}
    <svg class="threads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${landed ? '' : pulls.map(id => html`<path d="M${spot[id][0] * 100} ${spot[id][1] * 100}L${s.at[0] * 100} ${s.at[1] * 100}" stroke="${g.color(id)}"/>`)}</svg>
    ${ghosts.map((id, i) => html`<i class="pull ${i ? 'right' : ''} ${onWord(spot[id]) ? 'over' : ''}" data-key="${id}" style="left:${spot[id][0] * 100}%;top:${spot[id][1] * 100}%" ${s.pull[id] ? '' : html`hidden`}>${face(g.color(id), landed ? 'done' : strain ? 'wow' : 'calm', 50)}</i>`)}
    ${hung(s.at, landed)}
  </div>
  <ol class="trail">${s.trail.map((n, i) => html`<li class="${i === s.trail.length - 1 ? 'last' : ''}">${n < FIXED.length ? html`<b>${FIXED[n][0]}</b>` : svg[s.board[n - FIXED.length]]}</li>`)}</ol>`
}

// Two pictures, two ghosts who want different ones, and what happens when one
// of them gives way.
const lesson = (g, [a, b]) => html`<div class="lesson" aria-hidden="true"><i class="m one">${svg.moon}</i><i class="m two">${svg.bed}</i><i class="pull a">${face(g.color(a), 'calm', 60)}</i><i class="pull b">${face(g.color(b), 'calm', 60)}</i><i class="spoon">${SPOON}</i></div>`

// What moves on a ghost's phone: the spoon, and the other ghost.
function live(s, g, pid) {
  const {at, pull, on, beats} = s.shown || {at: s.at, pull: {}, on: null, beats: 0}
  const spot = ([x, y]) => ({x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100})
  return {
    dots: [
      {...spot(at), kind: on === null ? 'tip' : `tip landed ${at[0] > .5 ? '' : 'left'}`},
      ...job(s).ghosts.filter(id => id !== pid && pull[id]).map(id => ({...spot(pull[id]), kind: onWord(pull[id]) ? pull[id][1] < .3 ? 'other under' : 'other over' : 'other', label: [...g.name(id)][0], color: g.color(id)})),
    ],
    lit: on, beat: beats,
  }
}

// The table, the room round it and one line underneath.
function seance(s, g, light, banner) {
  const [x, y] = s.at
  return html`${banner ? html`<p class="claim">${banner}</p>` : html`<p class="plaque">${KINDS[job(s).level]}, ${size(s)}.${hidden(s) ? ' The easiest picture is hidden.' : ''}</p>`}${parlour(table(s, g), {
    light, look: [x * .9 - 1, y * 1.6 - .5], cls: 'haunting', mood: hidden(s) ? 'pleased' : 'stern',
    side: html`<div class="spooks">${job(s).ghosts.map(id => spook(g, id, 50))}</div>`,
  })}`
}

function house(s) {
  const n = s.jobs.length, cols = Math.ceil(n / 2), gap = 200 / cols
  const spots = Array.from({length: n}, (_, i) => [20 + gap * (i % cols + .5), i < cols ? 74 : 122])
  return html`<svg class="house" viewBox="0 0 240 200" aria-hidden="true"><circle class="moon" cx="204" cy="26" r="16"/>
    <path class="lawn" d="M-400 196H640V420H-400Z"/><path class="wall" d="M12 56L30 34H58V14H74V34H166V14H182V34H210L228 56V60H220V196H20V60H12Z"/><path class="line" d="M20 104H220M20 60H220"/><path class="porch" d="M104 196V164C104 150 136 150 136 164V196Z"/>
    ${spots.map(([x, y], i) => html`<g transform="translate(${x.toFixed(1)} ${y})"><path class="${i < s.freed ? 'pane' : 'pane on'}" d="M-11 24V2C-11 -10 11 -10 11 2V24Z"/>${i < s.freed ? '' : html`<path class="who" d="M-7 24V8C-7 -3 7 -3 7 8V24Z"/><path class="who-eyes" d="M-2.6 7V8.4M2.6 7V8.4"/>`}<path class="line" d="M0 -7V24M-11 8H11"/></g>`)}
    ${Array.from({length: s.freed}, (_, i) => html`<g transform="translate(${(196 - i * 15.5).toFixed(1)} ${8 + (i * 7) % 17})"><path class="flying" style="--i:${i}" d="M-5 14V4C-5 -4 5 -4 5 4V14L2 11 0 14 -2 11Z"/></g>`)}</svg>`
}

const verdict = s => {
  const left = s.jobs.length - s.freed
  if (!left) return 'Nobody is left but Aunt Maud.'
  if (!s.freed) return 'They are all staying. They would like supper at seven.'
  return left === 1 ? 'One is still in there, in the good chair.' : `${left} are still in there, and only one good chair.`
}
const only = (s, pid) => { if (!job(s).ghosts.includes(pid)) throw new Nope('You are alive. Shout instead.') }

export default {
  id: 'knock', name: 'Knock Once', tagline: 'Two silent ghosts share one teaspoon',
  min: 3, max: 8, minutes: 8,
  music: {bpm: 58, voices: [
    {type: 'sine', gain: .3, len: 14, attack: .4, notes: '33 . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 32 . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .'},
    {type: 'triangle', gain: .16, len: 5, cut: 1500, notes: '. . . . 69 . 72 . . . . . . . . . . . . . . . . . 76 . . . . . . . . . . . 68 . 71 . . . . . . . . . . . . . 65 . 64 . . . . . . . . . . . . .'},
    {type: 'square', gain: .025, len: 1.2, cut: 2600, notes: '. . . . . . . . . . . . . . . . 81 . 80 . 81 . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .'},
  ], drums: {wood: 'x...............'}},
  decks: {things, moments, feelings},

  setup(g) {
    const turns = shifts(g), n = turns.length
    const levels = turns.map((_, i) => Math.floor(i * 3 / n))
    const twist = turns.findLastIndex((ghosts, i) => levels[i] === 1 && ghosts.length > 1)
    const cards = DECKS.map((d, l) => g.deal(d, levels.filter(x => x === l).length + (l === 1 && twist >= 0 ? 1 : 0)))
    const s = {
      step: 'intro', i: -1, wax: 100, was: 100, freed: 0, gains: [], heard: {},
      points: Object.fromEntries(g.ids.map(id => [id, 0])),
      jobs: turns.map((ghosts, i) => {
        const level = levels[i], card = () => { const {word, help, bar} = cards[level].pop(); return {word, help, bar} }
        if (i !== twist) return {...card(), ghosts, level, twin: null}
        // Two words are hard enough to tell apart with every picture there.
        const [a, b] = [card(), card()].map(({word, help, bar}) => ({word, help: [...bar, ...help].slice(0, 6)}))
        return {word: a.word, help: [...new Set([...a.help, ...b.help])], bar: [], ghosts, level, twin: {word: b.word}}
      }),
    }
    deal(s, g)
    return s
  },

  steps: {
    intro: {
      secs: 9, next: s => job(s).ghosts.length > 1 ? 'lesson' : 'call', phone: () => ({}),
      tv: s => ({sfx: 'ghost', body: parlour(html`<h2 class="huge">Every ghost has a secret word</h2><p class="say">Shout the word, and the ghost is free to leave. It cannot speak. It can only point at pictures with a teaspoon.</p>`, {light: still(s), cls: 'opening'})}),
    },
    lesson: {
      secs: 8, next: () => 'call', phone: () => ({}),
      tv: (s, g) => ({sfx: 'knock', body: parlour(html`${lesson(g, job(s).ghosts)}<h2>Two ghosts, one spoon</h2><p class="say">It lands only where they both point.</p>`, {light: still(s), look: [-.8, .8]})}),
    },

    call: {
      secs: s => job(s).twin ? 9 : 6, next: (s, g) => g.passing ? 'peek' : 'haunt',
      phone(s, g, pid) {
        const {ghosts, twin, level} = job(s)
        if (!ghosts.includes(pid)) return {title: 'You are alive', say: 'Get ready to shout'}
        if (twin) return {title: 'Your own word is', say: wordOf(s, pid).toUpperCase(), hint: `${g.name(partner(s, pid))} has a different word. Only one of them will be found, and it pays its own ghost double.`}
        return {title: 'You are a ghost. The word is', say: word(s).toUpperCase(), hint: level ? 'Not a sound. If they say the same idea in other words, it counts.' : 'Not a sound. The spoon is in the middle of your board, on the next screen.'}
      },
      tv(s, g) {
        const {ghosts, twin, level} = job(s), who = names(g, ghosts)
        return {sfx: 'knock', look: dark(s) ? 'dark' : '', body: parlour(html`
          <div class="spooks">${ghosts.map(id => spook(g, id))}</div>
          ${twin ? html`<h2>${who} each have their own word</h2><p class="say">One spoon, two words. Shout either.</p><p class="kind">The ghost whose word it is earns double</p>`
            : html`<h2>${who} ${ghosts.length > 1 ? 'are the ghosts' : 'is the ghost'}</h2><p class="say">${KINDS[level]}, ${size(s)}</p>
              <p class="kind">${hidden(s) ? `Aunt Maud has hidden the easiest picture. ${PRIZE + HIDDEN} points` : `${PRIZE} points to whoever says it first`}</p>`}`,
          {light: still(s), look: [-1, .2], mood: hidden(s) ? 'pleased' : 'stern'})}
      },
    },

    // One phone passed round: the ghost reads the word alone first.
    peek: {
      secs: 60, wait: s => s.done ? [] : job(s).ghosts,
      act(s, g, pid, {name}) { only(s, pid); if (name === 'ready') s.done = true },
      next: s => { s.done = false; return 'haunt' },
      phone: s => ({title: 'You are the ghost. The word is', say: word(s).toUpperCase(), hint: 'Remember it. Everyone sees the next screen.', controls: [{kind: 'button', name: 'ready', label: 'Show everyone the table'}]}),
      tv: (s, g) => ({body: parlour(html`<h2>${names(g, job(s).ghosts)} is reading</h2>`, {light: still(s)})}),
    },

    haunt: {
      secs: s => s.back ? 30 : s.jobs.length < 8 || job(s).twin ? 75 : 60, share: true,
      wait: s => s.done ? [] : s.claim ? job(s).ghosts.filter(id => id !== s.claim.by) : job(s).ghosts,
      act(s, g, pid, {name, value}) {
        only(s, pid)
        if (name === 'spoon') { if (!s.claim) drag(s, g, pid, value) }
        else if (name === 'who') { s.ears = named(s, g, value); s.claim = {by: pid, what: 'got'}; s.done = true }
        else if (name === 'pass') giveUp(s, pid)
        else if (name === 'yes') { if (s.claim && s.claim.by !== pid) s.done = true }
        else if (name === 'no') { s.claim = null; s.from = {...s.pull} }
      },
      next(s) { s.done = false; if (s.claim?.what === 'got') return 'heard'; lose(s); return 'lost' },
      phone(s, g, pid) {
        if (!job(s).ghosts.includes(pid)) return {title: 'You are alive', say: 'Shout it out loud', hint: 'You need no phone for this.'}
        const {level, ghosts, twin} = job(s), other = g.name(partner(s, pid))
        const no = {kind: 'button', name: 'no', label: 'No, carry on', quiet: true}
        if (s.claim) {
          if (s.claim.by === pid) return {say: 'You want to give up', hint: `${other} has to agree.`, controls: [{...no, optional: true}]}
          return {title: wordOf(s, pid).toUpperCase(), say: `${other} wants to give up`, controls: [{kind: 'button', name: 'yes', label: 'Yes, give up'}, no]}
        }
        const [x, y] = s.from[pid] || [.5, .5], first = !s.jobs.slice(0, s.i).some(j => j.ghosts.includes(pid))
        return {
          title: g.passing ? undefined : twin ? `Your word. ${other} has another` : 'Do not say it',
          say: g.passing ? 'Point with the spoon' : wordOf(s, pid).toUpperCase(),
          hint: g.passing ? 'Hold a finger on a picture. Everyone else, shout.'
            : ghosts.length < 2 ? 'Drag to a picture that helps, and hold.'
              : first ? `Drag to any picture that helps, and hold. If ${other} holds a different one, one of you gives in.`
                : `Hold the same picture as ${other}.`,
          live: live(s, g, pid),
          controls: [
            {kind: 'point', name: 'spoon', rest: 350, at: {x, y}, marks: [...FIXED.map(([icon, mx, my]) => ({x: mx, y: my, icon})), ...s.board.map((id, i) => ({x: SPOTS[i][0], y: SPOTS[i][1], icon: symbols[id][0]}))]},
            shouters(s, g, level ? 'Who said it, or the same idea?' : 'Who said it?'),
            {kind: 'button', name: 'pass', label: 'Give up on this one', quiet: true, optional: true},
          ],
        }
      },
      tv(s, g) {
        return {
          bare: true, sfx: 'creak', look: dark(s) ? 'dark' : '',
          ping: s.beats ? [`${s.i}/${s.beats}`, 'glint'] : null,
          // The wax goes down as the clock does; one phone has no clock.
          body: seance(s, g, g.passing ? still(s) : candle(s.wax, Math.max(0, s.wax - 200 / s.jobs.length), this.secs(s), 'burning'),
            s.claim && `${g.name(s.claim.by)} wants to give up. ${g.name(partner(s, s.claim.by))}?`),
        }
      },
    },

    // One ghost has named somebody. The other has a moment to object, and saying
    // nothing is a yes. A ghost alone is believed.
    heard: {
      secs: 6, share: true,
      wait: s => s.done || !s.claim ? [] : job(s).ghosts.filter(id => id !== s.claim.by),
      act(s, g, pid, {name}) {
        only(s, pid)
        if (name === 'no') { s.claim = null; s.from = {...s.pull} }
        else if (pid !== s.claim?.by && (name === 'yes' || name === 'other')) { s.done = true; s.other = name === 'other' }
      },
      next(s, g) {
        s.done = false
        if (!s.claim) { s.back = true; return 'haunt' }
        if (s.other) { s.other = false; return 'who' }
        free(s, g)
        return 'freed'
      },
      phone(s, g, pid) {
        if (!s.claim) return {}
        const by = g.name(s.claim.by), who = called(g, s.ears)
        if (!job(s).ghosts.includes(pid)) return {say: `${by} heard ${who} say it`}
        if (pid === s.claim.by) return {say: `You heard ${who} say it`, hint: partner(s, pid) && `${g.name(partner(s, pid))} can still object.`, controls: [{kind: 'button', name: 'no', label: 'No, carry on', quiet: true, optional: true}]}
        return {title: word(s).toUpperCase(), say: `${by} heard ${who} say it`, hint: 'Do nothing if that is right.', controls: [
          {kind: 'button', name: 'yes', label: 'That is right'},
          {kind: 'button', name: 'other', label: 'Somebody else was first', quiet: true},
          {kind: 'button', name: 'no', label: 'Nobody has said it yet', quiet: true},
        ]}
      },
      tv: (s, g) => ({bare: true, sfx: 'bell', look: dark(s) ? 'dark' : '', body: seance(s, g, still(s), s.claim && `${g.name(s.claim.by)} heard ${called(g, s.ears)} say it.`)}),
    },

    // Only after an objection, and the objector's answer is final. If none
    // comes, the first name stands.
    who: {
      secs: 15, share: true,
      wait: s => s.done ? [] : job(s).ghosts.filter(id => id !== s.claim.by),
      act(s, g, pid, {name, value}) {
        only(s, pid)
        if (name === 'who' && pid !== s.claim.by) { s.ears = named(s, g, value); s.done = true }
      },
      next(s, g) { s.done = false; free(s, g); return 'freed' },
      phone: (s, g, pid) => !job(s).ghosts.includes(pid) || pid === s.claim.by ? {say: `${g.name(partner(s, s.claim.by))} heard somebody else`}
        : {say: 'Who said it first?', controls: [shouters(s, g, undefined, s.ears.length === 1 && s.ears[0])]},
      tv: (s, g) => ({bare: true, sfx: 'bell', look: dark(s) ? 'dark' : '', body: parlour(html`<h2 class="word" style="--n:${word(s).length}">${word(s)}</h2><p class="say">${g.name(partner(s, s.claim.by))} heard somebody else first</p><ul class="alive">${living(s, g).map(id => html`<li>${face(g.color(id), 'done', 80)}<b>${g.name(id)}</b></li>`)}</ul>`, {light: still(s), mood: 'pleased'})}),
    },

    freed: {
      secs: 6, next: onward, phone: () => ({}),
      tv: (s, g) => ({sfx: ['ghost', 'bell'], body: parlour(html`
        <div class="pane-out"><svg viewBox="0 0 140 170" aria-hidden="true">${raw(WINDOW)}</svg>${spirit(s.i)}</div>
        <div class="text"><h2 class="word" style="--n:${word(s).length}">${word(s)}</h2><p class="say">${s.was <= 0 ? 'Free to leave, and the candle is lit again.' : `Free to leave. ${s.jobs.length - s.freed ? `${s.jobs.length - s.freed} still here.` : 'The house is empty.'}`}</p>${gained(s, g)}</div>`, {light: candle(s.was, s.wax, 0, 'flare'), mood: 'pleased', cls: 'leaving'})}),
    },

    lost: {
      secs: 6, next: onward, phone: () => ({}),
      tv: (s, g) => ({sfx: s.cameBack ? ['creak', 'ghost'] : ['creak', 'aww'], look: dark(s) ? 'dark' : '', body: parlour(html`
        <div class="settled"><svg viewBox="0 0 140 170" aria-hidden="true">${raw(CHAIR)}</svg>${s.cameBack ? spirit(s.i + 1) : ''}${spirit(s.i)}</div>
        <div class="text"><p class="say">It was</p><h2 class="word" style="--n:${job(s).word.length}">${job(s).word}</h2>${job(s).twin ? html`<p class="say">or ${job(s).twin.word}</p>` : ''}
        <p class="say">${s.cameBack ? 'No candle. One of the others came back.' : s.was > 0 && dark(s) ? 'The candle is out. Miss again and one comes back.' : 'This one is staying.'}</p>${standing(s, g)}</div>`, {light: candle(s.was, s.wax, 0), mood: 'cross', cls: 'staying'})}),
    },

    dawn: {
      secs: 7, next: () => 'end', phone: () => ({}),
      tv: s => ({sfx: ['bell', 'ghost'], look: 'outside', body: html`<div class="night-out">${house(s)}<h2>${s.freed} of ${count(s.jobs.length, 'spirit')} freed</h2><p class="say">${verdict(s)}</p></div>`}),
    },
  },

  results(s, g) {
    const top = Math.max(0, ...Object.values(s.heard)), ears = g.ids.filter(id => top && s.heard[id] === top)
    return {
      points: s.points,
      // No title: the podium names the winner.
      lines: [`${s.freed} of ${count(s.jobs.length, 'spirit')} freed. ${verdict(s)}`, ears.length && ears.length < 4 ? `Best ears: ${names(g, ears)}, ${count(top, 'word')}${ears.length > 1 ? ' each' : ''}.` : ''].filter(Boolean),
    }
  },
}
