import assert from 'node:assert/strict'
import {test} from 'node:test'
import {holds} from './harness.js'
import game, {land, sides, worth, scorePerson, scoreTogether, crowd, accuse, plan, spread, toYou, CLOSE} from '../../priv/static/party/games/pin.js'
import {roles, disasters, secrets, endings} from '../../priv/static/party/content/pin.js'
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
const pin = (table, id, x, y) => table.act(id, {name: 'at', value: {x: x / 100, y: y / 100}}, 0)

test('pin: the sea washes pins up, and the bog spits them out', () => {
  const never = () => assert.fail('no luck needed')
  assert.deepEqual(land({x: .8, y: .5}, never), {x: 80, y: 50, from: null})
  assert.deepEqual(land({x: 1, y: .5}, never), {x: 95, y: 50, from: null})
  assert.deepEqual(land({x: .5, y: .6}, never), {x: 50, y: 68, from: {x: 50, y: 60}})
  for (const junk of [null, {}, {x: NaN, y: 0}, {x: '1', y: 1}, true]) assert.throws(() => land(junk, Math.random), Nope)
  const table = sit(4), id = table.waiting(0).find(x => x !== table.state.s.who)
  pin(table, id, 50, 55)
  assert.ok(!table.waiting(0).includes(id), 'a pin is never refused')
  assert.deepEqual(table.state.s.pins[id], {x: 50, y: 68})
  assert.match(table.phone(id, 0).hint, /bog/)
  for (const x of table.waiting(0)) pin(table, x, 80, 40)
  assert.match(text(table.tv().body), new RegExp(`The bog spat out ${NAMES[id[1]]}\\.`))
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

test('pin: who is put on trial, and what for', () => {
  const pins = {a: {x: 80, y: 40}, b: {x: 82, y: 45}, c: {x: 15, y: 40}, d: {x: 60, y: 93}}, gain = {a: 100, b: 100}
  assert.deepEqual(accuse({pins, gain, who: 'a'}), {lone: 'c', charge: 'wrong'}, 'the furthest from the truth')
  assert.equal(accuse({pins, gain, who: 'a', tried: ['c']}).lone, 'd', 'somebody new first')
  assert.equal(accuse({pins, gain, who: 'a', quiet: ['d']}).lone, 'd', 'and somebody who has had no card before that')
  assert.equal(accuse({pins, gain, who: 'a', tried: ['c', 'd']}), null)
  // Everybody was right, but a trial is owed.
  const near = {a: {x: 80, y: 40}, b: {x: 82, y: 42}, c: {x: 80, y: 50}}, all = {a: 100, b: 100, c: 100}
  assert.equal(accuse({pins: near, gain: all, who: 'a'}), null)
  assert.deepEqual(accuse({pins: near, gain: all, who: 'a', must: true}), {lone: 'b', charge: 'knows'})
  assert.equal(accuse({pins: near, gain: all, who: 'a', must: true, tried: ['b']}).lone, 'c')
  // The rest agree, and the subject says something else altogether.
  const odd = {a: {x: 20, y: 20}, b: {x: 80, y: 80}, c: {x: 78, y: 84}}
  assert.deepEqual(accuse({pins: odd, gain: {}, who: 'a'}), {lone: 'a', charge: 'liar'})
  assert.equal(accuse({pins: odd, gain: {}, who: 'a', tried: ['a']}).charge, 'wrong')
  assert.equal(accuse({pins: {a: odd.a}, gain: {}, who: 'a', must: true}), null)
})

test('pin: a pin is described by the signs it stands near, in reading order', () => {
  assert.deepEqual(sides({x: 90, y: 30}), ['n', 'e'])
  assert.deepEqual(sides({x: 90, y: 55}), ['e'])
  assert.deepEqual(sides({x: 90, y: 57}), ['s', 'e'], 'one sign alone is rare')
})

test('pin: six or seven cards, one in secret, and the end comes last', () => {
  for (let n = 3; n <= 8; n++) {
    const ids = NAMES.slice(0, n), rounds = plan(ids, false, a => a), about = rounds.map(r => r.who).filter(Boolean)
    assert.equal(rounds.length, n > 5 ? 7 : 6)
    assert.ok(rounds[3].secret && rounds.at(-1).last && rounds.at(-2).x === 2)
    about.forEach((id, i) => assert.notEqual(id, about[i - 1], 'not the same face twice running'))
    assert.equal(new Set(about).size, Math.min(n, about.length), 'as many of them as there are cards')
    const passed = plan(ids, true, a => a)
    assert.ok(passed.length === 5 && !passed.some(r => r.secret), 'one phone going round needs a shorter game')
  }
})

test('pin: a game lasts four to eight minutes', () => {
  for (let n = 3; n <= 8; n++) {
    const table = sit(n)
    let now = 0
    while (table.state.phase === 'play') {
      const s = table.state.s, wait = table.waiting(now)
      if (!wait.length) { now = table.state.due; table.tick(now); continue }
      // People take about 20 seconds to place a pin, and longer to hear somebody out.
      now += s.step === 'place' ? 22000 : s.step === 'trial' ? 25000 : 15000
      for (const id of wait) table.act(id, s.step === 'who' ? {name: 'name', value: Object.keys(s.pins).find(x => x !== id)} : s.step === 'place' ? {name: 'at', value: Number(id[1]) ? {x: .8, y: .3 + Number(id[1]) / 30} : {x: .1, y: .5}} : id === s.lone ? {name: 'done', value: true} : {name: 'verdict', value: 'forgive'}, now)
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

// Goes to the first trial: p0 tells the truth, one lands near, p3 is miles away.
function toTrial(opts) {
  const table = sit(4, opts), pins = {p0: [80, 40], p1: [82, 42], p2: [82, 48], p3: [15, 60]}
  for (let i = 0; i < 2; i++) {
    table.state.s.who = table.state.s.rounds[i].who = 'p0'
    for (const [id, at] of Object.entries(pins)) pin(table, id, ...at)
    while (table.state.s.step !== 'trial' && table.state.s.i === i) table.skip(0)
  }
  assert.equal(table.state.s.step, 'trial', 'by the second card')
  assert.deepEqual([table.state.s.lone, table.state.s.charge], ['p3', 'wrong'])
  return table
}
const vote = (table, id, value) => table.act(id, {name: 'verdict', value}, 0)
test('pin: what a vote does is said before it is cast', () => {
  const table = toTrial()
  assert.match(text(table.tv().body), /Forgive<\/b> \+100<.*Banish<\/b> −100 and a seaweed hat/s)
  assert.match(JSON.stringify(table.phone('p1', 0)), /\+100 for Grandad.*−100 and a seaweed hat/)
  assert.throws(() => vote(table, 'p2', 'maybe'), Nope)
  assert.throws(() => vote(table, 'p2', 'tie'), Nope)
})
test('pin: forgiving is worth 100, and the accused has no vote', () => {
  const table = toTrial()
  vote(table, 'p3', 'forgive')
  assert.deepEqual(table.state.s.votes, {})
  vote(table, 'p0', 'forgive'); vote(table, 'p1', 'banish'); vote(table, 'p2', 'forgive')
  assert.deepEqual(table.waiting(0), ['p3'], 'nobody is cut off mid-sentence')
  table.act('p3', {name: 'done', value: true}, 0)
  assert.equal(table.state.s.step, 'verdict')
  assert.equal(table.state.s.points.p3, 100)
  assert.match(text(table.tv().body), /Forgiven/)
})
test('pin: the banished lose up to 100 points and wear seaweed ever after', () => {
  for (const had of [0, 50, 300]) {
    const table = toTrial()
    table.state.s.points.p3 = had
    for (const id of ['p0', 'p1', 'p2']) vote(table, id, 'banish')
    table.act('p3', {name: 'quiet', value: true}, 0)
    assert.equal(table.state.s.points.p3, Math.max(0, had - 100))
    assert.match(text(table.tv().body), had ? new RegExp(`ate ${Math.min(100, had)} points`) : /no points to eat/)
    table.skip(0)
    for (const id of table.waiting(0)) pin(table, id, 80, 40)
    table.skip(0)
    assert.match(text(table.tv().body), /class="weed"/)
  }
})
test('pin: the goose settles a tie, either way', () => {
  const ends = new Set()
  for (let seed = 1; seed < 20; seed++) {
    const table = toTrial({seed})
    vote(table, 'p0', 'forgive'); vote(table, 'p1', 'banish')
    table.skip(0)
    assert.equal(table.state.s.step, 'goose')
    assert.match(text(table.tv().body), /1 to 1\. A tie\..*The goose decides/s)
    table.skip(0)
    assert.equal(table.state.s.step, 'verdict')
    ends.add(table.state.s.mercy)
  }
  assert.equal(ends.size, 2)
})
test('pin: with one phone, one person counts the hands', () => {
  const table = toTrial({passing: true})
  assert.equal(table.waiting(0).length, 1)
  assert.notEqual(table.waiting(0)[0], 'p3')
  vote(table, table.waiting(0)[0], 'tie')
  assert.equal(table.state.s.step, 'goose')
})
test('pin: nobody reads about themselves in the third person', () => {
  const table = toTrial(), to = id => JSON.stringify(table.phone(id, 0))
  assert.match(to('p0'), /Grandad says this is you/)
  assert.ok(!to('p0').includes('Ana'))
  assert.ok(!to('p3').includes('Grandad'))
  assert.equal(toYou('{x} is a spy'), 'You are a spy')
  assert.equal(toYou('{x} goes on a cruise'), 'You go on a cruise')
  assert.equal(toYou('{x} on moving day'), 'You on moving day')
  assert.equal(toYou("{x}'s funeral, planned by {x}"), 'Your funeral, planned by you')
  assert.equal(toYou("A pigeon lands on {x}'s head"), "A pigeon lands on your head")
  for (const c of [...disasters, ...roles]) assert.doesNotMatch(toYou(c.what), /\{x\}|^You \w+s\b/, c.what)
})

test('pin: one of you is held up for the rest to name', () => {
  const table = sit(4)
  while (!(table.state.s.secret && table.state.s.step === 'place')) table.skip(0)
  Object.assign(table.state.s, {points: {}})
  pin(table, 'p0', 80, 40); pin(table, 'p1', 82, 42); pin(table, 'p2', 82, 48); pin(table, 'p3', 15, 30)
  assert.equal(table.state.s.step, 'who')
  assert.equal(table.state.s.lone, 'p3')
  const body = text(table.tv().body)
  for (const n of ['Ana', 'Marcus', 'Jo', 'Grandad']) assert.ok(!body.includes(n), 'the TV gives nobody away')
  assert.ok(!JSON.stringify(['p0', 'p1', 'p2'].map(id => table.phone(id, 0).say)).includes('Grandad'))
  const name = (id, value) => table.act(id, {name: 'name', value}, 0)
  assert.throws(() => name('p0', 'p0'), Nope)
  name('p0', 'p3'); name('p1', 'p0'); name('p2', 'p1'); name('p3', 'p2')
  assert.equal(table.state.s.step, 'caught')
  assert.deepEqual(table.state.s.points, {p0: 100, p3: 100})
  assert.match(text(table.tv().body), /Ana knew: \+100\. Grandad got away with it: \+100\..*Grandad blamed Jo\./s)
})
test('pin: on the last card the lonely are eaten, whoever they are', () => {
  const table = sit(4)
  while (!(table.state.s.last && table.state.s.step === 'place')) table.skip(0)
  for (const id of ['p0', 'p1']) {
    assert.equal(table.phone(id, 0).title, 'Do not end up alone')
    assert.match(table.phone(id, 0).say, /What do you do\?$/)
  }
  assert.match(text(table.tv().body), /What do you do\?.*Do not end up alone/s)
  table.state.s.points = {}
  pin(table, 'p0', 80, 40); pin(table, 'p1', 82, 42); pin(table, 'p2', 50, 93); pin(table, 'p3', 15, 40)
  table.skip(0)
  assert.equal(table.state.s.step, 'fate')
  assert.deepEqual(table.state.s.points, {p0: 300, p1: 300})
  assert.match(text(table.tv().body), /Goodbye, Jo and Grandad/)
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
    assert.ok(new Set(about.filter(id => id && id !== 'p1')).size >= 3)
  }
})
test('pin: a subject who does not answer costs one short beat', () => {
  const table = sit(4)
    for (const id of table.waiting(0)) if (id !== table.state.s.who) pin(table, id, 80, 40)
  table.skip(0)
  assert.equal(table.state.s.step, 'missed')
})

test('pin: two or three trials, the first by the second card', () => {
  for (let n = 3; n <= 8; n++) for (const passing of [false, true]) for (const tight of [true, false]) for (let seed = 1; seed < 6; seed++) {
    const table = sit(n, {seed, passing}), tried = [], at = []
    while (table.state.phase === 'play') {
      const s = table.state.s
      if (s.step === 'trial') { tried.push(s.lone); at.push(s.i) }
      if (s.step === 'place') { let i = 0; for (const id of table.waiting(0)) { const a = tight ? 0 : i++ * 2.4 + seed; pin(table, id, 50 + 34 * Math.cos(a), 50 + 34 * Math.sin(a)) } }
      else table.skip(0)
    }
    assert.ok(tried.length >= 2 && tried.length <= (passing ? 2 : 3), `${n} players: ${tried.length} trials`)
    assert.equal(at[0], 1)
    assert.ok(new Set(tried).size >= Math.min(2, tried.length), 'not the same person every time')
    tried.forEach((id, i) => assert.notEqual(id, tried[i - 1]))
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
  const lines = s => game.results({points: {}, read: {}, kin: [], quotes: [], ...s}, g).lines, k = (a, b, yes, n) => ({a, b, yes, n})
  assert.deepEqual(lines({kin: [k('a', 'b', 2, 4), k('a', 'c', 0, 4), k('b', 'c', 1, 4)]}), ['Marcus and Ana were never once in the same place, and should not plan a trip together.', 'Marcus and Jo stood side by side 2 times.'])
  assert.deepEqual(lines({kin: [k('a', 'b', 1, 4), k('a', 'c', 1, 4)]}), [], 'once is not a habit')
  assert.deepEqual(lines({kin: [k('a', 'b', 0, 2)]}), [], 'nor is twice')
  assert.deepEqual(lines({read: {a: [200, 2], b: [100, 2]}}), ['Marcus knows you all best.'])
  assert.deepEqual(lines({read: {a: [200, 2], b: [200, 2]}}), [], 'a tie is nobody')
  assert.deepEqual(lines({read: {a: [50, 2], b: [0, 2]}}), [], 'the best of a bad lot is not knowing')
  assert.deepEqual(lines({quotes: ['Ana said Jo runs and screams']}), ['For the record, Ana said Jo runs and screams.'])
  // What is counted is what the table saw: pins standing within reach.
  const table = sit(3)
  for (const [id, x] of [['p0', 20], ['p1', 30], ['p2', 80]]) pin(table, id, x, 30)
  assert.deepEqual(table.state.s.kin.map(k => k.yes).sort(), [0, 0, 1])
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
  assert.ok(roles.length >= 30 && disasters.length >= 70 && endings.length >= 20 && secrets.length >= 20)
  for (const deck of [roles, disasters, secrets, endings]) for (const c of deck) {
    for (const k of ['n', 's', 'w', 'e']) {
      assert.ok(c[k].length <= 27, c[k])
      // "Jo runs and screams": every corner has to read on after a name.
      assert.match(c[k].split(' ')[0], /(s,?|can|had)$/, c[k])
    }
    assert.equal(new Set([c.n, c.s, c.w, c.e]).size, 4)
    assert.doesNotMatch(c.what, /\b(they|them|their)\b/i, 'say who')
  }
  for (const c of roles) assert.match(c.what, /\{x\}/)
  for (const c of [...endings, ...secrets]) assert.doesNotMatch(c.what, /\{x\}/)
  assert.equal(new Set([...roles, ...disasters].map(d => d.what)).size, disasters.length + roles.length)
})
