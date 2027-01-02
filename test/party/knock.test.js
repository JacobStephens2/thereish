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
  const s = () => t.s
  const to = step => { for (let i = 0; i < 9 && t.s.step !== step; i++) table.skip(0) }
  const ghosts = () => t.s.jobs[t.s.i].ghosts
  const living = () => t.playing.filter(id => !ghosts().includes(id))
  const act = (id, name, value = true) => table.act(id, {name, value}, 0)
  const phone = id => table.phone(id, 0)
  const marks = () => phone(ghosts()[0]).controls[0].marks
  const touch = (id, i, more = {rest: true}) => act(id, 'spoon', {x: marks()[i].x, y: marks()[i].y, ...more})
  const land = (...list) => { for (const i of list) for (const id of ghosts()) touch(id, i) }
  const pet = id => s().board.indexOf(s().pets[id])
  // Pictures nobody has a stake in.
  const plain = () => s().board.map((_, i) => i).filter(i => !Object.values(s().pets).includes(s().board[i]))
  const say = (id, how) => how in {far: 1, daft: 1, rude: 1} ? act(id, 'no', how) : act(id, how)
  const shout = (id, how, by = ghosts()[0]) => { act(id, 'buzz'); say(by, how) }
  const tv = () => text(table.tv().body)
  if (!passing) to('haunt')
  return {t, table, to, act, ghosts, living, marks, touch, land, pet, plain, shout, phone, tv, s}
}

test('two ghosts, or one of three, everybody equally often, and from five players up never twice running', () => {
  for (let n = 3; n <= 8; n++) {
    const {jobs} = sit(n).t.s, turns = {}
    jobs.forEach(({ghosts}, i) => {
      assert.equal(new Set(ghosts).size, n === 3 ? 1 : 2)
      for (const id of ghosts) { turns[id] = (turns[id] || 0) + 1; if (n > 4) assert.ok(!jobs[i + 1]?.ghosts.includes(id)) }
    })
    assert.equal(Object.keys(turns).length, n)
    assert.equal(new Set(Object.values(turns)).size, 1)
    assert.ok(jobs.length >= 5 && jobs.length <= 8)
    assert.deepEqual([...new Set(jobs.map(j => j.level))].sort(), [0, 1, 2])
  }
})

test('the room sees the tug and never which pictures it is between', () => {
  // Every pair of pictures that differ, on any side of the table, looks like one of three leans.
  const seen = new Set(), x = sit(4), [a, b] = x.ghosts(), fresh = structuredClone(x.t.s)
  const from = (...list) => { x.t.s = structuredClone(fresh); list.forEach((i, k) => x.touch(k ? b : a, i)); return x.tv() }
  for (let i = 0; i < 20; i++) for (let k = 0; k < 20; k++) if (i !== k) { seen.add(from(i, k)); assert.deepEqual(x.s().trail, []) }
  assert.ok(seen.size <= 3, `${seen.size} different sights`)
  assert.match([...seen][0], /taut/)
  assert.equal(new Set(Array.from({length: 20}, (_, i) => from(i))).size, 1, 'one ghost alone shows only that it pulls')
  // The other ghost does see it, and where to go to agree.
  from(9, 12)
  assert.ok(x.phone(a).live.dots.some(d => d.kind === 'ring'))
  assert.throws(() => x.touch(x.living()[0], 0), /alive/)
})

test('it lands, once, when both rest on one picture', () => {
  const x = sit(4), [a, b] = x.ghosts()
  x.touch(a, 5); x.touch(b, 5, {})
  assert.equal(x.s().on, null, 'passing over is not resting')
  x.touch(b, 5)
  assert.deepEqual([x.s().on, x.s().trail, x.phone(a).live.beat], [5, [5], 1])
  const {ping} = x.table.tv()
  assert.equal(ping[1], 'knock')
  x.touch(a, 5, {}); x.touch(a, 5)
  assert.deepEqual([x.s().trail, x.table.tv().ping], [[5], ping], 'fidgeting on it is not a second landing')
  x.touch(a, 7, {})
  assert.equal(x.s().on, null, 'either of them can lift it')
  x.land(7, 5)
  assert.deepEqual(x.s().trail, [5, 7], 'an old picture costs nothing and counts for nothing')
})

