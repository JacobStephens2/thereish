import assert from 'node:assert/strict'
import {test} from 'node:test'
import {holds, play} from './harness.js'
import {makeTable, newTable} from '../../priv/static/party/table.js'
import {text, Nope} from '../../priv/static/party/kit.js'
import {cleanDrawing} from '../../priv/static/party/controls.js'
import game, {plan, compose, thumb} from '../../priv/static/party/games/octopus.js'
import {words, decks, bare, blend} from '../../priv/static/party/content/octopus.js'

holds(game)

const HALVES = ['top', 'bottom']
const ART = [[0, 14, 300, 200, 700, 800]]
// A table at the first drawing, and ways to push it along.
function sit(n, seed = 5, passing = false) {
  const t = newTable({seed, passing}), table = makeTable([game], t)
  let now = 1000
  for (let i = 0; i < n; i++) table.join({id: 'p' + i, name: 'P' + i}, now)
  table.start('octopus', now)
  const to = step => { for (let i = 0; i < 400 && t.phase === 'play' && t.s.step !== step; i++) { now = t.due ?? now; table.skip(now) } return t.s }
  const act = (id, name, value) => table.act(id, {name, value}, now)
  // Draws, and sticks on whatever false label is asked for.
  const paint = id => { act(id, 'art', ART); if (table.phone(id, now).controls?.[0]?.name === 'label') act(id, 'label', 'umpteen ' + id) }
  const pick = (c, h, right) => right ? bare(c[h].word) : c[h].options.find(o => o !== bare(c[h].word))
  return {t, table, to, act, pick, paint, phone: id => table.phone(id, now)}
}

test('octopus: everyone draws one half in every delivery, and never both halves of one creature', () => {
  for (const passing of [false, true]) for (let n = 3; n <= 8; n++) {
    const ids = Array.from({length: n}, (_, i) => 'p' + i), {waves, creatures} = plan(ids, passing)
    assert.equal(waves, passing ? 2 : {3: 4, 4: 3, 6: 3}[n] ?? 2)
    for (let w = 1; w <= waves; w++) {
      const by = creatures.flatMap(c => HALVES.filter(h => c[h].wave === w).map(h => c[h].by))
      assert.deepEqual(by.sort(), ids, `${n} players, delivery ${w}`)
    }
    for (const c of creatures) { assert.notEqual(c.top.by, c.bottom.by); assert.ok(c.top.wave <= c.bottom.wave) }
    assert.equal(new Set(creatures.map(c => c.top.by + c.bottom.by)).size, creatures.length, 'no pair makes the same thing twice')
    if (waves % 2 === 0) for (const id of ids) assert.equal(creatures.filter(c => c.top.by === id).length, waves / 2)
  }
})

test('octopus: guesses and drawings pay 100 for each right half', () => {
  const {t, to, act, pick, phone, paint} = sit(4)
  to('draw')
  for (const id of t.playing) paint(id)
  const s = to('guess'), c = s.creatures[s.at], a = c.top.by, b = c.bottom.by, [x, y] = t.playing.filter(id => id !== a && id !== b)
  assert.deepEqual(phone(a).controls.map(k => k.name), ['bottom'], 'an artist is asked only about the other half')
  assert.deepEqual(phone(x).controls.map(k => k.name), HALVES)
  assert.throws(() => act(a, 'top', pick(c, 'top', true)), Nope, 'nobody guesses at their own half')
  assert.throws(() => act(x, 'top', 'a word that was never offered'), Nope)
  act(a, 'bottom', pick(c, 'bottom', true))
  act(b, 'top', pick(c, 'top', false))
  for (const h of HALVES) act(x, h, pick(c, h, true))
  // y changes their mind about the top, then never gets to the bottom.
  act(y, 'top', pick(c, 'top', false)); act(y, 'top', pick(c, 'top', true))
  assert.equal(t.s.step, 'guess')
  to('pile')
  assert.equal(t.s.step, 'pile')
  // a: one right guess, and the top was known by x and y. b: wrong, and the
  // bottom was known by a and x. x: both. y: the top.
  assert.deepEqual(t.s.points, {[a]: 300, [b]: 200, [x]: 200, [y]: 100})
  to('truth')
  assert.deepEqual([a, b, x, y].map(id => phone(id).say), ['+300', '+200', '+200', '+100'])
})

