// Half Octopus: a pet shop that is only open at night. Two people draw one
// creature, half each, blind; everybody works out what it is half of.
import {html, raw, list, count, Nope} from '../kit.js'
import {cleanDrawing, inks} from '../controls.js'
import {face} from '../faces.js'
import {decks, bare, blend} from '../content/octopus.js'

const HALVES = ['top', 'bottom']
const other = half => half === 'top' ? 'bottom' : 'top'
const ERASER = inks.indexOf('#ffffff')
const inked = strokes => strokes.filter(s => s[0] !== ERASER)
const EACH = 100
// Being recognised is nice, fooling somebody is better. But a lie pays only when
// somebody else knew the truth, or the best plan would be to draw the lie.
const FOOL = 2
// The last delivery pays double.
const worth = (s, c) => c.wave === s.waves ? EACH * 2 : EACH

// ---- Who draws what ----------------------------------------------------
// Everybody draws one half in every delivery. Sitting in a ring, each creature
// gets its top from one player and its bottom from the next, so after two
// deliveries everyone has drawn one top and one bottom with two different
// partners. At an odd table one top waits in the back room for the second
// delivery, which keeps the count fair and nobody idle.
function ring(ids, wave) {
  const n = ids.length
  return ids.map((id, i) => {
    const early = i % 2 ? wave + 1 : wave, waits = n % 2 && i === n - 1
    return creature(id, ids[(i + 1) % n], early, waits ? wave + 1 : early)
  })
}
const creature = (top, bottom, topWave, bottomWave) => ({
  wave: bottomWave, held: topWave !== bottomWave,
  top: {by: top, wave: topWave, art: []}, bottom: {by: bottom, wave: bottomWave, art: []}, got: {},
})
export function plan(ids, passing) {
  // One phone going round makes every drawing wait its turn, so do fewer.
  const n = ids.length, half = n / 2
  if (!passing && n === 3) return {waves: 4, creatures: [...ring(ids, 1), ...ring([...ids].reverse(), 3)]}
  // Four or six have time for a third delivery, with whoever sits opposite.
  if (!passing && (n === 4 || n === 6)) return {waves: 3, creatures: [...ring(ids, 1), ...ids.slice(0, half).map((id, i) => i % 2 ? creature(ids[i + half], id, 3, 3) : creature(id, ids[i + half], 3, 3))]}
  return {waves: 2, creatures: ring(ids, 1)}
}
// Which piles the two halves of a creature come from, by delivery. The first
// always has a face or legs: two objects on top of each other are two boxes.
// The other is dealt from any pile in its list. In the last delivery everybody
// gets the last pile, creatures having a bad day.
const PILES = {
  2: [['animal', ['thing', 'person']], ['odd', ['odd']]],
  3: [['animal', ['thing', 'person']], ['person', ['thing', 'animal']], ['odd', ['odd']]],
  4: [['animal', ['thing', 'person']], ['person', ['thing', 'animal']], ['animal', ['thing', 'person']], ['odd', ['odd']]],
}
function stock(s, g) {
  for (const c of s.creatures) {
    const due = g.shuffle(HALVES.filter(h => c[h].wave === s.wave))
    // A half that joins one drawn earlier is always the living one, because the
    // other may be a piano.
    due.forEach((h, i) => { const [alive, any] = PILES[s.waves][s.wave - 1]; Object.assign(c[h], word(s, g, h, i || (c.held && h === 'top') ? g.pick(any) : alive, c[other(h)])) })
  }
}
// Two halves of a person only make a person.
const human = x => x?.word && (x.kind === 'person' || /^(someone|two children|a king) /.test(x.word))
function word(s, g, half, kind, mate) {
  let card
  for (let i = 0; i < 20; i++) { card = g.deal(half + '_' + kind)[0]; if (!s.used.includes(card.word) && !(human(mate) && human(card))) break }
  s.used.push(card.word)
  const {alike, ...rest} = card
  // In the last delivery two choices share the joke and another is a creature
  // as strange as this one, so that a long answer gives nothing away.
  const odd = kind === 'odd' ? g.shuffle(decks[half + '_odd'].filter(c => !s.used.includes(c.word) && (!c.adult || card.adult))).slice(0, 1).map(c => c.word) : []
  s.used.push(...odd)
  return {...rest, options: g.shuffle([bare(card.word), ...(odd.length ? [...alike.slice(0, 2), g.pick(alike.slice(2))] : g.shuffle(alike).slice(0, 4)), ...odd.map(bare)])}
}

// Somebody who drew nothing still gets a creature: the shop finds a paper bag
// for a missing top and a cart for a missing bottom. There is nothing to guess
// in those, and they are named after what is there.
const oval = (x, y, w, h) => Array.from({length: 17}, (_, i) => [Math.round(x + w * Math.cos(i * Math.PI / 8)), Math.round(y + h * Math.sin(i * Math.PI / 8))]).flat()
const SPARE = {
  top: [[5, 46, 300, 960, 290, 330, 360, 270, 420, 330, 480, 270, 540, 330, 600, 270, 710, 330, 700, 960], [5, 14, 380, 960, 370, 560], [0, 46, 430, 520, 432, 522], [0, 46, 580, 520, 582, 522], [0, 14, 430, 690, 470, 660, 540, 660, 590, 690]],
  bottom: [[1, 46, 230, 60, 770, 60, 740, 160, 260, 160, 230, 60], [0, 14, ...oval(340, 280, 90, 90)], [0, 14, ...oval(660, 280, 90, 90)], [0, 46, 340, 280, 342, 280], [0, 46, 660, 280, 662, 280]],
}
const STAND = {top: {word: 'a paper bag', part: 'Bag'}, bottom: {word: 'a cart', part: 'ocart'}}
function close(s) {
  for (const c of s.creatures) for (const h of HALVES) if (c[h].wave === s.wave && !c[h].art.length) Object.assign(c[h], {art: SPARE[h], blank: true, lost: c[h].word, ...STAND[h]})
}