test('each picture that lands makes the word worth less, and six is all there are', () => {
  const x = sit(4), worth = []
  for (const i of x.plain().slice(0, 8)) { if (x.s().trail.length < 6) x.land(i); worth.push(Number(x.tv().match(/Worth<b>(\d+)/)[1])) }
  assert.deepEqual(worth, [300, 260, 220, 180, 140, 100, 100, 100])
  assert.equal(x.phone(x.ghosts()[0]).controls, undefined)
  x.act(x.ghosts()[0], 'spoon', {x: .5, y: .11, rest: true})
  assert.equal(x.s().trail.length, 6)
})

test('a ghost whose partner never turns up can land it alone', () => {
  const x = sit(4), [a] = x.ghosts()
  for (const i of [0, 1, 2, 3, 4]) x.touch(a, i)
  assert.deepEqual(x.s().trail, [], 'not while the other may still be reading')
  x.touch(a, 7)
  assert.deepEqual(x.s().trail, [7])
})

test('a partner who leaves in the middle of a word leaves the other able to land it', () => {
  for (const leave of [(x, id) => x.table.presence(id, false, 0), (x, id) => x.table.remove(id, 0)]) {
    const x = sit(4), [a, b] = x.ghosts()
    x.touch(b, 9); x.touch(a, 5)
    leave(x, b)
    for (const i of [6, 7, 8, 5, 6, 7, 8, 5, 6]) x.touch(a, i)
    assert.equal(x.s().on, 6)
    if (x.t.players.some(p => p.id === b)) { x.table.presence(b, true, 0); x.touch(b, 9); assert.equal(x.s().on, null, 'and back again') }
  }
})