test('octopus: taking one home is for love: it pays nothing, names the favourite, and your own are greyed out', () => {
  const {t, to, act, phone, paint} = sit(4)
  for (let w = 1; w <= 3; w++) { while (t.s.wave < w || t.s.step !== 'draw') to(t.s.step === 'draw' ? 'till' : 'draw'); for (const id of t.playing) paint(id) }
  const s = to('buy'), pet = s.creatures[0], fans = t.playing.filter(id => id !== pet.top.by && id !== pet.bottom.by)
  assert.deepEqual(s.points, {}, 'nobody guessed')
  for (const id of t.playing) {
    const own = s.creatures.findIndex(c => c.top.by === id), {options} = phone(id).controls[0]
    assert.equal(options.length, 6)
    assert.equal(options.filter(o => !o.off).length, 3, 'everyone has the same number to choose from')
    assert.ok(options.every(o => !!o.off === (o.sub === 'Half yours')))
    assert.throws(() => act(id, 'pet', 'c' + own), Nope)
    act(id, 'pet', fans.includes(id) ? 'c0' : options.find(o => !o.off).id)
  }
  assert.equal(t.s.step, 'sold')
  assert.deepEqual(t.s.points, {})
  to('prizes')
  assert.deepEqual(s.prizes.map(p => p.pid).sort(), [...t.playing].sort(), 'a rosette each')
  for (const id of [pet.top.by, pet.bottom.by]) assert.equal(phone(id).say, 'Best in Show')
})

test('octopus: with too few others to choose from, you may take your own', () => {
  const {t, to, act, paint} = sit(3, 5, true)
  to('draw'); for (const id of [...t.playing]) paint(id)
  to('till'); to('draw'); for (const id of [...t.playing]) paint(id)
  const s = to('buy'), me = t.playing[0], k = s.creatures.findIndex(c => c.top.by === me)
  act(me, 'pet', 'c' + k)
  to('sold')
  assert.deepEqual(t.s.points, {})
})

test('octopus: the shop makes up a missing half, names the creature after it, and pays nothing for it', () => {
  const {t, table, to, act, phone, paint} = sit(4)
  to('draw')
  const c = t.s.creatures.find(c => c.wave === 1), a = c.top.by, b = c.bottom.by
  assert.throws(() => act(a, 'art', []), Nope)
  assert.throws(() => act(a, 'art', [[7, 46, 1, 1, 900, 900]]), Nope, 'white on white is blank')
  paint(a)
  const s = to('join')
  assert.match(text(table.tv().body), /Here is a cart/)
  table.skip(1e9)
  assert.equal(s.step, 'guess')
  assert.equal(phone(a).controls, undefined)
  assert.deepEqual(phone(b).controls.map(k => k.name), ['top'])
  act(b, 'top', bare(c.top.word))
  to('truth')
  assert.deepEqual(s.points, {[a]: 100, [b]: 100})
  assert.equal(phone(a).say, '+100')
  assert.match(text(table.tv().body), /half cart/)
  assert.match(text(table.tv().body), /It got away/)
  assert.match(phone(a).hint, /^\+100 because 1 person knew yours was .+\.$/)
  // The other tank had nothing in it at all: shown, but with nothing to guess.
  table.skip(1e9)
  assert.match(text(table.tv().body), /a bag on a cart/)
  table.skip(1e9); table.skip(1e9)
  assert.equal(s.step, 'truth')
  assert.equal(s.points[a], 100)
})

test('octopus: a delivery nobody draws is laughed off', () => {
  const {t, table, to} = sit(4)
  to('draw'); table.skip(1e9)
  assert.equal(t.s.step, 'none')
  table.skip(1e9)
  assert.equal(t.s.step, 'draw')
  assert.deepEqual(t.s.points, {})
})

test('octopus: the till explains every point, and the reasons add up', () => {
  for (let seed = 1; seed <= 20; seed++) {
    let before = {}
    play(game, {n: 3 + seed % 6, seed, silent: seed % 3 ? 0 : .3, onStep(table) {
      const {s} = table.state
      if (s.step !== 'till') return
      const body = text(table.tv().body)
      for (const id of table.state.playing) {
        const got = Object.values(s.gains[id] || {}).reduce((a, b) => a + b, 0) * 100
        assert.equal((before[id] || 0) + got, s.points[id] || 0)
      }
      assert.equal(body.match(/<output>/g).length, table.state.playing.length)
      before = {...s.points}
    }})
  }
})

