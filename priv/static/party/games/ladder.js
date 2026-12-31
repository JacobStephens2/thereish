// Hold the Ladder. The whole table climbs together. Each rung asks for one
// thing, everyone secretly writes one word, and the rung holds if enough of
// them wrote the same word. It is one team: nobody is ever told who broke a
// rung, nobody is ranked, and the only prizes are two titles at the very end.
import {html, raw, line, plain, list, count, Nope} from '../kit.js'
import {face} from '../faces.js'
import {decks, twins, cousins, kin} from '../content/ladder.js'

const TOP = 10, FALLS = 3, ROPES = 2
// Two climbs share this many rungs, which keeps an evening's game near nine minutes.
const LONGEST = 14, EARLY = 7
const own = (o, k) => Object.hasOwn(o, k)
const sum = a => a.reduce((x, y) => x + y, 0)
const NUMBER = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight']

// How many must match, and the rung from which it takes one more. Not a neat
// rule: these are the numbers that let every size of table reach the moon about
// one game in three when the odds of real answers are played out.
const NEED = {2: [2, 0], 3: [2, 0], 4: [2, 9], 5: [2, 8], 6: [3, 0], 7: [3, 9], 8: [3, 8]}
export const needed = (n, rung) => { const [k, from] = NEED[Math.max(2, Math.min(8, n))]; return from && rung >= from ? k + 1 : k }

// Where they are, and what happened on the way. `n` is somebody at the table,
// `w` a word that one of them wrote alone on this rung, if there was one.
const PLACES = [
  ['The kitchen floor', () => ''],
  ['The top shelf', n => `${n} has found the good biscuits.`],
  ['The attic', n => `${n} is not leaving without the rocking horse.`],
  ['The rooftops', (n, w) => w ? `The pigeon would have said ${w}.` : `The pigeon does not trust ${n}.`],
  ['The treetops', n => `The owl says ${n} is breathing too loudly.`],
  ['The weathercock', (n, w) => w ? `The cockerel has started saying ${w}.` : `${n} would like it noted that it is windy.`],
  ['The clouds', n => `${n} tried to sit on one.`],
  ['The balloon', (n, w) => w ? `They are holding up a sign. It says ${w}.` : `They are only waving at ${n}.`],
  ['The aeroplane', n => `Row 14 has asked ${n} to stop staring.`],
  ['The edge of the sky', n => `${n} has just looked down.`],
  ['The moon', () => ''],
]
const place = h => PLACES[h][0]
const low = w => w[0].toLowerCase() + w.slice(1)

const RESIDENTS = [
  ['cow', 'A cow. She says that chair is taken.'],
  ['goose', 'A goose. It was here first and it will tell you so.'],
  ['snail', 'A snail. It set off in the spring.'],
]

// Matching words -----------------------------------------------------------

// "running" and "run", "dance" and "dancing".
const stem = w => {
  const m = /^(.*[aeiouy].*)ing$/.exec(w)
  const r = m && m[1].length > 2 ? m[1] : w
  return r.replace(/([^aeiouls])\1$/, '$1').replace(/(..)e$/, '$1')
}
// "Take your shoes off" is SHOES. "Go to bed" is BED.
const bare = w => {
  let x = plain(w).replace(/(?<=.) (off|on|please|time)$/, '')
  for (let i = 0; i < 2; i++) x = x.replace(/^(his|her|their|its|to|a|the|my|your|our|a pair of|pair of|lots of|going|go|take|taking|have|having|do|doing|get|getting|be|being) (?=.)/, '')
  return x.replace(/^(\d+) ?(am|pm|oclock)$/, '$1').replace(/(.)\1{2,}/g, '$1')
}
const stems = w => bare(w).split(' ').map(stem).join(' ')
const TWIN = new Map(twins.trim().split('\n').flatMap((l, i) => l.split(',').flatMap(w => [[bare(w), '=' + i], [stems(w), '=' + i]])))
const keyOf = w => TWIN.get(bare(w)) ?? TWIN.get(stems(w)) ?? stems(w)
const lines = text => text.trim().split('\n').map(l => l.split(',').map(stems))
const FAMILY = lines(cousins)
const KIN = Object.fromEntries(Object.entries(kin).map(([k, l]) => [k, new Set(l.split(',').map(w => keyOf(w)))]))

// One letter too many or too few in a long word is a typing slip.
const slip = (a, b) => {
  if (a.length > b.length) [a, b] = [b, a]
  if (a.length < 6 || b.length - a.length !== 1 || a[0] !== b[0]) return false
  let i = 0
  while (a[i] === b[i] && i < a.length) i++
  return a.slice(i) === b.slice(i + 1)
}
const steps = (a, b) => {
  let row = Array.from({length: b.length + 1}, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]))
    row = next
  }
  return row[b.length]
}
export const sameWord = (a, b) => bare(a) !== '' && (keyOf(a) === keyOf(b) || slip(bare(a), bare(b)))
// Is this word a person, and could it be the same person as that one?
const person = (w, names) => names.some(n => keyOf(n) === keyOf(w)) ? 'name' : Object.keys(KIN).find(k => KIN[k].has(keyOf(w)))
const samePerson = (a, b, names) => {
  const x = person(a, names), y = person(b, names)
  return !!x && !!y && !(x === 'name' && y === 'name') && (x === y || ['name', 'any'].includes(x) || ['name', 'any'].includes(y))
}
// Close enough to be worth asking the table about: "car keys" and "keys",
// "metal" and "tin foil". `names` are the players, when a word may be a person.
export const nearly = (a, b, names = null) => {
  const x = stems(a), y = stems(b)
  if (!x || !y) return false
  if (FAMILY.some(f => f.includes(x) && f.includes(y)) || (names && samePerson(a, b, names))) return true
  const p = x.split(' '), q = y.split(' '), [few, many] = p.length < q.length ? [p, q] : [q, p]
  if (few.length < many.length && few.every(w => many.includes(w))) return true
  return x[0] === y[0] && Math.min(x.length, y.length) > 3 && steps(x, y) <= (Math.min(x.length, y.length) > 6 ? 2 : 1)
}

// Words into groups, the biggest first.
export function groupWords(answers) {
  const groups = []
  for (const [id, w] of answers) {
    const at = groups.find(x => x.words.some(v => sameWord(v, w)))
    if (at) { at.ids.push(id); at.words.push(w) } else groups.push({ids: [id], words: [w]})
  }
  return tidy(groups)
}
function tidy(groups) {
  for (const x of groups) {
    const n = {}
    for (const w of x.words) n[w.toLowerCase()] = (n[w.toLowerCase()] || 0) + 1
    const order = Object.keys(n).sort((a, b) => n[b] - n[a] || a.length - b.length)
    x.word = order[0]
    const seen = [plain(order[0])]
    x.also = order.filter(w => !seen.includes(plain(w)) && seen.push(plain(w)))
  }
  return groups.sort((a, b) => b.ids.length - a.ids.length)
}

// Rules --------------------------------------------------------------------

// Someone who has missed two rungs in a row has gone to the shops. The rest of
// the table should not need their word.
const here = (s, g) => { const on = g.ids.filter(id => (s.quiet[id] || 0) < 2); return on.length ? on : g.ids }

function ask(s, g) {
  s.asked++
  const rung = s.h + 1, on = here(s, g), level = rung <= 3 ? 'easy' : rung <= 7 ? 'mid' : 'hard'
  let about = null, deck = level + 'All'
  if ([1, 3, 4].includes(s.asked % 5)) {
    // Three cards in five are about somebody. Everyone gets one before anyone
    // gets two, and a second time round starts only if there is room to finish it.
    const least = Math.min(...on.map(id => s.stars[id] || 0)), next = on.filter(id => (s.stars[id] || 0) === least)
    if (least === 0 || next.length < on.length || (TOP - s.h) * .6 >= on.length) {
      about = g.pick(next)
      s.stars[about] = (s.stars[about] || 0) + 1
      deck = level + 'You'
    } else deck = 'who'
  }
  const card = g.deal(deck)[0]
  const need = needed(here(s, g).length, rung)
  Object.assign(s, {
    q: {text: card.t.replaceAll('{name}', () => g.name(about)), about, who: deck === 'who', need, more: s.q !== null && need > s.q.need, of: here(s, g).length},
    got: {}, groups: [], odd: null, pairs: [], votes: {}, tally: null, taps: {}, wrote: null, gift: false, face: g.pick(on),
  })
  return 'write'
}

