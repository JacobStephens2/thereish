import assert from 'node:assert/strict'
import {test} from 'node:test'
import {holds} from './harness.js'
import game, {land, right, worth, score, accuse, plan, subject, spread, you, toYou, SIGN, MERCY} from '../../priv/static/party/games/pin.js'
import {roles, disasters, endings, openers, leads, nearly, rested, regulars, solved} from '../../priv/static/party/content/pin.js'
import {lean} from '../../priv/static/party/controls.js'
import {makeTable, newTable} from '../../priv/static/party/table.js'
import {text, Nope} from '../../priv/static/party/kit.js'

holds(game)

const NAMES = ['Ana', 'Marcus', 'Jo', 'Grandad', 'Priya', 'Tom', 'Bea', 'Lou']
function sit(n, {seed = 5, passing = false} = {}) {
  const table = makeTable([game], newTable({seed, passing}))
  for (let i = 0; i < n; i++) table.join({id: 'p' + i, name: NAMES[i]}, 0)
  table.start('pin', 0)
  assert.equal(table.state.s.step, 'show')
  table.skip(0)
  return table
}
const at = (x, y) => land({x: x / 100, y: y / 100})
const pin = (table, id, x, y) => table.act(id, {name: 'at', value: {x: x / 100, y: y / 100}}, 0)
const AT = {n: [50, 15], ne: [80, 20], e: [85, 50], se: [80, 80], s: [50, 85], sw: [20, 80], w: [15, 50], nw: [20, 20], bog: [50, 52]}

test('pin: a pin means the signs it leans to, and a hair to one side does not count', () => {
  for (const [name, spot] of Object.entries(AT)) assert.deepEqual(at(...spot).on, name === 'bog' ? [] : name.split(''), name)
  assert.deepEqual(at(54, 10).on, ['n'])
  assert.deepEqual(at(90, 62).on, ['e'])
  assert.deepEqual(at(100, 50), {x: 95, y: 50, on: ['e']}, 'the sea washes it up')
  // The same eight slices, near the middle and far out.
  for (let a = 0; a < 360; a += 7) { const x = Math.cos(a * Math.PI / 180), y = Math.sin(a * Math.PI / 180); assert.deepEqual(at(50 + 17 * x, 50 + 17 * y).on, at(50 + 60 * x, 50 + 60 * y).on); assert.ok([1, 2].includes(lean(x, y).length)) }
  for (const junk of [null, {}, {x: NaN, y: 0}, {x: '1', y: 1}, true]) assert.throws(() => land(junk), Nope)
})

test('pin: every sign right is worth the same, and nothing else pays', () => {
  const r = (a, b) => right(at(...AT[a]), at(...AT[b]))
  assert.deepEqual([r('ne', 'ne'), r('n', 'ne'), r('nw', 'ne'), r('sw', 'ne'), r('n', 'n'), r('ne', 'n'), r('bog', 'ne'), r('ne', 'bog'), r('bog', 'bog')], [2, 1, 1, 0, 1, 1, 0, 0, 0])
  // A wrong second sign takes back half of the right one.
  const w = (a, b) => worth(at(...AT[a]), at(...AT[b]))
  assert.deepEqual([w('ne', 'ne'), w('n', 'ne'), w('nw', 'ne'), w('sw', 'ne'), w('n', 'n'), w('ne', 'n'), w('bog', 'bog')], [2, 1, .5, 0, 1, .5, 0])
  const pins = {jo: at(...AT.ne), a: at(...AT.ne), b: at(...AT.n), c: at(...AT.sw), d: at(...AT.nw)}
  assert.deepEqual(score(pins, 'jo'), {a: 200, b: 100, d: 50, jo: 200})
  assert.deepEqual(score({jo: pins.jo, c: pins.c}, 'jo'), {})
  assert.deepEqual(score(pins, 'jo', 2 * SIGN), {a: 400, b: 200, d: 100, jo: 400}, 'the last card')
  assert.ok(MERCY < SIGN, 'being forgiven pays less than being half right')
})

