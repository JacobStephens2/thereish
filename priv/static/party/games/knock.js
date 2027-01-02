// Knock Once. Two ghosts share one teaspoon on a table of pictures and lead the
// living to a secret word. The spoon lands only when both rest on the same
// picture, so they have to agree without a sound. They never quite do: each has
// a silly picture of its own to sneak in, which pays if the word is still found.
//
// The candle is what the word is worth. Every picture that lands burns it down,
// and there are six at most, so every silly picture is paid for by everybody.
//
// The living tap, then shout. A tap stops the table and the ghosts say yes, no
// or nearly. A wrong shout is out until the next picture lands.
import {html, raw, list, count, Nope} from '../kit.js'
import {face} from '../faces.js'
import {symbols, things, moments, feelings} from '../content/knock.js'

const DECKS = ['things', 'moments', 'feelings']
const KINDS = ['It is a person, a place or a thing.', 'It is something that happens.', 'It is a feeling or a mood.']
const WORTH = [300, 300, 250, 200, 150, 100, 50] // by how many pictures have landed
const MOST = WORTH.length - 1, SNEAK = 100

// Who haunts when, as seats: always two, everyone equally often, and from five
// players up never twice running.
const PAIRS = {
  3: '01 12 20 01 12 20',
  4: '01 23 02 13 03 12',
  5: '01 23 40 12 34',
  6: '01 23 45 02 14 35',
  7: '01 23 45 60 12 34 56',
  8: '01 23 45 67 02 13 46 57',
}
// One phone has room for one finger, so there a ghost is alone.
const shifts = g => {
  const n = g.ids.length
  if (!g.passing) return PAIRS[n].split(' ').map(p => [...p].map(i => g.ids[i]))
  return Array.from({length: n * Math.floor(8 / n)}, (_, i) => [g.ids[i % n]])
}

// A picture to sneak in should be daft beside almost any word.
const DAFT = 'snail toilet sock trousers egg fish bath pram spider ear feet bread wheel ladder umbrella pot shoe snow pill fork dog cake cat hat'.split(' ')

// Where everything lies on the table, as shares of its width and height. Phones
// and the TV both read this, so a finger on the tooth is the spoon on the tooth.
// The middle is bare: that is where the ghosts tug.
const PLACES = [.11, .31, .69, .89].flatMap(y => [.1, .3, .5, .7, .9].map(x => [x, y]))
const WIDE = 1.35 // the table is this much wider than it is high
const far = (a, b) => Math.hypot((a[0] - b[0]) * WIDE, a[1] - b[1])
const near = at => {
  const best = PLACES.reduce((b, p, i) => far(p, at) < far(PLACES[b], at) ? i : b, 0)
  return far(PLACES[best], at) < .1 ? best : null
}

// ---- Rules

const job = s => s.jobs[s.i]
const partner = (s, pid) => job(s).ghosts.find(id => id !== pid)
const living = (s, g) => g.ids.filter(id => !job(s).ghosts.includes(id))
const worth = s => WORTH[s.trail.length]
const petOf = (s, id) => symbols[s.pets[id]]?.[0] ?? '' // as a phone writes it
const spotOf = (s, symbol) => s.board.indexOf(symbol)
const sneaked = (s, id) => s.trail.includes(spotOf(s, s.pets[id]))
const over = s => s.trail.length >= MOST // no more pictures
const canShout = (s, g, pid) => !g.passing && s.trail.length > 0 && !s.buzz && !job(s).ghosts.includes(pid) && !s.spent.includes(pid)
const noise = (s, name) => { s.noise = [s.noise[0] + 1, name] }

function deal(s, g) {
  s.i++
  const {help, bar, ghosts} = job(s)
  const spare = g.shuffle(Object.keys(symbols).filter(k => !help.includes(k) && !bar.includes(k)))
  const pets = [...spare.filter(k => DAFT.includes(k)), ...spare].slice(0, ghosts.length)
  const rest = spare.filter(k => !pets.includes(k)).slice(0, PLACES.length - help.length - pets.length)
  Object.assign(s, {
    board: g.shuffle([...help, ...pets, ...rest]), pets: Object.fromEntries(ghosts.map((id, i) => [id, pets[i]])),
    at: [.5, .5], pull: {}, pick: {}, from: {}, on: null, beats: 0, alone: {}, trail: [], solo: ghosts.length < 2, taut: false, samples: 0, shown: null,
    buzz: null, spent: [], tries: [], said: null, ears: [], done: false, before: null, noise: [0, 'creak'],
  })
}