function gather(s, g) {
  for (const id of g.ids) s.quiet[id] = own(s.got, id) ? 0 : (s.quiet[id] || 0) + 1
  s.groups = groupWords(g.ids.filter(id => own(s.got, id)).map(id => [id, s.got[id]]))
  // The person the question is about is the odd word worth hearing first.
  const alone = s.groups.filter(x => x.ids.length === 1)
  s.odd = (alone.find(x => x.ids[0] === s.q.about) || (alone.length ? g.pick(alone) : null))?.word ?? null
  return 'show'
}

const size = s => s.groups[0]?.ids.length || 0
const holds = s => size(s) >= s.q.need
// Pairs of answers worth a vote: they might be the same thing, and it matters,
// because it saves the rung or because one is the word of the person it is about.
function pairs(s, g) {
  const out = [], names = s.q.who ? null : g.players.map(p => p.name)
  const lone = x => x.ids.length === 1 && x.ids[0] === s.q.about
  s.groups.forEach((x, a) => s.groups.slice(a + 1).forEach((y, i) => {
    const n = x.ids.length + y.ids.length
    if ((!holds(s) && n >= s.q.need || (lone(x) || lone(y)) && n > 2) && nearly(x.word, y.word, names)) out.push({a, b: a + 1 + i, n})
  }))
  return out.sort((x, y) => y.n - x.n).slice(0, 3)
}

function up(s, won, rope) {
  s.from = s.h
  s.h++
  s.best = Math.max(s.best, s.h)
  s.wrote = {won, rope}
  return s.h === TOP ? 'moon' : 'climb'
}
function down(s) {
  s.from = s.h
  s.falls++
  s.h = s.falls >= FALLS ? 0 : Math.max(0, s.h - 1)
  return s.falls >= FALLS ? 'crash' : 'fall'
}

function judge(s, g) {
  for (const x of s.groups) for (const id of x.ids) {
    if (x.ids.length > 1) {
      s.hits[id] = (s.hits[id] || 0) + 1
      if (id !== s.q.about && x.ids.includes(s.q.about)) s.reads[id] = (s.reads[id] || 0) + 1
    } else {
      s.solo[id] = (s.solo[id] || 0) + 1
      s.lone.push({q: s.q.text, word: x.word, by: id, fun: funny(s, g, x)})
    }
  }
  if (!s.groups.some(x => x.ids.length === 1 && x.word === s.odd)) s.odd = null
  if (!holds(s)) return s.ropes && s.groups.length ? 'rope' : down(s)
  // One word from the whole table is worth a new rope.
  s.gift = s.ropes < ROPES && size(s) >= 3 && size(s) === s.q.of
  if (s.gift) s.ropes++
  return up(s, s.groups.filter(x => x.ids.length >= s.q.need).map(x => ({word: x.word, n: x.ids.length})), false)
}

// A guess at which lone answer the table will laugh at twice: one about a
// person, above all their own, and one that flew in the face of everybody else.
function funny(s, g, x) {
  const w = bare(x.word)
  return (s.q.about ? 3 : 0) + (x.ids[0] === s.q.about ? 3 : 0) + (size(s) > 1 ? Math.min(3, size(s) - 1) : 0)
    + (/^(no|nothing|none|never|not|nobody|everything|all)\b|=/.test(w) ? 2 : 0) + (w.includes(' ') ? 1 : 0)
    + (g.players.some(p => keyOf(p.name) === keyOf(x.word)) && !s.q.who ? 2 : 0)
}

const again = (s, g) => s.asked >= LONGEST ? 'home' : ask(s, g)
function goodbye(s, g) {
  const best = g.shuffle(s.lone.filter(x => x.fun > 2)).sort((a, b) => b.fun - a.fun)
  // One each first, so that the last laugh is shared.
  const first = best.filter((x, i) => best.findIndex(y => y.by === x.by) === i)
  s.album = [...first, ...best.filter(x => !first.includes(x))].slice(0, 3).reverse()
  return s.album.length ? 'album' : 'titles'
}
// The titles. Matching the person a card was about counts twice.
const champs = (g, score, least) => { const n = Object.fromEntries(g.ids.map(id => [id, score(id)])), top = Math.max(...Object.values(n)); return top < least ? [] : g.ids.filter(id => n[id] === top) }
const readers = (s, g) => champs(g, id => (s.hits[id] || 0) + (s.reads[id] || 0), 1)
const thinkers = (s, g) => champs(g, id => s.solo[id] || 0, 2)