test('pin: who is put on trial, and who never is', () => {
  const pins = {a: at(...AT.ne), b: at(...AT.ne), c: at(...AT.sw), d: at(...AT.n)}, f = (more, p = pins) => accuse({pins: p, who: 'a', ...more})
  const two = {a: pins.a, b: pins.b, c: pins.c}
  assert.deepEqual(f(), {dock: ['c'], spared: [], why: null}, 'the worst guess')
  assert.deepEqual(f({tried: ['c']}), {dock: ['c'], spared: [], why: null}, 'even for a second time')
  assert.deepEqual(f({tried: ['c'], last: ['c']}), {dock: ['d'], spared: ['c'], why: 'rested'}, 'but not twice running')
  assert.deepEqual(f({tried: ['c', 'c']}), {dock: ['d'], spared: ['c'], why: 'regulars'}, 'nor three times')
  assert.deepEqual(f({tried: ['c', 'c'], last: ['c']}, two).dock, ['c'], 'unless everybody else was exactly right')
  assert.deepEqual(f({}, {a: at(...AT.n), b: at(...AT.n), c: at(...AT.ne), d: at(...AT.ne)}).dock, ['c', 'd'], 'an extra sign is not exactly right')
  assert.deepEqual(f({}, {a: pins.a, b: pins.b}), {dock: [], spared: [], why: null}, 'nobody is tried for being right')
  assert.deepEqual(f({}, {...pins, b: pins.c}).dock, ['b', 'c'], 'the same pin is the same trial')
  assert.deepEqual(f({tried: ['c'], last: ['c']}, {...pins, b: pins.c}).dock, ['b', 'c'])
  assert.deepEqual(f({tried: ['c']}, {...pins, d: at(...AT.w)}), {dock: ['d'], spared: [], why: null}, 'of two as bad, whoever has been tried less')
  assert.deepEqual(f({}, {...pins, c: at(...AT.w), d: at(...AT.bog)}).dock, ['d'], 'the bog takes some explaining')
  assert.deepEqual(accuse({pins: {a: pins.a}, who: 'a'}).dock, [])
  assert.deepEqual(accuse({pins: {b: pins.b}, who: 'a'}).dock, [])
  // All together, whatever was pinned and whoever was tried before.
  const all = Object.values(AT).map(a => at(...a))
  for (const a of all) for (const b of all) for (const c of all) for (const last of [[], ['b'], ['c'], ['b', 'c']]) {
    const r = f({last, tried: [...last, 'b']}, {a, b, c}), exact = p => a.on.length && p.on.join() === a.on.join()
    assert.equal(r.dock.length > 0, !(exact(b) && exact(c)))
    for (const id of r.dock) assert.ok(!exact({b, c}[id]))
    if (r.why === 'rested') assert.ok(r.spared.every(id => last.includes(id)))
  }
})
test('pin: when everybody is right there is a joke and no trial', () => {
  const table = sit(4), who = table.state.s.who
  for (const id of table.waiting(0)) pin(table, id, 80, 20)
  while (table.state.s.step !== 'truth') table.skip(0)
  assert.match(text(table.tv().body), /No trial\./)
  table.skip(0)
  assert.equal(table.state.s.step, 'scores')
  assert.ok(Object.values(table.state.s.points).every(n => n === 200), who)
})

