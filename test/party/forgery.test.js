import assert from 'node:assert/strict'
import {test} from 'node:test'
import {holds, play} from './harness.js'
import game, {copy, close, canWin, near, plan, seconds, starOf, score, pays, running} from '../../priv/static/party/games/forgery.js'
import {prompts, last, examples} from '../../priv/static/party/content/forgery.js'
import {makeTable, newTable} from '../../priv/static/party/table.js'
import {Nope, text} from '../../priv/static/party/kit.js'

holds(game)

const NAMES = ['Ana', 'Marcus', 'Jo', 'Priya', 'Tom', 'Bea', 'Lou', 'Sam']
function sit(n, passing = false) {
  const t = newTable({seed: 5, passing}), table = makeTable([game], t)
  for (let i = 0; i < n; i++) table.join({id: 'p' + i, name: NAMES[i]}, 1000)
  table.start('forgery', 1000)
  table.skip(1000); table.skip(1000)
  assert.equal(t.s.step, 'write')
  // Answers for everyone until the writing is over; null means they never did.
  const write = say => {
    for (let i = 0; i < 9 && t.s.step === 'write'; i++) {
      const page = t.stepNo
      for (const id of table.waiting(1000)) {
        if (t.stepNo !== page) break
        const truth = table.phone(id, 1000).controls[0].name === 'truth', to = truth ? id : t.s.jobs[id][t.s.page], v = say(id, to, t.s.page)
        if (v !== null) table.act(id, {name: truth ? 'truth' : 'forgery', value: v}, 1000)
      }
      if (t.stepNo === page) table.skip(1000)
    }
  }
  // Lets everything that is asked go unanswered until the next writing, or the end.
  const pass = () => { do table.skip(1000); while (t.phase === 'play' && t.s.step !== 'write') }
  return {t, table, write, pass, act: (id, name, value) => table.act(id, {name, value}, 1000)}
}
const nobody = ids => Object.fromEntries(ids.map(id => [id, 0]))
const all = () => nobody(['t', 'a', 'b', 'c', 'd'])
const desk = (cards, votes, more = {}) => ({act: 1, order: ['t'], at: 0, cases: 1, cards, votes, points: all(), fooled: all(), spotted: all(), known: all(), fav: null, best: null, beat: -1, ...more})
const REAL = {id: 'A', text: 'On my way', by: ['t'], real: true}
const FAKES = [{id: 'B', text: 'x', by: ['a']}, {id: 'C', text: 'y', by: ['b']}]

