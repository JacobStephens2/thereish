// I Smell a Plant. A suspect answers questions out loud, and every answer slips
// in one odd thing from a board of nine that everybody can see. Two of the four
// are plants: things the suspect's phone secretly told them to say. The suspect
// chooses the innocent half, never the plants, so the plants are the
// ones that had to be squeezed in. That is what gives them away.
//
// The game cannot hear, so the suspect taps each thing after saying it. The tap
// is public and says nothing about which kind it was. Sirens open only then, or
// a suspect could hear one and change course.
import {html, raw, Nope, list, count} from '../kit.js'
import {face} from '../faces.js'
import {crimes, general, openers} from '../content/oath.js'

const ANSWERS = 4, PLANTS = 2, VOTE = 100
const NUMBER = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven']
const word = n => NUMBER[n] ?? String(n)
const signed = n => n < 0 ? `\u2212${-n}` : `+${n}`
const big = w => w[0].toUpperCase() + w.slice(1)

// Everybody is on the stand once. Alone is only for a table of three: with a
// partner there is somebody to help, or to do the talking, and half the cases.
const SHARES = {4: [2, 2], 5: [2, 3], 6: [3, 3], 7: [3, 4], 8: [4, 4]}
const plan = ids => {
  const left = [...ids]
  return (SHARES[ids.length] || ids.map(() => 1)).map(n => left.splice(0, n))
}

// Two questions on one of these subjects sound like the same question twice.
const SUBJECTS = [/pocket|carry|luggage|\bpack\b|bring|leave home without/i, /wear|clothes|shoes/i, /\beat\b|eating|eaten|breakfast|lunch|dinner|hungry|food|cook|kitchen|recipe|menu/i,
  /sleep|that night|evening|midnight|night before/i, /what time|when did/i, /photo|picture|camera/i, /who (else|helped|held|did you bring|was with|was standing)|with you/i,
  /what did you (tell|say)/i, /(did|what) .*(say|said|shout|ask|whisper)/i, /feel|nervous|calm|frighten/i, /dream/i, /how long/i, /how did you get (in|past|near|close)/i, /learn|taught/i,
  /\bhome\b/i, /doing|spend/i, /who (saw|noticed|was watching|was at)|notice/i, /first/i]
const subjects = q => SUBJECTS.map((r, i) => r.test(q) ? i : -1).filter(i => i >= 0)

function questionsFor(c, need, g) {
  const out = [], used = new Set()
  const add = q => { const about = subjects(q); if (about.some(i => used.has(i))) return; about.forEach(i => used.add(i)); out.push(q) }
  g.shuffle(c.questions).forEach(add)
  for (let i = 0; i < 20 && out.length < need; i++) add(g.deal('general')[0])
  // A crowd can use up every subject; then a repeat is better than silence.
  for (const q of g.shuffle(c.questions)) if (out.length < need && !out.includes(q)) out.push(q)
  return out
}

function newTrial(s, g) {
  const c = g.deal('crimes')[0], suspects = [...s.plan[s.n]]
  s.t = {
    title: c.title, exhibit: c.exhibit, asked: c.questions, board: g.shuffle(c.phrases), plants: [],
    suspects, took: [], quiet: [], refused: [], late: false, ready: [], pool: questionsFor(c, 2 * (g.ids.length - suspects.length) + 2, g), offers: {}, want: {},
    qs: [], askers: [], openers: [], q: 0, said: [], sirens: [], passed: [], picks: {}, order: [], duel: [], i: 0,
  }
  offer(s.t, g)
}

// Each detective gets two questions to choose from; nobody has to invent one.
// The pool runs from questions about the crime to questions about the person,
// so taking from both ends makes it a real choice.
function offer(t, g) {
  for (const id of detectives(t, g)) if (!t.offers[id]) t.offers[id] = [t.pool.shift(), t.pool.pop()].filter(Boolean)
}

// Handing the stand on never costs the table a case. It goes to someone who has
// not been up yet, and they change places; after that to whoever was up least,
// and longest ago. When everybody has refused, it goes round again.
function handOn(s, g, pid) {
  const t = s.t
  t.refused.push(pid)
  const willing = () => g.shuffle(detectives(t, g).filter(id => !t.refused.includes(id)))
    .sort((a, b) => (s.turns[a] || 0) - (s.turns[b] || 0) || (s.last[a] ?? -1) - (s.last[b] ?? -1))
  let [sub] = willing()
  if (!sub && t.suspects.length === 1) { t.refused = [pid]; [sub] = willing() }
  t.suspects.splice(t.suspects.indexOf(pid), 1, ...(sub ? [sub] : []))
  t.late = !!sub
  if (sub) {
    const later = s.plan.slice(s.n + 1).find(p => p.includes(sub))
    if (later) later[later.indexOf(sub)] = pid
    t.pool.push(...(t.offers[sub] || []))
    delete t.offers[sub]
    delete t.want[sub]
  }
  offer(t, g)
}

