import assert from 'node:assert/strict'
import {test} from 'node:test'
import {holds, play} from './harness.js'
import {makeTable, newTable} from '../../priv/static/party/table.js'
import {text} from '../../priv/static/party/kit.js'
import ladder, {sameWord, nearly, groupWords, needed} from '../../priv/static/party/games/ladder.js'

holds(ladder)

const NAMES = ['Ana', 'Marcus', 'Jo', 'Grandad', 'Priya', 'Tom', 'Bea', 'Lou']
function sit(n, seed = 1) {
  const t = newTable({seed}), table = makeTable([ladder], t)
  for (let i = 0; i < n; i++) table.join({id: 'p' + i, name: NAMES[i]}, 0)
  table.start('ladder', 0)
  const go = {
    t, table,
    // Beats play themselves; stop at the next step that needs somebody.
    on(...stops) { for (let i = 0; i < 9 && t.phase === 'play' && !stops.includes(t.s.step); i++) table.skip(0); return go },
    write(...words) { go.on('write'); words.forEach((w, i) => w && table.act('p' + i, {name: 'word', value: w}, 0)); if (t.s.step === 'write') table.skip(0); return go },
    tap(...picks) { go.on('rope'); picks.forEach((w, i) => { const at = t.s.groups.findIndex(x => x.word === w); table.act('p' + i, {name: 'tap', value: 'w' + at}, 0) }); return go },
  }
  return go
}

test('ladder: the same thing written differently is the same word', () => {
  for (const [a, b] of [['SOFA', 'the couch'], ['Keys', 'his keys'], ['dancing', 'dance'], ['running', 'run'], ['mum', 'Mom'], ['11pm', '11'], ['two', '2'],
    ['brocoli', 'broccoli'], ['spagetti', 'spaghetti'], ['aaaah', 'aaaaaah'], ['doing the dishes', 'washing up'], ['Brussels sprouts', 'sprout'], ['sleeping', 'sleep']]) assert.ok(sameWord(a, b), `${a} / ${b}`)
  for (const [a, b] of [['butter', 'batter'], ['cat', 'car'], ['king', 'kin'], ['house', 'mouse'], ['spring', 'string'], ['', ''], ['!!', '??'], ['one', 'ten']]) assert.ok(!sameWord(a, b), `${a} / ${b}`)
})

test('ladder: near misses are a question for the table, not a match', () => {
  for (const [a, b] of [['car keys', 'keys'], ['chips', 'crisps'], ['bed', 'bedroom'], ['definitely', 'definately']]) { assert.ok(!sameWord(a, b), a); assert.ok(nearly(a, b), a) }
  for (const [a, b] of [['tin foil', 'metal'], ['no shoes', 'shoes off']]) assert.ok(nearly(a, b), a)
  const odd = ['wind', 'egg', 'record', 'a biscuit', 'kipper', 'keys']
  for (const a of odd) for (const b of odd) if (a !== b) assert.ok(!nearly(a, b, NAMES), `${a} / ${b}`)
})

test('ladder: one of you may call her NAN and another MY WIFE', () => {
  assert.ok(nearly('nan', 'my wife', NAMES))
  assert.ok(nearly('Bea', 'my sister', NAMES))
  for (const [a, b] of [['mum', 'dad'], ['Bea', 'Ana'], ['nan', 'my uncle']]) assert.ok(!nearly(a, b, NAMES), a)
  assert.ok(!nearly('nan', 'my wife'), 'only when a word may be a person')
})

test('ladder: groups come biggest first and show the commonest spelling', () => {
  const g = groupWords([['a', 'kipper'], ['b', 'couch'], ['c', 'Sofa'], ['d', 'sofa']])
  assert.deepEqual(g.map(x => [x.word, x.ids, x.also]), [['sofa', ['b', 'c', 'd'], ['couch']], ['kipper', ['a'], []]])
})

test('ladder: how many must match', () => {
  assert.deepEqual([3, 4, 5, 6, 7, 8].map(n => [needed(n, 1), needed(n, 10)]), [[2, 2], [2, 3], [2, 3], [3, 3], [3, 4], [3, 4]])
})