test('pin: five or six cards, and it ends on the island', () => {
  for (let n = 3; n <= 8; n++) for (const passing of [false, true]) {
    const rounds = plan(n, passing)
    assert.equal(rounds.length, passing ? 4 : n === 4 || n === 5 ? 5 : 6)
    assert.equal(rounds[0].deck, 'disasters')
    assert.equal(rounds.at(-1).deck, 'endings')
  }
})
test('pin: the last card is never about somebody in front', () => {
  const f = more => subject({order: ['a', 'b', 'c'], here: ['a', 'b', 'c'], had: ['a', 'b', 'c', 'a', 'b'], points: {a: 300, b: 100, c: 200}, last: 'b', left: 1, ...more})
  assert.equal(f(), 'c')
  assert.equal(f({points: {a: 100, b: 200, c: 300}}), 'a', 'not even when it is their turn')
  assert.equal(f({had: ['a', 'b', 'c'], last: 'c', left: 2}), 'a', 'so whoever is in front goes before it')
  assert.equal(f({had: [], points: {}, last: undefined, left: 6}), 'a')
  for (let n = 3; n <= 8; n++) for (let seed = 1; seed < 15; seed++) {
    const about = []
    let step = -1
    whole(sit(n, {seed}), (id, s) => { const a = Number(id[1]) * 2.4 + s.i * 1.7 + seed; return {x: .5 + .34 * Math.cos(a), y: .5 + .34 * Math.sin(a)} }, s => {
      if (s.step !== 'place' || step === s.i) return
      step = s.i
      assert.notEqual(s.who, about.at(-1), 'nor the same face twice running')
      about.push(s.who)
      const all = NAMES.slice(0, n).map((_, i) => s.points['p' + i] || 0), top = Math.max(...all)
      if (s.i === s.rounds.length - 1 && all.some((p, i) => p < top && 'p' + i !== about.at(-2))) assert.ok((s.points[s.who] || 0) < top)
    })
    const each = NAMES.slice(0, n).map((_, i) => about.filter(id => id === 'p' + i).length)
    assert.ok(Math.max(...each) <= (n === 3 ? 3 : 2), String(each))
    if (n < 6) assert.ok(Math.min(...each) >= 1, String(each))
  }
})
// Plays a whole game, everybody guessing by `place`, and notes what came up.
function whole(table, place, each = () => {}) {
  let now = 0
  while (table.state.phase === 'play') {
    const s = table.state.s, wait = table.waiting(now)
    each(s)
    if (!wait.length) { now = table.state.due ?? now; table.tick(now); continue }
    // About twenty seconds to place a pin, and as long to make a case.
    now += s.step === 'place' ? 22000 : s.step === 'trial' ? 22000 : s.step === 'excuse' ? 15000 : 7000
    for (const id of wait) table.act(id, s.step === 'place' ? {name: 'at', value: place(id, s)} : s.step === 'trial' ? {name: 'done', value: true} : s.step === 'vote' ? {name: 'verdict', value: 'forgive'} : {name: 'best', value: 't' + s.trials.findIndex(t => !t.ids.includes(id))}, now)
  }
  return now
}
test('pin: a game lasts six to nine minutes', () => {
  for (let n = 3; n <= 8; n++) {
    const secs = whole(sit(n), (id, s) => { const a = Number(id[1]) * 2.4 + s.i * 1.7; return {x: .5 + .34 * Math.cos(a), y: .5 + .34 * Math.sin(a)} }) / 1000
    assert.ok(secs > 340 && secs < 540, `${n} players took ${Math.round(secs)} seconds`)
  }
})

test('pin: every card with a guess has a trial, and everybody has about as many', () => {
  for (let n = 3; n <= 8; n++) for (let seed = 1; seed < 12; seed++) for (const tight of [true, false]) {
    const table = sit(n, {seed}), tried = [], cards = table.state.s.rounds.length
    let step = -1
    whole(table, (id, s) => { const a = tight ? 1 : (Number(id[1]) * 2.4 + s.i * 1.7 + seed); return {x: .5 + .34 * Math.cos(a), y: .5 + .34 * Math.sin(a)} }, s => { if (s.step === 'trial' && table.state.stepNo !== step) { step = table.state.stepNo; tried.push(s.dock); assert.ok(!s.dock.includes(s.who)) } })
    if (tight) { assert.equal(tried.length, 0); continue }
    assert.ok(tried.length >= cards - 1)
    const count = NAMES.slice(0, n).map((_, i) => tried.filter(ids => ids.includes('p' + i)).length)
    assert.ok(Math.max(...count) <= 3, `${n} players, trials each: ${count}`)
    if (n === 3) assert.ok(Math.min(...count) >= 1, `${n} players, trials each: ${count}`)
  }
})

test('pin: the phone reads out the sentence a pin makes, and only on that phone', () => {
  for (const passing of [false, true]) {
    const table = sit(4, {passing}), who = table.state.s.who, other = ['p0', 'p1', 'p2', 'p3'].find(id => id !== who)
    const own = table.phone(who, 0).controls[0].says, guess = table.phone(other, 0).controls[0].says
    assert.equal(own.name, 'You')
    assert.equal(own.mid, 'fall in the bog. Nobody scores there')
    assert.equal(own.idle, 'Pin one sign, or a corner for two.')
    assert.match(guess.mid, /The bog scores nothing$/)
    assert.equal(guess.name, NAMES[who[1]])
    assert.equal(guess.n, table.state.s.card.n)
    const rest = () => JSON.stringify(['p0', 'p1', 'p2', 'p3'].filter(id => id !== other).map(id => table.phone(id, 0))), before = text(table.tv().body), was = rest()
    pin(table, other, 80, 20)
    assert.equal(text(table.tv().body), before)
    assert.equal(rest(), was)
  }
})

