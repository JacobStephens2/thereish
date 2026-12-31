import assert from 'node:assert/strict'
import {test} from 'node:test'
import {holds, play} from './harness.js'
import game, {tidy, near, lapOf, finalOf, score, pays, running, starsOf, tipFor} from '../../priv/static/party/games/forgery.js'
import {prompts} from '../../priv/static/party/content/forgery.js'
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
        const to = t.s.page === 'late' ? id : t.s.jobs[id][t.s.page], v = say(id, to, t.s.page)
        if (v !== null) table.act(id, {name: to === id ? 'truth' : 'forgery', value: v}, 1000)
      }
      if (t.stepNo === page) table.skip(1000)
    }
  }
  return {t, table, write, act: (id, name, value) => table.act(id, {name, value}, 1000)}
}
const nobody = ids => Object.fromEntries(ids.map(id => [id, 0]))
const all = () => nobody(['t', 'a', 'b', 'c', 'd'])
const desk = (cards, votes, more = {}) => ({order: ['t'], at: 0, cases: 1, cards, votes, points: all(), fooled: all(), spotted: all(), known: all(), fav: null, best: null, beat: -1, ...more})
const REAL = {id: 'A', text: 'On my way', by: ['t'], real: true}
const FAKES = [{id: 'B', text: 'x', by: ['a']}, {id: 'C', text: 'y', by: ['b']}]