test('ladder: three of six hold the rung, and matching is remembered for the titles', () => {
  const go = sit(6).on('write')
  go.t.s.q.about = 'p1'
  const {t} = go.write('keys', 'my keys', 'KEYS', 'kipper', 'soup', 'soup').on('climb')
  assert.equal(t.s.h, 1)
  assert.deepEqual(t.s.hits, {p0: 1, p1: 1, p2: 1, p4: 1, p5: 1})
  assert.deepEqual(t.s.reads, {p0: 1, p2: 1})
  assert.deepEqual(t.s.solo, {p3: 1})
})

test('ladder: a rope saves the rung, then a miss without one costs a rung', () => {
  const go = sit(3).write('keys', 'keys', 'keys').write('hat', 'moon', 'despair')
  go.tap('moon', 'moon', 'despair').on('climb')
  assert.deepEqual([go.t.s.h, go.t.s.ropes, go.t.s.falls], [2, 1, 0])
  go.write('hat', 'moon', 'despair').tap('hat', 'moon', 'despair').on('fall')
  assert.deepEqual([go.t.s.h, go.t.s.ropes, go.t.s.falls, go.t.s.best], [1, 0, 1, 2])
  go.write('hat', 'moon', 'despair').on('fall')
  assert.deepEqual([go.t.s.h, go.t.s.falls], [0, 2])
})

test('ladder: one word from the whole table brings a rope back', () => {
  const go = sit(3).write('a goat', 'hat', 'moon').tap('hat', 'hat', 'hat').write('hat', 'hat', 'hat').on('climb')
  assert.equal(go.t.s.ropes, 2)
})

test('ladder: the table votes that two answers are the same thing, and sees the vote', () => {
  const go = sit(3).write('car keys', 'keys', 'kipper').on('same')
  assert.equal(go.t.s.pairs.length, 1)
  for (const id of ['p0', 'p1']) go.table.act(id, {name: 'agree', value: 'p0'}, 0)
  go.table.act('p2', {name: 'agree', value: 'no'}, 0)
  assert.equal(go.t.s.step, 'voted')
  assert.match(text(go.table.tv().body), /2 of 3 votes/)
  go.on('climb')
  assert.equal(go.t.s.h, 1)
})

test('ladder: a vote that is lost, or tied, changes nothing', () => {
  for (const votes of [['no', 'no', 'p0'], ['no', 'p0']]) {
    const go = sit(3).write('car keys', 'keys', 'kipper').on('same')
    votes.forEach((v, i) => go.table.act('p' + i, {name: 'agree', value: v}, 0))
    go.on('rope')
    assert.equal(go.t.s.groups.length, 3)
  }
})

test('ladder: no vote when nothing is close', () => {
  const go = sit(4).write('wind', 'egg', 'record', 'a biscuit')
  go.table.skip(0)
  assert.equal(go.t.s.step, 'rope')
})

test('ladder: the word of the person it is about gets a vote even when the rung holds', () => {
  const go = sit(4).on('write')
  Object.assign(go.t.s.q, {about: 'p3', who: false})
  go.write('nan', 'grandma', 'the vicar', 'my wife').on('same')
  for (const id of ['p0', 'p1', 'p2', 'p3']) go.table.act(id, {name: 'agree', value: 'p0'}, 0)
  go.on('climb')
  assert.deepEqual(go.t.s.wrote.won.map(x => x.n), [3])
  assert.equal(go.t.s.reads.p0, 1)
})

test('ladder: two words that both hold are both announced', () => {
  const go = sit(4).write('mountain', 'ladder', 'ladder', 'mountain').on('climb')
  const body = text(go.table.tv().body)
  assert.match(body, /mountain and ladder/)
  assert.match(body, /Two of you each/)
})

test('ladder: after a rope the phones talk about the rope', () => {
  const go = sit(3).write('hat', 'moon', 'despair').tap('moon', 'moon', 'despair').on('climb')
  assert.equal(go.table.phone('p0', 0).say, 'You and one other pulled on MOON')
  assert.equal(go.table.phone('p2', 0).say, 'You pulled on DESPAIR with all your might')
})

