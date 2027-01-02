import assert from 'node:assert/strict'
import {test} from 'node:test'
import {holds, play} from './harness.js'
import {makeTable, newTable} from '../../priv/static/party/table.js'
import {Nope, text} from '../../priv/static/party/kit.js'
import {crimes, general, openers} from '../../priv/static/party/content/oath.js'
import game, {judge} from '../../priv/static/party/games/oath.js'

holds(game)

const seat = (n, opts = {}) => {
  const t = newTable({seed: 5, ...opts}), table = makeTable([game], t)
  for (let i = 0; i < n; i++) table.join({id: 'p' + i, name: 'Name' + i}, 0)
  table.start('oath', 0)
  const it = {
    t, table,
    opening() { while (t.s.step === 'rule') it.late() },
    act: (id, name, value = true) => table.act(id, {name, value}, 0),
    court: () => t.playing.filter(id => !t.s.t.suspects.includes(id)),
    cover: () => t.s.t.board.map((_, i) => i).filter(i => !t.s.t.plants.includes(i)),
    // Runs out the clock, as the TV would.
    late: () => table.tick(t.due),
    swearIn() {
      it.opening()
      for (const id of [...t.s.t.suspects]) it.act(id, 'stand')
      if (t.s.step === 'call') it.late()
      while (t.s.step !== 'plant') table.skip(0)
      for (const id of [...t.s.t.suspects]) it.act(id, 'ready')
    },
    says(i) { it.act(t.s.t.suspects[0], 'said', i); while (['heard', 'echo'].includes(t.s.step)) it.late() },
    phone: id => table.phone(id, 0),
  }
  return it
}

// Four things said: 0 and 1 were plants, 3 and 4 were cover.
const trial = (more = {}) => ({suspects: ['s', 'r'], plants: [0, 1], said: [3, 0, 4, 1], sirens: [], picks: {a: [0, 3], b: [3, 4], c: [0, 1]}, ...more})

test('oath: scoring by hand', () => {
  // Right votes: a one, b none, c two. So 3 of 6 were wrong: 300 for each suspect.
  const v = judge(trial())
  assert.deepEqual([v.points, v.free, v.misses], [{a: 100, b: 0, c: 200, s: 300, r: 300}, true, 3])
  // Only a is wrong, once: 100, no cliff, but b and c made more.
  const w = judge(trial({picks: {a: [0, 3], b: [0, 1], c: [0, 1]}}))
  assert.deepEqual([w.points, w.free, w.best], [{a: 100, b: 200, c: 200, s: 100, r: 100}, false, ['b', 'c']])
})

test('oath: every wrong vote is worth the same, from none to all', () => {
  const picks = [[0, 1], [0, 3], [3, 4]], got = new Set()
  for (const a of picks) for (const b of picks) {
    const v = judge(trial({picks: {a, b}}))
    assert.equal(v.points.s, 100 * v.misses)
    got.add(v.points.s)
  }
  assert.deepEqual([...got].sort((a, b) => a - b), [0, 100, 200, 300, 400])
})

test('oath: the verdict is free exactly when no detective made more', () => {
  const seen = {true: 0, false: 0}
  const see = table => {
    const {t, step} = table.state.s
    if (step !== 'verdict') return
    const v = judge(t)
    if (v.mistrial) return
    const court = Object.entries(v.points).filter(([id]) => !t.suspects.includes(id)).map(x => x[1])
    seen[v.free]++
    for (const id of t.suspects) assert.equal(v.points[id] >= Math.max(...court), v.free, JSON.stringify(v.points))
  }
  for (let seed = 1; seed <= 60; seed++) play(game, {n: 3 + seed % 6, seed, onStep: see})
  assert.ok(seen.true > 10 && seen.false > 5, JSON.stringify(seen))
})

test('oath: a wrong siren really costs, even below nothing', () => {
  // a rang right once and wrong once at 50, then wrong at 100; b rang wrong twice.
  const v = judge(trial({sirens: [{by: 'a', q: 1, stake: 50}, {by: 'a', q: 0, stake: 50}, {by: 'a', q: 2, stake: 100}, {by: 'b', q: 0, stake: 50}, {by: 'b', q: 2, stake: 50}]}))
  assert.deepEqual(v.points, {a: 0, b: -100, c: 200, s: 300, r: 300})
  assert.equal(v.why.a, '1 right vote at 100, sirens \u2212100')
  assert.equal(v.why.b, 'no right votes, sirens \u2212100')
})