// p0 tells the truth, one is right, one is half right, and p3 is wrong.
function toTrial(n = 4, opts) {
  const table = sit(n, opts), pins = {p0: AT.ne, p1: AT.ne, p2: AT.n, p3: AT.sw}
  if (n === 3) pins.p2 = AT.sw
  table.state.s.who = table.state.s.rounds[0].who = 'p0'
  for (const id of table.waiting(0)) pin(table, id, ...(pins[id] ?? AT.ne))
  while (table.state.s.step !== 'trial') table.skip(0)
  assert.equal(table.state.s.i, 0, 'on the very first card')
  assert.equal(table.state.s.dock.join(), n === 3 ? 'p2' : 'p3')
  return table
}
const vote = (table, id, value) => table.act(id, {name: 'verdict', value}, 0)
const plead = table => { for (const id of table.waiting(0)) table.act(id, {name: 'done', value: true}, 0) }
test('pin: nobody votes until the case is made', () => {
  const table = toTrial()
  assert.deepEqual(table.waiting(0), ['p3'])
  for (const id of ['p0', 'p1', 'p2']) {
    assert.equal(table.phone(id, 0).controls, undefined)
    vote(table, id, 'banish')
  }
  assert.deepEqual(table.state.s.votes, {})
  plead(table)
  assert.equal(table.state.s.step, 'vote')
  assert.deepEqual(table.waiting(0).sort(), ['p0', 'p1', 'p2'])
  assert.match(text(table.tv().body), /Forgive<\/b> \+50<.*Banish<\/b> −50 and a seaweed hat/s)
  assert.match(JSON.stringify(table.phone('p1', 0)), /\+50 for Grandad.*−50 and a seaweed hat/)
  assert.throws(() => vote(table, 'p2', 'maybe'), Nope)
  vote(table, 'p3', 'forgive')
  assert.deepEqual(table.state.s.votes, {})
  vote(table, 'p0', 'forgive'); vote(table, 'p1', 'banish'); vote(table, 'p2', 'forgive')
  assert.equal(table.state.s.step, 'verdict')
  assert.match(text(table.tv().body), /2 to 1\..*Forgiven/s)
  assert.deepEqual(table.state.s.points, {p0: 200, p1: 200, p2: 100, p3: 50})
  table.skip(0)
  assert.equal(table.state.s.step, 'scores', 'after every card')
})
test('pin: with three, the person it was about is the judge', () => {
  for (const value of ['forgive', 'banish']) {
    const table = toTrial(3)
    assert.match(JSON.stringify(table.phone('p1', 0)), /Then Ana decides/)
    plead(table)
    assert.deepEqual(table.waiting(0), ['p0'])
    const was = {p2: 0, ...table.state.s.points}
    table.state.s.points = {...was}
    vote(table, 'p1', 'banish')
    vote(table, 'p0', value)
    assert.equal(table.state.s.step, 'verdict')
    assert.equal(table.state.s.mercy, value === 'forgive')
    assert.match(text(table.tv().body), /Ana has spoken/)
    // The judge has nothing to gain by it.
    assert.deepEqual(table.state.s.points, was)
    assert.equal(table.state.s.weeds.length, value === 'forgive' ? 0 : 1)
  }
})
test('pin: a tie goes the way of the person it was about', () => {
  for (const [own, mercy] of [['forgive', true], ['banish', false], [null, true]]) {
    const table = toTrial(5)
    plead(table)
    const other = own === 'forgive' ? 'banish' : 'forgive'
    if (own) { vote(table, 'p0', own); vote(table, 'p1', own); vote(table, 'p2', other); vote(table, 'p4', other) }
    else { vote(table, 'p1', 'forgive'); vote(table, 'p2', 'banish'); table.skip(0) }
    assert.equal(table.state.s.step, 'verdict')
    assert.equal(table.state.s.mercy, mercy)
    if (own) assert.match(text(table.tv().body), /2 to 2, so Ana decides\./)
  }
})
test('pin: the banished lose up to 50 points and wear seaweed ever after', () => {
  for (const had of [0, 30, 300]) {
    const table = toTrial()
    table.state.s.points.p3 = had
    table.act('p3', {name: 'quiet', value: true}, 0)
    assert.match(text(table.tv().body), /No comment/)
    for (const id of ['p0', 'p1', 'p2']) vote(table, id, 'banish')
    assert.equal(table.state.s.points.p3, Math.max(0, had - 50))
    assert.match(text(table.tv().body), had ? new RegExp(`ate ${Math.min(50, had)} points`) : /not much of a meal/)
    table.skip(0)
    assert.match(text(table.tv().body), /class="weed"/)
  }
})
test('pin: with one phone, one person counts the hands', () => {
  const table = toTrial(4, {passing: true})
  plead(table)
  assert.deepEqual(table.waiting(0), ['p0'])
})