// The stand is settled, so the plants and the order of questions can be too.
function openCourt(s, g) {
  const t = s.t
  for (const id of t.suspects) { s.turns[id] = (s.turns[id] || 0) + 1; s.last[id] = s.n }
  // Somebody who never answered the call may stand there, but is not made to talk.
  if (t.took.length) t.quiet.push(...t.suspects.filter(id => !t.took.includes(id)))
  t.plants = g.shuffle(t.board.map((_, i) => i)).slice(0, PLANTS)
  t.openers = g.deal('openers', ANSWERS)
  const court = g.shuffle(detectives(t, g))
  const mine = court.map(id => [id, t.want[id] ?? t.offers[id]?.[0]]).filter(x => x[1])
  // A crime's own questions run roughly from arriving to being found out.
  const when = q => t.asked.includes(q) ? t.asked.indexOf(q) : 3
  const asked = mine.slice(0, ANSWERS).sort((a, b) => when(a[1]) - when(b[1]))
  const spare = [...court.flatMap(id => t.offers[id] || []), ...t.pool].filter(q => !mine.some(x => x[1] === q)).sort((a, b) => t.asked.includes(b) - t.asked.includes(a))
  while (asked.length < ANSWERS && spare.length) asked.push([(asked[asked.length - court.length] || [court[asked.length % court.length]])[0], spare.shift()])
  t.askers = asked.map(x => x[0])
  t.qs = asked.map(x => x[1])
}

// `said` holds what each answer slipped in, or -1 where the table moved on.
const heard = t => t.said.filter(i => i >= 0)
const detectives = (t, g) => g.ids.filter(id => !t.suspects.includes(id))
const speaker = t => { const talk = t.suspects.filter(id => !t.quiet.includes(id)), up = talk.length ? talk : t.suspects; return up[t.q % up.length] }
const plantsLeft = t => t.plants.filter(i => !t.said.includes(i)).length
const answersLeft = t => ANSWERS - t.said.length
const coverLeft = t => Math.max(0, answersLeft(t) - plantsLeft(t))
const mistrial = t => !heard(t).length || !Object.keys(t.picks).length

// What may still be said: the plants, and cover while there is room for it. On
// one shared phone the whole room sees the list, so there it hides nothing.
function sayable(t, g) {
  const left = t.board.map((_, i) => i).filter(i => !t.said.includes(i))
  return g.passing || coverLeft(t) ? left : left.filter(i => t.plants.includes(i))
}

// There is always another siren, so nobody sits an answer out; from the third on
// the bet is doubled, so that ringing at everything is not a plan.
const stake = (t, pid) => t.sirens.filter(x => x.by === pid).length < 2 ? 50 : 100
const sirensOn = (t, i) => t.sirens.filter(x => t.said[x.q] === i).map(x => x.by)
const rungNow = t => t.sirens.filter(x => x.q === t.q).length
const undecided = (t, g) => detectives(t, g).filter(id => !t.passed.includes(id))

// Every vote pays 100: to the detective if it is right, to each suspect if it is
// wrong. A siren wins or loses its bet. Whoever made most out of the case won
// it, so the suspects walk free unless a detective did better.
export function judge(t) {
  if (mistrial(t)) return {caught: {}, points: {}, why: {}, of: 0, misses: 0, unsaid: 0, best: [], free: true, mistrial: true}
  const words = heard(t), n = t.plants.length, unsaid = t.plants.filter(i => !words.includes(i)).length
  const voters = Object.keys(t.picks), caught = {}, points = {}, why = {}
  for (const id of voters) caught[id] = unsaid + t.picks[id].filter(i => t.plants.includes(i)).length
  const of = n * voters.length, misses = of - voters.reduce((sum, id) => sum + caught[id], 0)
  for (const id of new Set([...voters, ...t.sirens.map(x => x.by)])) {
    const bets = t.sirens.filter(x => x.by === id), net = bets.reduce((sum, x) => sum + (t.plants.includes(t.said[x.q]) ? x.stake : -x.stake), 0)
    points[id] = VOTE * (caught[id] || 0) + net
    const right = (caught[id] || 0) - unsaid
    why[id] = [!(id in caught) ? 'did not vote' : right ? `${count(right, 'right vote')} at 100` : 'no right votes', id in caught && unsaid && `${VOTE * unsaid} for ${unsaid > 1 ? 'plants' : 'a plant'} never said`, bets.length && (net ? `sirens ${signed(net)}` : 'sirens broke even')].filter(Boolean).join(', ')
  }
  const most = Math.max(...Object.values(points)), best = Object.keys(points).filter(id => points[id] === most)
  for (const id of t.suspects) {
    points[id] = VOTE * misses
    why[id] = unsaid ? `${unsaid > 1 ? 'two plants' : 'a plant'} never said` : misses ? `${count(misses, 'wrong vote')} at 100` : 'nobody voted wrong'
  }
  return {caught, points, why, of, misses, unsaid, best, free: VOTE * misses >= most, mistrial: false}
}

const onwards = s => {
  s.t.q++
  s.t.passed = []
  if (s.t.q < ANSWERS) return 'ask'
  return heard(s.t).length ? 'pick' : closing(s)
}

// What was said last goes on the record, then the sirens open for a moment.
const onRecord = (s, g) => {
  const t = s.t
  if (t.said.length <= t.q) t.said.push(-1)
  return g.passing || t.said[t.q] < 0 ? onwards(s) : 'heard'
}

function closing(s) {
  const v = judge(s.t)
  for (const [id, n] of Object.entries(v.points)) s.points[id] = (s.points[id] || 0) + n
  if (!v.mistrial) s.record.push({suspects: s.t.suspects, misses: v.misses, of: v.of, caught: v.caught, plants: s.t.plants.length})
  return 'verdict'
}

function nextCase(s, g) {
  if (++s.n >= s.plan.length) return 'end'
  newTrial(s, g)
  return 'call'
}

