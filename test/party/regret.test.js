// `SETS=3 node test/party/regret.test.js --print` fills every bulletin with
// believable answers and prints it, for reading with a straight face.
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {holds, play} from './harness.js'
import {makeTable, newTable} from '../../priv/static/party/table.js'
import {roll, shuffled, text} from '../../priv/static/party/kit.js'
import {askings, bulletins, PICS, roomAskings} from '../../priv/static/party/content/regret.js'
import game, {fit, cut, seats, starring, spoken, phrases, SLOT} from '../../priv/static/party/games/regret.js'

// What people really type: some of it careful, most of it not.
const TYPED = {
  say: ['Right, anyway, I’ll let you go', 'ok love you bye', 'Ow. Ow ow ow', 'sorry the traffic was awful', 'who’s a good boy?', 'Oh wow, you shouldn’t have', 'Have you got your keys?', 'FIVE MORE MINUTES', 'I don’t mind, you pick', 'I would say “it is what it is”', 'Lovely thanks', 'What?', 'no worries if not!', 'I’m not even hungry.', 'turn the big light off'],
  shout: ['who left this here', 'Dinner!', 'are you deaf', 'get off my lawn', 'COME BACK', 'now what was I doing', 'it’s only me', 'Drop it.', 'we are late', 'mum'],
  note: ['how long do eggs last', 'milk bread bin bags', 'Good luck in your new job!', 'on my way x', 'dentist???', 'Please do not touch my yoghurt', 'is a tomato a fruit', 'can you bring a coat', 'Edible.', 'Sorry I missed your call', 'It has a dent in it, like me'],
  rule: ['Shoes off', 'don’t touch the thermostat', 'Never go to sleep on an argument', 'Big plates at the back.', 'Don’t talk to me before coffee', 'jiggle the handle', 'No eating in the car', 'always carry a tissue', 'If you finish it, replace it', 'Wear sunscreen'],
  noise: ['oof', 'Hnnngh', 'AAAAH', 'achoo!', 'pspsps', 'nooooo', 'mmmmm', 'clunk clunk whirr', 'brrrr', 'eep'],
  item: ['tin opener', 'a melon baller', 'my keys', 'receipts', 'A dead plant.', 'an old phone charger', 'lip balm', 'my mum’s scarf', 'half a candle', 'A dictionary', 'a bag of other bags', 'some batteries that might be dead', 'tissues', 'a jigsaw with one piece missing', 'the dog’s ball', 'a umbrella', 'one sock', 'bread maker'],
  food: ['pesto', 'half a jar of pesto', 'Toast', 'mushrooms', 'cold pizza.', 'cereal', 'pasta with nothing on it', 'a lettuce', 'beans on toast', 'my grandmother’s fish pie', 'crisps', 'cheese', 'some old hummus', 'a very sad carrot'],
  many: ['11 tote bags', 'mugs, about 20', 'three plants', '4', 'Six pillows', '312 unread emails', '2 half-read books', 'fourteen odd socks', 'far too many pens', 'five coffees', 'one chair'],
  wear: ['odd socks', 'Slippers', 'my dad’s old jumper', 'nothing', 'a grey hoodie', 'joggers and a big coat', 'A bright pink raincoat', 'wearing a dressing gown', 'my school PE shorts', 'jeans', 'a bee costume'],
  topic: ['the bins', 'my neighbour’s hedge', 'The weather', 'how to fold towels', 'people who walk slowly', 'whose turn it is to wash up', 'parking', 'Spiders', 'about the heating', 'loud chewing', 'cryptic crosswords', 'the price of butter', 'my printer', 'crossing the road'],
  job: ['Astronaut', 'a vet', 'accountant', 'the dentist', 'Teacher.', 'dog groomer', 'an estate agent', 'surgeon', 'dinner lady', 'magician', 'taxi driver', 'IT support'],
  doing: ['scrolling', 'Looking at my phone', 'eating crisps in bed', 'reorganising the spice rack', 'singing', 'the ironing', 'making tea nobody asked for', 'I was asleep', 'talking to the cat', 'procrastinating', 'parallel parking', 'pretending to be on the phone', 'staring at the wall', 'talk too much and then need a wee'],
}

const staged = (card, n = 4) => cut(starring(card.lines, ['Ana', 'Marcus', 'Jo', 'Grandad', 'Priya', 'Tom', 'Bea', 'Lou'].slice(0, n).map(name => ({id: name, name}))))
function filled(card, rand) {
  const lines = staged(card), bag = {}
  const slots = lines.flatMap(l => l.bits).filter(b => b.shape).map(({shape}) => ({shown: fit(shape, ((bag[shape] ??= shuffled(TYPED[shape], rand)).pop()))}))
  return lines.map(l => `(${l.how}) ${spoken(l.bits, slots)}`)
}
const every = Object.entries(bulletins).flatMap(([kind, cards]) => cards.map(card => ({kind, card})))