test('every vote pays 100: finder and found, or forger', () => {
  const s = desk([REAL, ...FAKES], {a: 'A', b: 'B', c: 'B', d: 'A'})
  score(s)
  assert.deepEqual(s.points, {t: 200, a: 100 + 200, b: 0, c: 0, d: 100})
})
test('being known by more people never pays less', () => {
  const paid = votes => { const s = desk([REAL, ...FAKES], votes); score(s); return s.points.t }
  assert.deepEqual([{a: 'C', c: 'B', d: 'B'}, {a: 'A', c: 'B', d: 'B'}, {a: 'A', c: 'A', d: 'B'}, {a: 'A', c: 'A', d: 'A'}].map(paid), [100, 100, 200, 200])
})
test('word for word is worth 300, and an approved forgery 100', () => {
  const s = desk([{...REAL, by: ['t', 'a']}, {id: 'B', text: 'x', by: ['b']}], {c: 'A', d: 'B'}, {fav: 'B'})
  score(s)
  assert.deepEqual(s.points, {t: 100, a: 300, b: 100 + 100, c: 100, d: 0})
  assert.deepEqual(s.best, {worth: 1.5, text: 'x', by: ['b'], as: 't', fooled: ['d'], ask: ''})
})
test('two people with one forgery are both paid; the house never is', () => {
  const s = desk([REAL, {id: 'B', text: 'x', by: ['a', 'b']}, {id: 'C', text: 'z', by: ['house']}], {c: 'B', d: 'C'}, {fav: 'C'})
  score(s)
  assert.deepEqual(s.points, {t: 100, a: 100, b: 100, c: 0, d: 0})
})
test('the order of the stamps follows the vote', () => {
  const beats = (votes, cases) => running(desk([REAL, ...FAKES, {id: 'D', text: 'z', by: ['house']}], votes, {cases}))
  assert.deepEqual(beats({a: 'A', c: 'A'}, 1), [['A', 'B', 'C', 'D']], 'everybody knew: one blow')
  assert.deepEqual(beats({a: 'A', c: 'B', d: 'B'}, 1), [['C', 'D'], ['B'], ['A']], 'flops, the good one, the truth')
  assert.deepEqual(beats({a: 'A', c: 'B', d: 'B'}, 2), [['A'], ['C', 'D', 'B']], 'the truth first')
  assert.deepEqual(beats({a: 'C', c: 'B', d: 'B'}, 1), [['D', 'C'], ['B'], ['A']])
})
test('the reasons add up to the points', () => {
  const s = desk([REAL, ...FAKES], {a: 'A', c: 'B'}, {fav: 'B'})
  assert.deepEqual(pays(s).filter(p => p.to === 'a').map(p => [p.kind, p.n]), [['spotted', 100], ['fooled', 100], ['approved', 100]])
})
test('the last vote has one price for everything, and two sheets stay in doubt to the end', () => {
  const s = desk([REAL, ...FAKES, {id: 'D', text: 'z', by: ['c']}, {id: 'E', text: 'w', by: ['d']}], {a: 'C', b: 'B', c: 'A', d: 'C'}, {act: 4, fav: 'B'})
  score(s)
  assert.deepEqual(s.points, {t: 200, a: 200 + 0, b: 200, c: 200, d: 0})
  assert.deepEqual(s.beats, [['D', 'E'], ['B'], ['A', 'C']])
  for (const votes of [{a: 'A', b: 'A'}, {a: 'B', b: 'A'}, {a: 'C', b: 'B'}, {}]) assert.equal(running(desk([REAL, ...FAKES], votes, {act: 4})).at(-1).length, 2)
})
test('the comeback round is for those behind, never for a leader, unless all are level', () => {
  const g = ids => ({ids, shuffle: x => [...x].reverse()}), at = points => { const r = seconds({points}, g(Object.keys(points))); return [[...r.again].sort().join(''), r.tied.length, r.level] }
  assert.deepEqual(at({a: 400, b: 400, c: 100, d: 300}), ['cd', 0, false])
  assert.deepEqual(at({a: 500, b: 100, c: 300, d: 300}), ['bd', 2, false])
  assert.deepEqual(at({a: 400, b: 400, c: 400, d: 100}), ['d', 0, false])
  assert.deepEqual(at({a: 400, b: 400, c: 400}), ['bc', 3, true])
})
test('the last vote is about whoever is last when it comes, then whoever has had fewer turns, then a drawn name', () => {
  const g = {ids: ['a', 'b', 'c', 'd'], shuffle: x => [...x].reverse()}, at = (points, again) => { const r = starOf({points, again}, g); return [r.star, r.tied.length, r.hat] }
  assert.deepEqual(at({a: 500, b: 100, c: 300, d: 200}, ['b', 'd']), ['b', 0, false])
  assert.deepEqual(at({a: 500, b: 100, c: 100, d: 200}, ['c', 'd']), ['b', 2, false])
  assert.deepEqual(at({a: 500, b: 100, c: 100, d: 200}, []), ['c', 2, true])
})
test('one card pays two votes at most, and a subject nobody spotted is paid as a mystery', () => {
  const s = desk([REAL, ...FAKES], {a: 'C', b: 'C', c: 'B', d: 'B'}, {fav: 'B'})
  score(s)
  assert.deepEqual(s.points, {t: 100, a: 200, b: 200, c: 0, d: 0})
  const last = desk([REAL, ...FAKES], {b: 'A', c: 'B', d: 'B'}, {act: 4, fav: 'B'})
  score(last)
  assert.deepEqual(last.points, {t: 200, a: 200, b: 200, c: 0, d: 0})
})
test('the TV says last place can still win only when it is so, and nobody gains by voting wrong on purpose', () => {
  for (const n of [3, 4, 8]) for (const lead of [0, 100, 300, 900]) {
    const ids = NAMES.slice(0, n), star = ids[1], points = {...nobody(ids), [ids[0]]: lead}
    const cards = [{id: 'A', text: 'true', by: [star], real: true}, {id: 'B', text: 'x', by: [ids[2]]}, {id: 'C', text: 'y', by: ['house']}]
    const after = votes => { const s = desk(cards, votes, {act: 4, order: [star], points: {...points}, fooled: nobody(ids), spotted: nobody(ids), known: nobody(ids)}); score(s); return s.points }
    const all = after(Object.fromEntries(ids.slice(2).map(id => [id, 'A'])))
    assert.equal(all[star], Math.min(2, n - 2) * 200)
    assert.equal(canWin({points, star}, {ids}), lead < (n > 3 ? 400 : 200))
    const gap = pick => { const p = after({[ids[0]]: pick}); return ids.slice(1).map(id => p[ids[0]] - p[id]) }
    for (const wrong of ['B', 'C']) gap('A').forEach((lead, i) => assert.ok(lead >= gap(wrong)[i]))
  }
})
test('in the comeback round only the two it is about are paid for fooling', () => {
  const votes = {a: 'C', b: 'A', c: 'B', d: 'B'}, round = more => { const s = desk([REAL, ...FAKES], votes, {act: 3, again: ['t', 'a'], level: false, fav: 'C', ...more}); score(s); return s.points }
  assert.deepEqual(round(), {t: 100, a: 200, b: 100 + 100, c: 0, d: 0})
  assert.deepEqual(round({level: true}), {t: 100, a: 200, b: 100 + 200, c: 0, d: 0})
  const known = desk([REAL, ...FAKES], {a: 'A', b: 'A', c: 'A'}, {act: 3, again: ['t', 'a'], level: false})
  score(known)
  assert.equal(known.points.t, 300)
})
test('a long answer ends at a whole word', () => {
  const {t, table, act} = sit(4), long = 'I would like to say that none of this was my idea and that I only came here for the cheese and then'
  assert.equal(table.phone(t.playing[0], 1000).controls[0].max, 91)
  act(t.playing[0], 'truth', long); act(t.playing[1], 'truth', 'x'.repeat(200))
  assert.equal(t.s.said[t.playing[0]][t.playing[0]], 'I would like to say that none of this was my idea and that I only came here for the cheese')
  assert.equal(t.s.said[t.playing[1]][t.playing[1]].length, 90)
})
test('of two forgeries that fooled as many, the one the subject approved is the forgery of the night', () => {
  const s = desk([REAL, ...FAKES], {c: 'B', d: 'C'}, {fav: 'C'})
  score(s)
  assert.equal(s.best.text, 'y')
})
test('a table does not come back to the same subject in one evening', () => {
  let twice = 0
  for (let seed = 1; seed < 60; seed++) {
    const asked = new Set()
    play(game, {n: 4, seed, onStep: t => { for (const p of Object.values(t.state.s?.prompt || {})) asked.add(p.you) }})
    if ([...asked].filter(p => /park/i.test(p)).length > 1) twice++
  }
  assert.ok(twice < 2, `${twice}`)
})
test('last words and examples are not heard again by the same table, and none expects a crowd', () => {
  const all = Object.values(last).flat()
  assert.ok(all.length >= 240); assert.equal(new Set(all).size, all.length)
  assert.ok(examples.length >= 20)
  for (const l of all) assert.ok(!/the rest of/i.test(l), l)
  for (const n of [3, 4, 8]) {
    const t = newTable({seed: n}), table = makeTable([game], t), heard = []
    for (let i = 0; i < n; i++) table.join({id: 'p' + i, name: NAMES[i]}, 1000)
    for (let k = 0; k < 2; k++) {
      table.start('forgery', 1000)
      for (let i = 0, was = null; i < 900 && t.phase === 'play'; i++) {
        const id = table.waiting(1000)[0], c = id && table.phone(id, 1000).controls[0], o = c?.options?.filter(x => !x.off)
        if (t.s.offer && t.s.cases !== was && t.s.word === null) { was = t.s.cases; heard.push(...Object.values(t.s.offer).filter(l => !l.includes('“'))) }
        if (id) table.act(id, {name: c.name, value: o ? o[i % o.length].id : `${id} ${i}`}, 1000); else table.skip(1000)
      }
    }
    assert.ok(heard.length > 10)
    assert.equal(new Set(heard).size, heard.length)
  }
})
test('two ways of saying the same thing are close, two jokes are not', () => {
  for (const [a, b] of [['Thank you', 'Thank you very much'], ["I'm on my way", 'on my way!'], ['GO AWAY', 'Please go away']]) assert.ok(close(a, b), a)
  for (const [a, b] of [['No', 'No, you have it'], ['I do', 'I do not'], ['I hate mondays', 'Mondays are fine'], ['What?', 'Who?']]) assert.ok(!close(a, b), a)
})
test('lines nobody could tell apart are near', () => {
  for (const [a, b] of [['No thank you, please ask someone else', 'Oh no, please, anyone else'], ['Per my last email. And the one before', 'As I said in my last email'], ['Landed safely', 'Landed']]) assert.ok(near(a, b), a)
  for (const [a, b] of [['On my way', 'Five minutes away'], ['Who is this?', 'I have no idea'], ['I am going to bed', 'I am eating toast']]) assert.ok(!near(a, b), a)
})
test('the house never sits beside a truth it nearly copies', () => {
  for (const n of [3, 4, 5, 8]) {
    const {t, write} = sit(n), id = t.s.order[0], copy = t.s.prompt[id].house[0].replaceAll('{name}', 'Jo') + ' indeed'
    write((by, to) => by === id && to === id ? copy : `${by} as ${to}`)
    for (const c of t.s.cards) if (c.by[0] === 'house') assert.ok(!near(c.text, copy), `${c.text} / ${copy}`)
  }
})