// Every artist then writes a false label for their own half: something else it
// might be taken for. It goes among the answers, and pays them when somebody
// falls for it, so nobody can tell a clear drawing from a trap.
const LABEL_MAX = 34
const plain = value => bare(String(value ?? '').toLowerCase().replace(/\s+/g, ' ').trim().replace(/[.!?,;:]+$/, '').slice(0, LABEL_MAX).trim())
const same = (a, b) => a.replace(/[^\p{L}\p{N}]/gu, '').replace(/s$/, '') === b.replace(/[^\p{L}\p{N}]/gu, '').replace(/s$/, '')
// A word worth noticing that both have: a centipede in slippers and a
// millipede in slippers are a toss of a coin.
const LITTLE = /^(someone|somebody|person|people|with|without|their|from|into|over|under|than|that|very|half|small|little|large|long|lost|who|man|woman|girl|boy)$/
const weighty = a => a.split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 3 && !LITTLE.test(w)).map(w => w.replace(/s$/, ''))
const alikeTo = (a, b) => same(a, b) || weighty(a).some(w => weighty(b).includes(w))
function label(half, value) {
  const fake = plain(value), word = bare(half.word)
  if (!/[\p{L}\p{N}]/u.test(fake)) throw new Nope('Write a word or two.')
  if (alikeTo(fake, word) || fake.includes(word)) throw new Nope('Too close to the truth. Write something else.')
  // In the place of a choice that says the same, or else of any wrong one.
  const wrong = half.options.filter(o => o !== word), twin = wrong.find(o => alikeTo(o.toLowerCase(), fake) || o.includes(fake) || fake.includes(o)), out = twin || wrong[half.art.length % wrong.length]
  half.options[half.options.indexOf(out)] = half.fake = fake
}

// Whoever has finished drawing writes the sign for a tank they have not seen.
// It hangs on a creature from the same delivery that is none of their doing.
const SIGNS = [
  {ask: 'Write a warning for a creature you have not seen', eg: 'Never let it hear you laugh', label: 'Warning'},
  {ask: 'Why did its last owner bring it back?', eg: 'It finished all my sentences', label: 'Brought back because'},
  {ask: 'What is it surprisingly good at?', eg: 'Parking', label: 'Surprisingly good at'},
  {ask: 'What does it shout at night?', eg: 'Who took my other shoe', label: 'Shouts at night'},
]
const SIGN_MAX = 56
const sign = s => SIGNS[(s.wave - 1) % SIGNS.length]
// One each, and a second wherever there are signs to spare.
function hang(s, c) {
  const due = s.creatures.filter(x => x.wave === c.wave && !x.seen).length
  let fits = s.signs.filter(x => c.wave === x.wave && !made(c, x.by))
  // At a table of three nearly everybody has had a hand in everything.
  if (!fits.length && few(s)) fits = s.signs.filter(x => c.wave === x.wave)
  const all = s.signs.filter(x => c.wave === x.wave).length
  c.signs = fits.slice(0, all - 1 > due ? 2 : 1)
  s.signs = s.signs.filter(x => !c.signs.includes(x))
}

// ---- Reading the state -------------------------------------------------
const now = s => s.creatures[s.at]
const real = c => HALVES.filter(h => c[h].art.length && !c[h].blank)
const job = (s, pid) => { for (const c of s.creatures) for (const h of HALVES) if (c[h].wave === s.wave && c[h].by === pid) return {c, h} }
const asks = (c, pid) => real(c).filter(h => c[h].by !== pid)
const left = (c, pid) => asks(c, pid).filter(h => !c.got[pid]?.[h])
// Every answer to one half with the people who gave it, most popular first.
const guesses = (c, h) => c[h].options.map(o => [o, Object.keys(c.got).filter(pid => c.got[pid][h] === o)]).filter(x => x[1].length).sort((a, b) => b[1].length - a[1].length)
const right = (c, h) => Object.keys(c.got).filter(pid => c.got[pid][h] === bare(c[h].word))
const fooled = (c, h) => c[h].fake ? Object.keys(c.got).filter(pid => c.got[pid][h] === c[h].fake) : []
const sly = (c, h) => right(c, h).length ? fooled(c, h) : []
// They drew the goose, but they drew someone sneezing.
const named = word => bare(word) === word ? word : 'the ' + bare(word)
const called = c => blend(c.top, c.bottom)
const made = (c, pid) => HALVES.some(h => c[h].by === pid)
const shown = s => s.creatures.filter(c => c.seen)
// Everyone sees the whole shelf, with their own work greyed out. Only when
// that would leave one choice, or none, or at a table of three, where nobody
// could ever agree, may people take their own.
const few = s => new Set(s.creatures.map(c => c.top.by)).size < 4
const ownToo = (s, pid) => few(s) || shown(s).filter(c => !made(c, pid)).length < 2
const forSale = (s, pid) => shown(s).filter(c => ownToo(s, pid) || !made(c, pid))
const buyers = (s, c) => Object.keys(s.bought).filter(pid => s.bought[pid] === s.creatures.indexOf(c))

// Every payment is kept with its reason until the till has shown it.
const pay = (s, pid, why, times = 1) => {
  s.points[pid] = (s.points[pid] || 0) + worth(s, now(s)) * times
  const g = s.gains[pid] ||= {}
  g[why] = (g[why] || 0) + times
}
const WHY = ['The shop can see why.', 'It was a brave guess.', 'Nobody blames you.', 'The artist would like a word.']
const REASONS = {
  knew: () => 'for right guesses',
  known: () => 'for being recognised',
  fooled: () => 'for false labels',
}
const reasons = gain => Object.keys(REASONS).filter(k => gain?.[k]).map(k => [EACH * gain[k], REASONS[k]()])

function settle(s, g) {
  const c = now(s)
  for (const h of real(c)) {
    for (const pid of right(c, h)) { pay(s, pid, 'knew'); pay(s, c[h].by, 'known') }
    for (const _ of sly(c, h)) pay(s, c[h].by, 'fooled', FOOL)
  }
}
const nextUp = s => {
  const i = s.creatures.findIndex(c => c.wave === s.wave && !c.seen && !c.lost)
  if (i < 0) return null
  const c = s.creatures[i]
  s.at = i; c.seen = true; s.nth++
  hang(s, c)
  c.caption = c.signs.length ? '' : caption(c, s)
  c.under = c.bottom.blank && !c.top.blank ? once(s, CARTS) : ''
  return 'first'
}
const delivery = (s, g) => { s.wave++; s.gains = {}; stock(s, g); return 'draw' }