if (process.argv.includes('--print')) {
  const box = {seed: Number(process.env.SEED || 1)}
  for (const {kind, card} of every) {
    console.log(`\n== ${card.head}: ${card.title}${card.adult ? ' (adult)' : ''}`)
    for (let i = 0; i < Number(process.env.SETS || 1); i++) console.log(filled(card, () => roll(box)).join('\n') + '\n')
  }
  process.exit()
}

holds(game)

test('regret: enough to last', () => {
  for (const deck of Object.values(bulletins)) assert.ok(deck.length >= 12)
  assert.ok(Object.values(askings).flat().length >= 160)
  const all = [...every.map(x => x.card), ...Object.values(askings).flat()]
  assert.ok(all.filter(x => x.adult).length / all.length < .15)
})

test('regret: every bulletin has eight lines with one answer each, and no sentence leans on an answer', () => {
  for (const {kind, card} of every) {
    assert.equal(card.lines.length, 8, card.title)
    assert.ok(PICS[card.pic], card.pic)
    for (const l of card.lines) {
      const slots = [...l.text.matchAll(/(.?)\{([a-z]+)\}(.?.?)/g)]
      assert.equal(slots.length, 1, l.text)
      const [[, , shape, after]] = slots, before = l.text.slice(0, slots[0].index + slots[0][1].length)
      assert.ok(l.how && l.text.length < 190, l.text)
      assert.ok((l.text.includes('{P}') ? roomAskings : askings)[shape], l.text)
      // A full stop comes with what is spoken or written, and goes outside the rest.
      if (['say', 'shout', 'note', 'rule'].includes(shape)) assert.ok(/^”( |$)?/.test(after) && after !== '”.', l.text)
      // TALK TOO MUCH AND THEN NEED A WEE must be good news: only a thing, a
      // food or clothes may stand without quotation marks, and after a colon.
      assert.match(before, ['item', 'food', 'wear'].includes(shape) ? /(: |“)$/ : /“$/, l.text)
    }
    assert.notEqual(card.lines.at(-1).text.match(/\{([a-z]+)\}/)[1], 'many', 'no story ends on a number')
    assert.ok(kind === 'opening' ? card.lines.filter(l => l.text.includes('{P}')).length === 3 : card.lines.every(l => l.text.includes('{P}')), card.title)
  }
})

test('regret: the lines are shared out evenly, and nobody is mentioned to themselves', () => {
  for (let n = 3; n <= 8; n++) {
    const at = seats(8, n), each = Array.from({length: n}, (_, i) => at.filter(x => x === i).length)
    assert.ok(Math.min(...each) >= 1 && Math.max(...each) - Math.min(...each) <= 1, String(each))
    for (const {card} of every) {
      const order = seats(card.lines.filter(l => l.text.includes('{P}')).length, n)
      card.lines.filter(l => l.text.includes('{P}')).forEach((l, i) => { for (const [, k] of l.text.matchAll(/\{(\d)\}/g)) assert.notEqual(order[k - 1], order[i], l.text) })
    }
  }
})

test('regret: questions fit a phone and give their own shape', () => {
  for (const [shape, list] of [...Object.entries(askings), ...Object.entries(roomAskings)]) for (const {q, eg} of list) {
    assert.equal(q.includes('NAME'), roomAskings[shape]?.some(x => x.q === q) || false, q)
    assert.ok(q.length <= 90 && /[.?!]$/.test(q), q)
    assert.ok(eg.length <= 44, eg)
    assert.ok(!/[“”]/.test(fit(shape, eg)), q)
  }
})