const play = {
  intro: {secs: 8, next: ask, phone: () => ({say: 'You are one team', hint: 'One ladder, and nobody wins alone. Try to write the same word as the others. No talking.'}),
    tv: (s, g) => ({sfx: ['creak', 'thunk'], music: BAND[0], bare: true, body: stage(s, g, {mood: () => 'done', front: html`
      <div class="ld-sign ld-big"><h1>Write the same word</h1><p>You are one team. When enough of you match, you all climb.</p></div>`})})},

  write: {
    secs: 60,
    wait: (s, g) => g.ids.filter(id => !own(s.got, id)),
    act(s, g, pid, {name, value}) {
      if (name !== 'word' || own(s.got, pid)) return
      const w = line(typeof value === 'string' ? value : '', 22)
      if (!plain(w)) throw new Nope('Write one word first.')
      s.got[pid] = /^(me|myself|i|moi)$/.test(plain(w)) ? g.name(pid) : w
    },
    next: gather,
    phone: (s, g, pid) => own(s.got, pid)
      ? {say: 'Now keep a straight face', hint: `You wrote: ${s.got[pid]}`}
      : {title: pid === s.q.about ? 'This one is about you' : `Rung ${s.h + 1}`, say: s.q.text,
        hint: pid === s.q.about ? 'Just tell the truth. The others are trying to write the same as you.' : s.q.about ? `What will ${g.name(s.q.about)} write? Write the same.` : s.q.who ? 'Write one name: whoever most of you will pick.' : 'Write the first thing most people would think of.',
        controls: [{kind: 'text', name: 'word', placeholder: 'One word', max: 22, rows: 1, button: 'Send it up'}]},
    tv: (s, g) => ({sfx: 'thunk', ping: ticks(s.got, 'pop'), music: BAND[s.h], bare: true, body: stage(s, g, {
      cls: 'asking', plank: plank(s), mood: id => own(s.got, id) ? 'done' : 'calm', busy: id => !own(s.got, id),
      front: html`<div class="tags"><p class="tag need">${s.q.need >= s.q.of ? 'All of you' : NUMBER[s.q.need] + ' of you'} must write the same word${s.q.more ? html`<small>One more than before</small>` : ''}${s.q.about ? html`<small>${g.name(s.q.about)} tells the truth. Everyone else guesses it.</small>` : ''}</p>${ropes(s)}${s.falls ? html`<p class="tag fell">${count(s.falls, 'fall')}<small>${FALLS - s.falls === 1 ? 'The next one ends the climb' : 'Three ends the climb'}</small></p>` : ''}</div>`})}),
  },

  show: {
    secs: s => 6 + Math.min(3, s.groups.length * .4),
    next(s, g) { s.pairs = pairs(s, g); return s.pairs.length ? 'same' : judge(s, g) },
    phone: () => ({}),
    tv: (s, g) => ({sfx: s.groups.length ? s.groups.map(() => 'thunk') : 'creak', music: BAND[s.h], bare: true,
      body: stage(s, g, {plank: plank(s), mood: () => 'calm', front: html`<div class="answers">${blocks(s, g)}${said(s, g)}</div>`})}),
  },

  // Only when two answers look like the same thing and it would matter.
  same: {
    secs: 20,
    wait: (s, g) => g.ids.filter(id => !own(s.votes, id)),
    act(s, g, pid, {name, value}) {
      if (name === 'agree' && !own(s.votes, pid) && (value === 'no' || s.pairs.some((x, i) => 'p' + i === value))) s.votes[pid] = value
    },
    next(s) {
      const v = Object.values(s.votes), n = k => v.filter(x => x === k).length
      const at = s.pairs.reduce((a, x, i) => n('p' + i) > n('p' + a) ? i : a, 0), {a, b} = s.pairs[at], yes = n('p' + at)
      s.tally = {yes, no: v.length - yes, a: s.groups[a].word, b: s.groups[b].word, ok: yes > v.length - yes}
      if (s.tally.ok) {
        const [y] = s.groups.splice(b, 1)
        s.groups[a].ids.push(...y.ids); s.groups[a].words.push(...y.words)
        tidy(s.groups)
      }
      return 'voted'
    },
    phone(s, g, pid) {
      if (own(s.votes, pid)) return {say: 'Vote sent'}
      const both = x => `${caps(s.groups[x.a].word)} and ${caps(s.groups[x.b].word)}`
      return s.pairs.length === 1
        ? {title: 'Vote', say: `${both(s.pairs[0])}: the same thing?`, controls: [{kind: 'choose', name: 'agree', wide: true, options: [{id: 'p0', label: 'Same thing'}, {id: 'no', label: 'Not the same'}]}]}
        : {title: 'Vote', say: 'Tap the pair that means the same thing', controls: [{kind: 'choose', name: 'agree', wide: true, options: [...s.pairs.map((x, i) => ({id: 'p' + i, label: both(x)})), {id: 'no', label: 'None of them'}]}]}
    },
    tv: (s, g) => ({sfx: 'pop', ping: ticks(s.votes, 'tick'), music: TENSE, bare: true, body: stage(s, g, {plank: plank(s), mood: id => own(s.votes, id) ? 'done' : 'calm', busy: id => !own(s.votes, id),
      front: html`<div class="answers"><p class="ld-sign">${s.pairs.length > 1 ? 'Which pair is the same thing?' : 'Are these the same thing?'} Vote on your phone.</p>${s.pairs.map(x => html`<div class="pair ${s.pairs.length > 1 ? 'few' : ''}">${chip(s.groups[x.a], 0)}<i class="join"></i>${chip(s.groups[x.b], 1)}</div>`)}</div>`})}),
  },

  voted: {
    secs: 4.5,
    next: judge,
    phone: () => ({}),
    tv: (s, g) => ({sfx: s.tally.ok ? ['pop', 'thunk'] : 'creak', music: TENSE, bare: true, body: stage(s, g, {cls: 'still', plank: plank(s), mood: () => s.tally.ok ? 'done' : 'calm',
      front: html`<div class="answers"><p class="ld-sign">${caps(s.tally.a)} and ${caps(s.tally.b)}: <b>${s.tally.ok ? 'same thing' : 'not the same'}</b><br>${s.tally.yes + s.tally.no ? `${s.tally.yes} of ${count(s.tally.yes + s.tally.no, 'vote')}.${s.tally.ok ? '' : ' It takes more than half.'}` : 'Nobody voted.'}</p>${blocks(s, g)}</div>`})}),
  },

  rope: {
    secs: 22,
    wait: (s, g) => g.ids.filter(id => !own(s.taps, id)),
    act(s, g, pid, {name, value}) {
      if (name === 'tap' && !own(s.taps, pid) && s.groups.some((x, i) => 'w' + i === value)) s.taps[pid] = value
    },
    next(s, g) {
      s.ropes--
      const n = s.groups.map((x, i) => g.ids.filter(id => s.taps[id] === 'w' + i))
      const best = n.reduce((a, b, i) => b.length > n[a].length ? i : a, 0)
      s.pulls = n.map(x => x.length)
      if (n[best].length < s.q.need) return down(s)
      return up(s, n.flatMap((x, i) => x.length >= s.q.need ? [{word: s.groups[i].word, n: x.length}] : []).sort((a, b) => b.n - a.n), true)
    },
    phone: (s, g, pid) => own(s.taps, pid) ? {say: 'Hold on'}
      : {title: 'A rope', say: 'Tap the word the others will tap', hint: `If ${s.q.need} of you tap the same one, the rung is saved. Still no talking.`, controls: [{kind: 'choose', name: 'tap', wide: s.groups.length < 5, options: words(s)}]},
    tv: (s, g) => ({sfx: ['creak', 'whoosh', 'creak'], ping: ticks(s.taps, 'creak'), music: TENSE, bare: true, body: stage(s, g, {
      cls: 'roped', plank: plank(s), mood: id => own(s.taps, id) ? 'done' : 'wow', busy: id => !own(s.taps, id),
      front: html`<div class="answers"><p class="ld-sign">One rope. Tap a word: if ${s.q.need} of you tap the same one, it holds.</p>${blocks(s, g, true)}</div>`})}),
  },

  climb: {
    secs: 6.6,
    next: again,
    phone: (s, g, pid) => ({say: feeling(s, g, pid)}),
    tv: (s, g) => ({sfx: ['thunk', 'thunk', 'tada'], music: RISE[s.h], bare: true, body: stage(s, g, {
      cls: 'climbing', from: s.from, plank: plank(s, true), mood: () => 'win',
      front: html`${held(s)}<div class="ld-sign arrive"><i class="disc">${s.h}</i><h2>${place(s.h)}</h2><p>${PLACES[s.h][1](g.name(s.face), s.odd && caps(s.odd))}</p></div>`})}),
  },

  fall: {
    secs: 6.6,
    next: again,
    phone: (s, g, pid) => ({say: feeling(s, g, pid)}),
    tv: (s, g) => ({sfx: ['creak', 'creak', 'gavel', 'whoosh', 'whoosh', 'boom', 'aww'], music: null, bare: true, body: stage(s, g, {
      cls: 'falling', from: s.from, plank: broken(s), mood: () => 'wow',
      front: html`${tried(s)}<div class="ld-sign arrive"><i class="disc bad">${s.h}</i><h2>${s.from ? 'Down one' : 'Straight back down'}</h2><p>${s.from ? place(s.h) + '.' : 'You were on the floor already. It still hurt.'} ${s.falls === FALLS - 1 ? 'One more fall and the ladder goes.' : ''}</p></div>`})}),
  },

  crash: {
    secs: 8,
    next(s, g) {
      if (s.climb > 1 || s.asked > EARLY) return goodbye(s, g)
      Object.assign(s, {climb: 2, falls: 0, ropes: ROPES, from: 0, h: s.best})
      return 'again'
    },
    phone: () => ({say: 'Everybody down'}),
    tv: (s, g) => ({sfx: ['creak', 'creak', 'creak', 'whoosh', 'whoosh', 'whoosh', 'boom', 'splat', 'honk'], music: null, bare: true, body: stage(s, g, {
      cls: 'crashing', from: s.from, plank: broken(s), mood: () => 'wow', basket: true,
      front: html`${tried(s)}<div class="ld-sign arrive"><h2>All the way down</h2><p>Three falls. Everyone is in the laundry basket.</p></div>`})}),
  },

  again: {
    secs: 6,
    next: ask,
    phone: () => ({say: 'One more go'}),
    tv: (s, g) => ({sfx: ['thunk', 'tada'], music: RISE[s.h], bare: true, body: stage(s, g, {cls: 'climbing quick', from: 0, mood: () => 'done',
      front: html`<div class="ld-sign arrive"><i class="disc">${s.h}</i><h2>There is another ladder</h2><p>${s.h ? `It starts where you got to: ${low(place(s.h))}. Two new ropes.` : 'Two new ropes. Up you go.'}</p></div>`})}),
  },

  moon: {
    secs: 11,
    next: goodbye,
    phone: (s, g, pid) => ({say: 'You are on the moon', hint: feeling(s, g, pid)}),
    tv: (s, g) => ({sfx: ['thunk', 'thunk', 'tada', 'win'], music: MOON, bare: true, body: stage(s, g, {cls: 'climbing landed', from: s.from, mood: () => 'win', guest: RESIDENTS[s.guest][0],
      front: html`${held(s)}<div class="ld-sign arrive"><i class="disc">10</i><h2>The moon</h2><p class="late">${RESIDENTS[s.guest][1]}</p></div>`})}),
  },

  home: {
    secs: 6,
    next: goodbye,
    phone: () => ({say: 'Time to come down'}),
    tv: (s, g) => ({sfx: ['creak', 'bell'], music: BAND[s.h], bare: true, body: stage(s, g, {mood: () => 'done',
      front: html`<div class="ld-sign ld-big"><h1>That is far enough</h1><p>The ladder has to be back by supper. You got to ${low(place(s.best))}.</p></div>`})}),
  },

  album: {
    secs: s => 4 + s.album.length * 3,
    next: () => 'titles',
    phone: (s, g, pid) => s.album.some(x => x.by === pid) ? {say: 'One of these is yours'} : {},
    tv: (s, g) => ({sfx: s.album.map(() => 'pop'), music: BAND[0], bare: true, body: html`<div class="ld album"><div class="lid"></div><h1>Nobody else wrote</h1><ul>${s.album.map((x, i) => html`<li style="--i:${i}"><span>${x.q}</span><b class="block c${i}">${x.word}</b><figure>${face(g.color(x.by), 'win', 90)}<figcaption>${g.name(x.by)}</figcaption></figure></li>`)}</ul></div>`}),
  },

  titles: {
    secs: 8,
    next: () => 'end',
    phone: (s, g, pid) => readers(s, g).includes(pid) ? {say: 'Best mind-reader'} : thinkers(s, g).includes(pid) ? {say: 'Freest thinker'} : {},
    tv: (s, g) => ({sfx: ['pop', 'tada'], music: BAND[0], bare: true, body: html`<div class="ld album titles"><div class="lid"></div><h1>${s.best === TOP ? 'You all reached the moon' : s.best ? `You all got to ${low(place(s.best))}` : 'You all stayed in the kitchen'}</h1><ul>${honours(s, g).map(([t, ids, why], i) => html`<li style="--i:${i}"><div class="crowned">${ids.length > 4 ? '' : ids.map(id => html`<figure>${CROWN}${face(g.color(id), 'win', 90)}<figcaption>${g.name(id)}</figcaption></figure>`)}</div><div><h2>${t}</h2><p>${ids.length > 4 ? 'Too many of you to crown. ' : ''}${why}</p></div></li>`)}</ul></div>`}),
  },
}