// What the shopkeeper says is always about this very drawing, and no joke is
// told twice in a night: each has a key, and when nothing new is true the
// drawing stands there without a caption.
const once = (s, jokes) => {
  const [key, line] = jokes.find(([k, x]) => x && !s.said.includes(k)) || []
  if (key) s.said.push(key)
  return line || ''
}
const BAGS = [['bag', 'No top came. Here is a paper bag'], ['bags', 'No top again. We are getting through the bags'], ['bags3', 'Bag']]
const CARTS = [['cart', 'No bottom came. Here is a cart'], ['carts', 'No bottom again. We have one more cart'], ['carts3', 'The last cart']]
function caption(c, s) {
  if (c.top.blank) return c.bottom.blank ? once(s, [['both', 'Neither half came. Here is a bag on a cart'], ...BAGS]) : once(s, BAGS)
  const art = inked(c.top.art), n = art.length, f = fit(art, 'top'), shape = f.tall / (f.right - f.left)
  const dots = art.filter(x => x.length < 7).length, ink = art.reduce((sum, x) => sum + x.length, 0)
  return once(s, [
    ['held', c.held && 'This top has been waiting in the back'],
    ['few', n < 4 && (n === 1 ? 'Made of one line, doing its best' : `Made of ${n} lines, all doing their best`)],
    ['wide', shape < .6 && 'We had to turn it sideways to get it in'],
    ['work', n > 30 && `${n} separate lines. Somebody cared`],
    ['spots', dots > 4 && `${dots} spots. We checked, it is not catching`],
    ['long', ink / n > 160 && 'Nobody lifted the pen for this one'],
    ['waist', f.waist < (f.right - f.left) * .2 && 'Please do not lift it by the middle'],
  ])
}

// The till opens with the answer that most people got wrong together.
function gossip(s, g) {
  let most = null, asked = false
  for (const c of shown(s)) if (c.wave === s.wave) for (const h of real(c)) for (const [o, who] of guesses(c, h)) {
    asked = true
    if (o !== bare(c[h].word) && (!most || who.length > most.who.length || (who.length === most.who.length && o.length > most.o.length))) most = {o, who, word: c[h].word}
  }
  if (!asked) return 'Nobody has said a word'
  if (!most) return 'Not one wrong answer. The shop is suspicious'
  return `${most.who.length > 2 ? `${most.who.length} people` : list(most.who.map(g.name))} said ${most.o}. It was ${most.word}`
}