test('pin: the same pin is one trial, and both speak before anybody votes', () => {
  const table = sit(4)
  table.state.s.who = table.state.s.rounds[0].who = 'p0'
  for (const id of table.waiting(0)) pin(table, id, ...({p0: AT.ne, p1: AT.ne}[id] ?? AT.sw))
  while (table.state.s.step !== 'trial') table.skip(0)
  const names = s => s.replace('Jo and Grandad', 'Grandad and Jo')
  assert.deepEqual(table.waiting(0).sort(), ['p2', 'p3'])
  assert.match(names(text(table.tv().body)), /Explain, .*Grandad and.*Jo/s)
  assert.match(table.phone('p2', 0).say, /you both/)
  table.act('p2', {name: 'done', value: true}, 0)
  assert.equal(table.state.s.step, 'trial')
  assert.match(table.phone('p2', 0).hint, /Now Grandad/)
  table.act('p3', {name: 'quiet', value: true}, 0)
  assert.deepEqual(table.waiting(0).sort(), ['p0', 'p1'])
  assert.match(names(table.phone('p0', 0).say), /^Grandad and Jo say you /)
  vote(table, 'p0', 'forgive'); vote(table, 'p1', 'forgive')
  assert.deepEqual(table.state.s.points, {p0: 200, p1: 200, p2: 50, p3: 50})
})
test('pin: the TV says who was let off', () => {
  const table = sit(4)
  Object.assign(table.state.s, {who: 'p0', last: ['p3'], tried: ['p3']})
  for (const id of table.waiting(0)) pin(table, id, ...{p0: AT.ne, p1: AT.ne, p2: AT.n, p3: AT.sw}[id])
  while (table.state.s.step !== 'truth') table.skip(0)
  assert.match(text(table.tv().body), /Grandad was worse, but .*Jo/s)
})

test('pin: nobody reads about themselves in the third person', () => {
  const table = toTrial(), to = id => JSON.stringify(table.phone(id, 0))
  assert.ok(!to('p3').includes('Grandad'))
  plead(table)
  assert.match(to('p0'), /Grandad says you /)
  assert.ok(!to('p0').includes('Ana'))
  assert.equal(toYou('{x} is a spy'), 'You are a spy')
  assert.equal(toYou('{x} goes on a cruise'), 'You go on a cruise')
  assert.equal(toYou('{x} on moving day'), 'You on moving day')
  assert.equal(toYou("{x}'s funeral, planned by {x}"), 'Your funeral, planned by you')
  assert.equal(toYou("A pigeon lands on {x}'s head"), 'A pigeon lands on your head')
  assert.deepEqual(['slides under the table', 'cries', 'lies on the floor', 'pushes it home', 'guesses', 'denies everything', 'has karaoke', 'finishes', 'teaches it', 'goes first', 'apologises', 'flies', 'poses', 'misses'].map(you),
    ['slide under the table', 'cry', 'lie on the floor', 'push it home', 'guess', 'deny everything', 'have karaoke', 'finish', 'teach it', 'go first', 'apologise', 'fly', 'pose', 'miss'])
})