// Kinds come out mixed, and one of each is kept for the end, so that nobody can
// count their way to the answer: the last two are turned over together.
function lineUp(t, g) {
  const votes = i => Object.values(t.picks).filter(p => p.includes(i)).length
  const split = Object.keys(t.picks).length / 2, close = (a, b) => Math.abs(votes(a) - split) - Math.abs(votes(b) - split)
  const said = g.shuffle(heard(t)).sort(close), bad = said.find(i => t.plants.includes(i)), good = said.find(i => !t.plants.includes(i))
  t.duel = bad === undefined || good === undefined ? [] : g.shuffle([bad, good])
  t.order = [...t.plants.filter(i => !t.said.includes(i)), ...g.shuffle(said.filter(i => !t.duel.includes(i)))]
}
const nextTablet = s => s.t.i < s.t.order.length ? (sirensOn(s.t, s.t.order[s.t.i]).length ? 'smell' : 'reveal') : s.t.i === s.t.order.length && s.t.duel.length ? 'duel' : closing(s)

// ---- Pictures ----

const WIG = raw(`<svg class="wig" viewBox="-14 -22 128 118" aria-hidden="true"><g fill="#fffdf6" stroke="#4a3b35" stroke-width="3.4" stroke-linejoin="round"><path d="M2 52C-6 6 22-17 50-17S106 6 98 52C88 40 84 22 50 22S12 40 2 52Z"/><path d="M14 14Q50-14 86 14M8 28Q50-8 92 28" fill="none"/>${[40, 57, 74].map(y => `<ellipse cx="1" cy="${y}" rx="11" ry="9"/><ellipse cx="99" cy="${y}" rx="11" ry="9"/>`).join('')}<path d="M-3 40h7M-3 57h7M-3 74h7M96 40h7M96 57h7M96 74h7"/></g></svg>`)

const SWAN = raw(`<svg class="swan" viewBox="0 0 400 420" aria-hidden="true">
<path d="M96 420C70 330 120 262 210 268 300 274 392 214 386 310 382 380 350 420 330 420Z" fill="#fffdf6"/><path d="M214 420C210 350 290 356 376 300 384 380 350 420 330 420Z" fill="#e6dfd0"/>
<g class="neck"><path d="M150 330C40 330 214 208 164 120" fill="none" stroke="#fffdf6" stroke-width="58" stroke-linecap="round"/><path d="M104 118C60 112 26 128 14 146 44 164 84 160 118 148Z" fill="#f0a80e"/><path d="M106 104Q80 126 112 158L130 130Z" fill="#241417"/><circle cx="150" cy="116" r="42" fill="#fffdf6"/><circle cx="134" cy="112" r="8" fill="#241417"/><path d="M116 90L150 100" stroke="#241417" stroke-width="7" stroke-linecap="round"/>
<g fill="#ded4c0" stroke="#4a3b35" stroke-width="4.5" stroke-linejoin="round"><path d="M112 88C116 40 206 34 214 104 202 96 190 100 184 110 172 78 142 74 112 88Z"/><path d="M128 66Q168 44 206 84" fill="none"/><ellipse cx="202" cy="118" rx="21" ry="14"/><ellipse cx="206" cy="146" rx="21" ry="14"/><ellipse cx="206" cy="174" rx="21" ry="14"/></g></g>
<path d="M118 292L150 372 184 296Z" fill="#fff" stroke="#4a3b35" stroke-width="4.5" stroke-linejoin="round"/></svg>`)

const GAVEL = raw('<svg class="gavel" viewBox="0 0 300 220" aria-hidden="true"><g class="swing"><rect x="104" y="84" width="180" height="17" rx="8" fill="#a5690b"/><g stroke="#241417" stroke-width="5"><rect x="38" y="42" width="66" height="100" rx="8" fill="#f0a80e"/><path d="M28 34h86v18H28zM28 132h86v18H28z" fill="#ffd05c"/></g></g><g stroke="#241417" stroke-width="5"><path d="M8 178h126v24H8z" fill="#f0a80e"/></g></svg>')

const POT = raw('<svg class="pot" viewBox="0 0 200 240" aria-hidden="true"><g stroke="#241417" stroke-width="6" stroke-linejoin="round"><path d="M100 150C96 110 98 70 104 30" fill="none"/><path d="M100 128C40 130 18 96 14 62 60 58 96 84 100 128Z" fill="#2f8f57"/><path d="M102 112C108 66 146 48 186 50 186 92 154 120 102 112Z" fill="#3fae6d"/><path d="M104 60C78 44 80 18 100 4 124 18 126 44 104 60Z" fill="#3fae6d"/><path d="M50 162H150L138 234H62Z" fill="#c4161f"/><path d="M40 144H160V168H40Z" fill="#f0a80e"/></g></svg>')

const bigFace = (g, id, {wig = false, mood = 'calm'} = {}) => html`<span class="head">${face(g.color(id), mood, 100)}${wig ? WIG : ''}</span>`
const chip = (g, id, mood = 'done') => html`<span class="chip">${face(g.color(id), mood, 40)}<b>${g.name(id)}</b></span>`
const chips = (g, ids, mood) => ids.map(id => chip(g, id, mood))
const size = (text, steps) => 'l' + steps.filter(n => text.length > n).length
const board = (t, now) => html`<ol class="board">${t.board.map((b, i) => html`<li class="slab ${t.said.includes(i) ? 'heard' : ''} ${now === i ? 'now' : ''}"><b>${b}</b></li>`)}</ol>`