test('oath: a plant nobody said was caught by everybody', () => {
  // Plant 1 was never said: a has it as well as 0, b has it alone. One wrong vote.
  const v = judge(trial({said: [3, 0, 4, -1], picks: {a: [0, 3], b: [3, 4]}}))
  assert.deepEqual([v.caught, v.points], [{a: 2, b: 1}, {a: 200, b: 100, s: 100, r: 100}])
  assert.deepEqual([v.why.a, v.why.b, v.why.s], ['1 right vote at 100, 100 for a plant never said', 'no right votes, 100 for a plant never said', 'a plant never said'])
})

test('oath: a silent suspect or an absent court is a mistrial, with nothing for anyone', () => {
  assert.deepEqual(judge(trial({said: [-1, -1, -1, -1], picks: {}})).points, {})
  assert.deepEqual(judge(trial({picks: {}})).points, {})
})

test('oath: everybody is a suspect once, in two cases from four players up', () => {
  for (let n = 3; n <= 8; n++) {
    const it = seat(n), {plan} = it.t.s
    assert.deepEqual(plan.flat().sort(), [...it.t.playing].sort())
    assert.equal(plan.length, n === 3 ? 3 : 2)
    assert.ok(plan.every(p => n === 3 ? p.length === 1 : p.length >= 2 && p.length <= n / 2 + .5))
    it.swearIn()
    assert.deepEqual([it.t.s.t.qs.length, it.t.s.t.plants.length], [4, 2])
  }
})

test('oath: before anything else, everybody hears the rule, with names', () => {
  const it = seat(4), [a, b] = it.t.s.t.suspects.map(id => 'Name' + id[1])
  assert.equal(it.t.s.step, 'rule')
  const rule = `${a} and ${b} must sneak two secret phrases into the answers, out loud.`
  const tv = text(it.table.tv().body)
  assert.ok(tv.includes(rule) && tv.includes('Catch them.'))
  for (const id of it.court()) assert.equal(it.phone(id).say, rule)
})

test('oath: the stand can be handed on before the plants exist, not after', () => {
  const it = seat(4), [first, other] = it.t.s.t.suspects
  it.opening()
  assert.deepEqual(it.t.s.t.plants, [])
  it.act(first, 'pass')
  assert.ok(!it.t.s.t.suspects.includes(first) && it.t.s.t.suspects.includes(other))
  assert.equal(it.phone(first).controls[0].name, 'ask')
  const [second] = it.t.s.t.suspects
  it.act(second, 'stand'); it.act(second, 'pass')
  assert.ok(it.t.s.t.suspects.includes(second))
})

// Plays a whole game in which `refuses(id, s)` hands the stand on.
const reluctant = (n, refuses) => {
  const it = seat(n), up = []
  let passes = 0
  while (it.t.phase === 'play') {
    const {s} = it.t, {t} = s
    if (s.step === 'call') {
      const id = t.suspects.find(x => !t.took.includes(x))
      if (id && refuses(id, s, passes) && passes < 200) {
        const was = [...t.suspects], turns = {...s.turns}, open = it.court().filter(x => !t.refused.includes(x))
        it.act(id, 'pass'); passes++
        const sub = s.t.suspects.find(x => !was.includes(x))
        assert.ok(s.t === t && t.suspects.length > 0, 'the case goes on')
        if (sub && turns[sub]) assert.ok(open.every(x => turns[x]), 'someone who has not been up goes first')
        continue
      }
      if (id) { it.act(id, 'stand'); continue }
    }
    if (s.step === 'plant' && up.length === s.n) up.push([...t.suspects])
    it.table.skip(0)
    if (it.t.phase === 'play' && s.step === 'which') it.act(t.suspects[0], 'said', t.board.map((_, i) => i).find(i => !t.said.includes(i) && t.plants.includes(i)) ?? t.board.map((_, i) => i).find(i => !t.said.includes(i)))
  }
  return {up, cases: n === 3 ? 3 : 2}
}

test('oath: passing never skips a case or ends the game', () => {
  for (let n = 3; n <= 8; n++) {
    // Everyone refuses, over and over, until 200 taps have been spent.
    const all = reluctant(n, () => true)
    assert.equal(all.up.length, all.cases)
    // One person never goes up; everybody else does, exactly as before.
    const one = reluctant(n, id => id === 'p0')
    assert.equal(one.up.length, one.cases)
    assert.ok(!one.up.flat().includes('p0'))
    for (let i = 1; i < n; i++) assert.ok(one.up.flat().includes('p' + i), `${n} players, p${i}`)
    // The first to be asked passes in every case, like Ana and then Marcus.
    const each = reluctant(n, (id, s) => !s.t.refused.length)
    assert.equal(each.up.length, each.cases)
  }
})