export default {
  id: 'octopus', name: 'Half Octopus', tagline: 'Two people draw one creature, half each, blind',
  min: 3, max: 8, minutes: 8, decks,
  music: {bpm: 88, swing: .34, voices: [
    {type: 'triangle', gain: .34, len: 3.4, cut: 700, notes: '40 . . . 43 . . 46 47 . . . 46 . 45 . 45 . . . 49 . . 51 52 . . . 48 . 47 . 40 . . . 47 . . 46 45 . . . 43 . 42 . 41 . . . 45 . . 48 47 . . . 42 . 39 .'},
    {type: 'sine', gain: .1, len: 6, attack: .02, notes: '. . . . 62+66+71 . . . . . . 62+66+71 . . . . . . . . 61+66+71 . . . . . . . . . 61+64 . . . . . 62+66+71 . . . . . . 62+66+71 . . . . . . . . 63+69+72 . . . . . . 63+69 . . . . .'},
    {type: 'sine', gain: .13, len: 3, attack: .01, notes: '. . . . . . . . . . 71 . 74 . 73 71 . . . . . . . . . . . . . . . . . . . . . . 78 . 76 74 . 71 . . . . . . . . 69 . 70 . 71 . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .'},
  ], drums: {kick: 'x.........x.....', hat: '..x...xx..x...x.', wood: '....x.......x...'}},

  setup(g) {
    const s = {step: 'open', wave: 1, at: 0, nth: 0, used: [], said: [], points: {}, gains: {}, bought: {}, signs: [], ...plan(g.ids, g.passing)}
    stock(s, g)
    return s
  },

  steps: {
    open: {secs: 9, next: () => 'draw', phone: () => ({}), tv: (s, g) => ({sfx: ['bell', 'honk'], bare: true, body: html`${SHOP}<section class="open">${SIGN}<div><h1 class="neon">Half Octopus</h1><h2>Two people draw one creature, blind.<br>${EACH} if a friend knows your half.${g.passing ? '' : ` ${EACH * FOOL} if one falls for your lie about it.`}</h2></div></section>`})},

    draw: {
      secs: s => few(s) ? 80 : 95,
      wait: (s, g) => g.ids.filter(pid => { const j = job(s, pid); return j && !(j.c[j.h].art.length && (g.passing || j.c[j.h].fake)) }),
      act(s, g, pid, {name, value}) {
        const {c, h} = job(s, pid)
        if (name === 'label') {
          if (g.passing || !c[h].art.length || c[h].fake) throw new Nope('Your label is on.')
          return label(c[h], value)
        }
        if (name === 'sign') {
          const words = String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, SIGN_MAX)
          if (!c[h].art.length || s.signs.some(x => x.by === pid && x.wave === s.wave)) throw new Nope('Your sign is up.')
          if (!words) throw new Nope('Write a word or two.')
          s.signs.push({by: pid, wave: s.wave, label: sign(s).label, words})
          return
        }
        if (name !== 'art') return
        const art = cleanDrawing(value)
        if (c[h].art.length) throw new Nope('That one is already in its tank.')
        if (!inked(art).length) throw new Nope('Draw something first. A blob will do.')
        c[h].art = art
      },
      // Nothing drawn in this delivery means nothing to unveil.
      next(s) {
        close(s)
        const mine = s.creatures.filter(c => c.wave === s.wave)
        if (mine.some(c => real(c).length)) return nextUp(s)
        for (const c of mine) c.lost = true
        return 'none'
      },
      phone(s, g, pid) {
        const {c, h} = job(s, pid)
        if (c[h].art.length && !c[h].fake && !g.passing) return {
          say: 'Now lie about it', hint: `Yours is ${c[h].word}. What else could it pass for? ${worth(s, {wave: s.wave}) * FOOL} for each friend who falls for it, if somebody else knows the truth.`,
          controls: [{kind: 'text', name: 'label', drawing: thumb({top: {art: []}, bottom: {art: []}, [h]: c[h]}), placeholder: 'Your false label', max: LABEL_MAX, button: 'Stick it on'}],
        }
        if (c[h].art.length) {
          const {ask, eg} = sign(s)
          if (g.passing || s.signs.some(x => x.by === pid && x.wave === s.wave)) return {say: 'It is in the tank', hint: 'Do not tell anyone what it was meant to be.'}
          return {title: 'In the tank. While you wait', say: ask, hint: 'It may hang on somebody else’s creature.', controls: [{kind: 'text', name: 'sign', placeholder: `e.g. ${eg}`, max: SIGN_MAX, button: 'Hang it up'}]}
        }
        const mate = g.name(c[other(h)].by), top = h === 'top', waist = c[h].kind === 'person' ? ', at the waist' : ''
        return {
          say: `Draw the ${h} half of ${c[h].word}`,
          // Two short lines, which the css keeps apart.
          hint: top ? `Stop on the two pink marks${waist}.\n${mate} ${c.held ? 'draws' : 'is drawing'} the other half${c.held ? ' later' : ''}. It will not match.`
            : `Start on the two pink marks${waist}.\n${mate} ${c.held ? 'drew' : 'is drawing'} the other half. It will not match.`,
          // The empty control is a sign to the css, which puts the marks on the
          // top edge of any paper that has one before it.
          controls: [...(top ? [] : [{kind: 'choose', name: 'edge', optional: true, options: []}]), {kind: 'draw', name: 'art', button: 'Put it in the tank'}],
        }
      },
      tv: (s, g) => ({sfx: s.wave > 1 ? ['bell', 'whoosh'] : 'whoosh', bare: true, body: html`${COUNTER}<section class="delivery">
        <h2>${s.wave === 1 ? 'Everyone is drawing half of something' : s.wave === s.waves ? 'Last delivery. They are a strange lot, and they pay double' : s.wave === 2 ? 'Another delivery' : 'And another'}</h2>
        <ul>${s.creatures.filter(c => HALVES.some(h => c[h].wave === s.wave)).map(c => html`<li class="crate">${HALVES.map(h => crateHalf(s, g, c, h))}</li>`)}</ul></section>`}),
    },

    none: {secs: 4, next: (s, g) => s.wave < s.waves ? delivery(s, g) : shown(s).length ? 'buy' : 'end', phone: () => ({}), tv: () => ({sfx: 'aww', body: html`${SHOP}<section class="say"><h1 class="neon">Empty tanks</h1><h2>They all got out before anyone could draw them.</h2></section>`})},

    // One half on its own, stood on the turntable like a bust.
    first: {
      secs: s => s.nth > 2 ? 3.4 : 4.5, next: () => 'join', phone: () => ({}),
      tv: (s, g) => ({key: 'first' + s.nth, sfx: ['bell', 'honk'], body: stage(tank(now(s), ['top'], 'drop'), html`<div class="words">${board(g, now(s), 'first')}${now(s).caption ? html`<h1>${now(s).caption}</h1>` : ''}${now(s).top.blank ? '' : artist(g, now(s), 'top', 'drew the top')}</div>`)}),
    },
    join: {
      secs: s => s.nth > 2 ? 2.8 : 3.5,
      next(s, g) { if (real(now(s)).length) return 'guess'; settle(s, g); return 'truth' },
      phone: () => ({}),
      tv: (s, g) => ({key: 'join' + s.nth, sfx: ['whoosh', 'splat', 'laugh'], body: stage(tank(now(s), HALVES, 'rise'), html`<div class="words">${board(g, now(s), 'join')}${now(s).under ? html`<h1>${now(s).under}</h1>` : ''}${real(now(s)).map(h => artist(g, now(s), h, `drew the ${h}`))}</div>`)}),
    },

    guess: {
      secs: 24, share: true,
      wait: (s, g) => g.ids.filter(pid => left(now(s), pid).length),
      // Each tap is stored as it comes, so half an answer is worth half when
      // the time runs out. Until the last one is in, any of them can change.
      act(s, g, pid, {name, value}) {
        const c = now(s)
        if (!left(c, pid).length) throw new Nope('You have already said.')
        if (!asks(c, pid).includes(name) || !c[name].options.includes(value)) throw new Nope('Pick one of these.')
        ;(c.got[pid] ||= {})[name] = value
      },
      next(s, g) { settle(s, g); return 'pile' },
      phone(s, g, pid) {
        const c = now(s), mine = asks(c, pid), got = c.got[pid] || {}, due = left(c, pid)
        if (!mine.length) return {say: 'You know too much', hint: 'Keep a straight face.'}
        if (!due.length) return {say: 'Written on the tag', hint: 'Keep a straight face.'}
        return {
          say: mine.length === 1 ? `${g.name(c[mine[0]].by)} drew the ${mine[0]}. What is it?` : due.length === 1 ? `And the ${due[0]} half?` : 'What are the two halves?',
          controls: mine.map(h => ({kind: 'choose', name: h, label: h === 'top' ? 'Top half' : 'Bottom half', options: c[h].options.map(o => ({id: o, label: o, ...(got[h] === o && {sub: 'Yours'})}))})),
        }
      },
      tv: (s, g) => ({key: 'guess' + s.nth, sfx: 'pop', body: stage(tank(now(s), HALVES), html`<div class="words">${board(g, now(s), 'guess')}<h1>${real(now(s)).length > 1 ? 'Half what, half what?' : 'Half what?'}</h1>${real(now(s)).some(h => now(s)[h].fake) ? html`<h2>Mind the false labels</h2>` : ''}</div>`)}),
    },

    pile: {
      secs: s => s.nth > 2 ? 4.2 : 5, next: () => 'truth', phone: () => ({}),
      tv: (s, g) => ({key: 'pile' + s.nth, sfx: ['pop', 'pop', 'pop', 'drum'], body: stage(tank(now(s), HALVES), html`${real(now(s)).map(h => tags(g, now(s), h))}`)}),
    },
    truth: {
      secs: s => s.nth > 2 ? 6.3 : 7.5,
      // The last delivery is not added up in public: the final scores are.
      next: s => nextUp(s) || (s.wave < s.waves ? 'till' : 'buy'),
      phone(s, g, pid) {
        const c = now(s), why = []
        for (const h of asks(c, pid)) if (right(c, h).includes(pid)) why.push([1, `for knowing ${named(c[h].word)}`])
        for (const h of real(c)) if (c[h].by === pid && right(c, h).length) why.push([right(c, h).length, `because ${count(right(c, h).length, 'person', 'people')} knew yours was ${c[h].word}`])
        for (const h of real(c)) if (c[h].by === pid && sly(c, h).length) why.push([sly(c, h).length * FOOL, `because ${list(sly(c, h).map(g.name))} fell for ${c[h].fake}`])
        const n = why.reduce((sum, [k]) => sum + k, 0)
        const each = worth(s, c)
        if (n) return {say: `+${n * each}`, hint: why.map(([k, for_]) => `+${k * each} ${for_}.`).join(' ')}
        // No points, so the phone keeps the joke instead.
        const own = real(c).find(h => c[h].by === pid), wrong = own && guesses(c, own)[0], said = asks(c, pid).filter(h => c.got[pid]?.[h])
        if (wrong) return {say: `A very good ${wrong[0]}`, hint: `${wrong[1].length === 1 ? g.name(wrong[1][0]) : count(wrong[1].length, 'person', 'people')} thought so. Only you knew it was ${c[own].word}.`}
        if (said.length) return {say: `You said ${c.got[pid][said[0]]}`, hint: `It was ${c[said[0]].word}. ${WHY[s.nth % WHY.length]}`}
        return {say: 'You kept quiet', hint: 'It was probably wise.'}
      },
      tv: (s, g) => {
        const c = now(s), name = called(c)
        return {key: 'truth' + s.nth, sfx: ['whoosh', 'splat', 'tada'], body: stage(tank(c, HALVES, 'spin'), html`<div class="named"><h1 class="neon" style="--n:${name.length}">${name}</h1><h2>Half ${bare(c.top.word)}, half ${bare(c.bottom.word)}</h2></div>${HALVES.map(h => credit(g, c, h, worth(s, c)))}`)}
      },
    },

    // Running scores, with where this delivery's points came from.
    till: {
      secs: 7, next: (s, g) => delivery(s, g),
      phone: (s, g, pid) => ({say: `You have ${s.points[pid] || 0}`, hint: reasons(s.gains[pid]).map(([n, why]) => `+${n} ${why}.`).join(' ') || 'There is another delivery coming.'}),
      tv: (s, g) => { const talk = gossip(s, g); return {sfx: ['bell', 'laugh'], bare: true, body: html`${COUNTER}<section class="till"><h2 style="--n:${talk.length}">${talk}</h2><ol class="n${g.ids.length}">${[...g.ids].sort((a, b) => (s.points[b] || 0) - (s.points[a] || 0)).map((pid, i) => html`<li style="--i:${i}">${face(g.color(pid), i ? 'calm' : 'done', 60)}<b>${g.name(pid)}</b><span>${reasons(s.gains[pid]).map(([n, why]) => html`<em><strong>+${n}</strong> ${why}</em>`)}</span><output>${s.points[pid] || 0}</output></li>`)}</ol></section>`} },
    },

    buy: {
      secs: 30,
      wait: (s, g) => g.ids.filter(pid => s.bought[pid] === undefined && forSale(s, pid).length),
      act(s, g, pid, {value}) {
        if (s.bought[pid] !== undefined) throw new Nope('You have already bought one.')
        const c = shown(s).find(c => 'c' + s.creatures.indexOf(c) === value)
        if (!c || !forSale(s, pid).includes(c)) throw new Nope('You cannot buy your own.')
        s.bought[pid] = s.creatures.indexOf(c)
      },
      next: () => 'sold',
      phone(s, g, pid) {
        if (s.bought[pid] !== undefined) return {say: `The ${called(s.creatures[s.bought[pid]])} is yours`, hint: 'No refunds.'}
        const can = forSale(s, pid), own = shown(s).filter(c => made(c, pid))
        return {
          say: 'Take one home', hint: few(s) ? 'Your own too, if you love it most. The favourite wins Best in Show.' : 'For love. There are no points in it, but the favourite wins Best in Show.',
          controls: [{kind: 'choose', name: 'pet', options: [...shown(s).filter(c => !own.includes(c)), ...own].map(c => ({id: 'c' + s.creatures.indexOf(c), label: called(c), drawing: thumb(c), ...(own.includes(c) && {sub: 'Half yours', off: !can.includes(c)})}))}],
        }
      },
      tv: s => ({sfx: 'bell', body: html`${COUNTER}<section class="shop"><h2>Closing time. Take one home, for love and not for points</h2>${shelf(s, () => '')}</section>`}),
    },
    sold: {
      secs: 4.5, next(s, g) { s.prizes = prizes(s, g); return 'prizes' }, phone: () => ({}),
      tv(s, g) {
        const top = best(s), any = Object.keys(s.bought).length
        return {sfx: ['gavel', 'gavel', 'tada'], bare: true, body: html`${COUNTER}<section class="shop"><h2>${top.length === 1 ? `Best in Show: the ${called(top[0])}` : top.length ? `Best in Show is shared by ${top.length}` : any ? 'No Best in Show. You all fell for different ones' : 'Nobody took one. They are all staying here'}</h2>${shelf(s, c => { const who = buyers(s, c); return who.length ? html`<b class="sold ${top.includes(c) ? 'best' : ''}">${top.includes(c) ? 'Best in Show' : 'Sold'}</b><span class="own">${who.map(pid => face(g.color(pid), 'win', 40))}</span>` : '' })}</section>`}
      },
    },
    // Nobody goes home without a rosette, and each says something true.
    prizes: {
      secs: s => 4 + s.prizes.length * .8, next: () => 'parade',
      phone: (s, g, pid) => { const p = s.prizes.find(p => p.pid === pid); return p ? {say: p.title.replace('their', 'your'), hint: p.why.replace('they meant', 'you meant')} : {} },
      tv: (s, g) => ({sfx: ['tada', 'pop', 'pop'], bare: true, body: html`${COUNTER}<section class="prizes"><h2>Everybody gets a rosette</h2><ul class="n${s.prizes.length}">${s.prizes.map((p, i) => html`<li style="--i:${i}">${ROSETTE}${face(g.color(p.pid), 'win', 60)}<p><b>${g.name(p.pid)}</b><strong>${p.title}</strong><span>${p.why}</span></p>${p.pet === null ? '' : tank(s.creatures[p.pet], HALVES)}</li>`)}</ul></section>`}),
    },
    // Everyone walks past once; the crowd's favourite comes last.
    parade: {
      secs: s => 4 + shown(s).length * .8, next: () => 'end', phone: () => ({}),
      tv: (s, g) => {
        const line = [...shown(s)].sort((a, b) => buyers(s, a).length - buyers(s, b).length)
        return {sfx: ['honk', 'drum', 'honk'], bare: true, body: html`${STREET}<section class="parade" style="--secs:${4 + line.length * .8}s"><ul>${line.map((c, i) => html`<li style="--i:${i}">${tank(c, HALVES)}<b>${called(c)}</b><i></i><i></i>${buyers(s, c).length ? html`<span class="own">${buyers(s, c).map(pid => html`<em>${face(g.color(pid), 'win', 40)}${g.name(pid)}</em>`)}</span>` : html`<span class="own"><em>Still for sale</em></span>`}</li>`)}</ul></section>`}
      },
    },
  },

  results(s, g) {
    const top = best(s)
    return {
      points: Object.fromEntries(g.ids.map(pid => [pid, s.points[pid] || 0])),
      lines: top.length ? [`Best in Show: ${list(top.map(c => `the ${called(c)}`))}`] : [],
    }
  },
}