// Where a ghost is shown: on the picture once it has picked one, or its finger.
const place = (s, id) => s.pick[id] == null ? s.pull[id] : PLACES[s.pick[id]]

// A finger picks a picture by resting on it or lifting off it, which the phone
// reports, and lets go of it by leaving. The spoon lands when every ghost has
// picked the same one.
function drag(s, g, pid, value) {
  const x = value?.x, y = value?.y
  if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Nope('Put a finger on the table.')
  const cut = v => Math.round(Math.max(0, Math.min(1, v)) * 1000) / 1000
  const {ghosts} = job(s), here = [cut(x), cut(y)], under = near(here), before = s.pick[pid] ?? null, first = !s.pull[pid]
  s.pull[pid] = here
  if (value.rest === true) s.pick[pid] = under
  else if (under !== before) s.pick[pid] = null

  // A partner who has left must not strike the other dumb. Their phone may say
  // so; if not, their silence does, sooner when they never touched the table.
  if (value.rest === true && under !== before) for (const id of ghosts) if (id !== pid) s.alone[id] = (s.alone[id] || 0) + 1
  s.alone[pid] = 0
  const present = id => id === pid || (g.players.find(p => p.id === id)?.online && (s.alone[id] || 0) < (s.pull[id] ? 9 : 6))
  const need = ghosts.filter(present), pulls = need.filter(id => s.pull[id])
  for (const id of ghosts) if (!need.includes(id)) { delete s.pull[id]; delete s.pick[id] }
  const picks = need.map(id => s.pick[id] ?? null)
  const on = picks.every(p => p === picks[0]) ? picks[0] : null
  if (on !== null && on !== s.on) {
    s.beats++
    noise(s, 'knock')
    // A new picture burns the candle down and gives everybody their go back.
    if (!s.trail.includes(on)) { s.trail = [...s.trail, on]; s.spent = []; s.said = null }
  }
  s.solo = need.length < 2
  const taut = picks.length > 1 && picks[0] !== null && picks[1] !== null && on === null
  if (taut && (!s.taut || before !== s.pick[pid])) noise(s, 'creak')
  s.taut = taut
  const news = first || on !== s.on || before !== s.pick[pid]
  s.on = on
  s.at = on !== null ? PLACES[on] : [0, 1].map(k => cut(pulls.reduce((sum, id) => sum + s.pull[id][k], 0) / pulls.length))
  // The TV moves with every sample. The ghosts' phones hear of one in four, and
  // of everything that matters: a pointer is not worth a flood of messages.
  if (s.samples++ % 4 === 0 || news || value.rest === true) s.shown = {at: s.at, pull: Object.fromEntries(pulls.map(id => [id, place(s, id)])), on, beats: s.beats}
}

// Out until the next picture. After the last one, out for good.
function spend(s, g, id) {
  s.spent = [...s.spent, id]
  if (over(s) && living(s, g).every(p => s.spent.includes(p))) s.done = true
}

// Either ghost may answer a shout, and the first answer stands.
function answer(s, g, how) {
  const id = s.buzz
  s.buzz = null
  if (how === 'yes') { s.ears = [id]; s.done = true; return }
  s.said = {id, how}
  s.tries = [...s.tries, {id, at: s.trail.length - 1}]
  s.misses[id]++
  noise(s, how === 'no' ? 'honk' : 'glint')
  s.from = {...s.pull}
  spend(s, g, id)
}
const verdict = (s, g, pid, name) => { only(s, pid); if (s.buzz && ['yes', 'nearly', 'no'].includes(name)) answer(s, g, name) }

// Whoever the ghost named, as a list: one of them, or all of them at once.
const named = (s, g, value) => {
  const alive = living(s, g)
  if (value !== 'all' && !alive.includes(value)) throw new Nope('Pick somebody who was shouting.')
  return value === 'all' ? alive : [value]
}