test('oath: whoever is sent up at the last second gets the full time to answer', () => {
  const it = seat(3)
  it.opening()
  it.act(it.t.s.t.suspects[0], 'pass')
  it.late()
  assert.equal(it.t.s.step, 'call')
  it.late()
  assert.equal(it.t.s.step, 'plant')
})

test('oath: one of a pair can do all the talking', () => {
  for (const tap of ['help', 'solo']) {
    const it = seat(4), [a, b] = it.t.s.t.suspects
    it.opening()
    it.act(a, tap)
    if (tap === 'help') it.act(b, 'stand')
    it.swearIn()
    for (let q = 0; q < 4; q++) {
      const [talks, helps] = tap === 'help' ? [b, a] : [a, b]
      assert.match(it.phone(talks).say, /^Slip one in/)
      assert.match(it.phone(helps).say, /Help out/)
      it.says(q < 2 ? it.t.s.t.plants[q] : it.cover()[q])
    }
  }
})

test('oath: a detective reads out the question they chose', () => {
  const it = seat(4), chosen = {}
  it.opening()
  for (const id of it.court()) { const o = it.phone(id).controls[0].options[1]; chosen[id] = o.label; it.act(id, 'ask', o.id) }
  it.swearIn()
  for (const id of it.court()) assert.equal(it.t.s.t.askers[it.t.s.t.qs.indexOf(chosen[id])], id)
})

test('oath: the board is on the TV before the suspect hears of any plant', () => {
  const it = seat(3), [who] = it.t.s.t.suspects
  it.opening()
  it.act(who, 'stand')
  while (it.t.s.step === 'call') it.late()
  assert.equal(it.t.s.step, 'plant')
  for (const b of it.t.s.t.board) assert.ok(text(it.table.tv().body).includes(b.replaceAll("'", '&#39;')))
  assert.equal(it.phone(who).controls[0].options.length, 2)
  // One phone passed round: the board has its own moment first.
  const steps = []
  play(game, {n: 3, passing: true, onStep: table => steps.push(table.state.s.step)})
  assert.deepEqual(steps.slice(0, 6), ['rule', 'call', 'charge', 'nine', 'plant', 'ask'])
})

test('oath: a forgotten tap is asked for, never skipped', () => {
  const it = seat(3)
  it.swearIn()
  it.late()
  assert.equal(it.t.s.step, 'which')
  assert.equal(it.t.due, null)
  assert.equal(it.table.tick(1e9), false)
  const [who] = it.t.s.t.suspects
  assert.equal(it.phone(who).say, 'Which one did you say?')
  it.act(who, 'said', it.t.s.t.plants[0])
  assert.equal(it.t.s.step, 'heard')
  assert.deepEqual(it.t.s.t.said, [it.t.s.t.plants[0]])
})

test('oath: sirens open only once the phrase is on the record, and never run out', () => {
  const it = seat(4)
  it.swearIn()
  const [d, e] = it.court(), say = i => it.act(it.t.s.t.suspects[0], 'said', i)
  it.act(d, 'siren')
  assert.equal(it.t.s.t.sirens.length, 0)
  for (const [q, i] of [it.cover()[0], it.cover()[1], ...it.t.s.t.plants].entries()) {
    say(i)
    const bet = q < 2 ? 50 : 100
    assert.equal(it.phone(d).hint, `If this is a plant you win ${bet}. If not, you lose ${bet}.`)
    it.act(d, 'siren'); it.act(d, 'siren')
    it.act(it.t.s.t.suspects[0], 'siren')
    assert.equal(it.t.s.t.sirens.length, q + 1)
    it.act(e, 'pass')
    assert.equal(it.t.s.step, 'echo')
    it.late()
  }
  // Wrong, wrong at 50; right, right at 100: 100 up, and two right votes.
  it.act(d, 'plants', it.t.s.t.plants)
  it.act(e, 'plants', it.cover().filter(i => it.t.s.t.said.includes(i)))
  assert.deepEqual([judge(it.t.s.t).points[d], judge(it.t.s.t).points[e]], [300, 0])
})

test('oath: the vote says what it pays', () => {
  const it = seat(4)
  it.swearIn()
  while (it.t.s.step !== 'pick') it.says(it.t.s.t.plants.find(i => !it.t.s.t.said.includes(i)) ?? it.cover().find(i => !it.t.s.t.said.includes(i)))
  assert.match(it.phone(it.court()[0]).hint, /right vote: 100 to you.*wrong vote: 100 to Name/)
  assert.match(text(it.table.tv().body), /right vote pays you 100/)
})