// The favourites, all of them or none: a prize shared by four is no prize.
function best(s) {
  const most = Math.max(0, ...shown(s).map(c => buyers(s, c).length)), top = shown(s).filter(c => most && buyers(s, c).length === most)
  return top.length < 4 && (most > 1 || shown(s).filter(c => buyers(s, c).length).length === 1) ? top : []
}

// A rosette each. Every one has a measure, and goes only to somebody nobody
// beat at it. Whoever has least on the till chooses first, so that a slow night
// ends with the best of them.
function prizes(s, g) {
  const halves = pid => shown(s).flatMap(c => HALVES.filter(h => c[h].by === pid).map(h => ({c, h, word: c[h].word, blank: c[h].blank, art: c[h].blank ? [] : inked(c[h].art)})))
  const top = best(s).length === 1 ? best(s) : [], about = Object.fromEntries(g.ids.map(pid => {
    const own = halves(pid), drawn = own.filter(x => !x.blank), missed = drawn.filter(x => !right(x.c, x.h).length)
    const alone = shown(s).flatMap(c => asks(c, pid).filter(h => c.got[pid]?.[h] && c.got[pid][h] !== bare(c[h].word) && guesses(c, h).find(x => x[0] === c.got[pid][h])[1].length === 1).map(h => ({c, h, o: c.got[pid][h]})))
    const most = drawn.map(x => ({...x, takes: guesses(x.c, x.h).filter(([o]) => o !== bare(x.word))})).sort((a, b) => b.takes.length - a.takes.length)[0]
    const knew = shown(s).reduce((n, c) => n + asks(c, pid).filter(h => right(c, h).includes(pid)).length, 0)
    const known = drawn.reduce((n, x) => n + right(x.c, x.h).length, 0), lines = drawn.reduce((n, x) => n + x.art.length, 0)
    const show = top.find(c => made(c, pid)), lost = own.find(x => x.blank), took = s.creatures[s.bought[pid]], any = drawn.at(-1)?.c
    return [pid, [
      ['Best in Show', show ? 1 : 0, show && `Drew the ${show.top.by === pid ? 'top' : 'bottom'} of the ${called(show)}.`, show],
      ['Ahead of their time', missed.length, missed.length && `Nobody was ready for ${missed[0].word}.`, missed[0]?.c],
      ['Wildest eye', alone.length, alone.length && `Was shown ${alone[0].c[alone[0].h].word} and said ${alone[0].o}.`, alone[0]?.c],
      ['Finest mystery', most?.takes.length > 1 ? most.takes.length : 0, most && `${named(most.word)[0].toUpperCase() + named(most.word).slice(1)} passed for ${most.takes.length} other things.`, most?.c],
      ['Great escape', lost ? 1 : 0, lost && `Was sent ${lost.c[lost.h].lost}. It is still out there.`, lost?.c],
      ['Sharpest eye', knew, `Knew ${count(knew, 'half', 'halves')} on sight.`],
      ['Clearest pen', known, `Recognised ${known === 1 ? 'once' : known === 2 ? 'twice' : known + ' times'} tonight.`, any],
      ['Most ink', lines, `${count(lines, 'line')}, and they meant every one.`, any],
      ['Good home', took ? 1 : 0, took && `The ${called(took)} is in safe hands.`, took],
      ['Night shift', drawn.length ? 1 : 0, drawn.length && `Drew half of ${drawn.at(-1).word} in the dark.`, any],
      ['Steady nerves', 1, 'Stayed until the shop was empty.'],
    ]]
  }))
  const given = {}, gone = new Set(), pics = new Set()
  for (const pid of [...g.ids].sort((a, b) => (s.points[a] || 0) - (s.points[b] || 0))) {
    const mine = about[pid].filter(([title, n], i) => n > 0 && !gone.has(title) && g.ids.every(x => about[x][i][1] <= n))
    // Best in Show belongs to both of its artists, and the last few are never used up.
    const [title, , why, pet] = mine[0] || about[pid].find(([title, n]) => title === 'Good home' && n) || about[pid].at(-1)
    if (title !== 'Best in Show') gone.add(title)
    // A picture of what the prize is for; for the rest, one nobody has shown yet.
    const own = pet && (!why.includes('lines') && !why.includes('Recognised') ? pet : shown(s).find(c => made(c, pid) && !pics.has(c)) || pet)
    pics.add(own)
    given[pid] = {pid, title, why, pet: own ? s.creatures.indexOf(own) : null}
  }
  return g.ids.map(pid => given[pid])
}