test('octopus: one half always has a face or legs, and only people have waists', () => {
  const last = new Set()
  for (let seed = 1; seed <= 30; seed++) play(game, {n: 3 + seed % 6, seed, passing: seed % 7 === 0, onStep(table, now) {
    const {s, playing} = table.state
    for (const c of s.creatures) if (c.top.word && c.bottom.word) {
      assert.ok(c.top.kind !== 'thing' || c.bottom.kind !== 'thing', c.top.word + ' on ' + c.bottom.word)
      if (c.wave === s.waves) { assert.equal(c.bottom.kind, 'odd'); if (!c.held) assert.equal(c.top.kind, 'odd') } else last.add(c.top.kind + c.bottom.kind)
    }
    if (s.step === 'draw') for (const id of playing) {
      const v = table.phone(id, now), half = s.creatures.flatMap(c => HALVES.map(h => c[h])).find(p => p.wave === s.wave && p.by === id)
      assert.equal(/waist/.test(v.hint), half.kind === 'person', v.say)
      assert.equal(v.controls.at(-1).inks, undefined, 'colours come in the same order everywhere')
    }
  }})
  assert.ok(last.size >= 4)
})

test('octopus: at an odd table the spare top comes back in the next delivery', () => {
  const {t, to, act, paint} = sit(5)
  to('draw'); for (const id of t.playing) paint(id)
  assert.equal(t.s.creatures.filter(c => c.wave === 1).length, 2)
  to('truth'); to('draw'); for (const id of t.playing) paint(id)
  assert.equal(t.s.creatures.filter(c => c.held && c.top.art.length && c.bottom.art.length).length, 1)
})

test('octopus: the halves meet at the waist wherever they were drawn', () => {
  const c = {top: {art: [[0, 20, 100, 100, 300, 500]]}, bottom: {art: [[0, 20, 700, 600, 900, 990]]}}
  const m = compose(c, HALVES)
  // Both are small, so both grow: 420 tall (400 and a brush width) becomes 620.
  assert.ok(Math.abs(m.top.k - 620 / 420) < 1e-9)
  assert.ok(Math.abs(510 * m.top.k + m.top.dy) < 1e-9, 'the lowest ink of the top sits on the join')
  assert.ok(Math.abs(590 * m.bottom.k + m.bottom.dy) < 1e-9, 'the highest ink of the bottom sits on the join')
  assert.equal(compose({top: {art: []}, bottom: {art: []}}, HALVES).up, 0)
  const big = Array.from({length: 200}, (_, k) => [k % 8, 14, ...Array.from({length: 600}, (_, i) => (i * 37 + k * 11) % 1000)])
  const small = thumb({top: {art: big}, bottom: {art: big}})
  assert.ok(JSON.stringify(small).length < 12000, 'a phone is sent eight of these')
  assert.deepEqual(cleanDrawing(small), small)
})

test('octopus: the stock', () => {
  assert.ok(words.length >= 160)
  assert.equal(new Set(words.map(w => w.word)).size, words.length)
  assert.ok(words.filter(w => w.adult).length <= words.length * .15)
  for (const w of words) {
    assert.ok(w.top.length || w.bottom.length, w.word)
    if (w.top.length) assert.match(w.start, /[a-z][^aeiou]$/i, w.word)
    if (w.bottom.length) assert.match(w.end, /^[aeiou]/, w.word)
    for (const h of HALVES) if (w[h].length) {
      assert.equal(new Set([bare(w.word), ...w[h]]).size, 6, `${w.word}, ${h}`)
      for (const x of w[h]) assert.ok(x.length <= 30, x)
    }
  }
  for (const d of Object.values(decks)) assert.ok(d.filter(c => !c.adult).length >= 20)
  // Four consonants in a row cannot be said, but for the few that are English.
  for (const a of decks.top_animal.concat(decks.top_person, decks.top_thing, decks.top_odd)) for (const b of decks.bottom_animal.concat(decks.bottom_person, decks.bottom_thing, decks.bottom_odd)) assert.doesNotMatch(blend(a, b).replace(/rkscr|ckst|ckch/g, ''), /[bcdfghjklmnpqrstvwxz]{4}|(.)\1\1/i)
  assert.equal(blend({part: 'Goos'}, {part: 'opus'}), 'Goosopus')
  assert.equal(blend({part: 'Lobster'}, {part: 'ermaid'}), 'Lobstermaid')
  assert.equal(blend({part: 'Pood'}, {part: 'icken'}), 'Pood-icken')
})

test('octopus: no word is used twice in a game', () => {
  for (let seed = 1; seed < 30; seed++) play(game, {n: 3 + seed % 6, seed, onStep: table => { const u = table.state.s.used; assert.equal(new Set(u).size, u.length) }})
})