test('pin: at the end every trial is up for best excuse', () => {
  const table = sit(4)
  while (table.state.s.step !== 'excuse') {
    const s = table.state.s
    if (s.step === 'place') for (const id of table.waiting(0)) pin(table, id, ...(id === s.who ? AT.ne : AT.sw))
    else if (s.step === 'trial') plead(table)
    else if (s.step === 'vote') for (const id of table.waiting(0)) vote(table, id, 'banish')
    else table.skip(0)
  }
  const s = table.state.s, trials = s.trials, pick = (id, value) => table.act(id, {name: 'best', value}, 0), everyone = ['p0', 'p1', 'p2', 'p3']
  assert.equal(trials.length, s.rounds.length, 'every trial of the night')
  const tv = text(table.tv().body)
  for (const t of trials) assert.ok(tv.includes(t.what.replaceAll("'", '&#39;')) || tv.includes(t.what), t.what)
  for (const id of everyone) assert.equal(table.phone(id, 0).controls?.[0].options.length ?? 0, trials.filter(t => !t.ids.includes(id)).length)
  assert.throws(() => pick(trials[0].ids[0], 't0'), Nope)
  assert.throws(() => pick('p0', 'nobody'), Nope)
  s.points = {}
  const voters = table.waiting(0), want = {}
  for (const id of voters) { const i = trials.findIndex(t => !t.ids.includes(id)); for (const x of trials[i].ids) want[x] = (want[x] || 0) + 50; pick(id, 't' + i) }
  assert.equal(table.state.s.step, 'past')
  assert.deepEqual(table.state.s.points, want)
  assert.match(text(table.tv().body), /The monster believes/)
  table.skip(0)
  assert.equal(table.state.phase, 'over')
})

test('pin: a card about somebody who has left goes to somebody else', () => {
  for (let seed = 1; seed < 20; seed++) {
    const table = sit(5, {seed}), about = []
    table.remove('p1', 0)
    while (table.state.phase === 'play') {
      const s = table.state.s
      if (s.step === 'place') { about.push(s.who); for (const id of table.waiting(0)) pin(table, id, 80, 40 + Number(id[1])) }
      else table.skip(0)
    }
    // The first card is dealt before anybody can be missed.
    assert.ok(!about.slice(1).includes('p1'))
    assert.ok(new Set(about.filter(id => id !== 'p1')).size >= 3)
  }
})
test('pin: a subject who does not answer costs one short beat', () => {
  const table = sit(4)
  for (const id of table.waiting(0)) if (id !== table.state.s.who) pin(table, id, 80, 40)
  table.skip(0)
  assert.equal(table.state.s.step, 'missed')
})

test('pin: what the truth screen says is so', () => {
  const run = (...guesses) => {
    const table = sit(3), s = table.state.s
    for (const id of table.waiting(0)) pin(table, id, ...AT[id === s.who ? 'ne' : guesses.pop()])
    table.skip(0)
    assert.equal(table.state.s.step, 'truth')
    return text(table.tv().body)
  }
  assert.match(run('n', 'n'), / got half: \+100 each\..*was found: \+100\./)
  assert.match(run('ne', 'sw'), / got it: \+200\..*was found: \+200\./)
  assert.match(run('sw', 'bog'), /Nobody saw that coming\./)
})

test('pin: closing lines are true to the night', () => {
  const g = {ids: ['a', 'b', 'c'], name: id => ({a: 'Marcus', b: 'Jo', c: 'Ana'})[id]}
  const lines = s => game.results({points: {}, read: {}, kin: [], weeds: [], ...s}, g).lines, k = (a, b, yes, n) => ({a, b, yes, n})
  assert.deepEqual(lines({kin: [k('a', 'b', 2, 4), k('a', 'c', 0, 3)]}), ['Marcus and Ana got nothing right about each other, and should not plan a trip together.'])
  assert.deepEqual(lines({kin: [k('a', 'b', 0, 1)]}), [], 'once is not a habit')
  assert.deepEqual(lines({read: {a: [2, 2], b: [1, 2]}}), ['Marcus knows you all best.'])
  assert.deepEqual(lines({read: {a: [2, 2], b: [2, 2]}}), [], 'a tie is nobody')
  assert.deepEqual(lines({read: {a: [.5, 2], b: [0, 2]}}), [], 'the best of a bad lot is not knowing')
  assert.deepEqual(lines({weeds: ['a']}), ['Marcus goes home in seaweed.'])
  assert.deepEqual(lines({weeds: ['a', 'b', 'c']}), ['Everybody goes home in seaweed.'])
})