test('every vote pays 100: finder and found, or forger', () => {
  const s = desk([REAL, ...FAKES], {a: 'A', b: 'B', c: 'B', d: 'A'})
  score(s)
  assert.deepEqual(s.points, {t: 200, a: 100 + 200, b: 0, c: 0, d: 100})
})
test('being known by more people never pays less', () => {
  const paid = votes => { const s = desk([REAL, ...FAKES], votes); score(s); return s.points.t }
  assert.deepEqual([{a: 'C', c: 'B', d: 'B'}, {a: 'A', c: 'B', d: 'B'}, {a: 'A', c: 'A', d: 'B'}, {a: 'A', c: 'A', d: 'A'}].map(paid), [0, 100, 200, 300])
})
test('word for word is worth 300, and an approved forgery 100', () => {
  const s = desk([{...REAL, by: ['t', 'a']}, {id: 'B', text: 'x', by: ['b']}], {c: 'A', d: 'B'}, {fav: 'B'})
  score(s)
  assert.deepEqual(s.points, {t: 100, a: 300, b: 100 + 100, c: 100, d: 0})
  assert.deepEqual(s.best, {worth: 1.5, text: 'x', by: ['b'], as: 't'})
})
test('two people with one forgery are both paid; the house never is', () => {
  const s = desk([REAL, {id: 'B', text: 'x', by: ['a', 'b']}, {id: 'C', text: 'z', by: ['house']}], {c: 'B', d: 'C'}, {fav: 'C'})
  score(s)
  assert.deepEqual(s.points, {t: 0, a: 100, b: 100, c: 0, d: 0})
})
test('the order of the stamps follows the vote', () => {
  const beats = (votes, cases) => running(desk([REAL, ...FAKES, {id: 'D', text: 'z', by: ['house']}], votes, {cases}))
  assert.deepEqual(beats({a: 'A', c: 'A'}, 1), [['A', 'B', 'C', 'D']], 'everybody knew: one blow')
  assert.deepEqual(beats({a: 'A', c: 'B', d: 'B'}, 1), [['C', 'D'], ['B'], ['A']], 'flops, the good one, the truth')
  assert.deepEqual(beats({a: 'A', c: 'B', d: 'B'}, 2), [['A'], ['C', 'D', 'B']], 'the truth first')
  assert.deepEqual(beats({a: 'C', c: 'B', d: 'B'}, 1), [['D', 'C'], ['B'], ['A']])
})
test('the reasons add up to the points', () => {
  const s = desk([REAL, ...FAKES], {a: 'A', b: 'B', c: 'B'}, {fav: 'B'})
  assert.deepEqual(pays(s).filter(p => p.to === 'a').map(p => [p.kind, p.n]), [['spotted', 100], ['fooled', 200], ['approved', 100]])
})
test('the files go to whoever fooled fewest, then to the lowest score; round two to the two behind', () => {
  const s = {fooled: {a: 0, b: 2, c: 0}, points: {a: 500, b: 0, c: 100}}
  assert.equal(tipFor(s, ['a', 'b', 'c']), 'c')
  assert.deepEqual(starsOf(s, ['a', 'b', 'c']), ['b', 'c'])
  assert.deepEqual(finalOf({ids: ['a', 'b', 'c', 'd']}, ['b', 'c']), {a: ['c', 'b'], b: ['b', 'c'], c: ['c', 'b'], d: ['b', 'c']})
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

test('nobody forges themselves or the same person twice, and everyone is forged twice', () => {
  for (const n of [3, 4, 5, 6, 7, 8]) for (let i = 0; i < 40; i++) {
    const ids = NAMES.slice(0, n), shuffle = a => a.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1])
    const jobs = lapOf({ids, shuffle}, 2), forged = nobody(ids)
    for (const id of ids) {
      assert.equal(jobs[id][0], id, 'your own truth comes first')
      assert.equal(new Set(jobs[id]).size, 3)
      jobs[id].slice(1).forEach(x => forged[x]++)
    }
    assert.ok(Object.values(forged).every(k => k === 2))
  }
})
test('a short second round for three or four, one round above that or on a single phone', () => {
  const seen = opts => { let laps = 0, cases = 0; play(game, {...opts, onStep: t => { const s = t.state.s; laps = Math.max(laps, s?.lap || 0); cases = Math.max(cases, s?.cases || 0) }}); return [laps, cases] }
  assert.deepEqual([3, 4, 5, 6, 7, 8].map(n => seen({n})), [[2, 5], [2, 6], [1, 5], [1, 6], [1, 7], [1, 8]])
  assert.equal(seen({n: 4, passing: true})[0], 1)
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

test('typing habits do not give anyone away', () => {
  for (const v of ['On my way', 'on my way', 'ON MY WAY', 'On My Way.', '  on  my way...', '"on my way"']) assert.equal(tidy(v), 'On my way')
  assert.equal(tidy('im late , sorry!!! dont wait'), "I'm late, sorry! Don't wait")
  assert.equal(tidy('tell marcus I am NOT coming', ['Marcus']), 'Tell Marcus I am NOT coming')
  assert.equal(tidy('WHERE ARE YOU?!?!'), 'Where are you?')
  assert.equal(tidy('...'), '…')
  assert.equal(tidy('   '), '')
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
test('in round two the files show what the next victim really wrote', () => {
  const {t, table} = sit(4)
  let seen = 0
  for (let i = 0; i < 300 && t.phase === 'play'; i++) {
    for (const id of t.playing) { const v = table.phone(id, 1000); if (/From the files/.test(v.hint)) { seen++; assert.equal(id, t.s.tip); assert.match(v.hint, /True words of/) } }
    const id = table.waiting(1000)[0], c = id && table.phone(id, 1000).controls[0]
    if (id && c.options) table.act(id, {name: c.name, value: c.options.find(o => !o.off).id}, 1000)
    else if (id) table.act(id, {name: c.name, value: c.name === 'truth' ? `true words of ${id}` : `${id} pretends ${i}`}, 1000)
    else table.skip(1000)
  }
  assert.ok(seen)
})
test('the house fills every gap, so nobody sits out for a slow friend', () => {
  for (const n of [3, 4, 5, 6, 7, 8]) {
    const {t, table, write} = sit(n)
    write((id, to, page) => page === 1 ? null : `${id} as ${to}`)
    assert.equal(t.s.step, 'vote')
    assert.equal(t.s.cards.length, n < 6 ? 4 : 3)
    assert.equal(table.waiting(1000).length, n, 'everybody has something to do')
    assert.ok(t.s.cards.every(c => !c.text.includes('{name}')))
  }
})
test('the truth is asked for twice, and only of those who owe it', () => {
  const {t, table} = sit(4), slow = t.playing[2]
  const say = id => table.act(id, {name: t.s.page && t.s.page !== 'late' ? 'forgery' : 'truth', value: `from ${id}`}, 1000)
  for (const id of t.playing) if (id !== slow) say(id)
  table.skip(1000)
  for (let k = 0; k < 2; k++) for (const id of [...t.playing]) say(id)
  assert.equal(t.s.page, 'late')
  assert.deepEqual(table.waiting(1000), [slow])
  say(slow)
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
  const {t, write} = sit(3)
  const slow = t.s.order[0]
  write((id, to) => id === slow && to === slow ? null : `${id} for ${to}`)
  assert.equal(t.s.step, 'blank')
  for (const id of t.playing) assert.equal(t.s.points[id], id === slow ? 0 : 100)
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
    // An untidied house sheet would stand out from the ones people typed.
    for (const h of p.house) assert.equal(tidy(h.replaceAll('{name}', 'Jo'), ['Jo']), h.replaceAll('{name}', 'Jo'))
  }
})