// ---- Putting two drawings together --------------------------------------
// People do not fill their square, so each half is slid (and a tiny one
// enlarged) until its waist touches the join at y = 0 with its middle on x = 0.
// Where the phone draws its two pink marks.
const MARKS = [350, 650]
function fit(strokes, half) {
  const own = inked(strokes), pts = own.flatMap(s => { const r = s[1] / 2, out = []; for (let i = 2; i + 1 < s.length; i += 2) out.push([s[i], s[i + 1], r]); return out })
  if (!pts.length) return null
  const min = i => Math.min(...pts.map(p => p[i] - p[2])), max = i => Math.max(...pts.map(p => p[i] + p[2]))
  const [x0, x1, y0, y1] = [min(0), max(0), min(1), max(1)]
  const k = Math.min(2, Math.max(1, 620 / Math.max(x1 - x0, y1 - y0)))
  const edge = half === 'top' ? y1 : y0
  const near = pts.filter(p => Math.abs(p[1] - edge) < 130).map(p => p[0])
  // A line that begins on each of the two marks is where the body is, whatever
  // tail or handbag sticks out beside it.
  const onMark = m => (half === 'top' ? y1 > 850 : y0 < 150) && near.some(x => Math.abs(x - m) < 55), met = MARKS.every(onMark)
  const [w0, w1] = met ? MARKS : [Math.min(...near), Math.max(...near)], mid = (w0 + w1) / 2
  return {k, dx: -mid * k, dy: -edge * k, left: (x0 - mid) * k, right: (x1 - mid) * k, tall: (y1 - y0) * k, waist: (w1 - w0) * k}
}
export function compose(c, halves) {
  const f = {top: halves.includes('top') && fit(c.top.art, 'top'), bottom: halves.includes('bottom') && fit(c.bottom.art, 'bottom')}
  const on = [f.top, f.bottom].filter(Boolean)
  const up = f.top ? f.top.tall : 0, down = f.bottom ? f.bottom.tall : 0
  const reach = Math.max(260, ...on.map(p => Math.max(-p.left, p.right))) + 30
  return {...f, box: [-reach, -up - 30, reach * 2, up + down + 60].map(Math.round), up, down}
}
const path = s => { let d = ''; for (let i = 2; i + 1 < s.length; i += 2) d += (i > 2 ? 'L' : 'M') + s[i] + ' ' + s[i + 1]; return html`<path d="${s.length < 6 ? d + d.replace('M', 'L') : d}" stroke="${inks[s[0]] || inks[0]}" stroke-width="${s[1] < 20 ? s[1] * 1.35 : s[1]}"/>` }

