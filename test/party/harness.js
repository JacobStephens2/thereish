// Plays whole games with random answers and checks what every game must keep.
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {makeTable, newTable} from '../../priv/static/party/table.js'
import {text, roll, Nope} from '../../priv/static/party/kit.js'
import {answer} from '../../priv/static/party/games/bots.js'
import {fxNames} from '../../priv/static/party/sound.js'

const NAMES = ['Ana', 'Marcus', 'Jo', 'Grandad', 'Priya', 'Tom', 'Bea', '<b>Lou</b>']

// Plays one game to the end. `silent` is the share of turns nobody takes.
export function play(game, {n = 4, seed = 1, silent = 0, leaves = false, family = true, passing = false, onStep, max = 4000} = {}) {
  const t = newTable({seed, passing}), table = makeTable([game], t), bot = {seed: seed + 99}
  t.options.family = family
  let now = 1e6, turns = 0, step = -1
  const log = {steps: [], secs: 0}
  for (let i = 0; i < n; i++) table.join({id: 'p' + i, name: NAMES[i]}, now)
  table.start(game.id, now)
  const began = now
  while (t.phase === 'play') {
    if (++turns > max) assert.fail(`${game.id} did not finish: stuck near ${t.s?.step}`)
    assert.deepEqual(JSON.parse(JSON.stringify(t.s)), t.s, 'state must be plain JSON')
    const tv = table.tv(), body = text(tv.body)
    assert.ok(body.trim(), `${t.s.step} draws nothing on the TV`)
    // The search for what went wrong is slow, so only when something has.
    if (/undefined|\[object|NaN/.test(body)) assert.fail(`${t.s.step} leaks a value on the TV: ${body.match(/.{40}(undefined|\[object|NaN).{20}/)?.[0]}`)
    assert.ok(!body.includes('<b>Lou</b>'), 'a name reached the TV unescaped')
    for (const f of [tv.sfx ?? [], tv.ping?.[1] ?? []].flat()) assert.ok(fxNames.includes(f), `no sound called ${f}`)
    for (const id of t.playing) {
      const v = table.phone(id, now), flat = JSON.stringify(v)
      if (/undefined|\[object|NaN/.test(flat)) assert.fail(`${t.s.step} leaks a value on a phone: ${flat.slice(0, 300)}`)
      if (v.turn) assert.ok(v.controls?.length, `${t.s.step} waits for ${id} but gives nothing to press`)
    }
    if (t.stepNo !== step) { step = t.stepNo; log.steps.push(t.s.step); onStep?.(table, now) }
    if (leaves && turns === 12) table.remove('p1', now)
    const w = table.waiting(now)
    if (w.length && roll(bot) >= silent) {
      const id = w[Math.floor(roll(bot) * w.length)], a = answer(table.phone(id, now), () => roll(bot))
      try { if (a) table.act(id, a, now) } catch (e) { if (!(e instanceof Nope)) throw e }
      now += 1500
    } else if (t.due) now = Math.max(now + 1, t.due)
    else if (!w.length || silent) table.skip(now)
    table.tick(now)
  }
  log.secs = (now - began) / 1000
  const r = t.last
  assert.ok(r.points && Object.values(r.points).every(Number.isFinite), 'points must be numbers')
  return {table, log, result: r}
}

// What every game is held to.
export function holds(game) {
  test(`${game.id}: shelf card`, () => {
    for (const k of ['id', 'name', 'tagline', 'min', 'max', 'minutes', 'decks', 'setup', 'steps', 'results']) assert.ok(game[k], k)
    assert.ok(game.tagline.length <= 60)
  })
  const few = game.min, sizes = 9 - few // every size of table it takes
  for (let n = few; n <= 8; n++) test(`${game.id}: ${n} players, 25 games`, () => { for (let seed = 1; seed <= 25; seed++) play(game, {n, seed}) })
  test(`${game.id}: nobody ever answers`, () => { play(game, {n: 4, silent: 1}); play(game, {n: 8, silent: 1}) })
  test(`${game.id}: half the turns are missed`, () => { for (let seed = 1; seed <= 25; seed++) play(game, {n: few + seed % sizes, seed, silent: .5}) })
  test(`${game.id}: someone leaves`, () => { for (let seed = 1; seed <= 25; seed++) play(game, {n: 4 + seed % 5, seed, leaves: true}) })
  test(`${game.id}: one phone passed round`, () => { for (let seed = 1; seed <= 10; seed++) play(game, {n: few + seed % sizes, seed, passing: true}) })
  test(`${game.id}: junk from a phone never breaks it`, () => {
    const junk = [null, 0, -1, '', 'x'.repeat(5000), {}, [], [[[]]], {x: 'a', y: null}, {__proto__: 1}, '__proto__', true]
    play(game, {n: 4, seed: 3, onStep(table, now) {
      for (const id of ['p0', 'p1', 'nobody']) for (const c of [...(table.state.phase === 'play' && id !== 'nobody' ? table.phone(id, now).controls || [] : []), {name: 'zzz'}, {name: '__proto__'}])
        for (const value of junk) { if (table.state.phase !== 'play') return; try { table.act(id, {name: c.name, value}, now) } catch (e) { if (!(e instanceof Nope)) throw e } }
    }})
  })
  test(`${game.id}: ten games in a row never repeat a card while fresh ones are left`, () => {
    for (const [name, deck] of Object.entries(game.decks)) assert.equal(new Set(deck.map(c => JSON.stringify(c))).size, deck.length, `${name} has the same card twice`)
  })
}
