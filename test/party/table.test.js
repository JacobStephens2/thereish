import assert from 'node:assert/strict'
import {test} from 'node:test'
import {makeTable, newTable} from '../../priv/static/party/table.js'
import {Nope, html, text, line, plain, same} from '../../priv/static/party/kit.js'

const game = {
  id: 'toy', name: 'Toy', tagline: 'x', min: 3, max: 8, minutes: 1,
  decks: {cards: ['a', 'b', 'c', 'd', {adult: true, w: 'e'}]},
  setup: g => ({step: 'ask', got: {}, dealt: g.deal('cards', 2)}),
  steps: {
    ask: {
      secs: 60, wait: (s, g) => g.ids.filter(id => !(id in s.got)),
      act(s, g, id, {value}) { if (!value) throw new Nope('Say something.'); s.got[id] = value },
      next: () => 'show', phone: () => ({say: 'Well?', controls: [{kind: 'text', name: 'a'}]}), tv: () => ({body: 'ask'}),
    },
    show: {secs: 5, next: () => 'end', phone: () => ({}), tv: () => ({body: 'show'})},
  },
  results: (s, g) => ({points: Object.fromEntries(g.ids.map(id => [id, s.got[id] === 'win' ? 1 : 0]))}),
}
const seated = (n = 3) => {
  const t = newTable({seed: 5}), table = makeTable([game], t)
  for (let i = 0; i < n; i++) table.join({id: 'p' + i, name: 'N' + i}, 0)
  return {t, table}
}

test('the round moves on when the last answer is in, and not before', () => {
  const {t, table} = seated()
  table.start('toy', 0)
  table.act('p0', {value: 'x'}, 1); table.act('p1', {value: 'win'}, 2)
  assert.equal(t.s.step, 'ask')
  table.act('p2', {value: 'x'}, 3)
  assert.equal(t.s.step, 'show')
  table.tick(5002); assert.equal(t.phase, 'play')
  table.tick(5003); assert.equal(t.phase, 'over')
  assert.deepEqual(t.last.winners, ['p1'])
  assert.equal(t.wins.p1, 1)
})

test('the clock ends a round nobody finishes, and a relaxed table gets longer', () => {
  const {t, table} = seated()
  table.set('pace', 1.6)
  table.start('toy', 0)
  assert.equal(t.due, 96000)
  table.tick(95999); assert.equal(t.s.step, 'ask')
  table.tick(96000); assert.equal(t.s.step, 'show')
  assert.equal(t.due, 101000, 'a reveal beat does not stretch')
})

test('a phone that has gone holds nobody up for more than twenty seconds', () => {
  const {t, table} = seated()
  table.start('toy', 0)
  table.presence('p2', false, 1000)
  table.act('p0', {value: 'x'}, 2000); table.act('p1', {value: 'x'}, 2000)
  table.tick(20999); assert.equal(t.s.step, 'ask')
  table.tick(21000); assert.equal(t.s.step, 'show')
})

test('pausing keeps the time that was left', () => {
  const {t, table} = seated()
  table.start('toy', 0)
  table.pause(20000); table.tick(900000)
  assert.equal(t.s.step, 'ask')
  table.pause(900000)
  assert.equal(t.due, 940000)
})

test('a TV that restarts comes back to the same moment with the same time left', () => {
  const {t, table} = seated()
  table.start('toy', 0); table.act('p0', {value: 'win'}, 10000)
  const back = JSON.parse(JSON.stringify(t)), again = makeTable([game], back)
  again.resume(500000, 10000)
  assert.equal(back.due, 550000)
  for (const id of ['p0', 'p1', 'p2']) again.presence(id, true, 500000)
  assert.deepEqual(again.waiting(500001), t.playing.filter(id => id !== 'p0'))
})

test('a player on a new phone gets their seat, answers and wins back', () => {
  const {t, table} = seated()
  table.start('toy', 0); table.act('p1', {value: 'win'}, 1)
  assert.throws(() => table.join({id: 'thief', name: 'n1'}, 2), Nope, 'not while the first phone is here')
  table.presence('p1', false, 3)
  table.join({id: 'new', name: 'n1'}, 4)
  assert.equal(t.s.got.new, 'win')
  assert.ok(t.playing.includes('new') && !JSON.stringify(t).includes('"p1"'))
})

test('latecomers sit out one game and are in the next', () => {
  const {t, table} = seated()
  table.start('toy', 0)
  table.join({id: 'late', name: 'Late'}, 1)
  assert.throws(() => table.act('late', {value: 'x'}, 2), Nope)
  table.skip(3); table.skip(4)
  assert.equal(t.phase, 'over')
  assert.ok(t.players.some(p => p.id === 'late'))
})

test('someone who leaves mid-round is not waited for', () => {
  const {t, table} = seated(4)
  table.start('toy', 0)
  for (const id of ['p0', 'p1', 'p2']) table.act(id, {value: 'x'}, 1)
  table.remove('p3', 2)
  assert.equal(t.s.step, 'show')
})

test('cards do not repeat until the deck is empty, and family tables never see adult ones', () => {
  const {t, table} = seated()
  const seen = []
  for (let i = 0; i < 2; i++) { table.start('toy', 0); seen.push(...t.s.dealt); table.lobby() }
  assert.deepEqual([...seen].sort(), ['a', 'b', 'c', 'd'])
  for (let i = 0; i < 30; i++) { table.start('toy', 0); assert.ok(t.s.dealt.every(c => typeof c === 'string')); assert.equal(new Set(t.s.dealt).size, 2); table.lobby() }
  table.set('family', false)
  const all = []
  for (let i = 0; i < 6; i++) { table.start('toy', 0); all.push(...t.s.dealt); table.lobby() }
  assert.ok(all.some(c => c.adult))
})

test('eight seats, one of each name, no blank names', () => {
  const {table} = seated(8)
  assert.throws(() => table.join({id: 'x', name: 'Ninth'}, 0), Nope)
  const small = seated().table
  assert.throws(() => small.join({id: 'x', name: 'n0'}, 0), Nope)
  assert.throws(() => small.join({id: 'x', name: '  \u200b '}, 0), Nope)
  assert.throws(() => seated(2).table.start('toy', 0), Nope)
})

test('player text cannot become markup', () => {
  assert.equal(text(html`<b title="${'"><img onerror=x>'}">${['<i>', html`<u>${'&'}</u>`]}</b>`), '<b title="&quot;&gt;&lt;img onerror=x&gt;">&lt;i&gt;<u>&amp;</u></b>')
  assert.equal(line('  a\n\u202eb  '), 'a b')
})

test('matching ignores what a tired thumb changes and nothing more', () => {
  for (const [a, b] of [['Keys', 'key'], ['The Dishes', 'dish'], ['crème brûlée', 'Creme Brulee'], ['strawberries!', 'a strawberry'], ['boxes', 'box']]) assert.ok(same(a, b), `${a} ~ ${b}: ${plain(a)} / ${plain(b)}`)
  for (const [a, b] of [['bus', 'bu'], ['glass', 'glas'], ['cat', 'car'], ['', ''], ['...', '!']]) assert.ok(!same(a, b), `${a} !~ ${b}`)
})