test('octopus: early finishers write a sign, which hangs on a creature they had no part in', () => {
  const {t, table, to, act, phone, paint} = sit(4)
  to('draw')
  const c = t.s.creatures[0], me = t.playing.find(id => id !== c.top.by && id !== c.bottom.by)
  assert.throws(() => act(me, 'sign', 'Bites'), Nope, 'draw first')
  act(me, 'art', ART)
  assert.deepEqual(phone(me).controls.map(k => k.name), ['label'])
  act(me, 'label', 'a small boat')
  assert.deepEqual(phone(me).controls.map(k => k.name), ['sign'])
  assert.throws(() => act(me, 'sign', '  '), Nope)
  act(me, 'sign', 'Never   let it <b>drive</b>' + 'x'.repeat(99))
  assert.throws(() => act(me, 'sign', 'Again'), Nope)
  assert.equal(phone(me).controls, undefined)
  for (const id of t.playing) if (id !== me) paint(id)
  assert.equal(t.s.step, 'first')
  const at = t.s.creatures.find(x => x.signs?.length)
  while (t.s.creatures[t.s.at] !== at) to('first')
  assert.match(text(table.tv().body), /Never let it &lt;b&gt;drive/)
  assert.ok(at.signs[0].words.length <= 56)
  assert.ok(at.top.by !== me && at.bottom.by !== me)
})

test('octopus: a false label goes among the answers and pays whoever wrote it', () => {
  const {t, to, act, phone, paint} = sit(4)
  const s = to('draw'), c = s.creatures.find(c => c.wave === 1), a = c.top.by, b = c.bottom.by, [x, y] = t.playing.filter(id => id !== a && id !== b)
  act(a, 'art', ART)
  const word = bare(c.top.word)
  for (const no of ['', ' ?! ', word, c.top.word.toUpperCase() + '!', 'a red ' + word]) assert.throws(() => act(a, 'label', no), Nope, no)
  const before = c.top.options.length
  act(a, 'label', '  The Wet   UMBRELLA. ')
  assert.equal(c.top.options.length, before, 'it takes the place of a wrong answer')
  assert.ok(c.top.options.includes('wet umbrella') && c.top.options.includes(word))
  assert.throws(() => act(a, 'label', 'another'), Nope)
  for (const id of [b, x, y]) paint(id)
  to('guess'); while (s.creatures[s.at] !== c) { to('truth'); to('guess') }
  act(x, 'top', 'wet umbrella'); act(y, 'top', word)
  to('truth')
  assert.deepEqual(s.points, {[a]: 300, [y]: 100})
  assert.match(phone(a).hint, /fell for wet umbrella/)
})

test('octopus: halves meet at the marks, whatever sticks out beside them', () => {
  const c = {top: {art: [[0, 10, 350, 980, 400, 300], [0, 10, 650, 980, 600, 300], [0, 10, 650, 900, 980, 900]]}, bottom: {art: [[0, 10, 350, 10, 350, 900], [0, 10, 650, 10, 650, 900]]}}
  const m = compose(c, HALVES)
  assert.equal(m.top.dx, -500 * m.top.k)
  assert.equal(m.bottom.dx, -500 * m.bottom.k)
})

test('octopus: a lie pays nothing when nobody knew the truth, and near-copies of the truth are refused', () => {
  const {t, to, act, paint} = sit(4)
  const s = to('draw'), c = s.creatures.find(c => c.wave === 1), a = c.top.by, [x, y] = t.playing.filter(id => id !== a && id !== c.bottom.by)
  Object.assign(c.top, {word: 'a centipede in slippers', options: ['centipede in slippers', 'zipper', 'hula dancer', 'row of buses', 'piano']})
  act(a, 'art', ART)
  assert.throws(() => act(a, 'label', 'millipede in slippers'), Nope)
  act(a, 'label', 'hula girls')
  assert.ok(c.top.options.includes('hula dancer') || c.top.options.includes('hula girls'))
  for (const id of t.playing) if (id !== a) paint(id)
  to('guess'); while (s.creatures[s.at] !== c) { to('truth'); to('guess') }
  const before = s.points[a] || 0
  act(x, 'top', 'hula girls'); act(y, 'top', 'hula girls')
  to('truth')
  assert.equal(s.points[a] || 0, before)
})

test('octopus: three people can take any creature home, so there can be a favourite', () => {
  const {t, to, act, phone, paint} = sit(3)
  for (let w = 1; w <= 4; w++) { while (t.s.wave < w || t.s.step !== 'draw') to(t.s.step === 'draw' ? 'till' : 'draw'); for (const id of t.playing) paint(id) }
  const s = to('buy')
  for (const id of t.playing) { assert.ok(phone(id).controls[0].options.every(o => !o.off)); act(id, 'pet', 'c0') }
  to('prizes')
  assert.equal(s.prizes.filter(p => p.title === 'Best in Show').length, 2)
})