test('regret: sloppy answers are tidied', () => {
  const cases = [
    ['item', 'Half a jar of pesto.', 'HALF A JAR OF PESTO'],
    ['item', '“a melon baller”', 'A MELON BALLER'],
    ['item', 'a old umbrella', 'AN OLD UMBRELLA'],
    ['item', 'a one-eyed rabbit', 'A ONE-EYED RABBIT'],
    ['item', 'a European map', 'A EUROPEAN MAP'],
    ['item', 'my mum\'s curry', 'MY MUM’S CURRY'],
    ['item', 'a comb I found', 'A COMB I FOUND'],
    ['item', 'it was a vase', 'A VASE'],
    ['job', 'An astronaut.', 'ASTRONAUT'],
    ['job', 'I wanted to be a vet', 'VET'],
    ['doing', 'I was scrolling', 'SCROLLING'],
    ['doing', 'quietly singing', 'QUIETLY SINGING'],
    ['doing', 'the ironing', 'THE IRONING'],
    ['doing', 'parallel parking', 'PARALLEL PARKING'],
    ['doing', 'scroll', 'SCROLL'],
    ['item', 'a umbrella', 'AN UMBRELLA'],
    ['item', 'a unicorn', 'A UNICORN'],
    ['noise', 'achoo!', 'ACHOO'],
    ['say', 'right, I\'ll let you go', 'RIGHT, I’LL LET YOU GO.'],
    ['say', 'I would say "sorry"', 'SORRY.'],
    ['say', 'who\'s there?', 'WHO’S THERE?'],
    ['say', 'well...', 'WELL...'],
    ['noise', 'oof.', 'OOF'],
    ['wear', 'wearing slippers', 'SLIPPERS'],
    ['topic', 'About the bins', 'THE BINS'],
    ['item', 'Frying pan', 'A FRYING PAN'],
    ['item', 'phone', 'A PHONE'],
    ['item', 'umbrella with a hole in it', 'AN UMBRELLA WITH A HOLE IN IT'],
    ['item', 'car keys', 'CAR KEYS'],
    ['item', 'butter', 'BUTTER'],
    ['item', 'phone and keys', 'PHONE AND KEYS'],
    ['item', 'mum’s phone', 'MUM’S PHONE'],
    ['item', 'one sock', 'ONE SOCK'],
    ['item', 'nothing', 'NOTHING'],
    ['item', 'sun cream', 'SUN CREAM'],
    ['item', 'box of old cables', 'A BOX OF OLD CABLES'],
    ['item', 'Nintendo Switch', 'NINTENDO SWITCH'],
    ['food', 'ham sandwich', 'A HAM SANDWICH'],
    ['food', 'cold pizza', 'COLD PIZZA'],
  ]
  for (const [shape, typed, shown] of cases) assert.equal(fit(shape, typed), shown)
  for (const [typed, shown] of [['now what was I doing', 'NOW WHAT WAS I DOING?'], ['how long do eggs last', 'HOW LONG DO EGGS LAST?'], ['is that my jumper', 'IS THAT MY JUMPER?'], ['have you got a coat', 'HAVE YOU GOT A COAT?'], ['who’s there', 'WHO’S THERE?'], ['who ordered this', 'WHO ORDERED THIS?'], ['what you doing', 'WHAT YOU DOING?'], ['why me', 'WHY ME?'], ['what tiny hands', 'WHAT TINY HANDS.'], ['when pigs fly', 'WHEN PIGS FLY.'],
    ['id better ring my mother', 'I’D BETTER RING MY MOTHER.'], ['shes not in', 'SHE’S NOT IN.'], ['im sure i dont', 'I’M SURE I DON’T.'], ['whats that', 'WHAT’S THAT?'], ['cant wont', 'CAN’T WON’T.'], ['its the dog', 'IT’S THE DOG.'], ['theyre here, ive seen them', 'THEY’RE HERE, I’VE SEEN THEM.'],
    ['well it was in the shed', 'WELL IT WAS IN THE SHED.'], ['i lost my id card', 'I LOST MY ID CARD.'], ['it bit its tail', 'IT BIT ITS TAIL.'], ['i feel ill', 'I FEEL ILL.'], ['she says no way', 'NO WAY.'],
    ['is a tomato a fruit', 'IS A TOMATO A FRUIT?'],
    ['what a day', 'WHAT A DAY.'], ['have a good one', 'HAVE A GOOD ONE.'], ['do not touch', 'DO NOT TOUCH.'], ['when we were kids', 'WHEN WE WERE KIDS.'], ['will do', 'WILL DO.']]) assert.equal(fit('say', typed), shown)
  assert.equal(fit('noise', 'no noise, it’s a detached house'), 'NO NOISE, IT’S A DETACHED HOUSE')
})

test('regret: every bulletin reads cleanly however it is filled', () => {
  const box = {seed: 5}
  for (const {card} of every) for (let i = 0; i < 40; i++) for (const l of filled(card, () => roll(box))) {
    assert.ok(!SLOT.test(l), l)
    assert.ok(!/ {2}|““|””|\.\.(?!\.)|\.”\.|[?!]”\.|,,| [,.]|undefined/.test(l), l)
  }
})

