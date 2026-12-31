import assert from 'node:assert/strict'
import {test} from 'node:test'
import {holds} from './harness.js'
import game, {land, sides, worth, scorePerson, scoreTogether, crowd, outcast, plan, spread, CLOSE} from '../../priv/static/party/games/pin.js'
import {roles, disasters, endings} from '../../priv/static/party/content/pin.js'
import {makeTable, newTable} from '../../priv/static/party/table.js'
import {text, Nope} from '../../priv/static/party/kit.js'

holds(game)

const NAMES = ['Ana', 'Marcus', 'Jo', 'Grandad', 'Priya', 'Tom', 'Bea', 'Lou']
function sit(n, {seed = 5, passing = false} = {}) {
  const table = makeTable([game], newTable({seed, passing}))
  for (let i = 0; i < n; i++) table.join({id: 'p' + i, name: NAMES[i]}, 0)
  table.start('pin', 0)
  return table
}
const pin = (table, id, x, y) => table.act(id, {name: 'at', value: {x: x / 100, y: y / 100}}, 0)

test('pin: the sea washes pins up and the bog is refused', () => {
  const never = () => assert.fail('no luck needed')
  assert.deepEqual(land({x: .8, y: .5}, never), {x: 80, y: 50, bog: false})
  assert.deepEqual(land({x: 1, y: .5}, never), {x: 95, y: 50, bog: false})
  assert.deepEqual(land({x: .5, y: .6}, never), {x: 50, y: 68, bog: true})
  for (const junk of [null, {}, {x: NaN, y: 0}, {x: '1', y: 1}, true]) assert.throws(() => land(junk, Math.random), Nope)
  const table = sit(4), id = table.waiting(0)[0]
  assert.throws(() => pin(table, id, 50, 55), /bog/)
  assert.ok(table.waiting(0).includes(id), 'they get to pick a side')
  for (const x of table.waiting(0)) if (x !== id) pin(table, x, 80, 40)
  table.skip(0)
  assert.deepEqual(table.state.s.pins[id], {x: 50, y: 68}, 'time up: out of the bog on the side it leaned to')
})

test('pin: close pays 100, the same answers further off pay 50, anything else nothing', () => {
  const truth = {x: 70, y: 30}
  assert.equal(CLOSE, 22)
  assert.equal(worth({x: 70, y: 52}, truth), 100, 'close counts whatever the answers')
  assert.equal(worth({x: 92, y: 45}, truth), 50, 'both answers right')
  assert.equal(worth({x: 45, y: 6}, truth), 0, 'one answer right')
  // Hardly left or right of the middle: only the top answer was given.
  assert.equal(worth({x: 15, y: 30}, {x: 53, y: 20}), 50)
  assert.deepEqual(scorePerson({jo: truth, a: {x: 72, y: 30}, b: {x: 93, y: 45}, c: {x: 20, y: 80}}, 'jo'), {a: 100, b: 50, jo: 100})
  assert.deepEqual(scorePerson({jo: truth, b: {x: 93, y: 45}}, 'jo'), {b: 50, jo: 50})
  assert.deepEqual(scorePerson({jo: truth, c: {x: 20, y: 80}}, 'jo'), {})
  assert.deepEqual(scorePerson({jo: truth}, 'jo'), {})
})

test('pin: landing together pays each pin for its best company', () => {
  assert.deepEqual(scoreTogether({a: {x: 20, y: 20}, b: {x: 42, y: 20}, c: {x: 80, y: 90}}), {a: 100, b: 100})
  assert.deepEqual(scoreTogether({a: {x: 10, y: 40}, b: {x: 40, y: 10}, c: {x: 80, y: 90}}), {a: 50, b: 50})
  assert.deepEqual(scoreTogether({a: {x: 20, y: 20}, b: {x: 80, y: 20}, c: {x: 20, y: 80}, d: {x: 80, y: 80}}), {})
  assert.deepEqual(crowd({a: {x: 20, y: 20}, b: {x: 30, y: 40}, c: {x: 40, y: 20}, d: {x: 80, y: 80}}), ['a', 'b', 'c'])
  assert.equal(crowd({a: {x: 20, y: 20}, b: {x: 80, y: 80}}), null)
})