const dock = (t, g, talking) => html`<div class="dock ${['', '', '', 'three', 'four'][t.suspects.length]}"><div class="faces">${t.suspects.map(id => html`<span class="${id === talking ? 'talks' : 'rests'}">${bigFace(g, id, {mood: id === talking ? 'wow' : 'calm'})}</span>`)}</div><p>${g.name(talking)}${t.suspects.length > 1 ? html`<small>${list(t.suspects.filter(id => id !== talking).map(g.name))} may help</small>` : ''}</p></div>`

// The alarm fills the screen. While the case is on it keeps the ringer's name
// to itself, or a detective who never dared could copy one who did.
const alarm = (who, line, picture, more = '') => html`<div class="alarm ${more ? 'stays' : ''}"><i></i><div>${picture}<h2 class="${size(who, [9, 16])}">${who}</h2><p>${line}</p>${more}</div></div>`
const somebody = n => alarm(n > 1 ? `${big(word(n))} people` : 'Somebody', n > 1 ? 'smell a plant' : 'smells a plant', html`<span class="head masked"><svg viewBox="0 0 100 100"><path d="M50 8C78 8 92 30 92 55S76 94 50 94 8 80 8 55 22 8 50 8Z" fill="#241417"/><path d="M26 52Q36 42 46 52M54 52Q64 42 74 52" fill="none" stroke="#ffd05c" stroke-width="6" stroke-linecap="round"/></svg>${WIG}</span>`)

function court(s, g, part) {
  const t = s.t, late = part === 'heard', which = part === 'which', i = late ? t.said[t.q] : null
  const who = speaker(t), ask = t.askers[t.q], rung = late ? rungNow(t) : 0
  const words = late ? t.board[i] : which ? 'Which one did you say?' : t.qs[t.q]
  const over = late ? `${g.name(who)} said` : which ? `${g.name(who)}, tap it on your phone` : ask ? `${g.name(ask)} reads this out` : ''
  const under = late ? (g.passing ? '' : undecided(t, g).length ? 'A plant? Sirens are open' : '') : which ? 'No hurry. The court will wait.' : `Question ${t.q + 1} of ${ANSWERS}`
  return {
    bare: true, music: QUIET, look: 'marble', key: `${part}/${s.n}/${t.q}/${rung}`,
    sfx: rung ? 'siren' : late ? 'thunk' : which ? 'bell' : 'pop',
    body: html`<section class="court ${rung ? 'still' : ''} ${g.passing ? 'solo' : ''}">
      <p class="frieze">${t.title}</p>
      ${dock(t, g, who)}
      <div class="tablet ${late ? 'record' : ''}"><small>${over}</small><h2 class="${late ? 'l0' : size(words, [30, 46, 58])}">${words}</h2><small>${under}</small></div>
      <div class="lawyer">${ask ? html`${bigFace(g, ask, {wig: true})}<p>${g.name(ask)}</p>` : ''}</div>
      ${g.passing ? '' : board(t, i)}
      ${rung ? somebody(rung) : ''}
    </section>`,
  }
}

const names = (s, g) => list(s.t.suspects.map(g.name))
const theRule = (s, g) => `${names(s, g)} must sneak two secret phrases into the answers, out loud.`
const scene = (left, bottom) => html`<section class="call"><div class="charge">${left}</div><div class="bench">${SWAN}${GAVEL}<div class="stone"></div></div><p class="stand">${bottom}</p></section>`

const charge = (s, g) => ({
  bare: true, look: 'velvet', sfx: 'gavel', key: `charge/${s.n}`,
  body: scene(html`<p class="no">Case ${s.n + 1} of ${s.plan.length}</p><h1 class="${size(s.t.title, [30, 44])}">${s.t.title}</h1><p class="tag"><b>Exhibit A</b> ${s.t.exhibit}</p>`,
    html`<span>On the stand</span>${chips(g, s.t.suspects, 'calm')}${g.passing ? '' : html`<em>The rest: choose a question</em>`}`),
})

const nine = (s, g) => ({
  bare: true, look: 'marble', sfx: 'tada', key: `nine/${s.n}`,
  body: html`<section class="rules"><h1>Two of these are plants</h1>
    <div class="lesson">${POT}<p>${s.n ? '' : html`<b>Not the leafy kind.</b> `}The plants are the phrases ${names(s, g)} secretly ${s.t.suspects.length > 1 ? 'have' : 'has'} to say. Every answer slips in one thing from this board: two plants, and two that mean nothing.</p></div>${board(s.t)}</section>`,
})

// ---- Phones ----

// The phone shows the same nine squares as the TV, in the same places. What is
// planted wears only a small dot: the next seat is close.
const square = (t, ok, i, mark) => ({id: i, label: t.board[i], ...(!ok.includes(i) && {off: true}), ...(mark && {color: '#5a0c14'})})
const squares = (t, g, marked) => { const ok = sayable(t, g); return [{kind: 'choose', name: 'said', options: t.board.map((_, i) => square(t, ok, i, marked && t.plants.includes(i)))}] }