function tank(c, halves, move = '') {
  const m = compose(c, halves), both = m.top && m.bottom
  const grown = compose(c, ['top']), size = b => Math.min(1 / b[2], 1.5 / b[3])
  const seam = Math.max(120, Math.min(520, both ? (m.top.waist + m.bottom.waist) / 2 + 60 : 0)), knots = Math.round(seam / 60)
  return html`<figure class="tank ${move}"><div class="glass">${BUBBLES}<svg viewBox="${m.box.join(' ')}" preserveAspectRatio="xMidYMax meet" style="--z:${both ? Math.max(1, size(grown.box) / size(m.box)).toFixed(3) : 1};--down:${Math.round(m.down)}px" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <defs><clipPath id="up"><path d="M-3000 -3000H3000V6H-3000Z"/></clipPath><clipPath id="low"><path d="M-3000 -6H3000V3000H-3000Z"/></clipPath></defs>
    <g class="whole">${HALVES.map(h => m[h] ? html`<g clip-path="url(#${h === 'top' ? 'up' : 'low'})"><g transform="translate(${m[h].dx.toFixed(1)} ${m[h].dy.toFixed(1)}) scale(${m[h].k.toFixed(3)})">${c[h].art.map(path)}</g></g>` : '')}
    ${both ? html`<g class="seam">${Array.from({length: knots}, (_, i) => { const x = Math.round((i - (knots - 1) / 2) * 60); return html`<path d="M${x - 16} -18L${x + 16} 18M${x + 16} -18L${x - 16} 18"/>` })}</g>` : ''}</g></svg></div>${TABLE}</figure>`
}

// The same creature as one ordinary drawing, for the buttons on a phone. Points
// closer together than a thumbnail can show are dropped to keep the message small.
export function thumb(c) {
  const m = compose(c, HALVES), k = 940 / Math.max(m.box[2], m.box[3]), x0 = 500 - (m.box[0] + m.box[2] / 2) * k, y0 = 500 - (m.box[1] + m.box[3] / 2) * k
  const at = gap => HALVES.flatMap(h => m[h] ? c[h].art.slice(0, 120).map(s => {
    const out = [s[0], Math.max(11, Math.round(s[1] * m[h].k * k))]
    // White is the eraser, and must not rub out the other artist's half.
    const keep = y => s[0] !== ERASER ? y : h === 'top' ? Math.min(y, y0 - out[1] / 2) : Math.max(y, y0 + out[1] / 2)
    for (let i = 2; i + 1 < s.length; i += 2) {
      const x = Math.round((s[i] * m[h].k + m[h].dx) * k + x0), y = Math.round(keep((s[i + 1] * m[h].k + m[h].dy) * k + y0))
      if (i === 2 || i + 3 >= s.length || Math.hypot(x - out.at(-2), y - out.at(-1)) >= gap) out.push(x, y)
    }
    return out
  }) : [])
  let gap = 10, art = at(gap)
  while (gap < 200 && art.flat().length > 1200) art = at(gap *= 1.6)
  let room = 2200
  return art.filter(s => (room -= s.length) > 0)
}

// ---- Pieces of the picture -----------------------------------------------
// Not called top and bottom in the page, because the TV's own frame has a .top.
const SIDE = {top: 'hi', bottom: 'lo'}

const stage = (left, right) => html`${SHOP}<section class="show">${left}<div class="side">${right}</div></section>`
const artist = (g, c, h, did) => html`<p class="maker ${SIDE[h]}">${face(g.color(c[h].by), 'done', 60)}<span><b>${g.name(c[h].by)}</b> ${did}</span></p>`

// The first sign is up when the top drops in, the second from the join on.
const board = (g, c, step) => {
  const i = step === 'first' ? 0 : c.signs.length - 1, x = c.signs[i]
  return x ? html`<div class="board ${step === 'first' || (step === 'join' && i) ? 'new' : ''}" style="--n:${x.words.length}"><i>${x.label}:</i><b>${x.words}</b><em>${g.name(x.by)}</em></div>` : ''
}

// What people took it for is the joke, and the longer the answer the better it
// usually is.
const wrongs = (c, h) => guesses(c, h).filter(([o]) => o !== bare(c[h].word)).sort((a, b) => b[1].length - a[1].length || b[0].length - a[0].length)
function missed(g, c, h) {
  const [o, who] = wrongs(c, h)[0] || []
  return o ? `${who.length > 2 ? `${who.length} people` : list(who.map(g.name))} said ${o}` : right(c, h).length ? '' : 'Nobody dared to guess'
}

// Who drew it, who knew it, and what each of them gets.
function credit(g, c, h, each) {
  if (c[h].blank) return html`<div class="credit"><p class="maker">${face(g.color(c[h].by), 'wow', 60)}<span><b>${g.name(c[h].by)}</b> was sent ${named(c[h].lost)}. It got away</span></p></div>`
  const who = right(c, h), trap = fooled(c, h), paid = sly(c, h).length
  return html`<div class="credit"><p class="maker">${face(g.color(c[h].by), who.length ? 'done' : 'calm', 60)}<span><b>${g.name(c[h].by)}</b> drew ${named(c[h].word)}</span>${who.length ? html`<strong>+${each * (who.length + paid * FOOL)}</strong>` : ''}</p><p class="knew">${who.length ? html`${list(who.map(g.name))} knew it <strong>+${each}${who.length > 1 ? ' each' : ''}</strong>` : ''}</p>${trap.length ? html`<p class="knew wrong">${list(trap.map(g.name))} fell for the false label: ${c[h].fake}${paid ? '' : '. Nobody knew the truth, so it pays nothing'}</p>` : missed(g, c, h) ? html`<p class="knew wrong">${missed(g, c, h)}</p>` : ''}</div>`
}

