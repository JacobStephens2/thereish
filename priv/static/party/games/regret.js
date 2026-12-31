// We Regret to Announce. Honest answers to small questions, read out as grave
// local news. The room picks the funniest line, then hunts for whoever wrote
// another one. The last bulletin is about the people on the sofa.
import {html, raw, line, list, count, Nope} from '../kit.js'
import {face} from '../faces.js'
import {decks, KINDS, PICS} from '../content/regret.js'

const BULLETINS = 3
const POINTS = {funny: 50, top: 100, truth: 25, spotted: 100, reader: 50}
// In the final edition these pay double. Reading and plain truth do not, or an
// invitation or a cup of tea would decide the night.
const DOUBLED = ['funny', 'top', 'spotted']
const CHOICES = 6
const CLOSING = [x => `Roy has been paid for tonight, in ${x}.`, x => `The lost property office is still holding ${x}.`, x => `Anybody affected by tonight’s programme will be sent ${x}.`]

// ---- Making an answer fit the sentence it lands in ----

const QUOTED = new Set(['say', 'shout', 'note', 'rule'])
const MAX = {say: 90, shout: 90, note: 90, rule: 80, noise: 40, who: 40, name: 30, job: 40, time: 40}
const HINT = {
  item: 'Just name the thing.',
  food: 'Name the food. The truth, not the polite version.',
  many: 'Give the number and the thing.',
  wear: 'Just the clothes.',
  topic: 'A few words will do.',
  place: 'Name the place.',
  job: 'Just the name of the job.',
  doing: 'Start with a word that ends in “ing”.',
  time: 'A length of time.',
  who: 'A first name will do, or “my aunt”.',
  name: 'Just the name.',
  noise: 'Letters only. Do your best.',
  say: 'Your exact words.',
  shout: 'Your exact words.',
  note: 'Word for word.',
  rule: 'Put it as an order.',
}

// People leave the question mark off, and "NOW WHAT WAS I DOING." is flat.
const ASKS = /^(?:(?:now|so|and|but|oh|ok|well|sorry)[, ]+)*(?:(?:who|what|where|when|why|how|which)(?:['’](?:s|re|d)|(?: (?!i |you |we |he |she |it |they )[\w’']+)? (?:is|are|am|was|were|do|does|did|can|could|will|would|have|has|should))|(?:is|are|am|was|were|do|does|did|can|could|will|would|shall|should|has|have|had) (?:i|you|we|he|she|it|they|that|this|there|any\w+|some\w+)) .*$/i