test('pin: a face stays in its own slice, in full view, and nothing covers a name', () => {
  const long = ['Bartholomew', 'Marguerite', 'Christopher', 'Grandad', 'Priya', 'Tom', 'Bea', 'Wolfgang-Amy']
  for (const names of [NAMES, long]) for (const [x, y] of [[80, 50], [50, 5], [18, 18], [50, 95], [82, 18], [95, 50]]) for (const gap of [0, .3, 3]) {
    const list = names.map((name, i) => ({x: x + (x > 60 ? -i : i) * gap, y: y + i % 3 * gap, long: name.length + 5})), out = spread(list), at = JSON.stringify([names[0], x, y, gap])
    const tags = out.map(p => ({x: p.x + p.lx, y: p.y + p.ly, w: p.w}))
    out.forEach((p, i) => {
      assert.deepEqual(lean(p.x - 50, p.y - 50), lean(list[i].x - 50, list[i].y - 50), at)
      // Eight in one slice may touch, but every face shows.
      out.slice(i + 1).forEach(q => assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 7, `faces ${at} ${Math.hypot(p.x - q.x, p.y - q.y)}`))
    })
    tags.forEach((a, i) => {
      assert.ok(a.x - a.w / 2 > -4 && a.x + a.w / 2 < 104, `off the map ${at}`)
      tags.slice(i + 1).forEach(b => assert.ok(Math.abs(a.x - b.x) > (a.w + b.w) / 2 - 1 || Math.abs(a.y - b.y) > 5.4, `names ${at}`))
    })
  }
  // Two people far enough apart to read are drawn exactly where they are.
  assert.deepEqual(spread([{x: 20, y: 20, long: 3}, {x: 20, y: 31, long: 3}]).map(p => [p.x, p.y]), [[20, 20], [20, 31]])
})

test('pin: the cards', () => {
  assert.ok(roles.length >= 30 && disasters.length >= 70 && endings.length >= 20)
  for (const deck of [roles, disasters, endings]) for (const c of deck) {
    for (const k of ['n', 's', 'w', 'e']) {
      assert.ok(c[k].length <= 27, c[k])
      // "Jo runs and screams": every corner has to read on after a name, and
      // after "You" on that person's own phone.
      assert.match(c[k].split(' ')[0], /s,?$/, c[k])
      assert.doesNotMatch(you(c[k]).split(' ')[0], /[^s]s,?$/, c[k])
      assert.doesNotMatch(c[k], /\byour?\b| and /, c[k])
      if (k === 'w' || k === 'e') assert.ok(Math.max(...c[k].split(' ').map(w => w.length)) <= 12, c[k])
    }
    assert.equal(new Set([c.n, c.s, c.w, c.e]).size, 4)
    assert.doesNotMatch(c.what, /\b(they|them|their)\b/i, 'say who')
    assert.doesNotMatch(toYou(c.what), /\{x\}|^You \w+[^s]s\b/, c.what)
  }
  for (const c of roles) assert.match(c.what, /\{x\}/)
  for (const c of endings) assert.doesNotMatch(c.what, /\{x\}/)
  assert.equal(new Set([...roles, ...disasters, ...endings].map(d => d.what)).size, disasters.length + roles.length + endings.length)
})

test('pin: lines are not heard again until all of them have been', () => {
  assert.ok(openers.length >= 12 && leads.length >= 6)
  for (const l of [...leads, ...nearly, ...rested, ...regulars]) assert.match(l, /\{x\}/)
  for (const l of [...openers, ...leads, ...nearly, ...rested, ...regulars, ...solved]) assert.doesNotMatch(l, /!|\u2014/)
  const table = sit(3), heard = []
  for (let game = 0; game < 2; game++) {
    let step = -1
    whole(table, (id, s) => id === s.who ? {x: .8, y: .2} : {x: .2, y: .2 + Number(id[1]) / 5}, s => { if (s.step === 'trial' && step !== s.i) { step = s.i; heard.push(s.words.opener) } })
    table.start('pin', 0); table.skip(0)
  }
  assert.equal(heard.length, 12)
  assert.equal(new Set(heard).size, 12)
})