function suspectAsks(s, g, pid, which) {
  const t = s.t, who = speaker(t), mine = who === pid, cover = coverLeft(t), plants = plantsLeft(t)
  const budget = !plants ? 'Your plants are done. Anything else will do.'
    : !cover ? 'Only plants (the dots) from here on.'
    : cover === 1 ? 'One more without a dot, then only plants.'
    : `Still to say: ${word(plants)} with a dot, ${word(cover)} without.`
  const help = which ? '' : mine ? `Stuck? Start with: “${t.openers[t.q] || 'It all began with'}…”` : 'Whisper, finish the sentence, or tap for them.'
  return {title: t.qs[t.q], say: which ? 'Which one did you say?' : mine ? 'Slip one in, then tap it' : `${g.name(who)} answers. Help out`,
    hint: [help, budget].filter(Boolean).join('\n'), controls: squares(t, g, true)}
}
const sharedPad = (t, g) => ({title: `${g.name(speaker(t))}, tap what you slipped in`, controls: squares(t, g, false)})

function say(s, g, pid, {name, value}) {
  const t = s.t
  if (name !== 'said' || !t.suspects.includes(pid)) return
  if (!sayable(t, g).includes(value)) throw new Nope('Tap one from the list.')
  t.said.push(value)
}
const silent = s => s.t.said.length > s.t.q ? [] : s.t.suspects

// ---- Music: an organ that has never once been asked to calm down ----

const ORGAN = {bpm: 88, voices: [
  {type: 'square', gain: .1, len: 2.4, cut: 2300, attack: .02, notes: '81 79 81 . . . . . 79 77 76 74 73 . 74 . . . . . 70 . 74 . 79 . 77 . 74 . 70 . 69 67 69 . . . . . 73 . 76 . 79 . 76 . 77 . 76 . 74 . . . . . . . . . . . 74 . 77 . 82 . . . 81 79 77 . 74 . 77 . 72 . 77 . 81 . . . 79 77 76 . 72 . 77 . 76 . 73 . 69 . 73 . 76 . 79 . 82 . 79 . 81 . . . 73 . . . 74 . . . . . . .'},
  {type: 'sawtooth', gain: .055, len: 15, cut: 1300, attack: .06, notes: '62+65+69 . . . . . . . . . . . . . . . 62+67+70 . . . . . . . . . . . . . . . 61+64+69 . . . . . . . . . . . . . . . 62+65+69 . . . . . . . . . . . . . . . 62+65+70 . . . . . . . . . . . . . . . 60+65+69 . . . . . . . . . . . . . . . 61+64+67 . . . . . . . . . . . . . . . 62+65+69 . . . . . . . . . . . . . . .'},
  {type: 'triangle', gain: .34, len: 5, cut: 700, attack: .02, notes: '38 . . . . . 45 . 50 . . . 45 . . . 43 . . . . . 50 . 55 . . . 50 . . . 45 . . . . . 52 . 45 . . . 40 . . . 38 . . . . . 45 . 38 . . . . . . . 46 . . . . . 53 . 50 . . . 46 . . . 41 . . . . . 48 . 45 . . . 41 . . . 45 . . . . . 52 . 49 . . . 45 . . . 38 . . . 45 . . . 38 . . . . . . .'},
  // The gavel squeaks.
  {type: 'sine', gain: .1, len: 1, notes: '. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 98 . 101 . . . . .'},
]}
// People are talking: only a pedal note and someone's nerves.
const QUIET = {bpm: 72, voices: [
  {type: 'triangle', gain: .2, len: 10, cut: 420, attack: .05, notes: '38 . . . . . . . . . . . . . . . 36 . . . . . . . . . . . . . . . 34 . . . . . . . . . . . . . . . 33 . . . . . . . . . . . . . . .'},
  {type: 'sine', gain: .07, len: 1.2, notes: '. . . . 74 . . . . . 77 . . . . . . . . . 72 . . . . . 76 . . . . .'},
], drums: {wood: 'x.......x.......'}}