// Capitals everywhere, as on a real teleprompter: it marks the answer, and no
// capital letter can then be in the wrong place.
export function fit(shape, answer) {
  if (shape === 'here') return caps(answer)
  const bare = v => v.replace(/^'(.*)'([.!?]?)$/, '$1$2').trim()
  let v = bare(line(answer, MAX[shape] || 60).replace(/[“”"]/g, "'"))
  if (shape === 'say') v = bare(v.replace(/^i(?:'d|’d| would)?(?: just| usually| always)? say[:,]? +(?=\S)/i, ''))
  if (QUOTED.has(shape)) {
    v = v.replace(/[,;:\s]+$/, '')
    return caps(/[.!?…)]$/.test(v) ? v : v + (ASKS.test(v) ? '?' : '.'))
  }
  v = v.replace(/([^.]|^)\.$/, '$1').replace(/[,;:\s]+$/, '')
  if (shape === 'noise' || shape === 'who') return caps(v.replace(/(\S)[.!?]+$/, '$1'))
  const drop = (...res) => { for (const re of res) { const w = v.replace(re, ''); if (w.trim()) v = w.trim() } }
  drop(/^(?:it's|it’s|it was|it is|probably|definitely|maybe|um+|er+)[, ]+/i)
  if (shape === 'place') drop(/^(?:in|at|on|to|into|inside|from) +/i)
  if (shape === 'job') drop(/^(?:being|to be|as) +/i, /^(?:an?|the) +/i)
  if (shape === 'wear') drop(/^wearing +/i)
  if (shape === 'topic') drop(/^(?:about|over) +/i)
  if (shape === 'doing') drop(/^(?:by|i was|i am|i'm|i’m|just) +/i)
  if (/^\d+$/.test(v)) v += shape === 'time' ? (v === '1' ? ' minute' : ' minutes') : shape === 'many' ? ' of them' : ''
  if (shape !== 'name') v = v.replace(/^a (?=[ai]|e(?!u|w)|o(?!ne|nce)|u(?=mb|gl|p|n[^ai]))/i, 'an ')
  return caps(v)
}
const caps = v => v.replace(/'/g, '’').toLocaleUpperCase('en')

// Cuts a script line into plain text and answers. {^2} repeats the second one.
export const SLOT = /\{(\^?\w+)\}/
export function cut(lines) {
  let n = 0
  return lines.map(({how, text}) => ({how, bits: text.replace(/'/g, '’').split(SLOT).map((t, i) =>
    i % 2 === 0 ? t : t[0] === '^' ? {at: Number(t.slice(1)) - 1} : {at: n++, shape: t}).filter(b => b !== '')}))
}
export const spoken = (bits, slots) => bits.map(b => typeof b === 'string' ? b : slots[b.at].shown).join('')

// A line is spoken in phrases: a breath after a comma, and an answer always on
// its own. The marks round an answer belong to it, so that they appear with it.
export function phrases(bits, slots) {
  const out = []
  let lead = ''
  for (const b of bits) {
    if (typeof b !== 'string') { out.push({at: b.at, lead, tail: '', n: size(slots[b.at].shown)}); lead = ''; continue }
    for (let t of b.match(/.*?(?:[.,:;?!]”? +|$)/g).filter(Boolean)) {
      const close = out.length ? /^[”.,?!]+ */.exec(t)?.[0] || '' : ''
      if (close) { out.at(-1).tail += close; t = t.slice(close.length) }
      if (/“$/.test(t)) { lead = '“'; t = t.slice(0, -1) }
      if (/[\p{L}\p{N}]/u.test(t)) out.push({text: t, n: size(t)})
      else if (t && out.length) out.at(-1).tail = (out.at(-1).tail || '') + t
    }
  }
  return out
}
const size = v => v.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length || 1

// ---- The bulletin ----

// Loads the next bulletin and hands out its questions, so that over a whole
// game everybody answers about as many.
function commission(s, g) {
  const card = g.deal(s.kinds[s.round])[0]
  const lines = cut(card.lines)
  const holes = lines.flatMap(l => l.bits).filter(b => b.shape)
  const slots = holes.map(({shape}) => ({shape, ...ask(shape, g), who: null, raw: '', shown: '', funny: 0}))
  const queue = []
  const even = g.shuffle(g.ids).sort((a, b) => s.asked[a] - s.asked[b])
  while (queue.length < slots.length) queue.push(...even)
  queue.length = slots.length
  // Picking a name wins no votes, so in the final edition everybody gets words
  // to write first, and with too few to go round, whoever is behind does.
  if (late(s)) queue.splice(0, even.length, ...queue.slice(0, even.length).sort((a, b) => s.points[a] - s.points[b]))
  const order = g.shuffle(slots.map((_, i) => i)).sort((a, b) => (slots[a].shape === 'here') - (slots[b].shape === 'here'))
  for (const [k, i] of order.entries()) { slots[i].to = queue[k]; s.asked[queue[k]]++ }
  Object.assign(s, {card: {pic: card.pic, title: card.title}, lines, slots, at: 0, part: 0, invited: [], yes: [], no: [], cast: [], open: false, ballots: {}, votes: {}, guesses: {}, picks: [], pick: null, turned: false, gains: Object.fromEntries(g.ids.map(id => [id, {}]))})
}

// An example must never be somebody in the room: it would look like an answer,
// and if the question is missed it goes on air.
function ask(shape, g) {
  const names = g.players.map(p => p.name.toLowerCase())
  const clash = x => (x.eg || '').toLowerCase().split(/[^\p{L}\p{N}]+/u).some(w => names.includes(w))
  let x = g.deal(shape)[0]
  for (let i = 0; i < 6 && clash(x); i++) x = g.deal(shape)[0]
  return x
}

const mine = (s, pid) => s.slots.map((x, i) => ({...x, i})).filter(x => x.to === pid)
const words = s => spoken(s.lines[s.at].bits, s.slots).split(/\s+/).length
const isLast = s => s.at === s.lines.length - 1
const kindOf = s => KINDS[s.kinds[s.round]]
const late = s => s.round === BULLETINS - 1
const worth = (s, what) => POINTS[what] * (late(s) && DOUBLED.includes(what) ? 2 : 1)
function pay(s, id, what, n = 1) {
  if (!n) return
  s.points[id] += n * worth(s, what)
  s.gains[id][what] = (s.gains[id][what] || 0) + n
}

// Reading pays, so over the night everybody is invited exactly once. A big
// table shares a bulletin between two or three.
function invite(s, g) {
  const upTo = round => Math.floor(Math.max(g.ids.length, BULLETINS) * round / BULLETINS)
  s.invited = g.shuffle(g.ids).sort((a, b) => s.offered[a] - s.offered[b]).slice(0, upTo(s.round + 1) - upTo(s.round))
  for (const id of s.invited) s.offered[id]++
}
const reader = s => s.cast[s.at] ?? null

// Whoever turns the page, or fails to. A reader who has gone quiet, or gone
// home, is relieved by the other one, and if there is none, by Roy.
function turnPage(s, g) {
  if (s.step === 'read' && !s.turned) {
    const gone = reader(s), next = s.cast.find(id => id && id !== gone) ?? null
    s.cast = s.cast.map(id => id === gone ? next : id)
  }
  s.turned = false
  if (isLast(s)) { s.ballots = ballots(s, g); return 'vote' }
  s.at++
  s.part = 0
  return reader(s) ? 'read' : 'roll'
}

// What each vote is offered: nothing of their own, no line that is only a name,
// and never so many that a phone has to scroll. What is left out is taken in
// turn, and first from whoever has another line in.
function ballots(s, g) {
  const n = g.ids.length, left = {}
  return Object.fromEntries(g.ids.map((pid, k) => {
    let on = s.slots.map((x, i) => i).filter(i => s.slots[i].who && s.slots[i].who !== pid && s.slots[i].shape !== 'here')
    const rank = i => [-on.filter(j => s.slots[j].who === s.slots[i].who).length, left[i] || 0, (g.ids.indexOf(s.slots[i].who) - k + n) % n]
    while (on.length > CHOICES) {
      const out = [...on].sort((a, b) => { const x = rank(a), y = rank(b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2] })[0]
      left[out] = (left[out] || 0) + 1
      on = on.filter(i => i !== out)
    }
    return [pid, on]
  }))
}

// Every vote pays, and every line that ties for the top gets the whole bonus.
// A true answer that nobody voted for still earns a little.
function afterVote(s, g) {
  const real = s.slots.map((x, i) => i).filter(i => s.slots[i].who)
  if (!real.length) return 'sorry'
  for (const i of real) s.slots[i].funny = Object.values(s.votes).filter(v => v === i).length
  const most = Math.max(...real.map(i => s.slots[i].funny))
  s.picks = most ? real.filter(i => s.slots[i].funny === most) : []
  for (const i of real) {
    const x = s.slots[i]
    if (x.funny) pay(s, x.who, 'funny', x.funny)
    else pay(s, x.who, 'truth')
    if (s.picks.includes(i)) { pay(s, x.who, 'top'); s.best.push({shown: x.shown, who: x.who, votes: most}) }
  }
  s.pick = hardest(s, g, real)
  s.sources.push(s.slots[s.pick].who)
  return 'source'
}

// The line that is hardest to place: a noise or a length of time could be
// anybody's; a friend, a pet or a long story gives its owner away.
const ANYBODY = {noise: 5, time: 5, many: 4, say: 4, shout: 4, rule: 4, who: 1, name: 1, here: -9}
function hardest(s, g, real) {
  const score = i => {
    const x = s.slots[i]
    return (ANYBODY[x.shape] ?? 3) - (/(?:^|[^\p{L}])(?:i|me|my|we|our)(?![\p{L}])/iu.test(x.raw) ? 2 : 0) - Math.floor(size(x.raw) / 5) - s.sources.filter(id => id === x.who).length
  }
  const top = Math.max(...real.map(score))
  return g.pick(real.filter(i => score(i) === top))
}

// What an answer earned, and why.
function fee(s, i) {
  const x = s.slots[i], top = s.picks.includes(i)
  if (!x.who) return ''
  if (!x.funny) return `Plain truth: +${worth(s, 'truth')}`
  return `${count(x.funny, 'vote')}${top ? ', and the top line' : ''}: +${x.funny * worth(s, 'funny') + (top ? worth(s, 'top') : 0)}`
}
const lineOf = (s, i) => s.lines.find(l => l.bits.some(b => b.shape && b.at === i))

// ---- Drawing ----

const pic = name => { const [bg, ...bits] = PICS[name]; return html`<svg class="rg-pic" viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="200" height="150" fill="${bg}"/>${raw(bits.join(''))}</svg>` }
const ARCS = raw('<svg class="rg-arcs" viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke-width="15"><path d="M-10 118H112Q172 118 172 84V70Q172 24 232 24H410" stroke="#c9480f"/><path d="M-10 133H112Q187 133 187 84V72Q187 39 232 39H410" stroke="#f2a31b"/><path d="M-10 148H112Q202 148 202 84V76Q202 54 232 54H410" stroke="#fbeed2"/></g></svg>')
const GLOBE = raw('<svg class="rg-globe" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92" fill="#c9480f"/><g fill="none" stroke="#fbeed2" stroke-width="4"><circle cx="100" cy="100" r="92"/><path d="M8 100H192M20 56H180M20 144H180"/><ellipse class="mer" cx="100" cy="100" rx="80" ry="92"/><ellipse class="mer two" cx="100" cy="100" rx="80" ry="92"/><ellipse class="mer three" cx="100" cy="100" rx="80" ry="92"/></g></svg>')
const SUIT = raw('<path d="M4 200Q8 128 66 112L100 124 134 112Q192 128 196 200Z" fill="#6b3a1a"/><path d="M4 200Q8 128 66 112L100 124 134 112Q192 128 196 200Z" fill="url(#rg-check)"/><path d="M74 110L100 124 126 110 134 200H66Z" fill="#fbeed2"/><path d="M90 122H110L106 138 122 200H78L94 138Z" fill="#c9480f"/><path d="M82 176l36-18M80 192l40-20" stroke="#f2a31b" stroke-width="7"/><path d="M66 112L34 124 40 158 58 160 78 200H84Z" fill="#4f2911"/><path d="M134 112L166 124 160 158 142 160 122 200H116Z" fill="#4f2911"/>')
const CHECK = raw('<defs><pattern id="rg-check" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M0 11H22M11 0V22" stroke="#8a5126" stroke-width="3"/></pattern></defs>')

// The person at the desk: their own face on a very wide-lapelled suit.
const person = (id, g, mood = 'calm', plate = '') => html`<div class="rg-person"><svg viewBox="0 60 200 140" aria-hidden="true">${CHECK}${SUIT}</svg>${face(g.color(id), mood, 200)}${plate ? html`<b class="rg-plate">${plate}</b>` : ''}</div>`
const chair = raw('<div class="rg-person empty"><svg viewBox="0 0 200 200" aria-hidden="true"><path d="M50 200V60Q50 20 100 20T150 60V200Z" fill="#c9480f"/><path d="M64 200V66Q64 36 100 36T136 66V200Z" fill="#a83a0a"/><g transform="rotate(-5 100 110)"><path d="M100 60L70 86H130Z" fill="none" stroke="#fbeed2" stroke-width="3"/><rect x="46" y="84" width="108" height="50" rx="4" fill="#fbeed2"/><text x="100" y="106" text-anchor="middle" font-size="17" fill="#2c150b">Back in</text><text x="100" y="125" text-anchor="middle" font-size="17" fill="#2c150b">5 minutes</text></g></svg></div>')

// Roy reads the news when nobody else will. His jaw drops once for every word.
const roy = (s, p, n) => html`<div class="rg-person roy"><svg viewBox="0 60 200 140" aria-hidden="true">${CHECK}${SUIT}</svg><svg class="face rg-dummy" viewBox="0 0 100 100" aria-hidden="true"><g class="${p.at === undefined ? '' : 'rg-nod'}" data-key="n${s.at}-${n}"><rect x="42" y="84" width="16" height="16" fill="#b97a45"/><path d="M20 24Q20 10 50 10T80 24V60Q80 86 50 88 20 86 20 60Z" fill="#e6b27a"/><rect x="35" y="62" width="30" height="18" fill="#2c150b"/><g class="rg-jaw" style="--n:${p.n}"><path d="M35 63H65V84Q50 90 35 84Z" fill="#e6b27a"/><path d="M35 63V84M65 63V84" stroke="#8a5126" stroke-width="2"/><path d="M36 64H64" stroke="#a83a0a" stroke-width="4"/></g><path d="M15 42Q8 4 46 6 90 0 85 42L78 40Q80 24 62 24 40 26 30 20 22 26 22 40Z" fill="#2c150b"/><path d="M50 44l-6 12h11Z" fill="#c98d52"/><path d="M32 61Q40 52 50 57 60 52 68 61 58 60 50 61 42 60 32 61Z" fill="#2c150b"/><circle cx="37" cy="42" r="8" fill="#fff"/><circle cx="63" cy="42" r="8" fill="#fff"/><circle cx="37" cy="43" r="3.6" fill="#17141f"/><circle cx="63" cy="43" r="3.6" fill="#17141f"/><path class="rg-brow" d="M28 32L45 34M55 34L72 32" stroke="#2c150b" stroke-width="4.5" stroke-linecap="round"/></g></svg><b class="rg-plate">Roy</b></div>`

const studio = (seat, {picture = null, below = '', cls = ''} = {}) => html`<section class="rg-studio ${cls}"><div class="rg-wall">${ARCS}<b class="rg-station">Haddleford<br>Tonight</b></div>
  <div class="rg-set">${seat}${picture ? html`<div class="rg-screen">${pic(picture)}</div>` : ''}<div class="rg-desk"><i></i><i></i></div></div>${below}</section>`

// Every word has its moment, and an answer lands all at once. A person reads
// at their own pace, so for them the words just keep coming; Roy is given his
// line phrase by phrase, which keeps his voice, his jaw and the words together.
const PACE = .3
const FILED = raw('<i class="rg-file">from our files</i>')
function caption(s) {
  let t = .5
  const {bits, how} = s.lines[s.at], long = spoken(bits, s.slots).length, roying = !reader(s)
  return html`<div class="rg-lower ${long > 165 ? 'long' : long < 88 ? 'short' : ''}" data-key="line${s.at}"><b class="rg-tab">${kindOf(s)}</b><p>${phrases(bits, s.slots).map((p, i) => {
    if (roying) t = 0
    const from = t
    t += p.n * PACE
    const said = p.text === undefined ? html`<em class="w" style="--t:${from.toFixed(2)}s">${p.lead}${s.slots[p.at].shown}${p.tail}</em>${s.slots[p.at].who ? '' : FILED}`
      : (k => p.text.split(/(\s+)/).map(w => !w.trim() ? w : html`<span class="w" style="--t:${(from + PACE * (/[\p{L}\p{N}]/u.test(w) ? k++ : k)).toFixed(2)}s">${w}</span>`))(0)
    return html`<span class="${roying && i > s.part ? 'wait' : ''}">${said}</span>`
  })}</p>${roying ? html`<small>${how}</small>` : ''}</div>`
}
const breath = (p, slots) => { const end = (p.text ?? slots[p.at].shown + p.tail).trimEnd(); return /[.?!]”?$/.test(end) ? .55 : /[,:;]”?$/.test(end) ? .35 : .12 }

// The whole bulletin on one sheet, in the largest type that fits it.
function script(s) {
  const long = s.lines.map(l => spoken(l.bits, s.slots).length)
  const tall = f => 11 + long.reduce((n, c) => n + Math.ceil((c + 5) * f * .56 / 132) * f * 1.3 + f * .42, 0)
  const size = [3.9, 3.6, 3.3, 3, 2.8].find(f => tall(f) < 68) || 2.6
  return html`<section class="rg-script" style="--f:${size}"><h2>${s.card.title}</h2>${s.lines.map(l => html`<p>${l.bits.map(b => typeof b === 'string' ? b : s.slots[b.at].shape === 'here' ? s.slots[b.at].shown : html`<em>${s.slots[b.at].shown}</em>${s.slots[b.at].who ? '' : FILED}`)}</p>`)}<footer>Vote for the funniest. Whoever wrote it gets ${worth(s, 'funny')} a vote, and ${worth(s, 'top')} more for the top line.</footer></section>`
}

// The anonymous source: a figure lit from behind, until the lights come up.
const source = (s, g, lit, below) => html`<section class="rg-source ${lit ? 'lit' : ''}"><div class="rg-blinds"></div>${lit ? person(s.slots[s.pick].who, g, 'wow') : raw('<div class="rg-person shade"><svg viewBox="0 0 200 200" aria-hidden="true"><path d="M4 200Q8 128 66 116Q54 96 54 66 54 18 100 18T146 66Q146 96 134 116 192 128 196 200Z" fill="#160a05"/></svg></div>')}${below}</section>`

// The guilty answer, still in the sentence that made it guilty.
function inContext(s) {
  const {bits} = lineOf(s, s.pick)
  return html`<p class="${spoken(bits, s.slots).length > 120 ? 'long' : ''}">${bits.map(b => typeof b === 'string' ? b : b.at === s.pick ? html`<em>${s.slots[b.at].shown}</em>` : s.slots[b.at].shown)}</p>`
}

// The answer as its author typed it, with its question: the second laugh.
const said = x => `“${line(x.raw, 90).replace(/^[“"]|[”".]+$/g, '')}”`

// What the phone of a reader says while somebody else is on.
function cue(s, g, pid) {
  const k = s.cast.indexOf(pid, s.step === 'read' ? s.at + 1 : 0)
  if (k < 0) return {}
  return s.step === 'read' ? {say: 'You are on soon.', hint: `You take over in ${count(k - s.at, 'line')}.`} : {say: k ? 'You are on second.' : 'You are on in a moment.', hint: 'Sit up straight. Do not smile.'}
}

const others = (g, pid) => g.players.filter(p => p.id !== pid).map(p => ({id: p.id, label: p.name, color: p.color}))
const look = (s, cls = '') => `${cls} ${late(s) ? 'late' : ''}`.trim()

const TUNE = {
  bpm: 118,
  voices: [
    {type: 'square', gain: .045, len: .7, cut: 2600, notes: '74 74 74 74 . 74 . 74 74 74 . 74 74 . 74 .'},
    {type: 'sawtooth', gain: .15, len: 3.4, cut: 1500, notes: '50+57+62 . . . . . 50+57+62 . 53+60+65 . . . . . . . 55+62+67 . . . . . 53+60+65 . 52+57+61 . . . . . . .'},
    {type: 'sawtooth', gain: .12, len: 2.4, cut: 2100, notes: '. . . . . . . . 74 . 77 . 81 . . . . . . . . . . . 79 . 77 . 76 . . . . . . . . . . . 74 . 72 . 70 . 69 . . . . . . . . . 73 . 76 . 81 . . .'},
    {type: 'triangle', gain: .32, len: 2, cut: 600, notes: '38 . . 38 . . 38 . 41 . . 41 . . 41 . 43 . . 43 . . 41 . 33 . . 33 . . 33 .'},
  ],
  drums: {kick: 'x.......x.....x.', snare: '............x.xx', hat: 'x.x.x.x.x.x.x.x.'},
}
// Under Roy: two beats to a word, very low, so that he seems to have a rhythm.
const BED = {
  bpm: 100,
  voices: [{type: 'triangle', gain: .2, len: 1.6, cut: 500, notes: '38 . . . 38 . . . 41 . . . 40 . . . 38 . . . 38 . . . 36 . . . 37 . . .'}],
  drums: {hat: '..x.', wood: '....x...........'},
}
// While the room deliberates: a clock and one worried bass note.
const HUSH = {
  bpm: 84,
  voices: [
    {type: 'triangle', gain: .22, len: 5, cut: 420, notes: '38 . . . . . . . . . . . . . . . 37 . . . . . . . . . . . . . . .'},
    {type: 'sine', gain: .05, len: 6, attack: .1, notes: '. . . . . . . . 69 . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 70 . . . . . . . . . . . . . . . . . . . . . . .'},
  ],
  drums: {wood: 'x...............', hat: '........x.......'},
}

// ---- The game ----

export default {
  id: 'regret', name: 'We Regret to Announce', tagline: 'Dull truths, grave news',
  min: 3, max: 8, minutes: 12, music: TUNE, decks,

  setup(g) {
    const zero = () => Object.fromEntries(g.ids.map(id => [id, 0]))
    const s = {step: 'intro', round: 0, kinds: ['breaking', ...g.deal('kinds', BULLETINS - 2).map(k => k.id), 'local'], points: zero(), asked: zero(), offered: zero(), best: [], sources: [], closing: g.pick([0, 1, 2]), tail: ''}
    commission(s, g)
    return s
  },

  steps: {
    intro: {
      secs: 6, next: () => 'write',
      phone: () => ({say: 'We need a few true answers.', hint: 'Just tell the truth. The news will make it funny.'}),
      tv: () => ({sfx: ['tada', 'teletype'], body: html`<section class="rg-ident">${GLOBE}<h1>Haddleford<br>Tonight</h1><p>All the news. Some of the facts.</p></section>`}),
    },

    write: {
      secs: s => Math.min(90, 40 + 20 * Math.max(...Object.keys(s.points).map(id => mine(s, id).length))),
      wait: (s, g) => g.ids.filter(id => mine(s, id).some(x => !x.who)),
      act(s, g, pid, {name, value}) {
        const x = s.slots[Number(/^q(\d+)$/.exec(name)?.[1] ?? -1)]
        if (!x || x.to !== pid || x.who) return
        if (x.shape === 'here') {
          if (!g.ids.includes(value) || value === pid) throw new Nope('Pick somebody else in the room.')
          x.who = pid
          x.raw = g.name(value)
          return
        }
        const v = line(typeof value === 'string' ? value : '', MAX[x.shape] || 60)
        if (!/[\p{L}\p{N}]/u.test(v)) throw new Nope('A word or two, please.')
        if (x.shape === 'many' && /^\W*\d+\W*$/.test(v)) throw new Nope('How many of what? Say both.')
        x.who = pid
        x.raw = v
      },
      next(s, g) {
        // A question nobody answered is filled from the station's own files.
        for (const x of s.slots) { x.raw ||= x.eg || g.name(g.pick(g.ids)); x.shown = fit(x.shape, x.raw) }
        s.tail = s.slots.find(x => x.shape === 'many' && x.who)?.shown || s.tail
        invite(s, g)
        return 'offer'
      },
      phone(s, g, pid) {
        const all = mine(s, pid), x = all.find(q => !q.who)
        if (!x) return {say: 'Thank you. The newsroom has it.', hint: 'What they do with it is out of your hands.'}
        const head = {id: `w${s.round}-${x.i}`, title: all.length > 1 ? `Question ${all.filter(q => q.who).length + 1} of ${all.length}` : 'One question', say: x.q}
        if (x.shape === 'here') return {...head, controls: [{kind: 'choose', name: 'q' + x.i, options: others(g, pid)}]}
        return {
          ...head, hint: HINT[x.shape],
          controls: [{kind: 'text', name: 'q' + x.i, placeholder: `e.g. ${x.eg}`, label: x.q, max: MAX[x.shape] || 60, button: 'Send it in'}],
        }
      },
      tv(s) {
        const done = s.slots.filter(x => x.who).length
        return {key: 'write' + s.round, look: look(s), sfx: 'teletype', body: html`<section class="rg-standby"><div class="rg-card-test"><i class="rg-bars"></i><div class="rg-ring"><b>Please<br>stand by</b></div><i class="rg-greys">${s.slots.map((x, i) => html`<u class="${i < done ? 'on' : ''}"></u>`)}</i></div>
          <div class="rg-wire"><h2>${s.round === 0 ? 'The newsroom needs facts' : late(s) ? 'The final edition' : 'More facts are needed'}</h2><p>${late(s) ? html`This one is about the people in this room.<br><b>Votes and good guesses pay double.</b>` : html`Answer your phone truthfully.<br>The truth is all we ask. We will not say what for.`}</p><p class="rg-tally">${done === s.slots.length ? 'All facts received.' : `Facts received: ${done} of ${s.slots.length}`}</p></div></section>`}
      },
    },

    // Each invited reader may say no. If they all do, the room is asked, and if
    // the room would rather not, Roy manages alone.
    offer: {
      secs: s => s.open ? 12 : 15,
      wait: (s, g) => s.open ? s.yes.length ? [] : g.ids.filter(id => !s.no.includes(id)) : s.invited.filter(id => !s.yes.includes(id) && !s.no.includes(id)),
      act(s, g, pid, {name}) {
        if (s.yes.includes(pid) || s.no.includes(pid) || (s.open ? s.yes.length : !s.invited.includes(pid))) return
        if (name === 'yes') s.yes.push(pid)
        if (name === 'no') s.no.push(pid)
      },
      next(s, g) {
        if (!s.yes.length && !s.open && !g.passing) { s.open = true; return 'offer' }
        s.cast = s.lines.map((_, i) => s.yes[Math.floor(i * s.yes.length / s.lines.length)] ?? null)
        return 'title'
      },
      phone(s, g, pid) {
        if (s.yes.includes(pid)) return {say: 'You are hired.', hint: 'Sit up straight. Do not smile.'}
        if (s.no.includes(pid) || (!s.open && !s.invited.includes(pid))) return {}
        const partners = s.invited.filter(id => id !== pid).map(g.name)
        return {
          id: `o${s.round}${s.open}`, say: s.open ? 'Would you read the news instead?' : partners.length ? `Will you read the news with ${list(partners)}?` : 'You have the face for it. Will you read the news?',
          hint: `Out loud, as if it were the worst day of your life. Your phone has the words. It pays ${worth(s, 'reader')}.`,
          controls: [{kind: 'button', name: 'yes', label: 'I will read it'}, {kind: 'button', name: 'no', label: s.open || g.passing ? 'Let Roy do it' : 'Not me', quiet: true}],
        }
      },
      tv: (s, g) => ({key: `offer${s.round}${s.open}`, look: look(s), music: HUSH, bare: true, sfx: 'pop', body: studio(s.open ? chair : html`${s.invited.map(id => person(id, g))}`, {cls: 'offer', below: html`<div class="rg-lower"><b class="rg-tab">On in one minute</b><p>${s.open ? 'We need a newsreader. Anybody?' : html`${list(s.invited.map(g.name))}, will you read the news?`}</p>${s.open ? html`<small>If not, Roy will do it. Roy is made of wood.</small>` : ''}</div>`})}),
    },

    title: {
      secs: 5, next(s) { s.at = s.part = 0; return reader(s) ? 'read' : 'roll' },
      phone: cue,
      tv: s => ({key: 'title' + s.round, look: look(s), music: null, sfx: ['teletype', s.round ? 'bell' : 'urgent', 'boom'], body: html`<section class="rg-headline"><i class="rg-rays"></i><h1>${kindOf(s)}</h1><p>${s.card.title}</p>${reader(s) ? '' : html`<small>Read by Roy, who is made of wood</small>`}</section>`}),
    },

    read: {
      secs: s => 16 + words(s),
      wait: s => reader(s) && !s.turned ? [reader(s)] : [],
      // Two quick taps must not swallow a line, so a tap says which it turns.
      act(s, g, pid, {name}) {
        if (pid !== reader(s) || name !== 'line' + s.at || s.turned) return
        s.turned = true
        if (!s.cast.includes(pid, s.at + 1) && !s.gains[pid].reader) pay(s, pid, 'reader')
      },
      next: turnPage,
      share: true,
      phone(s, g, pid) {
        if (pid !== reader(s)) return cue(s, g, pid)
        const text = spoken(s.lines[s.at].bits, s.slots), next = s.cast[s.at + 1]
        return {
          id: `r${s.round}-${s.at}`, title: s.lines[s.at].how,
          // The smaller type of a hint, so that a long line and its button fit.
          ...(text.length > 130 ? {hint: text} : {say: text}),
          controls: [{kind: 'button', name: 'line' + s.at, label: isLast(s) ? 'And good night' : next && next !== pid ? `Over to ${g.name(next)}` : 'Next line'}],
        }
      },
      tv: (s, g) => ({key: 'air' + s.round, music: null, bare: true, look: look(s, 'air'), body: studio(person(reader(s), g, s.at % 3 === 2 ? 'sad' : 'calm', g.name(reader(s))), {picture: s.card.pic, below: caption(s)})}),
    },
    roll: {
      secs(s) {
        const all = phrases(s.lines[s.at].bits, s.slots), p = all[s.part]
        return p.n * PACE + (s.part === all.length - 1 ? 1.5 : all[s.part + 1].at !== undefined ? .5 : breath(p, s.slots))
      },
      next(s, g) {
        if (s.part >= phrases(s.lines[s.at].bits, s.slots).length - 1) return turnPage(s, g)
        s.part++
        return 'roll'
      },
      phone: () => ({}),
      tv(s) {
        const p = phrases(s.lines[s.at].bits, s.slots)[s.part]
        return {key: 'air' + s.round, music: BED, bare: true, look: look(s, 'air'), ping: [`${s.round}-${s.at}-${s.part}`, `anchor${p.at === undefined ? '' : 'loud'}${Math.min(20, p.n)}`],
          body: studio(roy(s, p, s.part), {picture: s.card.pic, below: caption(s)})}
      },
    },

    vote: {
      secs: 40,
      wait: (s, g) => g.ids.filter(id => s.votes[id] === undefined && s.ballots[id]?.length),
      act(s, g, pid, {name, value}) {
        if (name !== 'funny' || s.votes[pid] !== undefined || !Number.isInteger(value)) return
        if (s.slots[value]?.who === pid) throw new Nope('That one is yours.')
        if (s.ballots[pid]?.includes(value)) s.votes[pid] = value
      },
      next: afterVote,
      phone: (s, g, pid) => s.votes[pid] !== undefined || !s.ballots[pid]?.length ? {say: 'Noted.', hint: 'Look innocent.'} : {
        id: `v${s.round}`, say: 'Which line was the funniest?',
        controls: [{kind: 'choose', name: 'funny', wide: true, options: s.ballots[pid].map(i => ({id: i, label: s.slots[i].shown}))}],
      },
      tv: s => ({key: 'vote' + s.round, look: look(s), music: HUSH, sfx: 'whoosh', body: script(s)}),
    },

    // Its author points at somebody too, so that nobody can be told by a phone
    // lying idle.
    source: {
      secs: 25,
      wait: (s, g) => g.ids.filter(id => !s.guesses[id]),
      act(s, g, pid, {name, value}) {
        if (name !== 'who' || s.guesses[pid]) return
        if (!g.ids.includes(value) || value === pid) throw new Nope('Point at somebody else.')
        s.guesses[pid] = value
      },
      next(s, g) {
        const {who} = s.slots[s.pick]
        for (const id of g.ids) if (id !== who && s.guesses[id] === who) pay(s, id, 'spotted')
        return 'lights'
      },
      phone(s, g, pid) {
        if (s.guesses[pid]) return {say: 'We will protect our source.', hint: 'For about ten seconds.'}
        const x = s.slots[s.pick], controls = [{kind: 'choose', name: 'who', options: others(g, pid)}]
        return x.who === pid ? {title: x.shown, say: 'You wrote that, so blame somebody else.', controls}
          : {title: x.shown, say: 'Who wrote that?', hint: `We had asked: “${x.q}”`, controls}
      },
      tv: (s, g) => ({key: 'source' + s.round, look: look(s), music: HUSH, sfx: 'boom', body: source(s, g, false, html`<div class="rg-lower"><b class="rg-tab">Who wrote that?</b><p class="q">We had asked: <q>${s.slots[s.pick].q}</q></p>${inContext(s)}<small>${worth(s, 'spotted')} points if you are right</small></div>`)}),
    },
    lights: {
      secs: 3, next: () => 'unmask', phone: () => ({}),
      tv: (s, g) => ({key: 'lights' + s.round, look: look(s), music: null, sfx: 'drum', body: source(s, g, false, html`<div class="rg-lower"><b class="rg-tab">Our source</b><p>We can now reveal that it was</p></div>`)}),
    },
    unmask: {
      secs: 7, next: () => 'sorry', phone: () => ({}),
      tv(s, g) {
        const x = s.slots[s.pick], right = g.ids.filter(id => id !== x.who && s.guesses[id] === x.who)
        return {key: 'unmask' + s.round, look: look(s), music: null, sfx: 'tada', body: source(s, g, true, html`<div class="rg-lower"><b class="rg-tab">${g.name(x.who)}</b><p class="a"><em>${said(x)}</em></p>
          <small>${fee(s, s.pick)}</small><small>${right.length ? `${list(right.map(g.name))} knew: +${worth(s, 'spotted')}${right.length > 1 ? ' each' : ''}` : 'Nobody saw it coming.'}</small></div>`)}
      },
    },

    // Everything else that was put to the wrong use, with its question and what
    // it earned, the funniest first. Then straight back to the news.
    sorry: {
      secs: s => 5 + s.slots.length * .7,
      next(s, g) {
        if (late(s)) return 'end'
        s.round++
        commission(s, g)
        return 'write'
      },
      phone: () => ({}),
      tv(s, g) {
        const cards = s.slots.map((x, i) => i).filter(i => i !== s.pick).sort((a, b) => s.slots[b].funny - s.slots[a].funny)
        const read = g.players.filter(p => s.gains[p.id]?.reader).map(p => p.name)
        const long = s.slots.reduce((n, x) => n + x.q.length + x.raw.length, 0) > 640
        return {key: 'sorry' + s.round, look: look(s), sfx: 'teletype', body: html`<section class="rg-sorry ${long ? 'full' : ''}"><h2>Corrections and apologies</h2><ul>${cards.map((i, n) => { const x = s.slots[i]; return html`<li class="${s.picks.includes(i) ? 'won' : ''}" style="--i:${n}">${x.who ? face(g.color(x.who), s.picks.includes(i) ? 'win' : 'done', 60) : html`<span class="rg-desk-lamp">?</span>`}<div><p class="q"><b>${x.who ? g.name(x.who) : 'Our own files'}</b> ${x.q}</p><p class="a">${said(x)} <span>${fee(s, i)}</span></p></div></li>` })}${read.length ? html`<li class="air" style="--i:${cards.length}"><p>${list(read)} read the news: +${worth(s, 'reader')}${read.length > 1 ? ' each' : ''}</p></li>` : ''}</ul>
          <ol>${[...g.players].sort((a, b) => s.points[b.id] - s.points[a.id]).map(p => html`<li>${face(p.color, 'calm', 50)}${p.name} <b>${s.points[p.id]}</b></li>`)}</ol></section>`}
      },
    },
  },

  results(s, g) {
    const top = [...s.best].sort((a, b) => b.votes - a.votes)[0]
    const best = top && `Line of the night, from ${g.name(top.who)}: ${/[.!?]$/.test(top.shown) ? `“${top.shown}”` : top.shown}`
    return {points: s.points, lines: [best, s.tail ? CLOSING[s.closing](s.tail) : 'Roy has been put back in his box.'].filter(Boolean)}
  },
}
