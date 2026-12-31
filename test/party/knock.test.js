import assert from 'node:assert/strict'
import {test} from 'node:test'
import {holds} from './harness.js'
import game from '../../priv/static/party/games/knock.js'
import {symbols} from '../../priv/static/party/content/knock.js'
import {makeTable, newTable} from '../../priv/static/party/table.js'
import {text} from '../../priv/static/party/kit.js'

holds(game)

// A table of n people, moved on to the first haunting.
function sit(n, {passing = false, seed = 5} = {}) {
  const t = newTable({seed, passing}), table = makeTable([game], t)
  for (let i = 0; i < n; i++) table.join({id: 'p' + i, name: 'Name' + i}, 0)
  table.start('knock', 0)
  const to = step => { for (let i = 0; i < 9 && t.s.step !== step; i++) table.skip(0) }
  const ghosts = () => t.s.jobs[t.s.i].ghosts
  const living = () => t.playing.filter(id => !ghosts().includes(id))
  const act = (id, name, value = true) => table.act(id, {name, value}, 0)
  const marks = () => table.phone(ghosts()[0], 0).controls[0].marks
  if (!passing) to('haunt')
  return {t, table, to, act, ghosts, living, marks, s: () => t.s}
}
// The first ghost names somebody, and the other says nothing against it.
const solve = (x, who) => { x.act(x.ghosts()[0], 'who', who); if (x.ghosts()[1]) x.act(x.ghosts()[1], 'yes') }

test('everybody haunts equally often, and from five players up never twice running', () => {
  for (let n = 3; n <= 8; n++) {
    const {jobs} = sit(n).t.s, turns = {}
    jobs.forEach(({ghosts}, i) => {
      assert.ok(new Set(ghosts).size === ghosts.length && ghosts.length <= (n === 3 ? 1 : 2) && ghosts.length >= 1)
      for (const id of ghosts) { turns[id] = (turns[id] || 0) + 1; assert.ok(!jobs[i + (n === 4 ? 1 : 0) + 1]?.ghosts.includes(id) || !jobs[i + 1].ghosts.includes(id)) }
    })
    assert.equal(Object.keys(turns).length, n)
    assert.ok(jobs.length <= 8)
    assert.equal(jobs.filter(j => j.twin).length, n === 3 ? 0 : 1, 'one word with a twist')
    assert.equal(new Set(Object.values(turns)).size, 1)
    assert.deepEqual([...new Set(jobs.map(j => j.level))], [0, 1, 2])
  }
})