export default {
  id: 'oath', name: 'I Smell a Plant', tagline: 'Smuggle in the odd words', min: 3, max: 8, minutes: 10,
  music: ORGAN,
  decks: {crimes, general, openers},
  setup(g) {
    const s = {step: 'rule', n: 0, plan: plan(g.ids), turns: {}, last: {}, points: {}, record: []}
    newTrial(s, g)
    return s
  },
  steps: {
    // The whole game in one line, before anybody is asked for anything.
    rule: {
      secs: 7, next: () => 'call',
      phone: (s, g, pid) => s.t.suspects.includes(pid) ? {say: 'You must sneak two secret phrases into your answers, out loud', hint: s.t.suspects.length > 1 ? `${list(s.t.suspects.filter(id => id !== pid).map(g.name))} will be up there with you.` : ''} : {say: theRule(s, g), hint: 'Catch them.'},
      tv: (s, g) => ({bare: true, look: 'velvet', sfx: 'gavel', body: scene(html`<h1 class="l2">${theRule(s, g)}</h1><h1 class="catch">Catch them.</h1>`, html`<span>On the stand</span>${chips(g, s.t.suspects, 'calm')}`)}),
    },

    // Taking the stand comes before the plants are shown, so someone who lets
    // another go can still be a detective.
    call: {
      secs: 30,
      wait: (s, g) => [...s.t.suspects.filter(id => !s.t.took.includes(id)), ...(g.passing ? [] : detectives(s.t, g).filter(id => s.t.offers[id]?.length && !s.t.want[id]))],
      act(s, g, pid, {name, value}) {
        const t = s.t
        if (name === 'ask' && t.offers[pid] && !g.passing) {
          if (![0, 1].includes(value) || !t.offers[pid][value]) throw new Nope('Choose one of the two.')
          t.want[pid] = t.offers[pid][value]
        }
        if (!t.suspects.includes(pid) || t.took.includes(pid)) return
        if (name === 'stand' || (name === 'help' && t.suspects.length > 1)) t.took.push(pid)
        if (name === 'help' && t.suspects.length > 1) t.quiet.push(pid)
        // The others are still there to whisper, but no longer have to talk.
        if (name === 'solo') {
          const rest = t.suspects.filter(id => !t.took.includes(id) && id !== pid)
          t.took.push(pid, ...rest)
          t.quiet.push(...rest)
        }
        if (name === 'pass') handOn(s, g, pid)
      },
      next(s, g) {
        // Whoever was sent up at the last second gets the whole time to answer.
        if (s.t.late && s.t.suspects.some(id => !s.t.took.includes(id))) { s.t.late = false; return 'call' }
        openCourt(s, g)
        return g.passing ? 'charge' : 'plant'
      },
      phone(s, g, pid) {
        const t = s.t, others = list(t.suspects.filter(id => id !== pid).map(g.name))
        if (t.suspects.includes(pid)) {
          if (t.took.includes(pid)) return {say: 'Look innocent'}
          return {id: `${s.n}-stand-${others}`, title: t.title, say: others ? `You and ${others} did it` : 'You did it',
            hint: `Four questions, answered out loud${others ? ' between you' : ''}, with two secret phrases sneaked in.`,
            controls: [{kind: 'button', name: 'stand', label: 'I will answer'}, ...(others ? [{kind: 'button', name: 'help', label: 'I will help, not talk', optional: true}, {kind: 'button', name: 'solo', label: 'I will do all the talking', optional: true}] : []), {kind: 'button', name: 'pass', label: 'Let someone else go', optional: true}]}
        }
        if (t.want[pid]) return {title: `You will read this out to ${names(s, g)}`, say: t.want[pid]}
        if (g.passing || !t.offers[pid]?.length) return {title: t.title, say: 'You are a detective'}
        return {id: `${s.n}-ask`, title: `${names(s, g)} will sneak two secret phrases into the answers. Catch them.`, say: 'Which will you ask?', controls: [{kind: 'choose', name: 'ask', wide: true, options: t.offers[pid].map((q, i) => ({id: i, label: q}))}]}
      },
      tv: charge,
    },

    // On one phone the picture was hidden while the stand was being settled.
    charge: {secs: 6, next: () => 'nine', phone: () => ({}), tv: charge},
    nine: {secs: s => s.n ? 7 : 11, next: () => 'plant', phone: () => ({}), tv: nine},

    // The board is up before anyone is told what is planted on it.
    plant: {
      secs: 35,
      wait: s => s.t.suspects.filter(id => !s.t.ready.includes(id)),
      act(s, g, pid, {name}) { if (name === 'ready' && s.t.suspects.includes(pid) && !s.t.ready.includes(pid)) s.t.ready.push(pid) },
      next: () => 'ask',
      phone(s, g, pid) {
        const t = s.t
        if (!t.suspects.includes(pid)) return {title: `The plants are what ${names(s, g)} secretly ${t.suspects.length > 1 ? 'have' : 'has'} to say`, say: 'Two of the nine on the TV are plants', hint: 'Listen for the ones that had to be squeezed in.'}
        if (t.ready.includes(pid)) return {say: 'Look innocent'}
        return {title: 'These are your plants. Keep them secret', say: 'Say both of these',
          hint: 'One to an answer. In the other two answers, slip in anything else from the board, to hide them. A small dot will remind you which is which.',
          controls: [{kind: 'choose', name: 'ready', wide: true, picks: t.plants.length, label: g.passing ? 'Learn them by heart, and tick them off' : 'Tick them off as you learn them', button: 'Got them', options: t.plants.map(i => ({id: i, label: t.board[i]}))}]}
      },
      tv: nine,
    },

    ask: {
      secs: 45, share: true, wait: silent, act: say,
      // Time never swallows an answer: the court asks what it was.
      next: (s, g) => s.t.said.length > s.t.q ? onRecord(s, g) : 'which',
      phone(s, g, pid) {
        const t = s.t, who = speaker(t)
        if (g.passing) return sharedPad(t, g)
        if (t.suspects.includes(pid)) return suspectAsks(s, g, pid, false)
        const reads = t.askers[t.q] === pid
        return {title: reads ? `Read this out to ${g.name(who)}` : `${g.name(who)} is answering`, say: reads ? t.qs[t.q] : 'Listen for a plant', hint: `The siren opens when ${g.name(who)} has said it.`}
      },
      tv: (s, g) => court(s, g, 'ask'),
    },

    which: {
      secs: 0, share: true, wait: silent, act: say, next: onRecord,
      phone(s, g, pid) {
        if (g.passing) return sharedPad(s.t, g)
        return s.t.suspects.includes(pid) ? suspectAsks(s, g, pid, true) : {say: `Which one did ${g.name(speaker(s.t))} say?`, hint: 'Help them out.'}
      },
      tv: (s, g) => court(s, g, 'which'),
    },

    heard: {
      secs: 9,
      wait: (s, g) => undecided(s.t, g),
      act(s, g, pid, {name}) {
        const t = s.t
        if (!undecided(t, g).includes(pid)) return
        if (name === 'siren') t.sirens.push({by: pid, q: t.q, stake: stake(t, pid)})
        if (name === 'siren' || name === 'pass') t.passed.push(pid)
      },
      // The last wail must not be cut off by the next question.
      next: s => rungNow(s.t) ? 'echo' : onwards(s),
      phone: heardPhone,
      tv: (s, g) => court(s, g, 'heard'),
    },
    echo: {secs: 2.4, next: onwards, phone: heardPhone, tv: (s, g) => court(s, g, 'heard')},

    pick: {
      secs: 35,
      wait: (s, g) => detectives(s.t, g).filter(id => !s.t.picks[id]),
      act(s, g, pid, {name, value}) {
        const t = s.t, words = heard(t), n = Math.min(t.plants.length, words.length)
        if (name !== 'plants' || !detectives(t, g).includes(pid) || t.picks[pid]) return
        const got = [...new Set([value].flat())].filter(i => words.includes(i))
        if (got.length !== n) throw new Nope(`Pick ${word(n)}.`)
        t.picks[pid] = got
      },
      next(s, g) {
        if (mistrial(s.t)) return closing(s)
        lineUp(s.t, g)
        return nextTablet(s)
      },
      phone(s, g, pid) {
        const t = s.t, words = heard(t), n = Math.min(t.plants.length, words.length)
        if (t.suspects.includes(pid)) return {say: 'Say nothing now', hint: 'They are making up their minds.'}
        if (t.picks[pid]) return {say: 'Noted', hint: 'Keep a straight face.'}
        return {say: `Which ${n > 1 ? word(n) + ' were plants' : 'one was a plant'}?`, hint: `Each right vote: 100 to you. Each wrong vote: 100 to ${names(s, g)}.`,
          controls: [{kind: 'choose', name: 'plants', picks: n, button: n > 1 ? `These ${word(n)}` : 'This one', options: words.map(i => ({id: i, label: t.board[i], ...(sirensOn(t, i).includes(pid) && {sub: 'your siren'})}))}]}
      },
      tv(s, g) {
        const t = s.t, n = t.plants.length
        return {look: 'marble', music: QUIET, sfx: 'bell', key: `pick/${s.n}`,
          body: html`<section class="pick"><div><h1>Which ${word(n)} were plants?</h1><p>A right vote pays you 100. A wrong one pays ${names(s, g)}.</p></div><ol class="record">${t.said.map((i, q) => i < 0 ? '' : html`<li class="slab"><small>${t.qs[q]}</small><b>${t.board[i]}</b></li>`)}</ol></section>`}
      },
    },

    // Now it can be told who rang.
    smell: {
      secs: 2.6, next: () => 'reveal', phone: () => ({}),
      tv(s, g) {
        const t = s.t, i = t.order[t.i], who = sirensOn(t, i)
        return {bare: true, look: 'marble', music: null, sfx: 'siren', key: `smell/${s.n}/${t.i}`,
          body: html`<section>${alarm(list(who.map(g.name)), who.length > 1 ? 'smell a plant' : 'smells a plant', html`<div class="ringers">${who.map(id => face(g.color(id), 'wow', 100))}</div>`, html`<strong>${t.board[i]}</strong>`)}</section>`}
      },
    },

    reveal: {
      secs: 3.3, next: s => { s.t.i++; return nextTablet(s) }, phone: () => ({}),
      tv(s, g) {
        const t = s.t, i = t.order[t.i], bad = t.plants.includes(i), said = t.said.includes(i)
        const who = Object.keys(t.picks).filter(id => !said || t.picks[id].includes(i))
        return {
          bare: true, look: 'marble', music: null, key: `reveal/${s.n}/${t.i}`, sfx: ['tick', 'tick', 'tick', bad ? 'boom' : 'gavel'],
          body: html`<section class="reveal ${bad ? 'bad' : 'good'}">
            <div class="big"><h1 class="${size(t.board[i], [12, 18])}">${t.board[i]}</h1><em>${bad ? 'Planted' : 'Innocent'}</em></div>
            ${GAVEL}
            <p class="by">${!said ? html`<span>Never said, so everybody caught it</span>` : who.length ? html`<span>${bad ? 'Caught by' : 'Fooled'}</span>${chips(g, who, bad ? 'win' : 'sad')}` : html`<span>${bad ? 'Nobody caught it' : 'Nobody was fooled'}</span>`}</p>
            ${strip(t, t.i, true)}
          </section>`,
        }
      },
    },

    duel: {
      secs: 6.2, next: s => { s.t.i++; return nextTablet(s) }, phone: () => ({}),
      tv(s, g) {
        const t = s.t
        return {
          bare: true, look: 'marble', music: null, key: `duel/${s.n}`, sfx: ['drum', 'tick', 'tick', 'tick', 'tick', 'tick', 'tick', 'boom'],
          body: html`<section class="duel"><h1>One of these was a plant</h1><div class="pair">${t.duel.map(i => {
            const bad = t.plants.includes(i), votes = Object.keys(t.picks).filter(id => t.picks[id].includes(i)), rang = sirensOn(t, i)
            return html`<div class="${bad ? 'bad' : 'good'}"><div class="big"><h2 class="${size(t.board[i], [12, 18])}">${t.board[i]}</h2><em>${bad ? 'Planted' : 'Innocent'}</em></div>
              <p class="by"><span>${votes.length ? 'Voted for by' : 'No votes'}</span>${chips(g, votes, 'calm')}</p>${rang.length ? html`<p class="by rang"><span>Siren</span>${chips(g, rang, 'wow')}</p>` : ''}</div>`
          })}</div>${strip(t, t.order.length - 1)}</section>`,
        }
      },
    },

    verdict: {
      secs: 4.5, next: (s, g) => judge(s.t).mistrial ? nextCase(s, g) : 'tally',
      phone: verdictPhone,
      tv(s, g) {
        const t = s.t, v = judge(t)
        const who = list(t.suspects.map(g.name)), each = ids => ids.length > 1 ? ' each' : '', top = v.points[v.best[0]]
        const why = v.mistrial ? 'The court heard nothing of interest. No points for anyone.'
          : `${v.unsaid ? `${v.unsaid > 1 ? 'Two plants were' : 'A plant was'} never said, so ${who} ${t.suspects.length > 1 ? 'make' : 'makes'} ${v.misses ? `only ${VOTE * v.misses}${each(t.suspects)}` : 'nothing'}.` : v.misses ? `${count(v.misses, 'wrong vote')} ${v.misses > 1 ? 'pay' : 'pays'} ${who} ${VOTE * v.misses}${each(t.suspects)}.` : `Not one wrong vote, so nothing for ${who}.`} ${v.free ? 'No detective made more.' : `${list(v.best.map(g.name))} sniffed out ${top}${each(v.best)}.`}`
        return {
          bare: true, look: v.free ? 'mustard' : 'velvet', key: `verdict/${s.n}`, sfx: v.mistrial ? 'aww' : v.free ? ['gavel', 'tada'] : ['gavel', 'boom'],
          body: html`<section class="verdict ${v.free ? 'free' : 'guilty'}"><h1>${v.mistrial ? 'Mistrial' : v.free ? 'Free to go' : 'Guilty'}</h1>
            <div class="cell">${t.suspects.map(id => html`<figure>${bigFace(g, id, {mood: v.free ? 'win' : 'sad'})}<figcaption>${g.name(id)}</figcaption></figure>`)}</div>
            <p class="why">${why}</p></section>`,
        }
      },
    },

    // Every point with a name and a reason beside it.
    tally: {
      secs: 7.5, next: nextCase, phone: verdictPhone,
      tv(s, g) {
        const v = judge(s.t), total = id => s.points[id] || 0
        const rows = [...g.ids].sort((a, b) => total(b) - total(a))
        return {
          bare: true, look: 'marble', key: `tally/${s.n}`, sfx: 'whoosh',
          body: html`<section class="tally"><h1>After case ${s.n + 1} of ${s.plan.length}</h1><ol>${rows.map((id, i) => html`<li style="--i:${i}" class="${s.t.suspects.includes(id) ? 'sus' : ''}">${face(g.color(id), v.points[id] ? 'done' : 'calm', 50)}<b>${g.name(id)}</b><span>${v.why[id] || 'did not vote'}</span><i>${signed(v.points[id] || 0)}</i><strong>${total(id) < 0 ? signed(total(id)) : total(id)}</strong></li>`)}</ol></section>`,
        }
      },
    },
  },

  results(s, g) {
    const ear = g.ids.map(id => [id, ...s.record.reduce(([n, of], r) => r.caught[id] === undefined ? [n, of] : [n + r.caught[id], of + r.plants], [0, 0])]).filter(x => x[1]).sort((a, b) => b[1] / b[2] - a[1] / a[2])[0]
    const liar = [...s.record].filter(r => r.misses).sort((a, b) => b.misses / b.of - a.misses / a.of)[0]
    return {
      points: Object.fromEntries(g.ids.map(id => [id, s.points[id] || 0])),
      lines: [ear && `Best nose: ${g.name(ear[0])}, ${ear[1]} of ${count(ear[2], 'plant')}.`,
        liar && `Best ${liar.suspects.length > 1 ? 'liars' : 'liar'}: ${list(liar.suspects.map(g.name))}, ${liar.misses} of ${count(liar.of, 'vote')} wrong.`].filter(Boolean),
    }
  },
}