function free(s, g) {
  const {ghosts} = job(s), {ears, points, heard, sneaks, freed} = s, pot = worth(s)
  s.before = structuredClone({points, heard, sneaks, freed})
  s.gains = [
    ...ears.map(id => ({id, n: Math.round(pot / ears.length)})),
    ...ghosts.map(id => ({id, n: pot / 2 + (sneaked(s, id) ? SNEAK : 0)})),
  ]
  if (ears.length === 1) s.heard[ears[0]]++
  for (const id of ghosts) if (sneaked(s, id)) s.sneaks[id]++
  for (const {id, n} of s.gains) s.points[id] += n
  s.freed++
}

const onward = (s, g) => {
  if (s.i + 1 >= s.jobs.length) return 'dawn'
  deal(s, g)
  return 'call'
}
const only = (s, pid) => { if (!job(s).ghosts.includes(pid)) throw new Nope('You are alive. Shout instead.') }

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

const spook = (g, id, size = 90) => html`<figure class="spook" data-key="${id}" style="--c:${g.color(id)}"><svg viewBox="0 0 100 60" aria-hidden="true"><path d="M8 0H92C92 26 84 34 88 58C76 40 68 40 62 56C56 38 46 38 40 56C34 40 26 40 14 58C18 34 8 26 8 0Z"/></svg>${face(g.color(id), 'calm', size)}<figcaption>${g.name(id)}</figcaption></figure>`

// The living, by name, for a ghost to press when one phone goes round.
const shouters = (s, g) => {
  const alive = living(s, g)
  return {kind: 'choose', name: 'who', label: 'Who said it?', options: [...alive.map(id => ({id, label: g.name(id), color: g.color(id)})), {id: 'all', label: alive.length === 2 ? 'Both at once' : 'All at once'}]}
}

// The parlour itself: candle on the left, Aunt Maud on the right, and whatever
// is happening in between.
const parlour = (middle, {light, side = '', look, mood, cls = ''} = {}) => html`<div class="room ${cls}">${light}<div class="middle">${middle}</div><aside class="wall">${maud(look, mood)}${side}</aside></div>`

// The candle is the price: it burns down with every picture.
const price = (s, cls) => html`${candle(worth(s) / 3, worth(s) / 3, 0, cls)}<p class="worth">Worth<b>${worth(s)}</b></p>`

const word = s => job(s).word
const names = (g, ids) => list(ids.map(g.name))

// Adrift it lies along the row; once it lands it lies beside its picture, in the gap between two rows.
const lie = (x, y) => (x > .5 ? 1 : -1) * (y > .8 ? 116 : 64)
const hung = ([x, y], on) => html`<i class="spoon ${on ? 'landed' : 'adrift'}" style="left:${x * 100}%;top:${y * 100}%;rotate:${on ? lie(x, y) : 90 + Math.round((x - .5) * 30)}deg">${SPOON}</i>`

// Two ghosts hold the spoon over the bare middle of the table. Nothing here may
// say which picture either of them wants: only who pulls, and whether they agree.
function tug(s, g) {
  const {ghosts} = job(s), pulling = ghosts.filter(id => s.pull[id]), landed = s.on !== null, {taut} = s
  const side = landed || !pulling.length ? 0 : pulling.length === 1 ? (pulling[0] === ghosts[0] ? -.6 : .6) : Math.round((s.at[0] - .5) * 2) * .6
  const [x, y] = landed ? s.at : [.5 + side * .08, .5]
  return html`${ghosts.map((id, i) => html`<i class="tugger ${i ? 'right' : ''} ${taut ? 'taut' : ''}" data-key="${id}" style="--side:${side}">${face(g.color(id), landed ? 'win' : taut ? 'wow' : 'calm', 80)}<b>${g.name(id)}</b></i>`)}
    <i class="spoon ${landed ? 'landed' : 'tugged'} ${taut ? 'taut' : ''}" style="left:${x * 100}%;top:${y * 100}%;rotate:${landed ? lie(x, y) : 90}deg">${SPOON}</i>`
}

const table = (s, g) => html`<div class="board">
    ${s.board.map((id, i) => html`<i class="m ${s.on === i ? 'lit' : ''}" style="left:${PLACES[i][0] * 100}%;top:${PLACES[i][1] * 100}%">${svg[id]}</i>`)}
    ${s.solo ? hung(s.at, s.on !== null) : tug(s, g)}
  </div>
  <ol class="trail">${Array.from({length: MOST}, (_, i) => i < s.trail.length ? html`<li class="${i === s.trail.length - 1 ? 'last' : ''}">${svg[s.board[s.trail[i]]]}</li>` : html`<li class="empty"></li>`)}</ol>`