export default {
  id: 'ladder', name: 'Hold the Ladder', tagline: 'All write the same word, and climb',
  min: 3, max: 8, minutes: 9,
  decks,
  setup: g => ({
    step: 'intro', h: 0, from: 0, best: 0, climb: 1, falls: 0, ropes: ROPES, asked: 0, guest: Math.floor(g.rand() * RESIDENTS.length),
    hits: {}, reads: {}, solo: {}, stars: {}, quiet: {}, lone: [], album: [], pulls: [],
    q: null, got: {}, groups: [], odd: null, pairs: [], votes: {}, tally: null, taps: {}, wrote: null, gift: false, face: g.ids[0],
  }),
  steps: play,
  // One team, one height: every bar on the podium is the same.
  results: (s, g) => ({
    points: Object.fromEntries(g.ids.map(id => [id, s.best])),
    title: s.best === TOP ? 'You held the ladder' : s.best ? `${place(s.best)}. Rung ${s.best}.` : 'Still on the floor',
    lines: honours(s, g).map(([t, ids]) => `${t}: ${ids.length === g.ids.length ? 'all of you' : list(ids.map(g.name))}.`),
    winners: s.best === TOP ? [...g.ids] : [],
  }),
}

// What the screens say -----------------------------------------------------

const caps = w => w.toUpperCase()
const words = s => s.groups.map((x, i) => ({id: 'w' + i, label: caps(x.word)}))
const ticks = (o, sound) => { const n = Object.keys(o).length; return n ? [n, sound] : undefined }
const others = n => n === 1 ? 'one other' : `${n} others`

function honours(s, g) {
  const r = readers(s, g), t = thinkers(s, g), hits = r.length ? s.hits[r[0]] || 0 : 0, reads = r.length ? s.reads[r[0]] || 0 : 0
  return [
    ...(r.length ? [['Best mind-reader', r, r.length > 1 ? 'Always thinking what you were thinking.' : `Matched ${hits === 1 ? 'once' : hits === 2 ? 'twice' : hits + ' times'}${reads ? `, ${reads} of them with the person it was about` : ''}.`]] : []),
    ...(t.length ? [['Freest thinker', t, `${s.solo[t[0]]} words that nobody else would have thought of.`]] : []),
  ]
}

// For a word nobody else wrote. The phone is on that player's side.
const ALONE = [
  w => `${w}. We would have gone with that too.`, w => `${w}. Ahead of its time.`, w => `${w}. The others will come round.`,
  w => `${w}. Somebody had to say it.`, w => `${w}. Stand by it.`, w => `${w}. That is staying with us.`,
  w => `${w}. Honestly, good point.`, w => `${w}. The owl agrees with you.`, w => `${w}. One day they will understand.`,
  w => `${w}. Nobody saw that coming.`, w => `${w}. Keep going like this.`,
]
function feeling(s, g, pid) {
  if (own(s.taps, pid)) {
    const i = Number(s.taps[pid].slice(1)), n = s.pulls[i] - 1
    return n ? `You and ${others(n)} pulled on ${caps(s.groups[i].word)}` : `You pulled on ${caps(s.groups[i].word)} with all your might`
  }
  const x = s.groups.find(y => y.ids.includes(pid))
  if (!x) return 'Hold on tight'
  const n = x.ids.length - 1, me = pid === s.q.about
  if (n && me) return n === 1 ? 'One of them knows you well' : `${NUMBER[n]} of them know you well`
  if (n) return x.ids.includes(s.q.about) ? `You read ${g.name(s.q.about)}'s mind` : `You and ${others(n)} wrote ${caps(x.word)}`
  if (me) return `${caps(x.word)}. Now they know.`
  return ALONE[(g.ids.indexOf(pid) * 3 + (s.solo[pid] || 0)) % ALONE.length](caps(x.word))
}

function said(s, g) {
  const n = sum(s.groups.map(x => x.ids.length))
  if (!n) return html`<p class="ld-sign said">Nobody wrote anything.</p>`
  if (n > 2 && size(s) === n) return html`<p class="ld-sign said">All of you. One word.</p>`
  const mine = s.groups.find(x => x.ids.includes(s.q.about))
  if (mine && mine.ids.length === 1) return html`<p class="ld-sign said">And ${g.name(s.q.about)} wrote <b>${mine.word}</b></p>`
  if (n > 2 && size(s) === 1) return html`<p class="ld-sign said">${NUMBER[n]} people, ${NUMBER[n].toLowerCase()} different words.</p>`
  if (s.odd) return html`<p class="ld-sign said">One of you wrote <b>${s.odd}</b></p>`
  return ''
}

function held(s) {
  const {won, rope} = s.wrote, n = won[0].n
  const why = won.length > 1 ? `${won.every(x => x.n === n) ? `${NUMBER[n]} of you each` : won.map((x, i) => i ? NUMBER[x.n].toLowerCase() : NUMBER[x.n]).join(' and ') + ' of you'}. ${rope ? 'Two ropes for the price of one.' : 'It holds twice over.'}`
    : rope ? `${NUMBER[n]} of you pulled. The rope held.` : s.gift ? 'Every one of you. Here is a rope back.' : n === s.q.of && n > 2 ? 'Every one of you.' : `${NUMBER[n]} of you. It holds.`
  return html`<div class="ld-sign held"><h2>${list(won.map(x => x.word))}</h2><p>${why}</p></div>`
}
const tried = s => html`<div class="ld-sign held"><h2>${s.groups.length ? (Object.keys(s.taps).length ? 'The rope slipped' : 'Not enough') : 'Not a word'}</h2><p>${s.groups.length ? `It took ${s.q.need}. The most was ${Math.max(size(s), ...(Object.keys(s.taps).length ? s.pulls : []))}.` : 'The rung gave up waiting.'}</p></div>`