test('regret: phrases add up to the line, with every answer on its own', () => {
  const lines = cut([{how: '', text: 'He is armed, police say. The word “{noise}” was heard, and then this: {item}. He said: “{say}” Nobody moved.'}])
  const slots = [{shown: 'OOF'}, {shown: 'A MELON BALLER'}, {shown: 'WHAT?'}]
  const said = phrases(lines[0].bits, slots)
  assert.equal(said.map(p => p.text ?? p.lead + slots[p.at].shown + p.tail).join(''), spoken(lines[0].bits, slots))
  assert.deepEqual(said.map(p => p.n), [3, 2, 2, 1, 2, 3, 3, 2, 1, 2])
  for (const {card} of every) for (const l of staged(card)) {
    const all = Array(8).fill({shown: 'X'})
    assert.equal(phrases(l.bits, all).map(p => p.text ?? p.lead + 'X' + p.tail).join(''), spoken(l.bits, all))
    assert.ok(phrases(l.bits, all).every(p => p.n <= 20), 'longer than any voice in sound.js')
  }
})

// A table where p0's answers and everybody's taps are chosen by hand.
function seated(n, seed = 4) {
  const table = makeTable([game], newTable({seed}))
  for (let i = 0; i < n; i++) table.join({id: 'p' + i, name: 'N' + i}, 0)
  table.start('regret', 0)
  table.skip(0)
  return table
}
const control = (table, id) => table.phone(id, 0).controls[0]
function writeAll(table) {
  for (let i = 0; table.state.s.step === 'write' && i < 50; i++) { const id = table.waiting(0)[0], c = control(table, id); table.act(id, {name: c.name, value: `answer from ${id}`}, 0) }
}
// From wherever it is to the given step of the given round, with nobody tapping.
function until(table, step, round = table.state.s.round) {
  for (let i = 0; i < 400 && !(table.state.s.step === step && table.state.s.round === round); i++) {
    if (step !== 'write' && table.state.s.step === 'write') writeAll(table)
    else table.skip(0)
  }
  assert.equal(table.state.s.step, step)
}
const lineBy = (s, id) => s.slots.findIndex(x => x.who === id)

test('regret: questions are shared out evenly over the game', () => {
  for (let n = 3; n <= 8; n++) {
    const {table} = play(game, {n, seed: n, onStep: t => { if (t.state.s.round === 2) { const asked = Object.values(t.state.s.asked); assert.equal(asked.reduce((a, b) => a + b), 24); assert.ok(Math.max(...asked) - Math.min(...asked) <= 1, String(asked)) } }})
    assert.equal(table.state.phase, 'over')
  }
})

// Reads the whole bulletin out, whoever is on.
function readAll(table) {
  const s = table.state.s
  while (s.step === 'read') table.act(s.cast[s.at], {name: 'line' + s.at, value: true}, 0)
}

test('regret: the reader turns the pages, then votes and guesses score by hand', () => {
  const table = seated(4), t = table.state
  writeAll(table)
  assert.equal(t.s.step, 'offer')
  assert.equal(t.s.invited.length, 1)
  const [reader] = t.s.invited
  table.act('p0' === reader ? 'p1' : 'p0', {name: 'yes', value: true}, 0)
  assert.deepEqual(t.s.yes, [], 'only the one who was asked may say yes')
  table.act(reader, {name: 'yes', value: true}, 0)
  assert.equal(t.s.step, 'title')
  table.skip(0)
  table.act(reader, {name: 'line0', value: true}, 0)
  table.act(reader, {name: 'line0', value: true}, 0) // a second tap on the same line
  assert.equal(t.s.at, 1)
  readAll(table)
  assert.equal(t.s.step, 'vote')
  const s = t.s, target = lineBy(s, 'p0'), other = lineBy(s, 'p1')
  assert.throws(() => table.act('p0', {name: 'funny', value: target}, 0), /yours/)
  table.act('p0', {name: 'funny', value: other}, 0)
  for (const id of ['p1', 'p2', 'p3']) table.act(id, {name: 'funny', value: target}, 0)
  assert.equal(s.step, 'source')
  const want = {p0: 300, p1: 100, p2: 0, p3: 0}
  want[reader] += 50
  assert.deepEqual(s.points, want)
  assert.equal(s.pick, target, 'the room is asked about the line it voted for')
  const author = 'p0', rest = ['p0', 'p1', 'p2', 'p3'].filter(x => x !== author)
  assert.equal(table.phone(author, 0).say, 'You wrote this. Who gets the blame?')
  assert.match(table.phone(rest[0], 0).hint, /right guess pays 100/)
  assert.match(text(table.tv().body), /Voted funniest, 3 votes\. Who wrote it\?.*We had asked/s)
  table.act(author, {name: 'who', value: rest[0]}, 0)
  table.act(rest[0], {name: 'who', value: author}, 0)
  table.act(rest[1], {name: 'who', value: author}, 0)
  table.act(rest[2], {name: 'who', value: rest[0]}, 0)
  assert.equal(s.step, 'lights')
  want[rest[0]] += 100; want[rest[1]] += 100; want[author] += 50
  assert.deepEqual(s.points, want)
  until(table, 'unmask')
  const shown = text(table.tv().body)
  assert.match(shown, /knew: \+100 each/)
  assert.match(shown, new RegExp(`N0 fooled N${rest[2][1]}: \\+50`))
  assert.match(shown, new RegExp(`N0 tried to pin it on N${rest[0][1]}, and N${rest[2][1]} believed it`))
  until(table, 'sorry')
  const page = shown + text(table.tv().body)
  assert.match(page, /3 votes: \+300/)
  assert.match(page, /read the news: \+50/)
  const credits = text(table.tv().body)
  assert.match(credits, /N0.*3 votes.*\+300.*N1.*1 vote.*\+100/s, 'everybody who got a vote is named')
})