test('pin: who is put on trial, and that there is always somebody', () => {
  const pins = {a: {x: 80, y: 40}, b: {x: 82, y: 45}, c: {x: 15, y: 40}, d: {x: 60, y: 93}}, gain = {a: 100, b: 100}
  assert.equal(outcast({pins, gain}), 'c', 'the furthest from anybody')
  assert.equal(outcast({pins, gain, tried: ['c']}), 'd', 'nobody twice')
  assert.equal(outcast({pins, gain, tried: ['c', 'd']}), null)
  assert.equal(outcast({pins, gain, who: 'a'}), 'c', 'the furthest from the truth')
  assert.equal(outcast({pins, gain, first: true}), null)
  const near = {a: {x: 80, y: 40}, b: {x: 82, y: 45}, c: {x: 80, y: 50}}, all = {a: 100, b: 100, c: 100}
  assert.equal(outcast({pins: near, gain: all, who: 'a'}), null)
  assert.equal(outcast({pins: near, gain: all, who: 'a', final: true}), 'c', 'the last chance takes whoever is furthest')
  assert.equal(outcast({pins: near, gain: all, who: 'a', final: true, tried: ['b']}), null)
})

test('pin: a pin is described by the signs it stands near, in reading order', () => {
  assert.deepEqual(sides({x: 90, y: 30}), ['n', 'e'])
  assert.deepEqual(sides({x: 90, y: 55}), ['e'])
})

test('pin: people first, everyone is the subject equally often, the end comes last', () => {
  const size = {3: 8, 4: 7, 5: 8, 6: 8, 7: 9, 8: 10}
  for (let n = 3; n <= 8; n++) {
    const ids = NAMES.slice(0, n), rounds = plan(ids, false, a => a), open = rounds.filter(r => r.open)
    assert.equal(rounds.length, size[n])
    assert.ok(rounds[0].who && rounds[1].who && rounds.at(-1).last && open.length >= 1 && open.length <= 2)
    rounds.forEach((r, i) => assert.ok(!r.open || (r.who && r.who !== rounds[i - 1].who && r.who !== rounds[i + 1].who), 'not the same face twice running'))
    for (const id of ids) assert.equal(rounds.filter(r => r.who === id && !r.open).length, n === 3 ? 2 : 1)
    assert.ok(plan(ids, true, a => a).length <= 6, 'one phone going round needs a shorter game')
  }
})

test('pin: a game lasts four to eight minutes', () => {
  for (let n = 3; n <= 8; n++) {
    const table = sit(n)
    let now = 0
    while (table.state.phase === 'play') {
      const s = table.state.s, wait = table.waiting(now)
      if (!wait.length) { now = table.state.due; table.tick(now); continue }
      // People take about 20 seconds to place a pin and 15 to hear somebody out.
      now += s.step === 'place' ? 20000 : 15000
      for (const id of wait) table.act(id, s.step === 'place' ? {name: 'at', value: Number(id[1]) ? {x: .8, y: .3 + Number(id[1]) / 30} : {x: .1, y: .5}} : id === s.lone ? {name: 'done', value: true} : {name: 'verdict', value: 'forgive'}, now)
    }
    assert.ok(now > 4 * 60000 && now < 8 * 60000, `${n} players took ${Math.round(now / 1000)} seconds`)
  }
})

test('pin: pins stay secret until they drop', () => {
  for (const passing of [false, true]) {
    const table = sit(4, {passing}), others = () => JSON.stringify(['p1', 'p2', 'p3'].map(id => table.phone(id, 0))), before = text(table.tv().body), was = others()
    pin(table, 'p0', 80, 20)
    assert.equal(text(table.tv().body), before)
    assert.equal(others(), was)
  }
})