// Two pictures, two ghosts tugging, and what happens when they agree.
const lesson = (g, [a, b]) => html`<div class="lesson" aria-hidden="true"><i class="m one">${svg.moon}</i><i class="m two">${svg.bed}</i><i class="tugger taut">${face(g.color(a), 'wow', 60)}</i><i class="tugger right taut">${face(g.color(b), 'wow', 60)}</i><i class="spoon tugged">${SPOON}</i></div>`

// What moves on a ghost's phone: the spoon, its own silly picture, and the
// other ghost, with a ring round the picture it has picked.
function live(s, g, pid) {
  const {at, pull, on, beats} = s.shown || {at: s.at, pull: {}, on: null, beats: 0}
  const others = job(s).ghosts.filter(id => id !== pid && pull[id])
  const spot = ([x, y]) => ({x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100})
  return {
    dots: [
      ...(g.passing ? [] : [{...spot(PLACES[spotOf(s, s.pets[pid])]), kind: sneaked(s, pid) ? 'pet got' : 'pet'}]),
      {...spot(at), kind: on === null ? 'tip' : `tip landed ${at[0] > .5 ? '' : 'left'}`},
      ...others.filter(id => PLACES.some(([x, y]) => x === pull[id][0] && y === pull[id][1])).map(id => ({...spot(pull[id]), kind: 'ring', color: g.color(id)})),
      ...others.map(id => ({...spot(pull[id]), kind: 'other', label: [...g.name(id)][0], color: g.color(id)})),
    ],
    lit: on, beat: beats,
  }
}

// One line under the table: the last answer, or what there is to know.
const news = (s, g) => {
  if (s.said) return `${s.said.how === 'no' ? 'Not that' : 'Nearly'}, ${g.name(s.said.id)}. ${over(s) ? 'That was your last go.' : 'Wait for the next picture.'}`
  if (over(s)) return 'That was the last picture. One go each.'
  if (!s.trail.length) return 'Wait for the spoon to land.'
  return s.trail.length > 2 ? KINDS[job(s).level] : g.passing ? 'Shout it.' : 'Know it? Tap your phone, then shout.'
}

// The table, the room round it, and whoever is shouting in front of it all.
function seance(s, g) {
  // Aunt Maud must not look at a picture before the spoon lies on it.
  const [x, y] = s.solo || s.on !== null ? s.at : [.5, .5]
  return html`<p class="plaque">${news(s, g)}</p>${parlour(table(s, g), {
    light: price(s), look: [x * .9 - 1, y * 1.6 - .5], cls: 'haunting', mood: s.taut ? 'cross' : 'stern',
    side: html`<ul class="goes">${living(s, g).map(id => html`<li class="${s.spent.includes(id) ? 'spent' : ''}" data-key="${id}">${face(g.color(id), s.spent.includes(id) ? 'sad' : 'calm', 50)}<b>${g.name(id)}</b></li>`)}</ul>`,
  })}${s.buzz ? html`<div class="shout">${face(g.color(s.buzz), 'wow', 200)}<h2>${g.name(s.buzz)} says</h2></div>` : ''}`
}

// The way there, big: every picture in turn, whose silly idea it was, and who
// shouted what nobody will let them forget.
const replay = (s, g) => html`<ol class="replay">${s.trail.map((n, i) => {
  const owner = job(s).ghosts.find(id => s.pets[id] === s.board[n])
  return html`<li style="--i:${i}" class="${owner ? 'daft' : ''}"><i>${svg[s.board[n]]}</i>${owner ? html`<span>${face(g.color(owner), 'win', 40)}${g.name(owner)}’s silly one</span>` : ''}${s.tries.filter(t => t.at === i).map(t => html`<small>${face(g.color(t.id), 'sad', 40)}${g.name(t.id)} tried</small>`)}</li>`
})}</ol>`
const ending = (s, g, found) => html`<div class="ending ${found ? '' : 'missed'}"><p class="say">${found ? `${names(g, s.ears)} got it` : 'Nobody got it. It was'}</p><h2 class="word" style="--n:${word(s).length}">${word(s)}</h2>${replay(s, g)}
  <ul class="gains">${found ? s.gains.map(({id, n}) => html`<li>${face(g.color(id), 'done', 50)}<b>${g.name(id)}</b><em>+${n}</em></li>`) : ''}</ul></div>`