test('nobody forges themselves or the same person twice, and everyone has two forgeries when they are voted on', () => {
  for (const n of [3, 4, 5, 6, 7, 8]) for (let i = 0; i < 40; i++) {
    const ids = NAMES.slice(0, n), shuffle = a => a.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1])
    const {jobs, halves} = plan({shuffle}, ids), by = (id, pages) => ids.filter(x => pages.some(p => jobs[x][p] === id)).length
    assert.deepEqual(halves.flat(), ids)
    for (const id of ids) { assert.equal(jobs[id][0], id, 'your own truth comes first'); assert.equal(new Set(jobs[id]).size, 3) }
    for (const id of halves[0]) assert.equal(by(id, [1]), 2)
    for (const id of ids) assert.equal(by(id, [1, 2]), 2)
  }
})
test('everybody is voted on once, then second turns, then the last vote, always with a new prompt', () => {
  for (const passing of [false, true]) for (const n of [3, 4, 5, 6, 7, 8]) {
    const {t, table, write} = sit(n, passing), seen = []
    for (let was = 0; t.phase === 'play';) {
      if (t.s.step === 'write') write((id, to) => `${id} as ${to} ${t.s.act}`); else if (t.s.step === 'vote') { const id = table.waiting(1000)[0], o = table.phone(id, 1000).controls[0]; table.act(id, {name: o.name, value: o.options.filter(x => !x.off)[was % 3].id}, 1000) } else table.skip(1000)
      if (t.phase === 'play' && t.s.cases > was) { was = t.s.cases; seen.push([t.s.order[t.s.at], t.s.prompt[t.s.order[t.s.at]].you]) }
    }
    const turns = Object.values(Object.groupBy(seen, x => x[0])).map(x => x.length)
    assert.equal(turns.length, n)
    assert.ok(turns.every(k => k < 4), `${n}: ${turns}`)
    if (n > 4 || passing) assert.equal(seen.length, n + 1)
    assert.equal(new Set(seen.map(x => x[1])).size, seen.length)
  }
})
test('the first vote comes within ninety seconds, after one truth and one forgery', () => {
  const {example, told, write: w} = game.steps
  assert.ok(example.secs + told.secs + 2 * w.secs({late: false}) <= 91)
  const {t, write} = sit(4), pages = []
  write((id, to, page) => { pages.push(page); return `${id} as ${to}` })
  assert.deepEqual([...new Set(pages)], [0, 1])
  assert.equal(t.s.step, 'vote')
})
test('in the last vote everybody forges one person, and nobody else is asked for the truth', () => {
  for (const n of [3, 4, 8]) {
    const {t, table, write, pass} = sit(n)
    for (let i = 0; i < 4 && t.s.act < 4; i++) { write((id, to) => `${id} as ${to}`); pass() }
    assert.equal(t.s.act, 4)
    const star = t.s.star, truths = t.playing.filter(id => table.phone(id, 1000).controls[0].name === 'truth')
    assert.deepEqual(truths, [star])
    write(id => `line by ${id}`)
    assert.equal(t.s.step, 'vote')
    assert.equal(t.s.cards.length, n === 3 ? 4 : n)
    assert.equal(t.s.cards.filter(c => c.by[0] === 'house').length, n === 3 ? 1 : 0)

    for (let i = 0; i < 20 && t.phase === 'play'; i++) table.skip(1000)
    assert.notEqual(t.phase, 'play', 'and then it is over')
  }
})
test('with every answer a second before the clock, nobody is here much past ten minutes', () => {
  const slowest = n => {
    const {t, table} = sit(n)
    let now = 1000
    while (t.phase === 'play') {
      if (!table.waiting(now).length) { now = Math.max(now + 1, t.due); table.tick(now); continue }
      now = t.due - 1000
      const step = t.stepNo
      for (const id of table.waiting(now)) {
        if (t.stepNo !== step) break
        const c = table.phone(id, now).controls[0], o = c.options?.filter(x => !x.off)
        table.act(id, {name: c.name, value: o ? o[step % o.length].id : `${id} ${step} says so`}, now)
      }
    }
    return now / 60000
  }
  const all = [3, 4, 5, 6, 7, 8].map(slowest)
  assert.ok(all.every(m => m > 5 && m < 11), all.map(m => m.toFixed(1)).join(' '))
  assert.ok(all[1] < 10, `four players take ${all[1]}`)
})
test('no last word is offered twice in a night', () => {
  for (let seed = 1; seed < 60; seed++) play(game, {n: 3 + seed % 6, seed, onStep(table) { const u = table.state.s?.used; if (u) assert.equal(new Set(u).size, u.length); assert.ok(!/\{\w\}/.test(JSON.stringify(table.state.s?.offer))) }})
})