// Every answer is a wooden block. Pegs fill the holes the rung needs filled.
function blocks(s, g, plainly) {
  const long = s.groups.reduce((n, x) => n + x.word.length + 4, 0)
  // Loners land first and the biggest group last, so the hope lasts longest.
  const order = s.groups.map((x, i) => [x, i]).reverse()
  return html`<ul class="blocks ${long > 90 || s.groups.length > 6 ? 'sml' : long > 48 || s.groups.length > 4 ? 'mid' : ''}">${order.map(([x, i], k) => html`<li class="block c${i % 5} ${!plainly && x.word === s.odd ? 'lit' : ''}" style="--i:${k}"><b>${x.word}</b>${x.also.length ? html`<small>and ${x.also.join(', ')}</small>` : ''}${plainly ? '' : x.ids.length > 1 ? pegs(x.ids.length, s.q.need) : ''}${!plainly && x.ids.length > 1 && x.ids.includes(s.q.about) ? html`<em>${g.name(s.q.about)} agrees</em>` : ''}</li>`)}</ul>`
}
const chip = (x, c) => html`<b class="block c${c}">${x.word}<span class="pegs">${x.ids.map(() => html`<i class="in"></i>`)}</span></b>`
const pegs = (n, need) => html`<span class="pegs">${Array.from({length: Math.max(n, need)}, (_, i) => html`<i class="${i < n ? 'in' : ''}"></i>`)}</span>`

const fit = t => t.length > 42 ? 'sml' : t.length > 26 ? 'mid' : ''
const board = (s, stamp) => html`<i class="disc">${s.h + (stamp ? 0 : 1)}</i><h2 class="${fit(s.q.text)}">${s.q.text}</h2>`
const plank = (s, stamp) => html`<div class="plank">${board(s, stamp)}</div>`
const broken = s => html`<div class="plank snap one" aria-hidden="true">${boardAt(s)}</div><div class="plank snap two">${boardAt(s)}</div>`
const boardAt = s => html`<i class="disc">${s.from + 1}</i><h2 class="${fit(s.q.text)}">${s.q.text}</h2>`
const ropes = s => html`<p class="tag coils">${Array.from({length: s.ropes}, () => COIL)}<span>${s.ropes ? count(s.ropes, 'rope') : 'No ropes left'}</span></p>`

function stage(s, g, {cls = '', from = s.h, plank = '', front = '', mood, busy = () => false, guest = null, basket = false}) {
  const lo = Math.max(0, Math.min(from, s.h) - 1), hi = Math.max(from, s.h) + 4
  const n = g.players.length
  return html`<div class="ld ${cls} n${n > 6 ? 8 : n > 4 ? 6 : 4}" style="--from:${from};--to:${s.h};--wind:${(s.h * .13).toFixed(2)}">
    <div class="world">${Array.from({length: hi - lo + 1}, (_, i) => slice(lo + i))}${guest ? html`<svg class="guest" viewBox="0 0 500 420">${raw(GUEST[guest])}</svg>` : ''}</div>
    ${s.h > 4 && s.h < TOP ? html`<div class="gusts"><i></i><i></i><i></i></div>` : ''}
    <div class="sway"><div class="rails"></div>${plank}${basket ? raw(BASKET) : ''}
      <ul class="gang">${g.players.map((p, k) => html`<li class="${k % 2 ? 'rt' : 'lf'} ${busy(p.id) ? 'busy' : ''}" style="--k:${k};--row:${k % 2};--col:${k % 3 - 1};--heap:${Math.floor(k / 3)};--c:${p.color}">${face(p.color, mood(p.id), 90)}<b>${p.name}</b></li>`)}</ul></div>
    <div class="front">${front}</div><div class="lid"></div></div>`
}

// The toy box --------------------------------------------------------------
// Turned wood, painted flat: a shape, a lighter left edge, a darker right side.