test('oath: nobody is told who rang, or what is a plant, until the reveal', () => {
  let rang = 0
  for (let seed = 1; seed <= 20; seed++) play(game, {n: 6, seed, onStep(table) {
    const {t, step} = table.state.s, all = JSON.stringify(t.sirens)
    if (!['ask', 'heard', 'echo', 'pick', 'plant'].includes(step)) return
    const court = table.state.playing.filter(x => !t.suspects.includes(x)), tv = text(table.tv().body)
    for (const id of court) assert.ok(!JSON.stringify(table.phone(id, 0)).includes('"sub":"plant"'))
    // The picture is the same whichever detective pressed.
    rang += t.sirens.length
    t.sirens.forEach(x => { x.by = court[(court.indexOf(x.by) + 1) % court.length] })
    const swapped = text(table.tv().body)
    t.sirens = JSON.parse(all)
    if (step === 'pick' || step === 'ask') assert.equal(swapped, tv)
    if (step === 'pick') assert.ok(!/siren/i.test(tv))
  }})
  assert.ok(rang > 50)
  // One shared phone must not mark the plants either, or grey the cover out.
  const it = seat(3, {passing: true})
  it.swearIn()
  while (it.t.s.step !== 'ask') it.table.skip(0)
  const v = JSON.stringify(it.phone(it.t.s.t.suspects[0]))
  assert.ok(!v.includes('plant') && !v.includes('color'))
})

test('oath: the suspect is warned while there is still one innocent thing to spare', () => {
  const it = seat(3), hint = () => it.phone(it.t.s.t.suspects[0]).hint
  it.swearIn()
  assert.match(hint(), /two with a dot, two without/)
  it.says(it.cover()[0])
  assert.match(hint(), /One more without a dot/)
  it.says(it.cover()[1])
  assert.match(hint(), /Only plants/)
  assert.throws(() => it.says(it.cover()[2]), Nope)
  it.says(it.t.s.t.plants[0]); it.says(it.t.s.t.plants[1])
  assert.equal(it.t.s.step, 'pick')
})

test('oath: partners answer in turn and either may tap', () => {
  const it = seat(6)
  it.swearIn()
  const [a, b] = it.t.s.t.suspects
  assert.match(it.phone(a).say, /^Slip one in/)
  assert.match(it.phone(b).say, /answers\. Help out/)
  it.act(b, 'said', it.t.s.t.plants[0])
  while (it.t.s.step !== 'ask') it.late()
  assert.match(it.phone(b).say, /^Slip one in/)
})

test('oath: the reveal keeps one plant and one innocent for the end', () => {
  const firsts = new Set()
  for (let seed = 1; seed <= 40; seed++) play(game, {n: 3 + seed % 6, seed, onStep(table) {
    const {t, step} = table.state.s
    if (step === 'duel') {
      assert.equal(t.duel.filter(i => t.plants.includes(i)).length, 1)
      assert.equal(t.i, t.order.length)
      assert.deepEqual([...t.order, ...t.duel].sort(), t.said.filter(i => i >= 0).sort())
    }
    if (step === 'reveal' && t.i === 0) firsts.add(t.plants.includes(t.order[0]))
  }})
  assert.equal(firsts.size, 2, 'the first tablet can be either kind')
})

test('oath: the clerk writes a reason beside every score', () => {
  play(game, {n: 5, onStep(table) {
    if (table.state.s.step !== 'tally') return
    const body = text(table.tv().body)
    assert.equal((body.match(/<li/g) || []).length, 5)
    assert.equal((body.match(/right votes?|wrong votes? at|voted wrong|did not vote/g) || []).length, 5)
  }})
})

test('oath: no case asks the same thing twice', () => {
  const near = [/pocket/i, /wear/i, /breakfast|\beat\b|lunch/i, /sleep|that night/i, /how long/i, /what did you (tell|say)/i]
  for (let seed = 1; seed <= 60; seed++) play(game, {n: 3 + seed % 6, seed, onStep(table) {
    const {t, step} = table.state.s
    if (step !== 'plant') return
    assert.equal(new Set(t.qs).size, t.qs.length)
    for (const r of near) assert.ok(t.qs.filter(q => r.test(q)).length < 2, t.qs.join(' / '))
  }})
})

test('oath: the cards', () => {
  assert.ok(crimes.length >= 80 && general.length >= 40 && openers.length >= 20)
  const adult = crimes.filter(c => c.adult).length / crimes.length
  assert.ok(adult >= .1 && adult <= .15)
  for (const c of crimes) {
    assert.equal(new Set(c.phrases).size, 9, c.title)
    assert.equal(new Set(c.questions).size, 7, c.title)
    assert.ok(c.phrases.every(p => p.length <= 26) && c.questions.every(q => q.length <= 70 && q.endsWith('?')), c.title)
  }
  const all = crimes.flatMap(c => c.phrases)
  assert.equal(new Set(all).size, all.length, 'a phrase is used twice')
})