test('words stay as they were typed', () => {
  const {t, act} = sit(4), said = ['HOW DO I TURN THIS ON', 'G.H. 1962', 'OUTSIDE. NOW.', 'We have stopped.']
  t.playing.forEach((id, i) => act(id, 'truth', `  ${said[i]} `))
  act(t.playing[0], 'forgery', 'ok  cant talk...')
  assert.deepEqual(t.playing.map(id => t.s.said[id][id]), said)
  assert.equal(t.s.said[t.s.jobs[t.playing[0]][1]][t.playing[0]], 'ok cant talk...')
  act(t.playing[1], 'forgery', 'Fine . No , not now ?! :) ...')
  assert.equal(t.s.said[t.s.jobs[t.playing[1]][1]][t.playing[1]], 'Fine. No, not now?! :)...')
})
test('the game borrows the habits of somebody at the desk', () => {
  assert.equal(copy("It's lovely", 'GO AWAY'), "IT'S LOVELY")
  assert.equal(copy("It's lovely", 'cant talk'), 'its lovely')
  assert.equal(copy("It's lovely", 'We have stopped.'), "It's lovely.")
  assert.equal(copy('What now?', 'We have stopped.'), 'What now?')
  assert.equal(copy("It's lovely", 'Hello'), "It's lovely")
})
test('a second writer is asked for another line, and the truth outranks a forgery', () => {
  const {t, table, act} = sit(4)
  t.playing.forEach((id, i) => act(id, 'truth', `truth ${i} here`))
  const to = t.s.halves[0][0], [one, two] = t.playing.filter(id => t.s.jobs[id][1] === to)
  act(one, 'forgery', 'Thank you')
  assert.throws(() => act(two, 'forgery', 'Thank you very much'), Nope)
  assert.throws(() => act(two, 'forgery', 'thank you'), Nope)
  act(two, 'forgery', t.s.said[to][to])
  const last = sit(4); while (last.t.s.act < 4) { last.write((id, x) => `${id} as ${x}`); last.pass() }
  const star = last.t.s.star, quick = last.t.playing.find(id => id !== star)
  last.act(quick, 'forgery', 'Thank you'); const before = last.table.phone(quick, 1000)
  last.act(star, 'truth', 'Thank you very much')
  assert.ok(last.table.waiting(1000).includes(quick))
  assert.match(last.table.phone(quick, 1000).hint, /Try another/)
  assert.notEqual(before.controls?.length, 1)
})
test('the last vote ends one sheet at a time, then the forgery of the night', () => {
  const {t, table, write, pass, act} = sit(4), steps = []
  while (t.s.act < 4) { write((id, x) => `${id} as ${x}`); pass() }
  write(id => `line by ${id}`)
  const star = t.s.star, mine = t.s.cards.find(c => !c.real)
  for (const id of t.playing) if (id !== star) act(id, 'pick', (mine.by.includes(id) ? t.s.cards.find(c => c.real) : mine).id)
  act(star, 'fav', 'none')
  while (t.phase === 'play') { steps.push(t.s.step); if (t.s.step === 'tease') assert.match(text(table.tv().body), /believes? this is|One of these is the real/); if (t.s.step === 'best') assert.match(text(table.tv().body), /Forgery of the night.*line by/s); table.skip(1000) }
  assert.deepEqual(steps, ['stamp', 'tease', 'last', 'said', 'best'])
})
test('you cannot vote for your own forgery, twice, or as the target', () => {
  const {t, write, act} = sit(4)
  write((id, to) => `${id} as ${to}`)
  assert.equal(t.s.step, 'vote')
  const id = t.s.order[0], own = t.s.cards.find(c => !c.real && c.by[0] !== 'house'), other = t.s.cards.find(c => c !== own && !c.by.includes(own.by[0])), forger = own.by[0]
  assert.throws(() => act(forger, 'pick', own.id), Nope)
  assert.throws(() => act(id, 'pick', other.id), Nope)
  assert.throws(() => act(id, 'fav', t.s.cards.find(c => c.real).id), Nope)
  act(forger, 'pick', other.id)
  assert.throws(() => act(forger, 'pick', other.id), Nope)
})
test('the vote waits for the target, and so does the last word', () => {
  const {t, table, write, act} = sit(4)
  write((id, to) => `${id} as ${to}`)
  const id = t.s.order[0]
  for (const v of t.playing) if (v !== id) act(v, 'pick', t.s.cards.find(c => c.real).id)
  assert.equal(t.s.step, 'vote')
  assert.deepEqual(table.waiting(1000), [id])
  act(id, 'fav', 'none')
  assert.equal(t.s.step, 'faces')
  for (let i = 0; i < 5 && t.s.step !== 'last'; i++) table.skip(1000)
  assert.equal(t.s.step, 'last')
  assert.ok(t.due, 'with a clock')
  assert.deepEqual(table.waiting(1000), [id])
  act(id, 'word', 'a')
  assert.equal(t.s.step, 'said')
})
test('the last word keeps the same buttons from the last blow until it is tapped', () => {
  const {t, table, write, act} = sit(4)
  write((id, to) => `${id} as ${to}`)
  const id = t.s.order[0]
  for (const v of t.playing) if (v !== id) act(v, 'pick', t.s.cards.find(c => !c.by.includes(v)).id)
  act(id, 'fav', 'none')
  const views = new Set()
  for (let now = 1000; t.s.step !== 'said'; now += 200) { table.tick(now); const v = table.phone(id, now); if (v.controls?.[0].name === 'word') views.add(JSON.stringify(v)) }
  assert.equal(views.size, 1)
  assert.match(text(table.tv().body), /has nothing to add/)
})
test('a phone shows all that a card paid', () => {
  const {t, table, write, act} = sit(4)
  write((id, to) => `${id} as ${to}`)
  const id = t.s.order[0], mine = t.s.cards.find(c => !c.real && c.by[0] !== 'house'), me = mine.by[0]
  for (const v of t.playing) if (v !== id) act(v, 'pick', v === me ? t.s.cards.find(c => c.real).id : t.s.cards.find(c => !c.by.includes(v) && (c === mine || c.real)).id)
  act(id, 'fav', mine.id)
  while (t.s.step !== 'last') table.skip(1000)
  assert.equal(table.phone(me, 1000).say, `+${t.s.points[me]}`)
})
test('refusing every forgery is shown on the TV', () => {
  const {t, table, write, act} = sit(4)
  write((id, to) => `${id} as ${to}`)
  const id = t.s.order[0]
  for (const v of t.playing) if (v !== id) act(v, 'pick', t.s.cards.find(c => !c.by.includes(v) && !c.real).id)
  act(id, 'fav', 'none'); table.skip(1000)
  assert.match(text(table.tv().body), /The nerve/)
})
test('there are always three real choices, and the TV says what the game wrote', () => {
  for (const n of [3, 4, 5, 6, 7, 8]) for (const slow of [0, 1, 2]) {
    const {t, table, write} = sit(n)
    for (let i = 0; i < 400 && t.phase === 'play'; i++) {
      if (t.s.step === 'write') write((id, to) => id !== to && t.playing.indexOf(id) < slow ? null : `${id} as ${to}`)
      if (t.s.step === 'vote') {
        const wrote = t.s.cards.filter(c => c.by[0] === 'house').length
        assert.match(text(table.tv().body), [/The game wrote none of these/, /One was written by the game/, /Two were written by the game/][wrote])
        if (t.s.act < 4) assert.ok(wrote >= 1)
        for (const id of table.waiting(1000)) { const c = table.phone(id, 1000).controls[0]; if (c.name === 'pick') assert.ok(c.options.filter(o => !o.off).length >= 3) }
      }
      table.skip(1000)
    }
  }
})
test('the house fills every gap, so nobody sits out for a slow friend', () => {
  for (const n of [3, 4, 5, 6, 7, 8]) {
    const {t, table, write} = sit(n)
    write((id, to, page) => page === 1 ? null : `${id} as ${to}`)
    assert.equal(t.s.step, 'vote')
    assert.equal(t.s.cards.length, 3)
    assert.equal(table.waiting(1000).length, n, 'everybody has something to do')
    assert.ok(t.s.cards.every(c => !c.text.includes('{name}')))
  }
})
test('whoever is slow with the truth is voted on later, and asked for it again', () => {
  const {t, table, write, pass} = sit(4), slow = t.s.halves[0][0]
  const say = (id, to) => id === slow && to === id && !t.s.late ? null : `${id} for ${to}`
  write(say)
  assert.equal(t.s.step, 'vote')
  assert.ok(t.s.halves[1].includes(slow))
  pass()
  for (const id of t.playing) table.act(id, {name: 'forgery', value: `again ${id}`}, 1000)
  assert.ok(t.s.late)
  assert.deepEqual(table.waiting(1000), [slow])
  write(say)
  assert.equal(t.s.step, 'vote')
})
test('a forgery must be written in the first person', () => {
  const {t, act} = sit(3), id = t.playing[0], name = to => NAMES[Number(to.slice(1))]
  for (const p of t.playing) act(p, 'truth', 'fine')
  assert.throws(() => act(id, 'forgery', `${name(t.s.jobs[id][1])} would say hello`), Nope)
})
test('everyone writes the same thing: nobody votes and all are paid for it', () => {
  const {t, table, write} = sit(3)
  write(() => 'On my way')
  assert.equal(t.s.step, 'read')
  while (t.s.step !== 'twin') table.skip(1000)
  const id = t.s.order[0]
  for (const p of t.playing) assert.equal(t.s.points[p], p === id ? 0 : 300)
})
test('no true answer: the forgers are paid and the game goes on', () => {
  const {t, table, write} = sit(3), slow = t.s.order[0], say = (id, to) => id === slow && to === slow ? null : `${id} for ${to}`
  write(say)
  for (let i = 0; i < 60 && t.s.step !== 'blank'; i++) t.s.step === 'write' ? write(say) : table.skip(1000)
  assert.equal(t.s.step, 'blank')
  assert.equal(t.s.order[t.s.at], slow)
  const before = {...t.s.points}
  assert.ok(t.playing.every(id => id === slow || before[id] >= 100))
  while (t.s.step === 'blank') table.skip(1000)
  assert.equal(t.phase, 'play')
})

test('every question has two clean forms and two believable forgeries', () => {
  assert.ok(prompts.length >= 220)
  assert.ok(prompts.filter(p => p.adult).length <= prompts.length * .15)
  const quiet = t => t.replace(/“[^”]*”|thank you/g, '')
  for (const p of prompts) {
    assert.ok(/\{name\}/.test(p.them) && !/\{name\}/.test(p.you), p.you)
    assert.ok(/\b(you|your|yourself)\b/i.test(quiet(p.you)), p.you)
    assert.ok(!/\b(you|your|they|their|them|themselves)\b/i.test(quiet(p.them)), p.them)
    assert.ok(p.them.length < 85 && !/["']/.test(p.you + p.them), p.them)
    assert.ok(p.house.length === 2 && !near(...p.house), p.house.join(' / '))
  }
})