const C = {red: '#d23a2c', yellow: '#f5b91f', blue: '#2467ae', sky: '#6cc0ea', green: '#3c9550', cream: '#fff1cf', wood: '#dfa257', dark: '#9a5f2c', ink: '#2b1a10', white: '#fffaf0'}
const ball = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><path d="M${x + r * .25} ${y - r * .968}A${r} ${r} 0 0 1 ${x + r * .25} ${y + r * .968}A${r * 1.25} ${r * 1.25} 0 0 0 ${x + r * .25} ${y - r * .968}Z" fill="#000" opacity=".17"/><ellipse cx="${x - r * .4}" cy="${y - r * .42}" rx="${r * .2}" ry="${r * .13}" fill="#fff" opacity=".5"/>`
const peg = (x, y, w, h, c, r = 10) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/><path d="M${x + w * .68} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + w * .68}Z" fill="#000" opacity=".16"/><rect x="${x + w * .1}" y="${y + Math.min(r, h * .2)}" width="${Math.max(3, w * .06)}" height="${h - 2 * Math.min(r, h * .2)}" rx="3" fill="#fff" opacity=".35"/>`
const cone = (x, y, w, h, c) => `<path d="M${x} ${y}L${x + w / 2} ${y + h}Q${x} ${y + h + w * .1} ${x - w / 2} ${y + h}Z" fill="${c}"/><path d="M${x} ${y}L${x + w / 2} ${y + h}Q${x + w * .3} ${y + h + w * .06} ${x + w * .16} ${y + h + w * .045}Z" fill="#000" opacity=".17"/>`
const eye = (x, y, r = 6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.ink}"/>`
const cloud = (x, y, k = 1) => `<rect x="${x - 58 * k}" y="${y + 4 * k}" width="${285 * k}" height="${60 * k}" rx="${30 * k}" fill="#d9d3c4"/><rect x="${x - 58 * k}" y="${y}" width="${270 * k}" height="${56 * k}" rx="${28 * k}" fill="${C.white}"/>` + ball(x + 165 * k, y - 4 * k, 60 * k, C.white) + ball(x, y - 4 * k, 56 * k, C.white) + ball(x + 75 * k, y - 34 * k, 82 * k, C.white)
const star = (x, y, r) => `<g class="star"><path d="M${x} 0V${y - r}" stroke="#fff" stroke-width="2" opacity=".28"/><path d="${Array.from({length: 10}, (_, i) => { const a = Math.PI * i / 5 - Math.PI / 2, q = i % 2 ? r * .48 : r; return (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1) }).join('')}Z" fill="${C.yellow}"/></g>`
const goose = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="0" cy="0" rx="62" ry="36" fill="${C.white}"/><path d="M40 -8Q80 -20 78 -70" stroke="${C.white}" stroke-width="22" fill="none" stroke-linecap="round"/>${ball(80, -78, 21, C.white)}<path d="M98 -84L130 -74L98 -66Z" fill="${C.yellow}"/>${eye(86, -82, 4)}<path class="flap" d="M-10 -10Q-60 -90 -90 -60Q-60 -10 10 8Z" fill="#e3d6b6"/></g>`

const PAINT = [
  // The kitchen floor
  `<path d="M0 520H1778V600H0Z" fill="${C.dark}"/><path d="M0 520H1778V538H0Z" fill="#fff" opacity=".25"/><path d="M200 538V600M560 538V600M930 538V600M1290 538V600M1640 538V600" stroke="#000" opacity=".2" stroke-width="5"/>` +
  peg(90, 200, 330, 322, C.red, 16) + `<rect x="130" y="300" width="250" height="160" rx="12" fill="${C.ink}"/><rect x="150" y="320" width="210" height="120" rx="8" fill="#ff9d3b"/><path d="M190 440Q200 370 225 400 240 350 262 400 290 365 300 440Z" fill="${C.yellow}"/>` + [150, 220, 290, 360].map(x => ball(x, 250, 17, C.cream)).join('') +
  peg(150, 118, 150, 84, C.blue, 12) + peg(120, 134, 210, 18, C.ink, 9) + `<g class="puff">${ball(205, 70, 22, C.white)}${ball(240, 30, 30, C.white)}</g>` +
  cone(620, 330, 170, 180, C.ink) + ball(620, 320, 62, C.ink) + `<path d="M566 296L572 232 612 266ZM674 296L668 232 628 266Z" fill="${C.ink}"/><path d="M700 505Q780 500 760 430" stroke="${C.ink}" stroke-width="22" fill="none" stroke-linecap="round"/><circle cx="600" cy="316" r="12" fill="${C.yellow}"/><circle cx="642" cy="316" r="12" fill="${C.yellow}"/>` + eye(602, 316) + eye(640, 316) +
  peg(850, 340, 34, 182, C.wood) + peg(1150, 340, 34, 182, C.wood) + peg(810, 308, 414, 40, C.wood, 14) + `<path d="M930 250H1100Q1090 308 1015 308 940 308 930 250Z" fill="${C.blue}"/>` + ball(975, 232, 34, C.red) + ball(1050, 230, 36, C.yellow) + ball(1014, 206, 34, C.green),
  // The top shelf
  `<rect x="90" y="90" width="380" height="330" rx="16" fill="${C.white}"/><rect x="116" y="116" width="328" height="278" fill="#a9ddf5"/><path d="M116 394V340Q200 280 280 340 360 290 444 350V394Z" fill="${C.green}"/><path d="M280 116V394M116 255H444" stroke="${C.white}" stroke-width="16"/>` + peg(70, 412, 420, 26, C.wood, 10) +
  peg(560, 470, 700, 30, C.wood, 12) + peg(620, 500, 24, 60, C.dark, 6) + peg(1170, 500, 24, 60, C.dark, 6) +
  peg(600, 370, 100, 100, C.red, 14) + `<path d="M700 395Q745 400 700 446" stroke="${C.red}" stroke-width="16" fill="none"/>` + peg(760, 370, 100, 100, C.sky, 14) + `<path d="M860 395Q905 400 860 446" stroke="${C.sky}" stroke-width="16" fill="none"/>` +
  peg(935, 330, 110, 140, C.cream, 18) + peg(925, 306, 130, 32, C.red, 12) + cone(1160, 300, 170, 168, C.green) + ball(1160, 292, 18, C.yellow) + `<path d="M1230 420Q1290 380 1290 340" stroke="${C.green}" stroke-width="22" fill="none" stroke-linecap="round"/>` +
  ball(860, 170, 92, C.white) + `<circle cx="860" cy="170" r="92" fill="none" stroke="${C.red}" stroke-width="18"/><path d="M860 170V112M860 170L900 190" stroke="${C.ink}" stroke-width="10" stroke-linecap="round"/>` +
  `<path d="M0 0H1778V44H0Z" fill="${C.dark}"/>` + [120, 480, 840, 1200, 1600].map(x => peg(x, 0, 60, 70, C.wood, 6)).join(''),
  // The attic
  [1, 2, 3, 4, 5].map(i => `<path d="M0 ${i * 100}H1778" stroke="#000" opacity=".14" stroke-width="5"/>`).join('') + `<path d="M0 560H1778V600H0Z" fill="${C.dark}"/><path d="M-20 320L300 -20H380L-20 420ZM1240 -20L1778 520V430L1330 -20Z" fill="${C.dark}"/>` +
  `<path d="M160 520Q390 610 620 520" stroke="${C.blue}" stroke-width="30" fill="none" stroke-linecap="round"/>` + peg(260, 420, 28, 130, C.red, 8) + peg(480, 420, 28, 130, C.red, 8) + peg(220, 330, 330, 110, C.cream, 55) + `<path d="M520 380L590 210L660 240L560 420Z" fill="${C.cream}"/><path d="M560 220Q500 270 510 350" stroke="${C.red}" stroke-width="26" fill="none" stroke-linecap="round"/>` + ball(640, 226, 44, C.cream) + eye(648, 214, 7) + `<path d="M222 360Q160 380 170 460" stroke="${C.red}" stroke-width="24" fill="none" stroke-linecap="round"/><rect x="330" y="318" width="110" height="60" rx="18" fill="${C.blue}"/>` +
  peg(780, 400, 330, 162, C.blue, 14) + peg(765, 350, 360, 66, C.blue, 26) + peg(820, 350, 26, 212, C.yellow, 5) + peg(1040, 350, 26, 212, C.yellow, 5) + ball(945, 440, 24, C.yellow) +
  `<path d="M940 0V90" stroke="${C.ink}" stroke-width="7"/>` + cone(940, 80, 180, 90, C.red) + `<circle cx="940" cy="184" r="26" fill="#fff3a8"/>` + ball(1200, 530, 32, '#8a8f98') + ball(1178, 500, 14, '#8a8f98') + eye(1186, 524, 5) + `<path d="M1230 545Q1290 560 1280 500" stroke="#8a8f98" stroke-width="8" fill="none"/>`,
  // The rooftops
  cone(210, 160, 420, 330, C.blue) + peg(60, 480, 300, 130, C.cream, 4) + cone(1040, 200, 440, 300, C.green) + peg(880, 490, 320, 120, C.yellow, 4) + [100, 220].map(x => peg(x, 510, 70, 60, C.sky, 6)).join('') + [930, 1070].map(x => peg(x, 520, 70, 60, C.sky, 6)).join('') +
  peg(560, 180, 130, 330, C.red, 8) + peg(540, 160, 170, 46, C.red, 8) + peg(585, 100, 80, 70, C.wood, 8) + `<g class="puff">${ball(640, 60, 26, C.white)}${ball(690, 20, 36, C.white)}</g>` +
  `<path d="M0 470H1778V600H0Z" fill="${C.red}"/>` + [0, 1].map(r => Array.from({length: 19}, (_, i) => `<path d="M${i * 100 - r * 50} ${470 + r * 64}a50 50 0 0 0 100 0Z" fill="${r ? '#b32f23' : '#e0493a'}"/>`).join('')).join('') +
  ball(800, 430, 40, '#8f9bb0') + ball(832, 386, 24, '#8f9bb0') + `<path d="M852 384L878 392L852 398Z" fill="${C.yellow}"/><path d="M768 420L716 448L770 452Z" fill="#6d7890"/>` + eye(838, 382, 4),
  // The treetops
  peg(180, 420, 44, 190, C.dark, 6) + ball(200, 330, 170, C.green) + ball(330, 420, 110, '#4eaa62') + peg(610, 380, 44, 230, C.dark, 6) + cone(632, 330, 380, 210, '#2f7f43') + cone(632, 200, 300, 200, C.green) + cone(632, 80, 210, 180, '#4eaa62') + peg(1050, 380, 44, 230, C.dark, 6) + ball(1070, 300, 190, C.green) + ball(930, 420, 110, '#4eaa62') + [[110, 280], [250, 380], [1000, 240], [1130, 360], [1160, 230]].map(([x, y]) => ball(x, y, 20, C.red)).join('') +
  peg(395, 470, 460, 26, C.dark, 12) + peg(700, 330, 110, 144, C.wood, 52) + `<circle cx="732" cy="376" r="24" fill="${C.white}"/><circle cx="780" cy="376" r="24" fill="${C.white}"/><path d="M746 396L766 396 756 418ZM704 350L712 300 746 336ZM806 350L798 300 764 336Z" fill="${C.yellow}"/>` + eye(734, 378, 11) + eye(778, 378, 11) + `<path d="M430 440H590Q570 486 510 486 450 486 430 440Z" fill="#7d4a20"/>` + ball(480, 430, 22, C.sky) + ball(520, 424, 22, C.sky) + ball(556, 432, 20, C.sky),
  // The weathercock
  `<g transform="translate(0 120)">` + cone(560, 250, 460, 360, C.blue) + ball(560, 248, 30, C.yellow) + peg(551, 110, 18, 130, C.yellow, 4) + `<g class="cock">` + peg(410, 180, 300, 14, C.yellow, 6) + `<path d="M710 160L760 187L710 214ZM410 160L370 160 390 187 370 214H410Z" fill="${C.yellow}"/><path d="M470 110Q460 20 520 60 560 100 610 60 620 10 650 30 670 50 640 110 600 176 540 170 490 166 470 110Z" fill="${C.red}"/><path d="M470 110Q400 60 420 10 470 10 500 60Z" fill="${C.yellow}"/><path d="M668 46L700 56 666 66Z" fill="${C.yellow}"/>` + eye(646, 48, 5) + `</g></g>` +
  `<g class="kite"><path d="M1060 90L1160 210 1060 380 960 210Z" fill="${C.red}"/><path d="M1060 90L1160 210H960Z" fill="${C.yellow}"/><path d="M1060 210L1160 210 1060 380Z" fill="#000" opacity=".15"/><path d="M1060 380Q1010 440 1070 490 1120 540 1060 600" stroke="${C.ink}" stroke-width="5" fill="none"/><path d="M1020 430L1070 450 1025 472ZM1060 500L1110 520 1066 545Z" fill="${C.blue}"/></g>` + cloud(150, 330, .8),
  // The clouds
  cloud(120, 420, 1.3) + cloud(560, 190, 1) + cloud(820, 480, 1.5) + cloud(1180, 170, .9) + `<g class="drift">${goose(300, 140, .9)}${goose(480, 300, .8)}${goose(960, 180, .8)}</g>`,
  // The balloon
  cloud(80, 500, .8) + cloud(1060, 440, 1) + `<g transform="translate(77 78) scale(.88)"><g class="bob"><path d="M640 20C460 20 410 150 440 240 470 330 560 380 580 420H700C720 380 810 330 840 240 870 150 820 20 640 20Z" fill="${C.red}"/><path d="M640 20C560 20 520 150 540 240 555 330 600 380 610 420H670C680 380 725 330 740 240 760 150 720 20 640 20Z" fill="${C.yellow}"/><path d="M720 40C830 80 830 180 800 250 770 330 700 380 690 420H700C720 380 810 330 840 240 865 160 830 60 720 40Z" fill="#000" opacity=".16"/><path d="M584 420L600 480M696 420L680 480" stroke="${C.ink}" stroke-width="6"/>` + peg(580, 480, 120, 84, C.wood, 12) + ball(618, 462, 24, C.blue) + ball(664, 462, 24, C.green) + eye(612, 458, 4) + eye(626, 458, 4) + eye(658, 458, 4) + eye(672, 458, 4) + `<path class="wave" d="M686 470L726 420" stroke="${C.green}" stroke-width="14" stroke-linecap="round"/></g></g>`,
  // The aeroplane
  cloud(120, 520, .9) + cloud(1120, 120, .7) + `<g class="fly">` + peg(300, 200, 620, 170, C.red, 85) + `<path d="M330 230L240 90H340L450 210Z" fill="${C.blue}"/><path d="M560 300L440 470H590L760 300Z" fill="${C.yellow}"/><path d="M650 300L520 470H590L760 300Z" fill="#000" opacity=".16"/><path d="M600 205L540 120H630L720 205Z" fill="${C.yellow}"/>` + [440, 530, 620, 710].map(x => `<circle cx="${x}" cy="262" r="29" fill="${C.cream}"/>`).join('') + eye(434, 262) + eye(450, 262) + eye(614, 260) + eye(630, 260) + eye(704, 262) + eye(720, 262) + `<path d="M800 214Q890 220 912 270H800Z" fill="#a9ddf5"/>` + ball(934, 286, 32, C.yellow) + `<ellipse class="prop" cx="962" cy="286" rx="14" ry="120" fill="${C.wood}"/></g>`,
  // The edge of the sky
  `<path d="M-2000 0H3800Q900 170 -2000 0Z" fill="#cbb274"/>` + star(150, 190, 40) + star(420, 150, 28) + star(1180, 190, 38) + star(980, 170, 24) + star(60, 440, 26) + ball(330, 420, 110, C.green) + `<ellipse cx="330" cy="420" rx="190" ry="34" fill="none" stroke="${C.cream}" stroke-width="16" transform="rotate(-14 330 420)"/><path d="M240 358A110 110 0 0 1 425 366L432 396 226 446Z" fill="${C.green}"/>` +
  `<g class="fly"><path d="M760 470L720 560 800 520ZM920 470L960 560 880 520Z" fill="${C.blue}"/><path d="M840 130C930 220 930 380 910 520H770C750 380 750 220 840 130Z" fill="${C.cream}"/><path d="M840 130C930 220 930 380 910 520H870C890 380 890 230 840 130Z" fill="#000" opacity=".14"/><path d="M840 130C872 164 893 205 904 250H776C787 205 808 164 840 130Z" fill="${C.red}"/><circle cx="840" cy="330" r="40" fill="${C.blue}"/><circle cx="840" cy="330" r="26" fill="#a9ddf5"/><path class="flame" d="M790 524H890Q880 600 840 640 800 600 790 524Z" fill="${C.yellow}"/></g>`,
  // The moon
  star(180, 70, 30) + star(560, 40, 22) + star(1290, 110, 34) + star(860, 70, 26) + `<path d="M-60 600V420Q800 180 1840 420V600Z" fill="#f4e3b0"/><path d="M-60 600V470Q800 230 1840 470V600Z" fill="#e6cf90"/><ellipse cx="260" cy="480" rx="110" ry="28" fill="#cbb274"/><ellipse cx="1180" cy="540" rx="150" ry="32" fill="#cbb274"/><ellipse cx="1560" cy="470" rx="80" ry="20" fill="#cbb274"/><ellipse cx="640" cy="560" rx="70" ry="18" fill="#cbb274"/>`,
]
const NIGHT = star(200, 300, 26) + star(620, 420, 34) + star(1000, 220, 24) + star(1300, 460, 30) + star(420, 120, 20)

// The wall of the house, then the sky, darker every rung: [bottom, top].
const AIR = [['#ffd45c', '#ffd45c'], ['#ffd45c', '#ffd45c'], ['#c98b4d', '#c98b4d'], ['#d8f0f8', '#b2dff3'], ['#b2dff3', '#8dcfee'], ['#8dcfee', '#6dbce6'], ['#6dbce6', '#519fd3'], ['#519fd3', '#3a80bd'], ['#3a80bd', '#28609f'], ['#28609f', '#1b3c7a'], ['#1b3c7a', '#131f4f'], ['#131f4f', '#0d1438'], ['#0d1438', '#0d1438']]
// Line breaks for spaces: one enormous line is slow for the tests to search.
const SLICES = Array.from({length: 16}, (_, i) => { const [a, b] = AIR[Math.min(i, 12)]; return raw(`<div class="slice" style="--i:${i};background:linear-gradient(${b},${a})"><svg viewBox="0 0 1778 600">${PAINT[i] ?? NIGHT}</svg></div>`.replaceAll(' ', '\n')) })
const slice = i => SLICES[Math.min(i, 15)]

const chair = `<path d="M120 390L330 150M330 390L170 250" stroke="${C.dark}" stroke-width="18" stroke-linecap="round"/><path d="M150 330Q250 330 330 160L352 172Q280 372 156 360Z" fill="${C.red}"/><path d="M200 340Q290 300 338 166L346 170Q300 320 214 350Z" fill="${C.cream}"/>`
const GUEST = {
  cow: chair + peg(150, 215, 170, 120, C.white, 56) + `<ellipse cx="230" cy="250" rx="34" ry="24" fill="${C.ink}"/><ellipse cx="290" cy="290" rx="22" ry="26" fill="${C.ink}"/>` + peg(110, 300, 90, 28, C.white, 14) + peg(96, 290, 26, 44, C.ink, 8) + ball(320, 150, 62, C.white) + `<path d="M268 110Q230 70 262 60 288 64 290 96ZM370 110Q408 70 376 60 350 64 348 96Z" fill="${C.wood}"/><ellipse cx="310" cy="182" rx="46" ry="28" fill="#f3a6a0"/>` + eye(294, 184, 6) + eye(326, 184, 6) + `<path d="M270 130H314V150Q292 166 270 150ZM326 130H370V150Q348 166 326 150ZM310 134H330" fill="${C.ink}" stroke="${C.ink}" stroke-width="6"/>` + peg(400, 300, 50, 70, C.sky, 8) + `<path d="M430 300L452 236" stroke="${C.red}" stroke-width="8"/>`,
  goose: chair + `<ellipse cx="235" cy="270" rx="100" ry="64" fill="${C.white}"/><path d="M180 250Q240 200 300 262 260 310 190 300Z" fill="#e3d6b6"/><path d="M300 250Q360 200 330 110" stroke="${C.white}" stroke-width="40" fill="none" stroke-linecap="round"/>` + ball(330, 96, 38, C.white) + `<path d="M296 88L240 104 298 116Z" fill="${C.yellow}"/>` + eye(318, 88, 6) + `<path d="M290 66H372L352 20H312Z" fill="${C.blue}"/><path d="M280 62H384V74H280Z" fill="${C.ink}"/><path d="M160 320L130 372H100M200 328L176 380H146" stroke="${C.yellow}" stroke-width="12" fill="none"/>`,
  snail: chair + `<path d="M90 330Q90 290 140 300L330 310Q370 300 372 210" stroke="#d9b98a" stroke-width="46" fill="none" stroke-linecap="round"/>` + ball(230, 220, 92, C.blue) + `<path d="M230 220m-14 0a14 14 0 0 1 28 0a34 34 0 0 1-62 10a52 52 0 0 1 100-26" stroke="${C.cream}" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M362 190L340 130M382 190L400 132" stroke="#d9b98a" stroke-width="12" stroke-linecap="round"/>` + ball(338, 124, 14, C.white) + ball(402, 126, 14, C.white) + eye(336, 124, 6) + eye(400, 126, 6) + `<path d="M366 224Q378 236 392 224" stroke="${C.ink}" stroke-width="6" fill="none"/>` + peg(40, 340, 80, 58, C.red, 8) + `<path d="M62 340V326H98V340" stroke="${C.ink}" stroke-width="7" fill="none"/>`,
}
const COIL = raw(`<svg viewBox="0 0 100 100">${[0, 1, 2].map(i => `<ellipse cx="50" cy="${34 + i * 16}" rx="38" ry="17" fill="none" stroke="${i === 1 ? '#c98b4d' : C.wood}" stroke-width="13"/>`).join('')}<path d="M84 66Q98 84 80 94" stroke="${C.wood}" stroke-width="11" fill="none" stroke-linecap="round"/></svg>`)
const CROWN = raw(`<svg class="crown" viewBox="0 0 100 60"><path d="M8 56L2 14 28 32 50 4 72 32 98 14 92 56Z" fill="${C.yellow}"/><path d="M60 17L72 32 98 14 92 56H64Z" fill="#000" opacity=".15"/>${ball(50, 42, 7, C.red)}${ball(24, 44, 5, C.blue)}${ball(76, 44, 5, C.blue)}</svg>`)
const BASKET = `<svg class="basket" viewBox="0 0 500 200"><path d="M20 40H480L440 200H60Z" fill="${C.wood}"/><path d="M36 90H464M46 140H454" stroke="${C.dark}" stroke-width="12"/><path d="M110 40L130 200M190 40L200 200M270 40V200M350 40L336 200M420 40L396 200" stroke="${C.dark}" stroke-width="9"/><rect x="4" y="22" width="492" height="36" rx="18" fill="${C.red}"/></svg>`