function house(s) {
  const n = s.jobs.length, cols = Math.ceil(n / 2), gap = 200 / cols
  const spots = Array.from({length: n}, (_, i) => [20 + gap * (i % cols + .5), i < cols ? 74 : 122])
  return html`<svg class="house" viewBox="0 0 240 200" aria-hidden="true"><circle class="moon" cx="204" cy="26" r="16"/>
    <path class="lawn" d="M-400 196H640V420H-400Z"/><path class="wall" d="M12 56L30 34H58V14H74V34H166V14H182V34H210L228 56V60H220V196H20V60H12Z"/><path class="line" d="M20 104H220M20 60H220"/><path class="porch" d="M104 196V164C104 150 136 150 136 164V196Z"/>
    ${spots.map(([x, y], i) => html`<g transform="translate(${x.toFixed(1)} ${y})"><path class="${i < s.freed ? 'pane' : 'pane on'}" d="M-11 24V2C-11 -10 11 -10 11 2V24Z"/>${i < s.freed ? '' : html`<path class="who" d="M-7 24V8C-7 -3 7 -3 7 8V24Z"/><path class="who-eyes" d="M-2.6 7V8.4M2.6 7V8.4"/>`}<path class="line" d="M0 -7V24M-11 8H11"/></g>`)}
    ${Array.from({length: s.freed}, (_, i) => html`<g transform="translate(${(196 - i * 15.5).toFixed(1)} ${8 + (i * 7) % 17})"><path class="flying" style="--i:${i}" d="M-5 14V4C-5 -4 5 -4 5 4V14L2 11 0 14 -2 11Z"/></g>`)}</svg>`
}

// Whoever did something most, if anybody did it at all.
const most = (g, tally) => {
  const top = Math.max(...Object.values(tally)), who = g.ids.filter(id => tally[id] === top)
  return top && who.length < 3 ? [names(g, who), top, who.length > 1 ? ' each' : ''] : null
}
const honours = (s, g) => {
  const sly = most(g, s.sneaks), wild = most(g, s.misses)
  return [sly && `Slyest ghost: ${sly[0]}, ${count(sly[1], 'silly picture')}${sly[2]}.`, wild && `Most wrong: ${wild[0]}, ${count(wild[1], 'bad shout')}${wild[2]}.`].filter(Boolean)
}

const question = (s, g, pid) => ({
  title: word(s).toUpperCase(), say: `Did ${g.name(s.buzz)} say it?`, hint: 'Close enough counts. You decide.',
  controls: [{kind: 'button', name: 'yes', label: 'Yes'}, {kind: 'button', name: 'nearly', label: 'Nearly'}, {kind: 'button', name: 'no', label: 'No'}],
})
const shouting = (s, g, pid) => s.buzz === pid ? {say: 'Shout it now'} : {say: `${g.name(s.buzz)} is shouting`}