test('apart, the spoon hangs half way between the two pulls and means nothing', () => {
  const x = sit(4), [a, b] = x.ghosts(), rest = (id, px, py) => x.act(id, 'spoon', {x: px, y: py, rest: true})
  rest(a, .1, .3)
  assert.deepEqual([x.s().trail, x.s().on], [[], null], 'one ghost cannot land it')
  rest(b, .5, .3) // the middle lies on another picture
  assert.deepEqual(x.s().at, [.3, .3])
  assert.deepEqual([x.s().trail, x.s().on, x.table.tv().ping], [[], null, null])
  assert.ok(!/class="m lit/.test(text(x.table.tv().body)))
  assert.throws(() => rest(x.living()[0], 0, 0), /alive/)
})

test('it lands, once, when both rest on one picture', () => {
  const x = sit(4), [a, b] = x.ghosts(), go = (id, px, py, more) => x.act(id, 'spoon', {x: px, y: py, ...more}), rest = {rest: true}
  go(a, .1, .3, rest); go(b, .12, .31)
  assert.equal(x.s().on, null, 'passing over is not resting')
  go(b, .12, .31, rest)
  assert.deepEqual([x.s().on, x.s().trail, x.s().at], [9, [9], [.1, .3]])
  assert.equal(x.table.phone(a, 0).live.beat, 1)
  const ping = x.table.tv().ping
  go(a, .11, .3); go(a, .1, .3, rest)
  assert.deepEqual([x.s().trail, x.table.tv().ping], [[9], ping], 'fidgeting on it is not a second landing')
  go(a, .5, .3)
  assert.equal(x.s().on, null, 'either of them can lift it')
  go(b, .5, .3, rest); go(a, .5, .3, rest)
  assert.deepEqual(x.s().trail, [9, 11])
  assert.notDeepEqual(x.table.tv().ping, ping)
})

test('a ghost whose partner never turns up can land it alone', () => {
  const x = sit(4), [a] = x.ghosts()
  for (const px of [.1, .3, .5]) x.act(a, 'spoon', {x: px, y: .3, rest: true})
  assert.deepEqual(x.s().trail, [11])
})

test('a partner who leaves in the middle of a word leaves the other able to land it', () => {
  for (const leave of [(x, id) => x.table.presence(id, false, 0), (x, id) => x.table.remove(id, 0)]) {
    const x = sit(4), [a, b] = x.ghosts(), rest = (id, px, py) => x.act(id, 'spoon', {x: px, y: py, rest: true})
    rest(b, .9, .3); rest(a, .1, .3)
    leave(x, b)
    for (const px of [.3, .5, .7, .1, .3]) rest(a, px, .3)
    assert.equal(x.s().on, 10)
    if (x.t.players.some(p => p.id === b)) { x.table.presence(b, true, 0); rest(b, .9, .3); assert.equal(x.s().on, null, 'and back again') }
  }
})

test('dragging redraws no phone, tells only the ghosts, and phones and TV agree where things lie', () => {
  const x = sit(4), [a, b] = x.ghosts(), [c] = x.living()
  const still = () => { const {live, ...view} = x.table.phone(a, 0); return JSON.stringify([view, x.table.phone(c, 0)]) }
  const before = still(), told = new Set()
  for (let i = 0; i < 40; i++) { x.act(i % 2 ? a : b, 'spoon', {x: i / 40, y: .3}); told.add(JSON.stringify(x.table.phone(a, 0).live)) }
  assert.equal(still(), before)
  assert.ok(told.size > 5 && told.size < 30, `${told.size} updates`)
  assert.equal(x.table.phone(c, 0).live, undefined)
  const tv = text(x.table.tv().body)
  const places = [...tv.matchAll(/class="m [^"]*" style="left:([\d.]+)%;top:([\d.]+)%"/g)].map(m => [Number(m[1]) / 100, Number(m[2]) / 100])
  assert.equal(places.length, 24)
  x.marks().forEach((m, i) => assert.ok(Math.hypot(m.x - places[i][0], m.y - places[i][1]) < 1e-9))
})

test('a ghost alone: a sweep writes nothing down, resting on a picture does', () => {
  const x = sit(3), [a] = x.ghosts(), drag = (px, py, rest) => x.act(a, 'spoon', {x: px, y: py, rest})
  for (const px of [.5, .4, .3, .2, .1]) drag(px, .3)
  assert.deepEqual(x.s().trail, [])
  drag(.1, .3, true); drag(.1, .306, true)
  assert.deepEqual(x.s().trail, [9])
  drag(.9, .9, true)
  assert.deepEqual(x.s().trail, [9, 3])
})

test('one press names the one who said it, and the other ghost only has to do nothing', () => {
  const x = sit(4), [a, b] = x.ghosts(), [c, d] = x.living()
  assert.throws(() => x.act(a, 'who', b), /shouting/)
  x.act(a, 'who', c)
  assert.equal(x.s().step, 'heard')
  x.table.tick(1e9)
  assert.deepEqual([x.s().step, x.s().points], ['freed', {[a]: 50, [b]: 50, [c]: 100, [d]: 0}])
  assert.ok(x.s().gains.every(({id, n, why}) => id && n && why))
})

test('the other ghost can name somebody else, and a slow one splits nothing', () => {
  const start = () => { const x = sit(5); x.act(x.ghosts()[0], 'who', x.living()[0]); x.act(x.ghosts()[1], 'other'); return x }
  const x = start(), points = (x, ids) => ids.map(id => x.s().points[id])
  x.act(x.ghosts()[1], 'who', x.living()[1])
  assert.deepEqual(points(x, x.living()), [0, 100, 0])
  const y = start(); y.table.tick(1e9)
  assert.deepEqual(points(y, y.living()), [100, 0, 0])
  const z = start(); z.act(z.ghosts()[1], 'who', 'all')
  assert.deepEqual(points(z, z.living()), [50, 50, 50])
})

test('nobody said it: either ghost can carry on with the word', () => {
  for (const who of [0, 1]) {
    const x = sit(4)
    x.act(x.ghosts()[0], 'who', x.living()[0]); x.act(x.ghosts()[who], 'no')
    assert.deepEqual([x.s().step, x.s().claim, x.s().i, x.s().freed], ['haunt', null, 0, 0])
  }
})

test('giving up takes both, unless the other has gone', () => {
  const x = sit(4), [a, b] = x.ghosts()
  x.act(a, 'pass'); x.act(b, 'no')
  assert.equal(x.s().step, 'haunt')
  x.act(b, 'pass'); x.act(a, 'pass')
  assert.equal(x.s().step, 'lost')
  const z = sit(4)
  z.table.remove(z.ghosts()[1], 0); z.act(z.ghosts()[0], 'pass')
  assert.equal(z.s().step, 'lost')
})

test('two words, one spoon: each ghost sees its own, and the one found pays double', () => {
  const x = sit(4)
  while (!x.s().jobs[x.s().i].twin) { x.table.skip(0); x.to('haunt') }
  const [a, b] = x.ghosts(), [c] = x.living(), {word, help, twin} = x.s().jobs[x.s().i]
  assert.equal(x.table.phone(a, 0).say, word.toUpperCase())
  assert.equal(x.table.phone(b, 0).say, twin.word.toUpperCase())
  assert.ok(help.every(id => x.s().board.includes(id)))
  assert.ok(!text(x.table.tv().body).includes(word) && !text(x.table.tv().body).includes(twin.word))
  x.act(b, 'who', c); x.act(a, 'yes')
  assert.deepEqual([a, b, c].map(id => x.s().points[id]), [50, 100, 100])
  assert.ok(text(x.table.tv().body).includes(twin.word))
})

test('a hidden picture is owned up to, and paid for', () => {
  for (let seed = 1, seen = 0; !seen; seed++) {
    const x = sit(4, {seed}), {bar} = x.s().jobs[0]
    if (!bar.length) continue
    seen = 1
    assert.ok(bar.every(id => !x.s().board.includes(id)))
    assert.match(text(x.table.tv().body), /hidden/)
    solve(x, x.living()[0])
    assert.equal(x.s().points[x.living()[0]], 150)
  }
})

test('the ending says who won, and never that all is quiet while somebody is left', () => {
  const x = sit(4), [c] = x.living()
  solve(x, c)
  x.s().i = x.s().jobs.length - 1
  x.to('dawn')
  assert.match(text(x.table.tv().body), /still in there/)
  x.table.skip(0)
  assert.deepEqual([x.t.phase, x.t.last.winners, x.t.last.title], ['over', [c], undefined])
})

test('the candle: least for a word found, more for giving up, most for running out', () => {
  const found = sit(4); solve(found, 'all'); assert.equal(found.s().wax, 93)
  const pass = sit(4), [a, b] = pass.ghosts(); pass.act(a, 'pass'); pass.act(b, 'yes'); assert.equal(pass.s().wax, 83)
  const late = sit(4); late.table.tick(1e9); assert.equal(late.s().wax, 75)
})

test('in the dark a miss lets one spirit back in and a word found lights the candle', () => {
  const x = sit(4)
  Object.assign(x.s(), {wax: 0, freed: 3})
  x.table.skip(0)
  assert.equal(x.s().step, 'lost')
  assert.deepEqual([x.s().freed, x.s().cameBack, x.s().wax], [2, true, 0])
  x.to('haunt'); solve(x, 'all')
  assert.deepEqual([x.s().freed, x.s().wax], [3, 15])
  x.to('haunt'); Object.assign(x.s(), {wax: 0, freed: 0}); x.table.skip(0)
  assert.equal(x.s().freed, 0)
})

test('one phone: the word is shown only to the ghost, the table to everyone', () => {
  const x = sit(3, {passing: true})
  x.to('peek')
  const [a] = x.ghosts(), word = x.s().jobs[0].word
  assert.match(x.table.phone(a, 0).say, new RegExp(word, 'i'))
  assert.ok(!text(x.table.tv().body).includes(word))
  x.act(a, 'ready')
  assert.equal(x.s().step, 'haunt')
  assert.ok(!JSON.stringify(x.table.phone(a, 0)).toUpperCase().includes(word.toUpperCase()))
  assert.ok(!text(x.table.tv().body).includes(word))
})

test('the living never see the word before it is found', () => {
  for (let seed = 1; seed < 20; seed++) {
    const x = sit(6, {seed}), word = x.s().jobs[0].word
    assert.ok(!text(x.table.tv().body).includes(word))
    for (const id of x.living()) assert.ok(!JSON.stringify(x.table.phone(id, 0)).toUpperCase().includes(word.toUpperCase()))
  }
})

test('the cards: enough of them, each with symbols that exist, and none that gives it away', () => {
  const all = Object.values(game.decks).flat()
  assert.ok(all.length >= 200)
  assert.ok(all.filter(c => c.adult).length / all.length < .15)
  assert.equal(new Set(all.map(c => c.word)).size, all.length)
  for (const {word, help, bar} of all) {
    assert.ok(help.length >= 5 && help.length <= 7, word)
    assert.equal(new Set([...help, ...bar]).size, help.length + bar.length, word)
    for (const id of [...help, ...bar]) assert.ok(symbols[id], `${word}: ${id}`)
  }
  for (let seed = 1; seed < 30; seed++) {
    const {s} = sit(4, {seed}).t
    for (const id of s.jobs[0].bar) assert.ok(!s.board.includes(id))
    for (const {help, twin} of s.jobs) assert.ok(help.length >= 5 && help.length <= (twin ? 12 : 7))
  }
  // The symbol font holds one character for each drawing.
  const chars = Object.values(symbols).map(s => s[0])
  assert.equal(new Set(chars).size, chars.length)
  assert.ok(chars.every(c => [...c].length === 1))
})