test('regret: lines that tie are all paid in full', () => {
  const table = seated(4), t = table.state
  until(table, 'vote')
  const s = t.s, a = lineBy(s, 'p0'), b = lineBy(s, 'p1')
  for (const [id, v] of [['p0', b], ['p1', a], ['p2', a], ['p3', b]]) table.act(id, {name: 'funny', value: v}, 0)
  assert.equal(s.step, 'source')
  assert.deepEqual([...s.picks].sort(), [a, b].sort())
  assert.deepEqual(s.points, {p0: 200, p1: 200, p2: 0, p3: 0})
  assert.ok([a, b].includes(s.pick))
  until(table, 'sorry')
  assert.equal(text(table.tv().body).split('2 votes<br>+200').length - 1, 2)
})

test('regret: a line that names its writer is paid, but the room is asked about the next one', () => {
  const table = seated(4), s = table.state.s
  until(table, 'vote')
  const a = lineBy(s, 'p0'), b = lineBy(s, 'p1')
  s.slots[a].raw = 'come on, N0!'
  for (const [id, v] of [['p0', b], ['p1', a], ['p2', a], ['p3', a]]) table.act(id, {name: 'funny', value: v}, 0)
  assert.equal(s.pick, b)
  assert.deepEqual(s.picks, [a])
  assert.equal(s.points.p0, 300)
})

test('regret: the last bulletin is about the room, and so is every question', () => {
  for (let n = 3; n <= 8; n++) for (let seed = 1; seed <= 12; seed++) {
    const table = seated(n, seed), t = table.state
    until(table, 'write', 2)
    assert.match(text(table.tv().body), /Votes now pay 150/)
    const about = {}
    for (const x of t.s.slots) {
      about[x.about] = (about[x.about] || 0) + 1
      assert.ok(x.q.includes('N' + x.about.slice(1)) === (x.about !== x.to) && !x.q.includes('NAME'), x.q)
    }
    const own = t.s.slots.filter(x => x.about === x.to)
    assert.ok(own.length <= (n > 3 ? 0 : 2), 'hardly anybody is asked about themselves')
    for (const x of own) assert.doesNotMatch(table.phone(x.to, 0).hint, /Yes, you/)
    assert.deepEqual(Object.keys(about).sort(), [...t.playing].sort(), 'everybody is in it')
    assert.ok(Math.max(...Object.values(about)) - Math.min(...Object.values(about)) <= 1)
    assert.ok(!/[{}]/.test(t.s.lines.map(l => spoken(l.bits, t.s.slots)).join(' ')))
  }
})

test('regret: the last votes pay more, and the line of the night is paid', () => {
  const table = seated(4), t = table.state
  until(table, 'vote', 2)
  const s = t.s, before = {...s.points}, [i] = s.ballots.p0, author = s.slots[i].who
  table.act('p0', {name: 'funny', value: i}, 0)
  table.skip(0)
  assert.equal(s.points[author] - before[author], 150)
  until(table, 'sorry', 2)
  assert.deepEqual(s.nights.map(x => x.who), [author])
  assert.equal(s.points[author] - before[author], 250)
  assert.match(text(table.tv().body), /Line of the night/)
})

test('regret: whoever is behind gets the questions that are easiest to be funny with', () => {
  const table = seated(8), s = table.state.s
  until(table, 'sorry')
  for (const id of table.state.playing) s.points[id] = 500
  s.points.p3 = 0
  table.skip(0)
  assert.ok(['say', 'shout', 'food', 'item', 'doing'].includes(s.slots.find(x => x.to === 'p3').shape))
})