function tags(g, c, h) {
  const by = guesses(c, h)
  const long = by.reduce((n, [o, who]) => n + o.length + who.length * 3 + 6, 0) > 78
  return html`<div class="tags ${SIDE[h]} ${long ? 'long' : ''}">${by.length ? by.map(([o, who], i) => html`<p class="tag" style="--i:${i}"><b>${o}</b><span>${who.map(pid => face(g.color(pid), 'calm', 40))}</span></p>`) : html`<p class="tag"><b>No idea at all</b></p>`}</div>`
}

function crateHalf(s, g, c, h) {
  const p = c[h], later = p.wave > s.wave, done = p.art.length > 0 && (g.passing || p.wave < s.wave || !!p.fake)
  if (p.blank) return html`<div class="${SIDE[h]} ready">${face(g.color(p.by), 'wow', 70)}<span>${g.name(p.by)}, got away</span></div>`
  return html`<div class="${SIDE[h]} ${done ? 'ready' : ''} ${later ? 'later' : ''}">${later ? html`<b>?</b><span>Next delivery</span>` : html`${face(g.color(p.by), done ? 'done' : 'calm', 70)}<span>${g.name(p.by)}${done ? p.wave < s.wave ? ', earlier' : ', done' : ''}</span>`}</div>`
}

const shelf = (s, extra) => html`<ul class="pets n${shown(s).length}">${shown(s).map((c, i) => html`<li style="--i:${i}">${tank(c, HALVES)}<b>${called(c)}</b>${extra(c)}</li>`)}</ul>`

const ROSETTE = raw('<svg class="rosette" viewBox="0 0 100 130" aria-hidden="true"><path d="M34 70L22 126L40 112L52 128L56 74ZM66 70L78 126L60 112L48 128L44 74Z" fill="#c22f7f"/><g fill="#ffd76a">' + Array.from({length: 12}, (_, i) => `<circle cx="${(50 + 36 * Math.cos(i * Math.PI / 6)).toFixed(1)}" cy="${(48 + 36 * Math.sin(i * Math.PI / 6)).toFixed(1)}" r="12"/>`).join('') + '</g><circle cx="50" cy="48" r="34" fill="#fff4e6"/></svg>')
const BUBBLES = raw('<span class="bubbles"><i></i><i></i><i></i><i></i><i></i><i></i></span>')
const TABLE = raw('<svg class="table" viewBox="0 0 560 110" aria-hidden="true"><defs><clipPath id="rim"><path d="M10 40V66C10 90 130 108 280 108S550 90 550 66V40Z"/></clipPath></defs><g clip-path="url(#rim)"><rect width="560" height="110" fill="#c22f7f"/><g class="turn">' + Array.from({length: 16}, (_, i) => `<path d="M${i * 80 - 160} 0h40l-14 110h-40z" fill="#ffe9f3"/>`).join('') + '</g></g><ellipse cx="280" cy="42" rx="270" ry="40" fill="#ff9acd"/><ellipse cx="280" cy="40" rx="214" ry="27" fill="#ffc3e1"/></svg>')

// A neon sign: the top of an octopus on the legs of a goose.
const SIGN = raw(`<svg class="lamp" viewBox="0 0 400 520" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
<g class="tube pink"><path d="M100 262C60 90 130 30 200 30S340 90 300 262"/><path d="M150 176q22-26 44 0M210 176q22-26 44 0"/><path d="M172 222q28 22 58 0"/><path d="M100 262C60 280 30 250 44 214M300 262c40 18 70-12 56-48"/></g>
<g class="tube white"><path d="M84 292l28-14 28 14 28-14 28 14 28-14 28 14 28-14 28 14"/></g>
<g class="tube gold"><path d="M108 318c0 60 40 86 92 86s92-26 92-86"/><path d="M166 402v74l-44 24h74l-30-24M236 402v74l-30 24h74l-44-24"/></g></svg>`)

// The shop after dark: shelves of dim tanks behind, a counter in front.
const dim = (x, y, w, h, inside) => `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="16" fill="#10525c"/><rect y="${h * .2}" width="${w}" height="${h * .8}" rx="14" fill="#17636c"/>${inside}<rect width="${w}" height="${h}" rx="16" fill="none" stroke="#2b7f86" stroke-width="5"/></g>`
const eyes = (x, y, n = 0) => `<g class="blink" style="--n:${n}" fill="#bfeee4"><circle cx="${x}" cy="${y}" r="8"/><circle cx="${x + 30}" cy="${y}" r="8"/></g>`
const shop = tanks => raw(`<svg class="room" viewBox="0 0 1778 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1778" height="1000" fill="#0a3b44"/><path d="M0 0H1778V96H0Z" fill="#072c34"/>
<g fill="#072c34"><rect y="296" width="1778" height="18"/><rect y="640" width="1778" height="18"/></g>
${tanks ? `${dim(30, 126, 190, 170, '<path d="M45 170v-60q0-46 48-46t48 46v60z" fill="#0d4650"/>' + eyes(78, 108))}${dim(860, 166, 150, 130, '<path d="M30 130q10-60 45-60t45 60z" fill="#0d4650"/>' + eyes(60, 98, 2))}${dim(1050, 126, 120, 170, '<path d="M36 170V62h48v108z" fill="#0d4650"/>' + eyes(45, 82, 3))}
${dim(1220, 156, 250, 140, '<path d="M30 140q0-56 95-56t95 56z" fill="#0d4650"/>' + eyes(140, 110, 1))}${dim(1510, 116, 190, 180, '<path d="M20 180q20-100 75-100t75 100z" fill="#0d4650"/>' + eyes(80, 122, 4))}
${dim(20, 470, 130, 170, '<path d="M24 170q-6-90 42-90t42 90z" fill="#0d4650"/>' + eyes(50, 116, 2))}` : ''}
<path d="M0 866H1778V1000H0Z" fill="#06262e"/><path d="M0 866H1778V880H0Z" fill="#ff7ec2"/></svg>`)
const SHOP = shop(true), COUNTER = shop(false)
const STREET = raw('<svg class="room" viewBox="0 0 1778 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1778" height="1000" fill="#072c34"/><path d="M0 800V330h150V240h180v120h120V180h210v210h140V290h240v90h130V210h170v150h120V260h200v110h118v430z" fill="#0b3f49"/><g fill="#ffd76a"><path d="M190 290h34v44h-34zM258 290h34v44h-34zM500 240h34v44h-34zM580 330h34v44h-34zM900 340h34v44h-34zM1290 270h34v44h-34zM1580 320h34v44h-34z"/></g><path d="M0 800H1778V1000H0Z" fill="#06222a"/><path d="M0 800H1778V814H0Z" fill="#ff7ec2"/></svg>')