export default {
  id: 'knock', name: 'Knock Once', tagline: 'Two silent ghosts share one teaspoon',
  min: 3, max: 8, minutes: 10,
  music: {bpm: 58, voices: [
    {type: 'sine', gain: .3, len: 14, attack: .4, notes: '33 . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 32 . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .'},
    {type: 'triangle', gain: .16, len: 5, cut: 1500, notes: '. . . . 69 . 72 . . . . . . . . . . . . . . . . . 76 . . . . . . . . . . . 68 . 71 . . . . . . . . . . . . . 65 . 64 . . . . . . . . . . . . .'},
    {type: 'square', gain: .025, len: 1.2, cut: 2600, notes: '. . . . . . . . . . . . . . . . 81 . 80 . 81 . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .'},
  ], drums: {wood: 'x...............'}},
  decks: {things, moments, feelings},

  setup(g) {
    const turns = shifts(g), zero = () => Object.fromEntries(g.ids.map(id => [id, 0]))
    // The first is a thing, and after that nobody can tell what is coming.
    const levels = [0, ...g.shuffle(turns.slice(1).map((_, i) => (i + 1) % 3))]
    const cards = DECKS.map((d, l) => g.deal(d, levels.filter(x => x === l).length))
    const s = {
      step: 'intro', i: -1, freed: 0, gains: [], heard: zero(), sneaks: zero(), misses: zero(), points: zero(),
      jobs: turns.map((ghosts, i) => { const {word, help, bar} = cards[levels[i]].pop(); return {word, help, bar, ghosts, level: levels[i]} }),
    }
    deal(s, g)
    return s
  },

  steps: {
    intro: {
      secs: 7, next: s => job(s).ghosts.length > 1 ? 'lesson' : 'call', phone: () => ({}),
      tv: s => ({sfx: 'ghost', body: parlour(html`<h2 class="huge">Guess the secret word</h2><p class="say">The ghosts know it. They cannot speak, only point at pictures with a teaspoon.</p>`, {light: price(s), cls: 'opening'})}),
    },
    lesson: {
      secs: 8, next: () => 'call', phone: () => ({}),
      tv: (s, g) => ({sfx: 'knock', body: parlour(html`${lesson(g, job(s).ghosts)}<h2>It lands when both agree</h2><p class="say">But each ghost also has a silly picture to sneak in.</p>`, {light: price(s), look: [-.8, .8]})}),
    },

    call: {
      secs: s => s.i ? 5 : 8, next: (s, g) => g.passing ? 'peek' : 'haunt',
      phone(s, g, pid) {
        if (!job(s).ghosts.includes(pid)) return {title: 'You are alive', say: 'Tap, then shout', hint: 'One go for each picture that lands.'}
        if (g.passing) return {}
        return {title: 'You are a ghost. The word is', say: word(s).toUpperCase(), hint: `Not a sound. Lead them to it, and sneak in ${petOf(s, pid)} on the way.`}
      },
      tv(s, g) {
        const {ghosts} = job(s)
        return {sfx: 'knock', body: parlour(html`
          <div class="spooks">${ghosts.map(id => spook(g, id))}</div>
          <h2>${names(g, ghosts)} ${ghosts.length > 1 ? 'are the ghosts' : 'is the ghost'}</h2>
          <p class="say">${g.passing ? 'Everyone else, shout.' : 'Everyone else, tap your phone and then shout.'}</p>
          <p class="kind">${g.passing ? '' : 'One go for each picture. '}Fewer pictures, more points.</p>`, {light: price(s), look: [-1, .2]})}
      },
    },

    // One phone passed round: the ghost reads the word alone first.
    peek: {
      secs: 60, wait: s => s.done ? [] : job(s).ghosts,
      act(s, g, pid, {name}) { only(s, pid); if (name === 'ready') s.done = true },
      next: s => { s.done = false; return 'haunt' },
      phone: (s, g, pid) => ({title: 'You are the ghost. The word is', say: word(s).toUpperCase(), hint: `Remember it. You get ${SNEAK} more if ${petOf(s, pid)} lands too.`, controls: [{kind: 'button', name: 'ready', label: 'Show everyone the table'}]}),
      tv: (s, g) => ({body: parlour(html`<h2>${names(g, job(s).ghosts)} is reading</h2>`, {light: price(s)})}),
    },

    haunt: {
      secs: s => s.jobs.length < 7 ? 90 : 75, share: true,
      wait: (s, g) => s.done ? [] : s.buzz ? job(s).ghosts : [...(over(s) && !g.passing ? [] : job(s).ghosts), ...g.ids.filter(id => canShout(s, g, id))],
      act(s, g, pid, {name, value}) {
        if (name === 'buzz' || name === 'blank') {
          if (job(s).ghosts.includes(pid)) throw new Nope('You are a ghost. Not a sound.')
          if (s.buzz) throw new Nope(`${g.name(s.buzz)} was first.`)
          if (!canShout(s, g, pid)) throw new Nope('Wait for the next picture.')
          if (name === 'blank') { if (over(s)) spend(s, g, pid); return }
          s.buzz = pid; s.said = null
          return noise(s, 'bell')
        }
        only(s, pid)
        if (name === 'spoon') { if (!s.buzz && !over(s)) drag(s, g, pid, value) }
        else if (name === 'who' && g.passing) { s.ears = named(s, g, value); s.done = true }
        else if (name === 'pass' && g.passing) s.done = true
        else verdict(s, g, pid, name)
      },
      next(s, g) {
        s.done = false
        if (s.ears.length) { free(s, g); return 'freed' }
        return s.buzz ? 'judge' : 'lost'
      },
      phone(s, g, pid) {
        const ghost = job(s).ghosts.includes(pid)
        if (s.buzz) return ghost ? question(s, g, pid) : shouting(s, g, pid)
        if (!ghost) {
          if (!s.trail.length) return {title: 'You are alive', say: 'Wait for a picture'}
          if (s.spent.includes(pid)) return {title: 'You have had your go', say: over(s) ? 'Cross your fingers' : 'Wait for the next picture'}
          return {title: `Worth ${worth(s)} now`, say: 'Know the word?', hint: over(s) ? 'That was the last picture. Last go.' : 'Tap, then shout it. One go for each picture.', controls: [
            {kind: 'button', name: 'buzz', label: 'I know it'},
            ...(over(s) ? [{kind: 'button', name: 'blank', label: 'No idea', quiet: true}] : []),
          ]}
        }
        if (over(s) && !g.passing) return {title: word(s).toUpperCase(), say: 'No more pictures', hint: 'Now they have to shout it.'}
        const [x, y] = s.from[pid] || [.5, .5], other = partner(s, pid)
        return {
          title: g.passing ? undefined : `Land ${petOf(s, pid)} too, for ${SNEAK} more`,
          say: g.passing ? 'Point with the spoon' : word(s).toUpperCase(),
          hint: g.passing ? 'Touch a picture. Everyone else, shout.' : other ? `The spoon lands when you and ${g.name(other)} touch the same picture.` : 'Touch a picture that helps.',
          live: live(s, g, pid),
          controls: [
            {kind: 'point', name: 'spoon', rest: 350, at: {x, y}, marks: s.board.map((id, i) => ({x: PLACES[i][0], y: PLACES[i][1], icon: symbols[id][0]}))},
            ...(g.passing ? [shouters(s, g), {kind: 'button', name: 'pass', label: 'Give up on this one', quiet: true, optional: true}] : []),
          ],
        }
      },
      tv: (s, g) => ({bare: true, sfx: 'creak', look: over(s) ? 'dark' : '', ping: s.noise[0] ? [`${s.i}/${s.noise[0]}`, s.noise[1]] : null, body: seance(s, g)}),
    },

    // Time ran out on somebody already shouting. They still get their answer.
    judge: {
      secs: 15, wait: s => s.buzz ? job(s).ghosts : [],
      act: (s, g, pid, {name}) => verdict(s, g, pid, name),
      next(s, g) { s.buzz = null; s.done = false; if (s.ears.length) { free(s, g); return 'freed' } return 'lost' },
      phone: (s, g, pid) => !s.buzz ? {} : job(s).ghosts.includes(pid) ? question(s, g, pid) : shouting(s, g, pid),
      tv: (s, g) => ({bare: true, body: seance(s, g)}),
    },

    // For as long as this is up, either ghost can hand the word to somebody
    // else, once: two people shout, and the wrong one tapped.
    freed: {
      secs: 9, next: onward,
      act(s, g, pid, {name, value}) {
        only(s, pid)
        if (name !== 'instead') return
        if (!s.before) throw new Nope('That has been changed already.')
        const ears = named(s, g, value)
        Object.assign(s, s.before, {ears})
        free(s, g)
        s.before = null
      },
      phone(s, g, pid) {
        const others = living(s, g).filter(id => s.ears.length > 1 || !s.ears.includes(id))
        if (!job(s).ghosts.includes(pid) || !s.before || !others.length) return {}
        return {say: `${names(g, s.ears)} got it`, controls: [{kind: 'choose', name: 'instead', optional: true, label: 'Or did somebody else say it first?', options: others.map(id => ({id, label: g.name(id), color: g.color(id)}))}]}
      },
      tv: (s, g) => ({sfx: ['ghost', 'bell'], body: ending(s, g, true)}),
    },

    lost: {secs: 9, next: onward, phone: () => ({}), tv: (s, g) => ({sfx: ['creak', 'aww'], body: ending(s, g, false)})},

    dawn: {
      secs: 7, next: () => 'end', phone: () => ({}),
      tv: (s, g) => ({sfx: ['bell', 'ghost'], look: 'outside', body: html`<div class="night-out">${house(s)}<h2>Morning. ${s.freed} of ${count(s.jobs.length, 'ghost')} got out</h2>${honours(s, g).map(l => html`<p class="say">${l}</p>`)}</div>`}),
    },
  },

  // The podium names the winner, if anybody got anything at all.
  results: (s, g) => ({points: s.points, lines: honours(s, g), ...(s.freed ? {} : {title: 'Nobody got out', winners: []})}),
}