// Goes to the first card without a right answer: three agree, p3 is miles away.
function toTrial(opts) {
  const table = sit(4, opts)
  while (!table.state.s.open || table.state.s.step !== 'place') table.skip(0)
  Object.assign(table.state.s, {points: {}, tried: []})
  pin(table, 'p0', 80, 40); pin(table, 'p1', 82, 42); pin(table, 'p2', 82, 48); pin(table, 'p3', 15, 60)
  table.skip(0); table.skip(0)
  assert.equal(table.state.s.step, 'trial')
  assert.equal(table.state.s.lone, 'p3')
  return table
}
const vote = (table, id, value) => table.act(id, {name: 'verdict', value}, 0)
test('pin: a tie forgives, says so, and it is worth 100', () => {
  const table = toTrial()
  assert.deepEqual(table.state.s.points, {p0: 100, p1: 100, p2: 100})
  assert.equal(table.phone('p0', 0).hint, 'Hear Grandad out. A tie forgives.')
  // What a vote does is said before it is cast, to everybody.
  assert.match(text(table.tv().body), /Forgive<\/b> \+100 for Grandad.*Banish<\/b> Joins the monster, and is safe on the last card/s)
  assert.match(JSON.stringify(table.phone('p1', 0)), /cannot eat Grandad on the last card/)
  assert.match(JSON.stringify(table.phone('p3', 0)), /cannot eat you on the last card/)
  vote(table, 'p0', 'forgive'); vote(table, 'p1', 'banish')
  assert.throws(() => vote(table, 'p2', 'maybe'), Nope)
  vote(table, 'p3', 'forgive') // nobody votes for themselves
  table.skip(0)
  assert.equal(table.state.s.step, 'verdict')
  assert.equal(table.state.s.points.p3, 100)
  assert.match(text(table.tv().body), /1 to 1. A tie forgives/)
})
test('pin: the banished may say nothing, and the monster spares them at the end', () => {
  const table = toTrial()
  for (const id of ['p0', 'p1']) vote(table, id, 'banish')
  vote(table, 'p2', 'forgive')
  assert.deepEqual(table.waiting(0), ['p3'], 'nobody is cut off mid-sentence')
  table.act('p3', {name: 'quiet', value: true}, 0)
  assert.equal(table.state.s.step, 'verdict')
  assert.equal(table.state.s.points.p3, undefined)
  while (!table.state.s.last) table.skip(0)
  table.state.s.points = {}
  // p0 and p1 stick together, p2 and p3 are each alone, and p3 knows the monster.
  pin(table, 'p0', 80, 40); pin(table, 'p1', 82, 42); pin(table, 'p2', 50, 93); pin(table, 'p3', 15, 40)
  table.skip(0)
  assert.equal(table.state.s.step, 'fate')
  assert.deepEqual(table.state.s.points, {p0: 200, p1: 200, p3: 200})
  assert.match(text(table.tv().body), /Goodbye, Jo/)
})
test('pin: with one phone, one person counts the hands', () => {
  const table = toTrial({passing: true})
  assert.equal(table.waiting(0).length, 1)
  assert.notEqual(table.waiting(0)[0], 'p3')
})

test('pin: a round about somebody who has left is put off, then dropped', () => {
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
    assert.equal(new Set(about.filter(id => id && id !== 'p1')).size, 4)
  }
})
test('pin: a subject who does not answer costs one short beat', () => {
  const table = sit(4)
    for (const id of table.waiting(0)) if (id !== table.state.s.who) pin(table, id, 80, 40)
  table.skip(0)
  assert.equal(table.state.s.step, 'missed')
})

test('pin: every game has a trial, however well they know each other', () => {
  for (let n = 3; n <= 8; n++) for (const passing of [false, true]) for (const tight of [true, false]) for (let seed = 1; seed < 6; seed++) {
    const table = sit(n, {seed, passing}), tried = []
    while (table.state.phase === 'play') {
      const s = table.state.s
      if (s.step === 'trial') tried.push(s.lone)
      if (s.step === 'place') { let i = 0; for (const id of table.waiting(0)) { const a = tight ? 0 : i++ * 2.4 + seed; pin(table, id, 50 + 34 * Math.cos(a), 50 + 34 * Math.sin(a)) } }
      else table.skip(0)
    }
    assert.ok(tried.length >= 1 && tried.length <= (n === 3 ? 1 : 2), `${n} players: ${tried.length} trials`)
    assert.equal(new Set(tried).size, tried.length)
  }
})