test('dragging redraws no phone, tells only the ghosts, and phones and TV agree where things lie', () => {
  const x = sit(4), [a, b] = x.ghosts(), [c] = x.living()
  const still = () => { const {live, ...view} = x.phone(a); return JSON.stringify([view, x.phone(c)]) }
  const before = still(), told = new Set()
  for (let i = 0; i < 40; i++) { x.act(i % 2 ? a : b, 'spoon', {x: i / 40, y: .3}); told.add(JSON.stringify(x.phone(a).live)) }
  assert.equal(still(), before)
  assert.ok(told.size > 5 && told.size < 30, `${told.size} updates`)
  assert.equal(x.phone(c).live, undefined)
  const places = [...x.tv().matchAll(/class="m [^"]*" style="left:([\d.]+)%;top:([\d.]+)%"/g)].map(m => [Number(m[1]) / 100, Number(m[2]) / 100])
  assert.equal(places.length, 20)
  x.marks().forEach((m, i) => assert.ok(Math.hypot(m.x - places[i][0], m.y - places[i][1]) < 1e-9))
})

test('tap, then shout: one go for each picture, and the first tap has the floor', () => {
  const x = sit(5), [a, b] = x.ghosts(), [c, d, e] = x.living()
  assert.throws(() => x.act(c, 'buzz'), /next picture/, 'there is nothing to go on yet')
  assert.throws(() => x.act(a, 'buzz'), /ghost/)
  x.land(x.plain()[0])
  x.act(c, 'buzz')
  assert.throws(() => x.act(d, 'buzz'), /first/)
  assert.match(x.phone(a).say, /Did Name\d say it/)
  const {trail} = x.s()
  for (const id of [a, b]) x.act(id, 'spoon', {x: .9, y: .89, rest: true})
  assert.deepEqual(x.s().trail, trail, 'the spoon stops for a shout')
  assert.throws(() => x.act(c, 'no', 'rude'), /alive/)
  x.act(b, 'no', 'rubbish'); assert.equal(x.s().buzz, c)
  x.act(b, 'no', 'daft')
  assert.match(x.tv(), /Daft, Name/)
  assert.deepEqual([x.s().step, x.s().spent, x.s().buzz], ['haunt', [c], null])
  assert.throws(() => x.act(c, 'buzz'), /next picture/)
  x.shout(d, 'nearly')
  assert.match(x.tv(), /Nearly, Name/)
  assert.ok(x.phone(e).controls.some(k => k.name === 'buzz'))
  x.land(x.plain()[1])
  assert.ok(x.phone(c).controls.some(k => k.name === 'buzz'), 'a new picture, a new go')
})

test('the word found pays the price of the candle, half to each ghost, and for a silly picture that landed', () => {
  for (const n of [4, 8]) {
    const x = sit(n), [a, b] = x.ghosts(), [c] = x.living()
    x.land(x.plain()[0], x.pet(a), x.plain()[1])
    x.shout(c, 'yes', b)
    assert.equal(x.s().step, 'freed')
    assert.deepEqual([a, b, c].map(id => x.s().points[id]), [160, 110, 220])
    assert.match(x.tv(), /silly one/)
  }
})

test('a silly picture pays nothing if the word is never found', () => {
  const x = sit(4), [a, b] = x.ghosts()
  x.land(x.pet(a), x.pet(b)); x.table.skip(0)
  assert.equal(x.s().step, 'lost')
  assert.ok(Object.values(x.s().points).every(n => n === 0))
  assert.match(x.tv(), /nothing for the silly ones/)
  assert.deepEqual([x.s().sneaks[a], x.s().sneaks[b]], [1, 1], 'but it counts towards the slyest')
})

test('no ghost ever gets more for a word than whoever found it', () => {
  for (let landed = 1; landed <= 6; landed++) {
    const x = sit(4), [a, b] = x.ghosts(), [c] = x.living()
    x.land(...[x.pet(a), x.pet(b), ...x.plain()].slice(0, landed)); x.shout(c, 'yes')
    assert.ok([a, b].every(id => x.s().points[id] <= x.s().points[c]), `${landed} landed`)
  }
})

test('three players: two race, and every second picture is one of three that Aunt Maud wants', () => {
  for (let seed = 1; seed < 30; seed++) {
    const x = sit(3, {seed}), [a] = x.ghosts(), [c] = x.living(), {help} = x.s().jobs[0], spot = k => x.s().board.indexOf(k)
    assert.equal(x.living().length, 2)
    const pets = () => x.phone(a).live.dots.filter(d => d.kind === 'pet')
    assert.equal(pets().length, 0)
    x.touch(a, spot(help[0]))
    assert.deepEqual(x.s().trail, [spot(help[0])])
    x.touch(a, spot(help[0]))
    assert.equal(x.s().on, spot(help[0]), 'lifting the finger does not pull it off')
    assert.equal(pets().length, 3)
    assert.match(x.phone(a).title, /Maud/)
    x.touch(a, spot(help[1]))
    assert.deepEqual([x.s().trail.length, x.s().on, x.s().taut], [1, null, true], 'she will not have it')
    const [hers] = x.s().hers[0]
    assert.ok(!help.includes(hers))
    x.touch(a, spot(hers)); x.touch(a, spot(help[1]))
    assert.deepEqual(x.s().trail, [help[0], hers, help[1]].map(spot))
    assert.ok(!x.tv().includes('’s</span>'), 'the room is not told which were hers')
    x.shout(c, 'yes')
    assert.match(x.tv(), /Aunt Maud’s/)
    assert.deepEqual([x.s().points[a], x.s().points[c]], [110, 220])
  }
})

test('nearly on the last picture is worth one more go', () => {
  const x = sit(4), [c, d] = x.living()
  x.land(...x.plain().slice(0, 6)); x.act(d, 'blank')
  x.shout(c, 'nearly')
  assert.deepEqual([x.s().step, x.s().spent], ['haunt', [d]])
  x.shout(c, 'nearly')
  assert.equal(x.s().step, 'lost')
})

test('a silly picture helps nobody, is never a giveaway, and only its own ghost is told', () => {
  for (let seed = 1; seed < 40; seed++) {
    const x = sit(4, {seed}), {help, bar} = x.s().jobs[0], [a, b] = x.ghosts(), {pets, board} = x.s()
    assert.equal(new Set(board).size, 20)
    assert.ok(help.every(k => board.includes(k)) && bar.every(k => !board.includes(k)))
    for (const k of Object.values(pets)) assert.ok(board.includes(k) && !help.includes(k))
    assert.notEqual(pets[a], pets[b])
    assert.ok(x.phone(a).title.includes(symbols[pets[a]][0]) && !x.phone(a).title.includes(symbols[pets[b]][0]))
  }
})

test('after the last picture the word is lost once everybody has had a go, or has none to take', () => {
  const x = sit(4), [c, d] = x.living()
  x.land(...x.plain().slice(0, 6))
  x.shout(c, 'rude')
  assert.equal(x.s().step, 'haunt')
  x.act(d, 'blank')
  assert.equal(x.s().step, 'lost')
  assert.match(x.tv(), /: rude/, 'and the bad shout is remembered')
})

test('time running out on a shout still gets it an answer', () => {
  for (const [how, step] of [['yes', 'freed'], ['no', 'lost']]) {
    const x = sit(4), [c] = x.living()
    x.land(x.plain()[0]); x.act(c, 'buzz'); x.table.tick(1e9)
    assert.equal(x.s().step, 'judge')
    how === 'no' ? x.act(x.ghosts()[1], 'no', 'far') : x.act(x.ghosts()[1], how)
    assert.equal(x.s().step, step)
  }
  const x = sit(4)
  x.land(x.plain()[0]); x.act(x.living()[0], 'buzz'); x.table.tick(1e9); x.table.tick(2e9)
  assert.equal(x.s().step, 'lost')
})

test('handing the word to somebody else takes both ghosts, and nothing is paid twice', () => {
  const x = sit(5), [c, d, e] = x.living(), [a, b] = x.ghosts(), points = () => [c, d, e, a, b].map(id => x.s().points[id])
  x.land(x.pet(a)); x.shout(c, 'yes')
  assert.deepEqual(x.phone(a).controls[0].options.map(o => o.id), [d, e])
  assert.throws(() => x.act(c, 'instead', d), /alive/)
  x.act(a, 'instead', d)
  assert.deepEqual(points(), [300, 0, 0, 200, 150], 'one is not enough')
  assert.match(x.phone(b).controls[0].label, /says .* said it first/)
  x.act(b, 'instead', e)
  assert.deepEqual(points(), [300, 0, 0, 200, 150], 'nor two who differ')
  x.act(b, 'instead', d)
  assert.deepEqual(points(), [0, 300, 0, 200, 150])
  assert.deepEqual([x.s().freed, x.s().sneaks[a]], [1, 1])
  x.act(a, 'instead', c); x.act(b, 'instead', c)
  assert.deepEqual(points(), [300, 0, 0, 200, 150], 'and back again')
})

test('a ghost alone can change its mind, and back', () => {
  const x = sit(3), [c, d] = x.living(), [a] = x.ghosts()
  x.land(x.plain()[0]); x.shout(c, 'yes'); x.act(a, 'instead', d)
  assert.deepEqual([c, d].map(id => x.s().points[id]), [0, 300])
  x.act(a, 'instead', c)
  assert.deepEqual([c, d].map(id => x.s().points[id]), [300, 0])
})

test('the ending says who won and who was slyest', () => {
  const x = sit(4), [c] = x.living(), [a] = x.ghosts()
  x.land(x.pet(a), x.plain()[0]); x.shout(c, 'rude'); x.land(x.plain()[1]); x.shout(c, 'yes')
  x.s().i = x.s().jobs.length - 1
  x.to('dawn')
  assert.match(x.tv(), /1 of 6 words found/)
  assert.match(x.tv(), /Slyest ghost/)
  x.table.skip(0)
  assert.equal(x.t.phase, 'over')
  assert.equal(x.t.last.lines.length, 2)
})

test('a night with no word found has no winner', () => {
  const x = sit(4)
  for (let i = 0; i < 40 && x.t.phase === 'play'; i++) x.table.skip(0)
  assert.deepEqual([x.t.phase, x.t.last.winners, x.t.last.title], ['over', [], 'Nobody found a word'])
})

test('one phone: the word is shown only to the ghost, the table to everyone, and names are pressed', () => {
  const x = sit(3, {passing: true})
  x.to('peek')
  const [a] = x.ghosts(), word = x.s().jobs[0].word
  assert.match(x.phone(a).say, new RegExp(word, 'i'))
  assert.ok(!x.tv().includes(word))
  x.act(a, 'ready')
  assert.equal(x.s().step, 'haunt')
  assert.ok(!JSON.stringify(x.phone(a)).toUpperCase().includes(word.toUpperCase()))
  x.touch(a, 3); x.touch(a, 4)
  assert.deepEqual(x.s().trail, [3, 4])
  assert.deepEqual(x.table.waiting(0), [a], 'nobody else is handed the phone')
  x.act(a, 'who', x.living()[0])
  assert.equal(x.s().step, 'freed')
})

test('the living never see the word before it is found, nor how many words it is', () => {
  for (let seed = 1; seed < 20; seed++) {
    const x = sit(6, {seed}), word = x.s().jobs[0].word
    assert.ok(!x.tv().includes(word) && !/(one|two|three) words?/.test(x.tv()))
    for (const id of x.living()) assert.ok(!JSON.stringify(x.phone(id)).toUpperCase().includes(word.toUpperCase()))
  }
})

// Pictures that would have the room there at once, alone or with one other that
// a ghost is bound to use. None may be on the table for the word it names.
const ATONCE = {
  moon: 'Fear of the dark, Honeymoon',
  sun: 'Burnt toast',
  cloud: 'Chimney',
  rain: 'Baby shower',
  star: 'Magician',
  fire: 'Burnt toast',
  drop: 'Washing machine',
  snow: 'Cold feet',
  bolt: 'Power cut, Speeding ticket',
  tree: 'Cactus',
  wave: 'Flood, Microwave',
  spider: 'Mosquito',
  hand: 'Bus stop',
  eye: 'Detective, Blind date',
  feet: 'Sneaking in late',
  broken: 'Broken leg, Divorce, Shipwreck, Prison break',
  skull: 'Pirate, Treasure map, Funeral, Coffin, Halloween, Food poisoning',
  people: 'Family photo, Twins',
  sad: 'Homesick',
  shock: 'Surprise party, Scarecrow',
  house: 'Lighthouse, Empty nest',
  door: 'Doorbell, Locked out',
  key: 'Burglar',
  bath: 'Washing the dog',
  ladder: 'Fear of heights',
  clock: 'Feeling old, Midnight snack',
  hourglass: 'Late for work, Feeling old',
  book: 'Crossword',
  speech: 'Gossip, Karaoke, Stage fright',
  calendar: 'New Year\'s Eve',
  fork: 'Barbecue, Food fight',
  knife: 'Chef',
  glass: 'Wine cellar, Hangover',
  bottle: 'Tipsy, Open bar',
  shoe: 'High heels, Marathon',
  hat: 'Chef',
  trousers: 'Nudist beach, Skinny dipping',
  gift: 'Christmas dinner, Surprise party',
  wheel: 'Driving test, Taxi',
  boat: 'Fishing trip',
  plane: 'Astronaut',
  road: 'Road rage, Road trip, Getting lost',
  bell: 'Fire drill',
  magnifier: 'Detective',
  lock: 'Locked out',
  pill: 'Hangover',
  scales: 'Judge',
  again: 'Dizzy, Twins',
  question: 'Exam, Curiosity',
  zzz: 'Snoring, Insomnia, Boredom',
  grave: 'Funeral, Coffin',
  ghost: 'Halloween',
  trophy: 'Standing ovation',
}

test('the cards: enough of them, with pictures that exist, and none that one picture gives away', () => {
  const all = Object.values(game.decks).flat(), by = Object.fromEntries(all.map(c => [c.word, c]))
  assert.ok(all.length >= 180)
  assert.ok(all.filter(c => c.adult).length / all.length < .15)
  assert.equal(new Set(all.map(c => c.word)).size, all.length)
  for (const {word, help, bar, hint} of all) {
    assert.ok(hint, word)
    assert.ok(help.length >= 6 && help.length <= 7, word)
    assert.equal(new Set([...help, ...bar]).size, help.length + bar.length, word)
    for (const id of [...help, ...bar]) assert.ok(symbols[id], `${word}: ${id}`)
  }
  for (const [id, words] of Object.entries(ATONCE)) for (const word of words.split(', ')) assert.ok(by[word]?.bar.includes(id), `${id} gives ${word} away`)
  // The symbol font holds one character for each drawing.
  const chars = Object.values(symbols).map(s => s[0])
  assert.equal(new Set(chars).size, chars.length)
  assert.ok(chars.every(c => [...c].length === 1))
})