test('regret: a ballot has nothing of your own, and six lines at most', () => {
  for (let n = 3; n <= 8; n++) for (let seed = 1; seed <= 12; seed++) {
    const table = seated(n, seed), t = table.state
    for (let round = 0; round < 3; round++) {
      until(table, 'vote', round)
      const s = t.s, seen = {}
      for (const id of t.playing) {
        const on = table.phone(id, 0).controls[0].options.map(o => o.id)
        assert.ok(on.length >= 3 && on.length <= 6, `${n} players, ${on.length} lines`)
        for (const i of on) { assert.notEqual(s.slots[i].who, id); seen[s.slots[i].who] = (seen[s.slots[i].who] || 0) + 1 }
      }
      // Nobody is kept off more than one phone, unless they have a second line.
      for (const id of t.playing) assert.ok(seen[id] >= n - 2, `${id} is on ${seen[id]} of ${n - 1}`)
      if (n <= 5) for (const id of t.playing) assert.ok(s.slots.some(x => x.who === id), 'everybody has words of their own')
    }
  }
})

test('regret: over the night everybody is invited to read exactly once', () => {
  for (let n = 3; n <= 8; n++) for (let seed = 1; seed <= 10; seed++) {
    const table = seated(n, seed), had = []
    for (let round = 0; round < 3; round++) { until(table, 'offer', round); had.push(...table.state.s.invited) }
    assert.deepEqual(had.sort(), [...table.state.playing].sort())
  }
})

test('regret: two readers share a bulletin, and each is paid once', () => {
  const table = seated(6), s = table.state.s
  writeAll(table)
  const [a, b] = s.invited, before = {...s.points}
  table.act(a, {name: 'yes', value: true}, 0)
  assert.equal(s.step, 'offer', 'the other one has not answered yet')
  table.act(b, {name: 'yes', value: true}, 0)
  table.skip(0)
  assert.equal(s.cast[0], a); assert.equal(s.cast.at(-1), b)
  assert.match(table.phone(b, 0).hint, /You take over in \d lines/)
  readAll(table)
  assert.equal(s.points[a] - before[a], 50); assert.equal(s.points[b] - before[b], 50)
})

test('regret: a no sends the lines round the room, and Roy takes the ones nobody wants', () => {
  const table = seated(4), t = table.state
  writeAll(table)
  const [first] = t.s.invited
  table.act(first, {name: 'no', value: true}, 0)
  assert.equal(t.s.step, 'share')
  assert.match(text(table.tv().body), /Roy is made of wood/)
  const [a, b, c] = t.playing.filter(id => id !== first)
  table.act(first, {name: 'in', value: true}, 0)
  table.act(a, {name: 'in', value: true}, 0)
  table.act(b, {name: 'out', value: true}, 0)
  table.act(c, {name: 'in', value: true}, 0)
  assert.equal(t.s.step, 'title')
  assert.match(text(table.tv().body), /and by Roy, who is made of wood/)
  assert.deepEqual(new Set(t.s.cast), new Set([a, c, null]), 'a no is a no')
  table.skip(0)
  // The cast is known before the first word, so Roy's lines are his from the start.
  for (let i = 0; i < 8; i++) {
    assert.equal(t.s.at, i)
    assert.equal(t.s.step, t.s.cast[i] ? 'read' : 'roll')
    if (t.s.cast[i]) table.act(t.s.cast[i], {name: 'line' + i, value: true}, 0)
    else for (let k = 0; k < 99 && t.s.step === 'roll' && t.s.at === i; k++) table.tick(t.due)
  }
  assert.equal(t.s.step, 'vote')
})

test('regret: with three, laughs settle a split vote, and a right guess pays less than a vote', () => {
  const table = seated(3), s = table.state.s
  until(table, 'vote')
  const [a, b, c] = ['p0', 'p1', 'p2'].map(id => lineBy(s, id))
  s.laughs = s.laughs.map(() => [])
  s.laughs[s.lines.findIndex(l => l.bits.some(x => x.shape && x.at === b))] = ['p0', 'p2', 'p2']
  for (const [id, v] of [['p0', b], ['p1', c], ['p2', a]]) { s.ballots[id] = [v]; table.act(id, {name: 'funny', value: v}, 0) }
  assert.deepEqual([s.pick, s.picks], [b, [b]])
  const body = text(table.tv().body)
  assert.match(body, /A tie, settled by 3 laughs/)
  assert.ok(!body.includes('We had asked'), 'the question would name the writer')
  for (const [id, value] of [['p0', 'p1'], ['p1', 'p0'], ['p2', 'p0']]) table.act(id, {name: 'who', value}, 0)
  assert.deepEqual(s.points, {p0: 150, p1: 150, p2: 100})
  until(table, 'unmask')
  assert.match(text(table.tv().body), /We had asked/)
})