test('pin: nobody is told nobody saw it when somebody did', () => {
  const run = guess => {
    const table = sit(3), s = table.state.s
    for (const id of table.waiting(0)) id === s.who ? pin(table, id, 70, 30) : pin(table, id, ...guess)
    table.skip(0)
    assert.equal(table.state.s.step, 'truth')
    return text(table.tv().body)
  }
  assert.match(run([93, 45]), /had it right, further off: \+50 each\..*was found: \+50\./)
  assert.match(run([72, 34]), /landed close: \+100 each\..*was found: \+100\./)
  assert.match(run([20, 80]), /Nobody saw that coming\. No points\./)
})

test('pin: closing lines are true to the night', () => {
  const g = {ids: ['a', 'b', 'c'], name: id => ({a: 'Marcus', b: 'Jo', c: 'Ana'})[id]}
  const lines = s => game.results({points: {}, read: {}, kin: {}, ...s}, g).lines
  assert.deepEqual(lines({kin: {'a|b': [2, 4], 'a|c': [0, 4], 'b|c': [1, 4]}}), ['Marcus and Jo landed together 2 times. Same island. Marcus and Ana never once did, and should not plan a trip together.'])
  assert.deepEqual(lines({kin: {'a|b': [1, 4], 'a|c': [1, 4]}}), [], 'they each found the other once: nothing to say')
  assert.deepEqual(lines({kin: {'a|b': [0, 1]}}), [], 'once is not a habit')
  assert.deepEqual(lines({read: {a: [200, 2], b: [100, 2]}}), ['Marcus knows you all best.'])
  assert.deepEqual(lines({read: {a: [200, 2], b: [200, 2]}}), [], 'a tie is nobody')
  assert.deepEqual(lines({read: {a: [50, 2], b: [0, 2]}}), [], 'the best of a bad lot is not knowing')
})

test('pin: a face stays where it is scored, and nothing covers a name', () => {
  const long = ['Bartholomew', 'Marguerite', 'Christopher', 'Grandad', 'Priya', 'Tom', 'Bea', 'Wolfgang-Amy']
  for (const names of [NAMES, long]) for (const [x, y] of [[80, 50], [50, 5], [18, 18], [50, 95], [82, 18], [95, 50]]) for (const gap of [0, .3, 3]) {
    const list = names.map((name, i) => ({x: x + (x > 60 ? -i : i) * gap, y: y + i % 3 * gap, long: name.length + 5})), out = spread(list), at = JSON.stringify([names[0], x, y, gap])
    const tags = out.map(p => ({x: p.x + p.lx, y: p.y + p.ly, w: p.w}))
    out.forEach((p, i) => assert.ok(Math.hypot(p.x - list[i].x, p.y - list[i].y) <= 3.1, at))
    tags.forEach((a, i) => {
      assert.ok(a.x - a.w / 2 > -4 && a.x + a.w / 2 < 104, `off the map ${at}`)
      tags.slice(i + 1).forEach(b => assert.ok(Math.abs(a.x - b.x) > (a.w + b.w) / 2 - 1 || Math.abs(a.y - b.y) > 5.4, `names ${at}`))
    })
  }
  // Two people far enough apart to read are drawn exactly where they are.
  assert.deepEqual(spread([{x: 20, y: 20, long: 3}, {x: 26, y: 20, long: 3}]).map(p => [p.x, p.y]), [[20, 20], [26, 20]])
})

test('pin: the cards', () => {
  assert.ok(roles.length >= 30 && disasters.length >= 70 && endings.length >= 20)
  for (const deck of [roles, disasters, endings]) for (const c of deck) {
    for (const k of ['n', 's', 'w', 'e']) {
      assert.ok(c[k].length <= 27, c[k])
      // "Jo runs and screams": every corner has to read on after a name.
      assert.match(c[k].split(' ')[0], /(s,?|can|had)$/, c[k])
    }
    assert.equal(new Set([c.n, c.s, c.w, c.e]).size, 4)
    assert.doesNotMatch(c.what, /\b(they|them|their)\b/i, 'say who')
  }
  for (const c of roles) assert.match(c.what, /\{x\}/)
  for (const c of endings) assert.doesNotMatch(c.what, /\{x\}/)
  assert.equal(new Set([...roles, ...disasters].map(d => d.what)).size, disasters.length + roles.length)
})