// The band -----------------------------------------------------------------
// The same march every time, one key higher on every rung, and more of the
// band joins in as they climb.
const lift = (notes, n) => notes.replace(/\d+/g, x => Number(x) + n)
const TUBA = '48 . . . 43 . . . 48 . . . 43 . . . 48 . . . 43 . . . 48 . . . 45 . 47 . 43 . . . 50 . . . 43 . . . 50 . . . 43 . . . 47 . . . 43 . . . 45 . 47 . 48 . . . 43 . . . 48 . . . 46 . . . 41 . . . 45 . . . 41 . . . 42 . . . 43 . . . 50 . . . 43 . . . 47 . . . 48 . . . 43 . . . 48 . . . . . . .'
const HORNS = [[64, 67], [64, 67], [65, 67], [65, 67], [64, 67], [65, 69], [65, 67], [64, 67]].map(c => `. . ${c.join('+')} . . . ${c.join('+')} . . . ${c.join('+')} . . . ${c.join('+')} .`).join(' ')
const CORNET = '72 . 76 . 79 . . . 76 . 72 . 67 . . . 72 . 72 74 76 . 72 . 76 . . . . . . . 74 . 77 . 79 . . . 77 . 74 . 71 . . . 74 . 74 76 77 . 74 . 79 . . . . . . . 72 . 76 . 79 . . . 84 . 79 . 76 . . . 77 . 77 79 81 . 77 . 84 . . . 81 . . . 79 . 77 . 74 . 71 . 74 . 77 . 74 . 71 . 72 . . . 76 . 74 . 72 . . . . . . .'
const PICCOLO = '. . . . . . 91 . . . . . 88 91 88 . '.repeat(8).trim()
const BAND = Array.from({length: TOP + 1}, (_, h) => ({
  bpm: 100 + h * 2, swing: .12,
  voices: [
    {type: 'sawtooth', gain: .34, cut: 420, len: 2.6, attack: .02, notes: lift(TUBA, h)},
    {type: 'sawtooth', gain: .06, cut: 1300, len: 1.2, attack: .01, notes: lift(HORNS, h)},
    ...(h > 1 ? [{type: 'sawtooth', gain: .1, cut: 1900, len: 1.9, attack: .015, notes: lift(CORNET, h)}] : []),
    ...(h > 6 ? [{type: 'sine', gain: .05, len: 1.2, notes: lift(PICCOLO, h)}] : []),
  ],
  drums: {kick: 'x.......x.......', wood: h > 0 ? '....x.......x.x.' : '....x.......x...', ...(h > 3 ? {snare: '....x.......x...'} : {}), ...(h > 5 ? {hat: '..x...x...x...x.'} : {})},
}))
// Up the scale, one note further than last time, then the chord. The long tail
// of rests is there because every score loops.
const SCALE = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77]
const RISE = SCALE.map((top, h) => {
  const run = SCALE.slice(0, h + 1).flatMap(n => [n, '.']), chord = `${top}+${top + 4}+${top + 7}+${top + 12}`
  const notes = [...Array(14).fill('.'), ...run, chord, '.', chord, '.', '.', chord]
  const pad = [...notes, ...Array(112 - notes.length).fill('.')].join(' ')
  return {bpm: 132, voices: [{type: 'sawtooth', gain: .12, cut: 2100, len: 3.4, attack: .015, notes: pad}, {type: 'triangle', gain: .22, len: 3, notes: lift(pad, -12)}], drums: {}}
})
const TENSE = {bpm: 92, voices: [{type: 'sawtooth', gain: .22, cut: 380, len: 3, attack: .03, notes: '43 . . . . . . . 44 . . . . . . .'}], drums: {wood: 'x...x...x...x...'}}
const MOON = {bpm: 84, swing: .1, voices: [
  {type: 'sine', gain: .2, len: 5, notes: '. . . . . . . . . . . . . . . . 72 . . 76 . . 79 . . 84 . . 83 . . 79 . . 81 . . 77 . . 79 . . 76 . . . . .'},
  {type: 'triangle', gain: .16, len: 7, cut: 900, notes: '48 . . . . . 55+64 . . . . . 53 . . . . . 57+65 . . . . . 48 . . . . . 55+64 . . . . . 43 . . . . . 55+62 . . . . .'}], drums: {}}