test('regret: Roy waits for the laugh, and a late one is for the line before', () => {
  const table = seated(4), t = table.state, s = t.s
  until(table, 'roll')
  const last = () => phrases(s.lines[s.at].bits, s.slots).length - 1
  const run = () => { const from = t.due; table.tick(from); return from }
  while (s.part < last()) run()
  run()
  assert.equal(s.at, 1)
  table.act('p0', {name: 'ha', value: true}, 0)
  assert.deepEqual([s.laughs[0], s.laughs[1]], [['p0'], []])
  assert.match(text(table.tv().body), />Ha<\/b>/)
  while (phrases(s.lines[1].bits, s.slots)[s.part].at === undefined) run()
  table.act('p0', {name: 'ha', value: true}, 0)
  assert.deepEqual([s.laughs[0], s.laughs[1]], [['p0'], ['p0']])
  for (s.at = 1; s.part < last();) run()
  assert.ok(game.steps.roll.secs(s) >= 4.5)
  s.at = 7; s.part = last()
  assert.ok(game.steps.roll.secs(s) >= 6, 'the closer most of all')
})

test('regret: with three, the room is asked who wrote it twice, and not in the middle', () => {
  for (const [n, want] of [[3, [0, 2]], [4, [0, 1, 2]]]) {
    const at = new Set()
    play(game, {n, seed: 3, onStep: t => { if (t.state.s?.step === 'source') at.add(t.state.s.round) }})
    assert.deepEqual([...at], want)
  }
})

test('regret: no turn of phrase comes round twice in a game', () => {
  const at = {}
  for (const [deck, cards] of Object.entries(bulletins)) for (const l of cards.flatMap(c => c.lines)) {
    const w = l.text.toLowerCase().replace(/[“”.,?!:]/g, ' ').split(/\s+/).filter(Boolean)
    for (let i = 0; i + 5 <= w.length; i++) (at[w.slice(i, i + 5).join(' ')] ??= new Set()).add(deck)
    for (const said of ['charge sheet', 'dressed as follows', 'armed only with', 'asked to explain', 'silver lid', 'the whole world', 'in return for']) if (l.text.toLowerCase().includes(said)) (at[said] ??= new Set()).add(deck)
  }
  assert.deepEqual(Object.keys(at).filter(k => at[k].size > 1 && !k.includes('in this room')), [])
  for (let seed = 1; seed <= 30; seed++) {
    const table = seated(3, seed), s = table.state.s
    until(table, 'write', 2)
    assert.equal(new Set(s.pics).size, 3, 'nor does a goose')
  }
})

test('regret: whoever would not read is asked once more, and no more', () => {
  const table = seated(4), s = table.state.s
  writeAll(table)
  const [shy] = s.invited
  table.act(shy, {name: 'no', value: true}, 0)
  until(table, 'offer', 1)
  assert.ok(s.invited.includes(shy))
  assert.match(table.phone(shy, 0).say, /^One more chance/)
  table.act(shy, {name: 'no', value: true}, 0)
  until(table, 'offer', 2)
  assert.ok(!s.invited.includes(shy))
})

test('regret: the line of the night goes by laughs when votes are level, and is shared when they are too', () => {
  for (const [laughs, want] of [[[2, 5], ['p1']], [[3, 3], ['p0', 'p1']]]) {
    const table = seated(4), s = table.state.s
    until(table, 'unmask', 2)
    s.best = laughs.map((n, i) => ({shown: 'X' + i, raw: 'x', who: 'p' + i, votes: 2, laughs: n}))
    const before = {...s.points}
    table.skip(0)
    assert.deepEqual(s.nights.map(x => x.who), want)
    for (const id of want) assert.equal(s.points[id] - before[id], 100 / want.length)
    assert.match(text(table.tv().body), want.length > 1 ? /shared: <b>N0 and N1<\/b> \+50 each/ : /on 5 laughs: <b>N1/)
  }
})

test('regret: what will be read out as a quotation has quotation marks round the box', () => {
  const table = seated(4), s = table.state.s
  until(table, 'write', 1)
  let n = 0
  for (const id of table.state.playing) {
    const v = table.phone(id, 0), x = s.slots[Number(v.controls[0].name.slice(1))]
    assert.equal(/^Like: /.test(v.controls[0].placeholder), ['say', 'shout', 'note', 'rule'].includes(x.shape))
    if (['say', 'shout'].includes(x.shape)) { n++; assert.equal(v.hint, `N${x.about[1]} ${x.shape}s:`) }
  }
  assert.ok(n)
})