test('ladder: nobody is the subject twice until everybody has been once', () => {
  for (let n = 3; n <= 8; n++) for (let seed = 1; seed <= 6; seed++) {
    const go = sit(n, seed)
    for (let i = 0; i < 10; i++) {
      go.write(...Array(n).fill('hat'))
      const v = Object.values(go.t.s.stars)
      if (Math.max(...v) > 1) assert.equal(v.length, n)
    }
    const v = Object.values(go.t.s.stars)
    if (n === 4) assert.deepEqual(v, [1, 1, 1, 1])
    assert.ok(Math.max(...v) - (v.length < n ? 0 : Math.min(...v)) <= 1)
  }
})

test('ladder: three early falls bring a second ladder from the best height', () => {
  const go = sit(3)
  go.write('hat', 'hat', 'hat').write('hat', 'hat', 'hat')
  go.t.s.ropes = 0
  for (let i = 0; i < 3; i++) go.write('hat', 'moon', 'despair')
  go.on('again')
  assert.deepEqual([go.t.s.h, go.t.s.climb, go.t.s.falls, go.t.s.ropes], [2, 2, 0, 2])
})

test('ladder: ten rungs reach the moon and everybody wins', () => {
  const go = sit(4)
  for (let i = 0; i < 10; i++) go.write('hat', 'hat', 'hat', i ? 'hat' : 'trombone')
  go.on('moon')
  assert.equal(go.t.s.step, 'moon')
  go.on('titles')
  assert.match(text(go.table.tv().body), /Best mind-reader/)
  go.table.skip(0)
  assert.equal(go.t.last.winners.length, 4)
  assert.deepEqual(new Set(Object.values(go.t.last.points)), new Set([10]), 'one team, one height')
})

test('ladder: the TV says what was odd but not who wrote it', () => {
  const go = sit(4)
  go.on('write'); go.t.s.q.about = 'p0'
  go.write('hat', 'hat', 'hat', 'trombone')
  const body = text(go.table.tv().body)
  assert.match(body, /One of you wrote <b>trombone/)
  go.on('climb')
  assert.ok(!text(go.table.tv().body).includes('trombone'))
})

test('ladder: the last laugh goes to answers about people, and only to phones that wrote them', () => {
  const go = sit(4).on('write')
  go.t.s.q.about = 'p3'
  go.write('hat', 'hat', 'hat', 'nothing')
  go.on('write'); go.t.s.q.about = null
  go.write('hat', 'hat', 'moon', 'egg')
  go.on('write'); go.t.s.asked = 99
  go.write('hat', 'hat', 'hat', 'hat').on('album')
  assert.deepEqual(go.t.s.album.map(x => [x.word, x.by]), [['nothing', 'p3']])
  assert.equal(go.table.phone('p3', 0).say, 'One of these is yours')
  assert.equal(go.table.phone('p0', 0).say, undefined)
})

test('ladder: "me" means me, and someone who has gone home is not needed', () => {
  const go = sit(6).write('me')
  assert.equal(go.t.s.groups[0].word, 'ana')
  go.write('hat', 'hat', 'hat', 'hat'); go.on('write')
  assert.equal(go.t.s.q.need, needed(4, 1))
})

test('ladder: about nine minutes at the most, even when everything goes wrong', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const {log} = play(ladder, {n: 6, seed})
    const rungs = log.steps.filter(x => x === 'write').length
    assert.ok(rungs <= 14, `${rungs} rungs`)
  }
})

test('ladder: the cards', () => {
  const all = Object.values(ladder.decks).flat()
  assert.ok(all.length >= 260)
  assert.ok(all.filter(c => c.adult).length / all.length < .15)
  for (const [name, deck] of Object.entries(ladder.decks)) for (const c of deck) { assert.equal(c.t.includes('{name}'), name.endsWith('You'), c.t); assert.equal(c.t.startsWith('Who here'), name === 'who', c.t) }
})