function strip(t, upTo, turning) {
  return html`<ol class="strip">${[...t.order, ...t.duel].map((i, k) => k > upTo ? html`<li></li>` : html`<li class="${turning && k === upTo ? 'late' : ''} ${t.plants.includes(i) ? 'bad' : 'good'}">${t.board[i]}</li>`)}</ol>`
}

function heardPhone(s, g, pid) {
  const t = s.t
  if (t.suspects.includes(pid)) return {say: 'On the record'}
  const mine = t.sirens.some(x => x.by === pid && x.q === t.q), bet = stake(t, pid)
  const v = {title: `${g.name(speaker(t))} said`, say: t.board[t.said[t.q]]}
  if (!undecided(t, g).includes(pid) || s.step !== 'heard') return {...v, hint: mine ? 'Your siren is on this one. Keep a straight face.' : ''}
  return {...v, hint: `If this is a plant you win ${bet}. If not, you lose ${bet}.`, controls: [{kind: 'choose', name: 'siren', wide: true, options: [{id: 'siren', label: 'Siren', sub: `bet ${bet}`}]}, {kind: 'button', name: 'pass', label: 'Let it go', quiet: true}]}
}

function verdictPhone(s, g, pid) {
  const v = judge(s.t)
  if (v.mistrial) return {say: 'Mistrial', hint: 'No points for anyone.'}
  return {say: `${signed(v.points[pid] || 0)} points`, hint: big(v.why[pid] || 'did not vote') + '.'}
}