test('regret: nothing is asked or told twice in five games running', () => {
  for (const n of [3, 4, 6]) {
    const table = makeTable([game], newTable({seed: n})), seen = new Set()
    for (let i = 0; i < n; i++) table.join({id: 'p' + i, name: 'N' + i}, 0)
    for (let k = 0; k < 5; k++) {
      table.start('regret', 0)
      for (let round = 0; round < 3; round++) {
        until(table, 'write', round)
        const s = table.state.s
        for (const x of [s.card.title, ...s.slots.map(x => x.q.replace(/N\d/g, 'NAME'))]) { assert.ok(!seen.has(x), x); seen.add(x) }
      }
      until(table, 'sorry', 2)
      table.skip(0)
    }
  }
})

test('regret: a reader who leaves is relieved, by the other reader or by Roy', () => {
  for (const [n, step] of [[4, 'roll'], [6, 'read']]) {
    const table = seated(n), s = table.state.s
    writeAll(table)
    for (const id of [...s.invited]) table.act(id, {name: 'yes', value: true}, 0)
    table.skip(0)
    const [gone, other] = s.invited
    table.act(gone, {name: 'line0', value: true}, 0)
    table.remove(gone, 0)
    assert.equal(s.step, step); assert.equal(s.at, 2); assert.equal(s.cast[2], other ?? null)
  }
})

test('regret: an answer from our own files says so on air', () => {
  const table = seated(3), t = table.state
  table.act('p0', {name: control(table, 'p0').name, value: 'toast'}, 0)
  table.skip(0)
  until(table, 'vote')
  assert.equal(t.s.slots.filter(x => x.who).length, 1)
  assert.equal(text(table.tv().body).split('from our files').length - 1, 7)
})

test('regret: a laugh shows on the TV at once, and settles a tie', () => {
  const table = seated(4), s = table.state.s
  until(table, 'offer')
  const [host] = s.invited, crowd = table.state.playing.filter(id => id !== host)
  table.act(host, {name: 'yes', value: true}, 0)
  table.skip(0)
  assert.equal(control(table, crowd[0]).name, 'ha')
  for (let i = 0; i < 9; i++) table.act(crowd[0], {name: 'ha', value: true}, 0)
  table.act(host, {name: 'ha', value: true}, 0)
  assert.equal(s.laughs[0].length, 5, 'five a line, and none from the reader')
  assert.equal(text(table.tv().body).split('>Ha</b>').length - 1, 5)
  assert.equal(s.step, 'read', 'and the news goes on')
  readAll(table)
  const [a, b] = ['p0', 'p1'].map(id => lineBy(s, id))
  s.slots[a].shape = s.slots[b].shape
  s.laughs = s.laughs.map(() => [])
  s.laughs[s.lines.findIndex(l => l.bits.some(x => x.shape && x.at === b))] = ['p2', 'p3']
  for (const [id, v] of [['p0', b], ['p1', a], ['p2', a], ['p3', b]]) { s.ballots[id] = [v]; table.act(id, {name: 'funny', value: v}, 0) }
  assert.equal(s.pick, b)
})

test('regret: of two lines that tie, the one that gives nobody away', () => {
  const table = seated(4), s = table.state.s
  until(table, 'vote')
  const a = lineBy(s, 'p0'), b = lineBy(s, 'p1')
  s.slots[a].raw = 'ask my uncle'
  for (const [id, v] of [['p0', b], ['p1', a], ['p2', a], ['p3', b]]) { s.ballots[id] = [v]; table.act(id, {name: 'funny', value: v}, 0) }
  assert.equal(s.pick, b)
})

test('regret: an example is never the name of somebody playing', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const table = makeTable([game], newTable({seed}))
    for (const [i, name] of ['Toast', 'Lamp', 'Socks', 'Cheese'].entries()) table.join({id: 'p' + i, name}, 0)
    table.start('regret', 0)
    for (const x of table.state.s.slots) assert.ok(!/\b(toast|lamp|socks|cheese)\b/i.test(x.eg), x.eg)
  }
})

test('regret: no answer appears on the TV before its line', () => {
  play(game, {n: 5, seed: 9, onStep: t => {
    const s = t.state.s
    if (!['offer', 'title', 'read', 'roll'].includes(s.step)) return
    const body = text(t.tv().body)
    const due = new Set(s.step === 'read' || s.step === 'roll' ? s.lines.slice(0, s.at + 1).flatMap(l => l.bits).filter(b => typeof b !== 'string').map(b => s.slots[b.at].shown) : [])
    // One player's CHEESE and a full stop is the same as another's CHEESE.
    for (const x of s.slots) if (!due.has(x.shown) && !due.has(x.shown.slice(0, -1))) assert.ok(!body.includes(`>${x.shown}<`), `${s.step} shows ${x.shown} early`)
  }})
})
