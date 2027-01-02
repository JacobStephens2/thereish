// We Regret to Announce. Honest answers to small questions, read out as grave
// local news. The room picks the funniest line, then hunts for whoever wrote it.
// Three lines of the first bulletin, and all of the others, are about the people
// on the sofa.
import {html, raw, line, list, count, Nope} from '../kit.js'
import {face} from '../faces.js'
import {decks, PICS} from '../content/regret.js'

const DECKS = ['opening', 'room', 'local'], BULLETINS = DECKS.length
// Votes pay half as much again in the last bulletin, and the line of the night
// is paid too: enough to turn a game, and not enough to wipe one out. With three
// at the table a guess is the toss of a coin, and a right one pays less. With
// five or more there are many to fool, and each pays less.
const POINTS = {vote: 100, spotted: 100, fooled: 50, reader: 50, night: 100}
const CHOICES = 6

// ---- Making an answer fit the sentence it lands in ----

const QUOTED = new Set(['say', 'shout', 'note', 'rule'])
const MAX = {say: 90, shout: 90, note: 90, rule: 80, noise: 40, job: 40}
// Where the shape of an answer matters, the phone shows one: “like: two weeks”.
const HINT = {
  item: 'Just name the thing.',
  food: 'Name the food. The truth, not the polite version.',
  wear: 'Just the clothes.',
}
const ABOUT = {...HINT, food: 'Just name the food.'}
// What somebody says is read aloud in quotation marks, so the phone shows the
// same marks round the box. Otherwise people describe: SHE ALWAYS MOANS.
const frame = (x, g) => x.shape === 'note' ? 'It says:' : x.shape === 'rule' ? /rule|law/.test(x.q) ? 'The rule is:' : 'The advice is:'
  : `${x.about && x.about !== x.to ? `${g.name(x.about)} ${x.shape}s:` : /teacher|parent|family|people say/.test(x.q) ? `They ${x.shape}:` : `You ${x.shape}:`}`
const hint = x => (x.about && x.about !== x.to ? ABOUT : HINT)[x.shape] || `Like: ${x.eg}`

// People leave the question mark off, and "NOW WHAT WAS I DOING." is flat.
const ASKS = /^(?:(?:now|so|and|but|oh|ok|well|sorry)[, ]+)*(?:(?:who|what|where|when|why|how|which)(?:['’](?:s|re|d)|(?: (?!i |you |we |he |she |it |they )[\w’']+)? (?:is|are|am|was|were|do|does|did|can|could|will|would|have|has|should))|(?:is|are|am|was|were|do|does|did|can|could|will|would|shall|should|has|have|had) (?:i|you|we|he|she|it|they|that|this|there|any\w+|some\w+)|(?:is|are|was|were|does) (?:an?|the|my|your)) .*$/i

// "WHO ORDERED THIS" is a question too. WHAT A DAY and WHEN WE WERE KIDS are not.
const WHY = /^(?:(?:now|so|and|but|oh|ok|well|sorry|hey|wait)[, ]+)*(?:(?:who|whose|which|why)\b|how\b(?! (?:lovely|nice|sweet|kind|funny|rude|cute|awful|embarrassing|wonderful|exciting|to)\b)|(?:what|where)\b(?! (?:an?|i|you|we|he|she|it|they|there|tiny|big|great|terrible|lovely|nice|beautiful|gorgeous|cute|fun|luck|cheek|nonsense|rubbish)\b)(?= )|(?:what|where|when) (?:i|you|we|he|she|it|they) (?:\w+ing\b|up to|on about))/i

// Phones are typed on in a hurry: DONT, SHES, ID BETTER. Words that could be
// another word (WELL, SHED, WERE, ITS, LETS) are left alone unless the next one
// makes it certain.
const SHORT = [
  [/\b(do|does|did|is|are|was|were|have|has|had|could|should|would|must|ai|ca|wo)nt\b/gi, "$1n't"],
  [/\b(he|she|that|what|where|who|there|here|how|when|why|everybody|everyone|somebody|someone|nobody)s\b(?!['’])/gi, "$1's"],
  [/\b(you|they)(re|ve|ll|d)\b/gi, "$1'$2"], [/\bweve\b/gi, "we've"], [/\bi(m|ve)\b/gi, "i'$1"], [/\b(it|that)ll\b/gi, "$1'll"],
  [/\b(could|should|would)ve\b/gi, "$1've"], [/\boclock\b/gi, "o'clock"],
  [/\bid(?= (?:better|like|love|rather|have|never|say|go|be|prefer|hate|eat|give|want|probably)\b)/gi, "i'd"],
  [/\bill(?= (?:let|be|have|go|get|do|just|see|take|call|ring|tell|never|try|come|give|make|put|bring|pay|eat|wait|find|ask|drive|help|start|stop|think|always|only)\b)/gi, "i'll"],
  [/\bits(?= (?:an?|the|my|your|not|only|just|so|too|all|been|going|fine|ok|okay|raining|me|you|mine|yours|gone|what|here|there|never|always|really)\b)/gi, "it's"],
  [/^lets(?= [a-z])/gi, "let's"],
]
const mended = v => SHORT.reduce((t, [from, to]) => t.replace(from, to), v)

// Capitals everywhere, as on a real teleprompter: it marks the answer, and no
// capital letter can then be in the wrong place.
export function fit(shape, answer, names = []) {
  const bare = v => v.replace(/^'(.*)'([.!?]?)$/, '$1$2').trim()
  let v = mended(bare(line(answer, MAX[shape] || 60).replace(/[“”"]/g, "'")))
  if (shape === 'say') v = bare(v.replace(/^(?:i|he|she|they)(?:'d|’d| would)?(?: just| usually| always)? says?[:,]? +(?=\S)/i, ''))
  if (QUOTED.has(shape)) {
    v = v.replace(/[,;:\s]+$/, '')
    return caps(/[.!?…)]$/.test(v) ? v : v + (ASKS.test(v) || shape !== 'rule' && WHY.test(v) ? '?' : '.'))
  }
  v = v.replace(/([^.]|^)\.$/, '$1').replace(/[,;:\s]+$/, '')
  if (shape === 'noise') return caps(v.replace(/(\S)[.!?]+$/, '$1'))
  const drop = (...res) => { for (const re of res) { const w = v.replace(re, ''); if (w.trim()) v = w.trim() } }
  drop(/^(?:it's|it’s|it was|it is|probably|definitely|maybe|um+|er+)[, ]+/i)
  if (shape === 'job') drop(/^(?:i(?:'d| would)? (?:was|wanted to be|want to be|am|be)|being|to be|as|working as|worked as) +/i, /^(?:an?|the) +/i)
  if (shape === 'wear') drop(/^wearing +/i)
  if (shape === 'topic') drop(/^(?:about|over) +/i)
  if (shape === 'doing') drop(/^(?:by|i was|i am|i'm|i’m|just) +/i)
  if (shape === 'item' && single(v) && !names.some(n => n.toLowerCase() === v.toLowerCase()) || shape === 'food' && DISH.test(v)) v = 'a ' + v
  v = v.replace(/^a (?=[ai]|e(?!u|w)|o(?!ne|nce)|u(?=mb|gl|p|n[^ai]))/i, 'an ')
  return caps(v)
}

// "It wants only one thing: PHONE." A plain single thing is given its A. When in
// doubt it is left alone: BUTTER is better than A BUTTER.
const OPENS = /^(?:an?|the|my|our|your|his|her|their|its|some|any|no|not|this|that|these|those|half|both|all|several|many|lots|loads|too|more|most|another|every|each|what\w*|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|me|you|him|it|us|them|i|\w+self|(?:any|some|every|no)(?:thing|body|one|where)|dunno|idk|none|never|\S+['’]s?|\d.*)$/i
const LOOSE = /^(?:people|children|men|women|feet|teeth|mice|sheep|scissors|money|cash|change|water|milk|bread|toast|cheese|butter|paper|cardboard|plastic|metal|wood|string|tape|sellotape|glue|soap|shampoo|toothpaste|deodorant|perfume|aftershave|make-?up|lipstick|clothing|underwear|knitwear|furniture|jewell?e?ry|luggage|rubbish|trash|garbage|junk|stuff|dust|fluff|lint|hair|dirt|mud|sand|sugar|salt|flour|tea|coffee|wine|beer|gin|whisky|vodka|chocolate|food|gum|foil|wrap|paint|wool|rice|pasta|fur|equipment|cutlery|crockery|china|medicine|cream|sunscreen|lotion|polish|bleach|ink|chalk|lego|homework|post|mail|music|love|hope|time|patience|pride|air|fire|ice|snow|art|cheddar|garlic|paracetamol|floss|slime|cologne|petrol|oil|vinegar|ketchup|mustard|jam|honey)$/i
const DISH = /^(?!(?:an?|the|my|some|half|one|two|\d\S*) )(?:[\w-]+ ){0,2}(?:sandwich|pie|omelette|banana|apple|orange|pear|peach|burger|egg|biscuit|cookie|pancake|bagel|muffin|sausage|sausage roll|baguette|croissant|doughnut|donut|crumpet|scone|potato|tomato|carrot|pickle|onion|chip|pasty)$/i
function single(v) {
  if (/[,;:.!?&/]| (?:and|or|then) /i.test(v)) return false
  const head = v.split(/ (?=(?:with|without|for|from|of|in|on|that|which|who|i|to|by|under|at|like|shaped|about|my|the|a|an) )/i)[0].split(' '), last = head.at(-1)
  if (head.length > 3 || OPENS.test(head[0]) || LOOSE.test(last)) return false
  if (/ \p{Lu}/u.test(v) && v !== v.toUpperCase()) return false
  return !/(?:[^su]s|ness|ity)$/i.test(last) && !(/ing$/i.test(last) && !/^(?:\w*ring|swing|wing|painting|drawing|pudding)$/i.test(last))
}
const caps = v => v.replace(/'/g, '’').toLocaleUpperCase('en')

// Cuts a script line into plain text and answers. A line may be about somebody,
// and then so is its question.
export const SLOT = /\{(\w+)\}/
export function cut(lines) {
  let n = 0
  return lines.map(({how, text, about}) => ({how, bits: text.replace(/'/g, '’').split(SLOT).map((t, i) => i % 2 === 0 ? t : {at: n++, shape: t, ...(about ? {about} : {})}).filter(b => b !== '')}))
}
// Shares the lines that are about somebody among the people at the table: one
// each while there are enough people, and otherwise two running, which makes a
// little story of it. With three, the first two come round again at the end, so
// the last two lines must suit whoever lines one to four were about.
export function seats(k, n) {
  return Array.from({length: k}, (_, i) => {
    if (k <= n) return i
    if (k > 2 * n) return i < 2 * n ? Math.floor(i / 2) : (i - 2 * n) % n
    const big = k % n, size = Math.floor(k / n), edge = big * (size + 1)
    return i < edge ? Math.floor(i / (size + 1)) : big + Math.floor((i - edge) / size)
  })
}
export function starring(lines, people) {
  const clean = v => caps(v.replace(/[{}]/g, '').trim() || '?')
  const order = seats(lines.filter(l => l.text.includes('{P}')).length, people.length).map(i => people[i])
  let k = 0
  return lines.map(l => {
    if (!l.text.includes('{P}')) return l
    const p = order[k++]
    return {...l, about: p.id, text: l.text.replace(/\{(P|\d)\}/g, (_, x) => clean((x === 'P' ? p : order[x - 1]).name))}
  })
}
export const spoken = (bits, slots) => bits.map(b => typeof b === 'string' ? b : slots[b.at].shown).join('')

// A line is spoken in phrases: a breath after a comma, and an answer always on
// its own. The marks round an answer belong to it, so that they appear with it.
export function phrases(bits, slots) {
  const out = []
  let lead = ''
  for (const b of bits) {
    if (typeof b !== 'string') { out.push({at: b.at, lead, tail: '', n: size(slots[b.at].shown)}); lead = ''; continue }
    for (let t of b.match(/.*?(?:[.,:;?!]”? +|$)/g).filter(Boolean)) {
      const close = out.length ? /^[”.,?!]+ */.exec(t)?.[0] || '' : ''
      if (close) { out.at(-1).tail += close; t = t.slice(close.length) }
      if (/“$/.test(t)) { lead = '“'; t = t.slice(0, -1) }
      if (/[\p{L}\p{N}]/u.test(t)) out.push({text: t, n: size(t)})
      else if (t && out.length) out.at(-1).tail = (out.at(-1).tail || '') + t
    }
  }
  return out
}
const size = v => v.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length || 1

// ---- The bulletin ----

// Loads the next bulletin and hands out its questions, so that over a whole
// game everybody answers about as many. Whoever is behind gets the questions
// that are easiest to be funny with: a plain HELLO or TOAST does it there.
const EASY = {say: 0, shout: 0, food: 0, item: 0, doing: 0, note: 1, rule: 1, wear: 1, topic: 2, many: 2, job: 2, noise: 3}
function commission(s, g) {
  // Not two shipwrecks in one night, nor two geese.
  let card = g.deal(DECKS[s.round])[0]
  for (let i = 0; i < 4 && s.pics.includes(card.pic); i++) card = g.deal(DECKS[s.round])[0]
  s.pics.push(card.pic)
  const people = g.shuffle(g.players).sort((a, b) => s.starred[a.id] - s.starred[b.id])
  const lines = cut(starring(card.lines, people.map(({id, name}) => ({id, name}))))
  const slots = lines.flatMap(l => l.bits).filter(b => b.shape).map(({shape, about = null}) => ({shape, about, who: null, raw: '', shown: '', funny: 0}))
  for (const x of slots) if (x.about) s.starred[x.about]++
  const even = g.shuffle(g.ids).sort((a, b) => s.asked[a] - s.asked[b])
  const behind = g.shuffle(g.ids).sort((a, b) => s.points[a] - s.points[b])
  const share = Object.fromEntries(g.ids.map(id => [id, 0])), queue = []
  for (let i = 0; i < slots.length; i++) share[even[i % even.length]]++
  for (let k = 0; queue.length < slots.length; k++) queue.push(...behind.filter(id => share[id] > k))
  const order = g.shuffle(slots.map((_, i) => i)).sort((a, b) => EASY[slots[a].shape] - EASY[slots[b].shape])
  for (const [k, i] of order.entries()) { slots[i].to = queue[k]; s.asked[queue[k]]++ }
  // Nobody is asked about themselves, except once or twice at a table of three,
  // where the third could otherwise always tell who wrote a line.
  const own = []
  for (const x of g.shuffle(slots)) if (x.about === x.to) {
    if (g.ids.length === 3 && own.length < Math.floor(slots.filter(y => y.about).length / 4) && x.shape !== 'job' && !own.includes(x.to)) { own.push(x.to); continue }
    const far = y => Math.abs(EASY[y.shape] - EASY[x.shape])
    const y = order.map(i => slots[i]).filter(y => y.to !== x.to && y.about !== x.to).sort((a, b) => far(a) - far(b))[0]
    if (y) [x.to, y.to] = [y.to, x.to]
  }
  for (const x of slots) Object.assign(x, ask(x.shape, g, x.about === x.to ? null : x.about))
  Object.assign(s, {card: {pic: card.pic, head: card.head, title: card.title}, lines, slots, at: 0, part: 0, invited: [], yes: [], no: [], cast: [], shared: false, laughs: lines.map(() => []), ballots: {}, votes: {}, guesses: {}, picks: [], pick: null, turned: false, gains: Object.fromEntries(g.ids.map(id => [id, {}]))})
}

// An example must never be somebody in the room: it would look like an answer,
// and if the question is missed it goes on air.
function ask(shape, g, about) {
  const deck = about ? 'room_' + shape : shape, names = g.players.map(p => p.name.toLowerCase())
  const clash = x => x.eg.toLowerCase().split(/[^\p{L}\p{N}]+/u).some(w => names.includes(w))
  let x = g.deal(deck)[0]
  for (let i = 0; i < 6 && clash(x); i++) x = g.deal(deck)[0]
  return about ? {...x, q: x.q.replaceAll('NAME', () => g.name(about))} : x
}

const mine = (s, pid) => s.slots.map((x, i) => ({...x, i})).filter(x => x.to === pid)
const words = s => spoken(s.lines[s.at].bits, s.slots).split(/\s+/).length
const isLast = s => s.at === s.lines.length - 1
const late = s => s.round === BULLETINS - 1
const seated = s => Object.keys(s.points).length, three = s => seated(s) === 3
const worth = (s, what) => POINTS[what] * (what === 'vote' && late(s) ? 1.5 : what === 'spotted' && three(s) || what === 'fooled' && seated(s) > 4 || what === 'night' && s.nights.length > 1 ? .5 : 1)
function pay(s, id, what, n = 1) {
  if (!n) return
  s.points[id] += n * worth(s, what)
  s.gains[id][what] = (s.gains[id][what] || 0) + n * worth(s, what)
}
const gained = (s, id) => Object.values(s.gains[id]).reduce((a, b) => a + b, 0)

// Reading pays, so over the night everybody is invited once, and whoever says no
// is asked again with the next bulletin. A big table shares one between several.
function invite(s, g) {
  const upTo = round => Math.floor(Math.max(g.ids.length, BULLETINS) * round / BULLETINS)
  s.invited = g.shuffle(g.ids).sort((a, b) => s.offered[a] - s.offered[b]).slice(0, upTo(s.round + 1) - upTo(s.round))
  for (const id of s.invited) s.offered[id]++
  s.again = s.refused.filter(id => g.ids.includes(id) && !s.aired.includes(id) && !s.invited.includes(id))
  s.invited.push(...s.again)
  s.refused = []
}
const reader = s => s.cast[s.at] ?? null

// Whoever turns the page, or fails to. A reader who has gone quiet, or gone
// home, is relieved by the other reader, and if there is none, by Roy.
function relieve(s) {
  const gone = reader(s), other = s.shared ? null : [...s.cast.slice(s.at), ...s.cast].find(id => id && id !== gone) ?? null
  s.cast = s.cast.map((id, i) => i >= s.at && id === gone ? other : id)
}
function turnPage(s, g) {
  if (s.step === 'read' && !s.turned) relieve(s)
  s.turned = false
  if (isLast(s)) { s.ballots = ballots(s, g); return 'vote' }
  s.at++
  s.part = 0
  return reader(s) ? 'read' : 'roll'
}

// What each vote is offered: nothing of their own, and never so many that a phone has to scroll. What is left out is taken in
// turn, and first from whoever has another line in.
function ballots(s, g) {
  const n = g.ids.length, left = {}
  return Object.fromEntries(g.ids.map((pid, k) => {
    let on = s.slots.map((x, i) => i).filter(i => s.slots[i].who && s.slots[i].who !== pid)
    const rank = i => [-on.filter(j => s.slots[j].who === s.slots[i].who).length, left[i] || 0, (g.ids.indexOf(s.slots[i].who) - k + n) % n]
    while (on.length > CHOICES) {
      const out = [...on].sort((a, b) => { const x = rank(a), y = rank(b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2] })[0]
      left[out] = (left[out] || 0) + 1
      on = on.filter(i => i !== out)
    }
    return [pid, on]
  }))
}

// Every vote pays. Then the room is asked who wrote the line it has just voted
// for, so that the reveal is the face behind the laugh. Only a line that names
// its own writer gives way to the next one.
function afterVote(s, g) {
  const real = s.slots.map((x, i) => i).filter(i => s.slots[i].who)
  if (!real.length) return 'sorry'
  for (const i of real) s.slots[i].funny = Object.values(s.votes).filter(v => v === i).length
  const most = Math.max(...real.map(i => s.slots[i].funny))
  const level = n => real.filter(i => s.slots[i].funny === n)
  s.picks = most ? loudest(s, level(most)) : []
  s.split = s.picks.length === 1 && level(most).length > 1
  for (const i of real) pay(s, s.slots[i].who, 'vote', s.slots[i].funny)
  for (const i of s.picks) { const {shown, raw, who} = s.slots[i]; s.best.push({shown, raw, who, votes: most, laughs: roar(s, i)}) }
  const secret = real.filter(i => !signed(s.slots[i], g)), open = secret.length ? secret : real
  const next = Math.max(...open.map(i => s.slots[i].funny))
  s.pick = hardest(s, g, loudest(s, open.filter(i => s.slots[i].funny === next)))
  // With three the guess is soon made, and twice a night is enough.
  if (three(s) && s.round === 1) return 'sorry'
  s.sources.push(s.slots[s.pick].who)
  // With one writer in the whole bulletin there is nothing to guess.
  return new Set(real.map(i => s.slots[i].who)).size > 1 ? 'source' : 'lights'
}
// Three votes often go three ways. Then the laughs on the TV settle it.
const roar = (s, i) => s.laughs[s.lines.indexOf(lineOf(s, i))].length
function loudest(s, tied) {
  const top = Math.max(...tied.map(i => roar(s, i)))
  return three(s) ? tied.filter(i => roar(s, i) === top) : tied
}
const signed = (x, g) => ` ${x.raw.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ')} `.includes(` ${g.name(x.who).toLowerCase()} `)

// When lines tie, the one that is hardest to place: a noise could be anybody's;
// a relative, a place or a long story gives its owner away. Of equals, the one
// that got more laughs while it was read.
const ANYBODY = {noise: 5, say: 4, shout: 4, rule: 4, many: 4}
const KIN = /(?:^|[^\p{L}])(?:i|me|my|we|our|mum|mom|dad|nan|gran\w*|aunt\w*|uncle|brother|sister|cousin|husband|wife|son|daughter)(?![\p{L}])/iu
function hardest(s, g, real) {
  const score = i => {
    const x = s.slots[i]
    return (ANYBODY[x.shape] ?? 3) - (KIN.test(x.raw) ? 3 : 0) - (/\p{Ll}[^.!?]* \p{Lu}\p{Ll}/u.test(x.raw) ? 3 : 0) - Math.floor(size(x.raw) / 5) - s.sources.filter(id => id === x.who).length + Math.min(.9, laughs(s, i) / 50)
  }
  const top = Math.max(...real.map(score))
  return g.pick(real.filter(i => score(i) === top))
}
// Laughs for the line an answer is in, without its writer's own.
const laughs = (s, i) => s.laughs[s.lines.indexOf(lineOf(s, i))].filter(id => id !== s.slots[i].who).length

// The line of the night has the most votes, and of equals the most laughs. If
// that does not settle it, it is shared, and nobody has to ask why.
function nightly(s) {
  const top = (list, by) => list.filter(x => x[by] === Math.max(...list.map(y => y[by])))
  const level = top(s.best, 'votes'), won = top(level, 'laughs')
  s.settled = won.length < level.length
  s.nights = won.filter((x, i) => won.findIndex(y => y.who === x.who) === i)
  for (const x of s.nights) pay(s, x.who, 'night')
}

// What a line earned, and why.
const fee = (s, i) => s.slots[i].funny ? `${count(s.slots[i].funny, 'vote')}: +${s.slots[i].funny * worth(s, 'vote')}` : ''
const lineOf = (s, i) => s.lines.find(l => l.bits.some(b => b.shape && b.at === i))

// ---- Drawing ----

const pic = name => { const [bg, ...bits] = PICS[name]; return html`<svg class="rg-pic" viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="200" height="150" fill="${bg}"/>${raw(bits.join(''))}</svg>` }
const ARCS = raw('<svg class="rg-arcs" viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke-width="15"><path d="M-10 118H112Q172 118 172 84V70Q172 24 232 24H410" stroke="#c9480f"/><path d="M-10 133H112Q187 133 187 84V72Q187 39 232 39H410" stroke="#f2a31b"/><path d="M-10 148H112Q202 148 202 84V76Q202 54 232 54H410" stroke="#fbeed2"/></g></svg>')
const GLOBE = raw('<svg class="rg-globe" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92" fill="#c9480f"/><g fill="none" stroke="#fbeed2" stroke-width="4"><circle cx="100" cy="100" r="92"/><path d="M8 100H192M20 56H180M20 144H180"/><ellipse class="mer" cx="100" cy="100" rx="80" ry="92"/><ellipse class="mer two" cx="100" cy="100" rx="80" ry="92"/><ellipse class="mer three" cx="100" cy="100" rx="80" ry="92"/></g></svg>')
const SUIT = raw('<path d="M4 200Q8 128 66 112L100 124 134 112Q192 128 196 200Z" fill="#6b3a1a"/><path d="M4 200Q8 128 66 112L100 124 134 112Q192 128 196 200Z" fill="url(#rg-check)"/><path d="M74 110L100 124 126 110 134 200H66Z" fill="#fbeed2"/><path d="M90 122H110L106 138 122 200H78L94 138Z" fill="#c9480f"/><path d="M82 176l36-18M80 192l40-20" stroke="#f2a31b" stroke-width="7"/><path d="M66 112L34 124 40 158 58 160 78 200H84Z" fill="#4f2911"/><path d="M134 112L166 124 160 158 142 160 122 200H116Z" fill="#4f2911"/>')
const CHECK = raw('<defs><pattern id="rg-check" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M0 11H22M11 0V22" stroke="#8a5126" stroke-width="3"/></pattern></defs>')

// The person at the desk: their own face on a very wide-lapelled suit.
const person = (id, g, mood = 'calm', plate = '') => html`<div class="rg-person"><svg viewBox="0 60 200 140" aria-hidden="true">${CHECK}${SUIT}</svg>${face(g.color(id), mood, 200)}${plate ? html`<b class="rg-plate">${plate}</b>` : ''}</div>`

// Roy reads the news when nobody else will. His jaw drops once for every word.
const roy = (s, p, n) => html`<div class="rg-person roy"><svg viewBox="0 60 200 140" aria-hidden="true">${CHECK}${SUIT}</svg><svg class="face rg-dummy" viewBox="0 0 100 100" aria-hidden="true"><g class="${p.at === undefined ? '' : 'rg-nod'}" data-key="n${s.at}-${n}"><rect x="42" y="84" width="16" height="16" fill="#b97a45"/><path d="M20 24Q20 10 50 10T80 24V60Q80 86 50 88 20 86 20 60Z" fill="#e6b27a"/><rect x="35" y="62" width="30" height="18" fill="#2c150b"/><g class="rg-jaw" style="--n:${p.n}"><path d="M35 63H65V84Q50 90 35 84Z" fill="#e6b27a"/><path d="M35 63V84M65 63V84" stroke="#8a5126" stroke-width="2"/><path d="M36 64H64" stroke="#a83a0a" stroke-width="4"/></g><path d="M15 42Q8 4 46 6 90 0 85 42L78 40Q80 24 62 24 40 26 30 20 22 26 22 40Z" fill="#2c150b"/><path d="M50 44l-6 12h11Z" fill="#c98d52"/><path d="M32 61Q40 52 50 57 60 52 68 61 58 60 50 61 42 60 32 61Z" fill="#2c150b"/><circle cx="37" cy="42" r="8" fill="#fff"/><circle cx="63" cy="42" r="8" fill="#fff"/><circle cx="37" cy="43" r="3.6" fill="#17141f"/><circle cx="63" cy="43" r="3.6" fill="#17141f"/><path class="rg-brow" d="M28 32L45 34M55 34L72 32" stroke="#2c150b" stroke-width="4.5" stroke-linecap="round"/></g></svg><b class="rg-plate">Roy</b></div>`

const studio = (seat, {picture = null, below = '', cls = ''} = {}) => html`<section class="rg-studio ${cls}"><div class="rg-wall">${ARCS}<b class="rg-station">Haddleford<br>Tonight</b></div>
  <div class="rg-set">${seat}${picture ? html`<div class="rg-screen">${pic(picture)}</div>` : ''}<div class="rg-desk"><i></i><i></i></div></div>${below}</section>`

// Every word has its moment, and an answer lands all at once. A person reads
// at their own pace, so for them the words just keep coming; Roy is given his
// line phrase by phrase, which keeps his voice, his jaw and the words together.
const PACE = .3
const FILED = raw('<i class="rg-file">from our files</i>')
function caption(s, g) {
  let t = .5
  const {bits} = s.lines[s.at], at = funny(s), long = spoken(bits, s.slots).length, roying = !reader(s)
  const ha = html`<div class="rg-ha">${s.laughs[at].slice(0, 24).map((id, i) => html`<b data-key="ha${at}-${i}" style="--c:${g.color(id)}">Ha</b>`)}</div>`
  return html`<div class="rg-lower ${long > 165 ? 'long' : long < 88 ? 'short' : ''}" data-key="line${s.at}"><b class="rg-tab">${s.card.head}</b>${ha}<p>${phrases(bits, s.slots).map((p, i) => {
    if (roying) t = 0
    const from = t
    t += p.n * PACE
    const said = p.text === undefined ? html`<em class="w" style="--t:${from.toFixed(2)}s">${p.lead}${s.slots[p.at].shown}${p.tail}</em>${s.slots[p.at].who ? '' : FILED}`
      : (k => p.text.split(/(\s+)/).map(w => !w.trim() ? w : html`<span class="w" style="--t:${(from + PACE * (/[\p{L}\p{N}]/u.test(w) ? k++ : k)).toFixed(2)}s">${w}</span>`))(0)
    return html`<span class="${roying && i > s.part ? 'wait' : ''}">${said}</span>`
  })}</p></div>`
}
const breath = (p, slots) => { const end = (p.text ?? slots[p.at].shown + p.tail).trimEnd(); return /[.?!]”?$/.test(end) ? .55 : /[,:;]”?$/.test(end) ? .35 : .12 }

// The whole bulletin on one sheet, in the largest type that fits it.
function script(s) {
  const long = s.lines.map(l => spoken(l.bits, s.slots).length)
  const tall = f => 11 + long.reduce((n, c) => n + Math.ceil((c + 5) * f * .56 / 132) * f * 1.3 + f * .42, 0)
  const size = [3.9, 3.6, 3.3, 3, 2.8].find(f => tall(f) < 68) || 2.6
  return html`<section class="rg-script" style="--f:${size}"><h2>${s.card.title}</h2>${s.lines.map((l, n) => html`<p>${l.bits.map(b => typeof b === 'string' ? b : html`<em>${s.slots[b.at].shown}</em>${s.slots[b.at].who ? '' : FILED}`)}${s.laughs[n].length ? html` <i class="rg-hn">ha × ${s.laughs[n].length}</i>` : ''}</p>`)}<footer>Vote on your phone for the funniest. Each vote is worth ${worth(s, 'vote')} to whoever wrote the line.${three(s) ? ' Laughs settle a tie.' : ''}</footer></section>`
}

// The anonymous source: a figure lit from behind, until the lights come up.
const source = (s, g, lit, below) => html`<section class="rg-source ${lit ? 'lit' : ''}"><div class="rg-blinds"></div>${lit ? person(s.slots[s.pick].who, g, 'wow') : raw('<div class="rg-person shade"><svg viewBox="0 0 200 200" aria-hidden="true"><path d="M4 200Q8 128 66 116Q54 96 54 66 54 18 100 18T146 66Q146 96 134 116 192 128 196 200Z" fill="#160a05"/></svg></div>')}${below}</section>`

// The guilty answer, still in the sentence that made it guilty.
function inContext(s) {
  const {bits} = lineOf(s, s.pick)
  return html`<p class="${spoken(bits, s.slots).length > 120 ? 'long' : ''}">${bits.map(b => typeof b === 'string' ? b : b.at === s.pick ? html`<em>${s.slots[b.at].shown}</em>` : s.slots[b.at].shown)}</p>`
}

// How the vote went, on the same breath as the next question.
const verdict = s => !s.picks.includes(s.pick) ? '' : s.split ? `A tie, settled by ${count(roar(s, s.pick), 'laugh')}. ` : `${s.picks.length > 1 ? 'Joint funniest' : 'Voted funniest'}, ${count(s.slots[s.pick].funny, 'vote')}. `

// With three, the question alone would give its writer away, so it comes later.
const asked = s => html`<p class="q">We had asked: <q>${s.slots[s.pick].q}</q></p>`

// The answer as its author typed it, with its question: the second laugh.
const said = x => `“${line(x.raw, 90).replace(/^[“"]|[”".]+$/g, '')}”`

// During the news every phone but the reader's is one big button, which needs no
// looking at: a laugh, seen on the TV at once.
const HAS = 5
// A late laugh is for the line before, until Roy gets to the joke in this one.
const funny = s => s.step === 'roll' && s.at && s.part < phrases(s.lines[s.at].bits, s.slots).findIndex(p => p.at !== undefined) ? s.at - 1 : s.at
function laugh(s, pid, name) {
  const at = funny(s), now = s.laughs[at]
  if (name === 'ha' && pid !== s.cast[at] && now.filter(id => id === pid).length < HAS) now.push(pid)
}
const laugher = (s, g, pid) => {
  const {say, hint: title} = s.step === 'read' ? cue(s, g, pid) : {}
  return g.passing ? {} : {id: `ha${s.round}`, say: 'Look up. Press when it is funny.', ...(say ? {hint: title} : {}), controls: [{kind: 'button', name: 'ha', label: 'Ha', optional: true}]}
}

// What the phone of a reader says while somebody else is on.
function cue(s, g, pid) {
  const k = s.cast.indexOf(pid, s.step === 'read' ? s.at + 1 : 0)
  if (k < 0) return {}
  return s.step === 'read' ? {say: 'You are on soon.', hint: `You take over in ${count(k - s.at, 'line')}.`} : {say: k ? 'You are on soon.' : 'You are on first.', hint: s.shared ? 'Your lines will come up here.' : HIRED[s.round]}
}

const HIRED = ['Sit up straight. Do not smile.', 'Clear your throat. Think of something sad.', 'Shuffle some papers. Look worried.']
const others = (g, pid) => g.players.filter(p => p.id !== pid).map(p => ({id: p.id, label: p.name, color: p.color}))
const look = (s, cls = '') => `${cls} ${late(s) ? 'late' : ''}`.trim()

const TUNE = {
  bpm: 118,
  voices: [
    {type: 'square', gain: .045, len: .7, cut: 2600, notes: '74 74 74 74 . 74 . 74 74 74 . 74 74 . 74 .'},
    {type: 'sawtooth', gain: .15, len: 3.4, cut: 1500, notes: '50+57+62 . . . . . 50+57+62 . 53+60+65 . . . . . . . 55+62+67 . . . . . 53+60+65 . 52+57+61 . . . . . . .'},
    {type: 'sawtooth', gain: .12, len: 2.4, cut: 2100, notes: '. . . . . . . . 74 . 77 . 81 . . . . . . . . . . . 79 . 77 . 76 . . . . . . . . . . . 74 . 72 . 70 . 69 . . . . . . . . . 73 . 76 . 81 . . .'},
    {type: 'triangle', gain: .32, len: 2, cut: 600, notes: '38 . . 38 . . 38 . 41 . . 41 . . 41 . 43 . . 43 . . 41 . 33 . . 33 . . 33 .'},
  ],
  drums: {kick: 'x.......x.....x.', snare: '............x.xx', hat: 'x.x.x.x.x.x.x.x.'},
}
// Under Roy: two beats to a word, very low, so that he seems to have a rhythm.
const BED = {
  bpm: 100,
  voices: [{type: 'triangle', gain: .2, len: 1.6, cut: 500, notes: '38 . . . 38 . . . 41 . . . 40 . . . 38 . . . 38 . . . 36 . . . 37 . . .'}],
  drums: {hat: '..x.', wood: '....x...........'},
}
// While the room deliberates: a clock and one worried bass note.
const HUSH = {
  bpm: 84,
  voices: [
    {type: 'triangle', gain: .22, len: 5, cut: 420, notes: '38 . . . . . . . . . . . . . . . 37 . . . . . . . . . . . . . . .'},
    {type: 'sine', gain: .05, len: 6, attack: .1, notes: '. . . . . . . . 69 . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 70 . . . . . . . . . . . . . . . . . . . . . . .'},
  ],
  drums: {wood: 'x...............', hat: '........x.......'},
}

// ---- The game ----

export default {
  id: 'regret', name: 'We Regret to Announce', tagline: 'Dull truths, grave news',
  min: 3, max: 8, minutes: 12, music: TUNE, decks,

  setup(g) {
    const zero = () => Object.fromEntries(g.ids.map(id => [id, 0]))
    const s = {step: 'intro', round: 0, points: zero(), asked: zero(), starred: zero(), offered: zero(), best: [], nights: [], settled: false, sources: [], roy: false, pics: [], refused: [], again: [], aired: []}
    commission(s, g)
    return s
  },

  steps: {
    intro: {
      secs: 6, next: () => 'write',
      phone: () => ({say: 'We need a few true answers.', hint: 'Just tell the truth. The news will make it funny.'}),
      tv: () => ({sfx: ['tada', 'teletype'], body: html`<section class="rg-ident">${GLOBE}<h1>Haddleford<br>Tonight</h1><p>All the news. Some of the facts.</p></section>`}),
    },

    write: {
      secs: s => Math.min(90, 40 + 20 * Math.max(...Object.keys(s.points).map(id => mine(s, id).length))),
      wait: (s, g) => g.ids.filter(id => mine(s, id).some(x => !x.who)),
      act(s, g, pid, {name, value}) {
        const x = s.slots[Number(/^q(\d+)$/.exec(name)?.[1] ?? -1)]
        if (!x || x.to !== pid || x.who) return
        const v = line(typeof value === 'string' ? value : '', MAX[x.shape] || 60)
        if (!/[\p{L}\p{N}]/u.test(v)) throw new Nope('A word or two, please.')
        if (x.shape === 'many' && /^[\W\d]+$/.test(v)) throw new Nope('How many of what? Say both.')
        x.who = pid
        x.raw = v
      },
      next(s, g) {
        // A question nobody answered is filled from the station's own files.
        for (const x of s.slots) { x.raw ||= x.eg; x.shown = fit(x.shape, x.raw, g.players.map(p => p.name)) }
        invite(s, g)
        return 'offer'
      },
      phone(s, g, pid) {
        const all = mine(s, pid), x = all.find(q => !q.who)
        if (!x) return {say: 'Thank you. The newsroom has it.', hint: 'What they do with it is out of your hands.'}
        const head = {id: `w${s.round}-${x.i}`, title: all.length > 1 ? `Question ${all.filter(q => q.who).length + 1} of ${all.length}` : 'One question', say: x.q}
        return {
          ...head, hint: QUOTED.has(x.shape) ? frame(x, g) : hint(x),
          // A box that begins LIKE has quotation marks round it: see the style sheet.
          controls: [{kind: 'text', name: 'q' + x.i, placeholder: QUOTED.has(x.shape) ? `Like: ${x.eg}` : hint(x).includes(x.eg) ? 'Your answer' : `e.g. ${x.eg}`, label: x.q, max: MAX[x.shape] || 60, button: 'Send it in'}],
        }
      },
      tv(s) {
        const done = s.slots.filter(x => x.who).length
        return {key: 'write' + s.round, look: look(s), sfx: 'teletype', body: html`<section class="rg-standby"><div class="rg-card-test"><i class="rg-bars"></i><div class="rg-ring"><b>Please<br>stand by</b></div><i class="rg-greys">${s.slots.map((x, i) => html`<u class="${i < done ? 'on' : ''}"></u>`)}</i></div>
          <div class="rg-wire"><h2>${s.round === 0 ? 'The newsroom needs facts' : late(s) ? 'The final edition' : 'More facts are needed'}</h2><p>${late(s) ? html`More about the people in this room.<br><b>Votes now pay ${worth(s, 'vote')}. The line of the night gets ${POINTS.night} more.</b>` : s.round ? html`This one is about all of you.<br>Tell us the truth about each other${three(s) ? ', and about yourselves' : ''}.` : html`Answer your phone truthfully.<br>The truth is all we ask. We will not say what for.`}</p><p class="rg-tally">${done === s.slots.length ? 'All facts received.' : `Facts received: ${done} of ${s.slots.length}`}</p></div></section>`}
      },
    },

    // Each invited reader may say no. If they all do, nobody is left reading in
    // silence: the rest of the room is asked for a line each.
    offer: {
      secs: 15,
      wait: s => s.invited.filter(id => !s.yes.includes(id) && !s.no.includes(id)),
      act(s, g, pid, {name}) {
        if (s.yes.includes(pid) || s.no.includes(pid) || !s.invited.includes(pid)) return
        if (name === 'yes') s.yes.push(pid)
        if (name === 'no') { s.no.push(pid); if (!s.again.includes(pid)) s.refused.push(pid) }
      },
      next(s, g) {
        s.shared = !s.yes.length && !g.passing
        s.cast = s.lines.map((_, i) => s.yes[Math.floor(i * s.yes.length / s.lines.length)] ?? null)
        return s.shared ? 'share' : 'title'
      },
      phone(s, g, pid) {
        if (s.yes.includes(pid)) return {say: 'You are hired.', hint: HIRED[s.round]}
        if (s.no.includes(pid) || !s.invited.includes(pid)) return {}
        const partners = s.invited.filter(id => id !== pid).map(g.name)
        return {
          id: `o${s.round}`, say: s.again.includes(pid) ? `One more chance. Will you read the news${partners.length ? ` with ${list(partners)}` : ''}?` : partners.length ? `Will you read the news with ${list(partners)}?` : ['You have the face for it. Will you read the news?', 'The newsreader has gone home. Will you step in?', 'One last bulletin. Will you read it?'][s.round],
          hint: `Out loud, and very gravely. Your phone has the words. It pays ${worth(s, 'reader')}.${g.passing ? ' Roy is made of wood.' : ''}`,
          controls: [{kind: 'button', name: 'yes', label: 'I will read it'}, {kind: 'button', name: 'no', label: g.passing ? 'Let Roy do it' : 'Not me', quiet: true}],
        }
      },
      tv: (s, g) => ({key: `offer${s.round}`, look: look(s), music: HUSH, bare: true, sfx: 'pop', body: studio(html`${s.invited.map(id => person(id, g))}`, {cls: 'offer', below: html`<div class="rg-lower"><b class="rg-tab">On in one minute</b><p>${list(s.invited.map(g.name))}, will you read the news?</p></div>`})}),
    },

    // Whoever says no here, or nothing, has their lines read by Roy.
    share: {
      secs: 12,
      wait: (s, g) => g.ids.filter(id => !s.invited.includes(id) && !s.yes.includes(id) && !s.no.includes(id)),
      act(s, g, pid, {name}) {
        if (s.yes.includes(pid) || s.no.includes(pid) || s.invited.includes(pid)) return
        if (name === 'in') s.yes.push(pid)
        if (name === 'out') s.no.push(pid)
      },
      next(s, g) {
        const pool = g.shuffle(g.ids.filter(id => !s.invited.includes(id)))
        s.cast = s.lines.map((_, i) => s.yes.includes(pool[i % pool.length]) ? pool[i % pool.length] : null)
        return 'title'
      },
      phone: (s, g, pid) => s.yes.includes(pid) ? {say: 'You are hired.', hint: 'Your lines will come up here.'} : s.no.includes(pid) || s.invited.includes(pid) ? {} : {
        id: `s${s.round}`, say: 'Will you read a few of the lines?', hint: `Out loud, and very gravely. It pays ${worth(s, 'reader')}.`,
        controls: [{kind: 'button', name: 'in', label: 'I am in'}, {kind: 'button', name: 'out', label: 'Let Roy read mine', quiet: true}],
      },
      tv: (s, g) => ({key: `share${s.round}`, look: look(s), music: HUSH, bare: true, sfx: 'pop', body: studio(roy(s, {n: 0}, 0), {cls: 'offer', below: html`<div class="rg-lower"><b class="rg-tab">On in half a minute</b><p>Then we will share it. Who is in?</p><small>Roy will read the rest. Roy is made of wood.</small></div>`})}),
    },

    title: {
      secs: 5, next(s) { s.at = s.part = 0; return reader(s) ? 'read' : 'roll' },
      phone: cue,
      tv: (s, g) => ({key: 'title' + s.round, look: look(s), music: null, sfx: ['teletype', s.round ? 'bell' : 'urgent', 'boom'], body: html`<section class="rg-headline"><i class="rg-rays"></i><h1>${s.card.head}</h1><p>${s.card.title}</p>${!s.cast.some(Boolean) ? html`<small>Read by Roy, who is made of wood</small>` : s.shared ? html`<small>${s.cast.includes(null) ? `Read by ${list([...new Set(s.cast)].filter(Boolean).map(g.name))}, and by Roy, who is made of wood` : `Read by ${list([...new Set(s.cast)].map(g.name))}, in turns`}</small>` : ''}</section>`}),
    },

    read: {
      secs: s => (s.shared ? 9 : 16) + words(s),
      wait: s => reader(s) && !s.turned ? [reader(s)] : [],
      // Two quick taps must not swallow a line, so a tap says which it turns.
      act(s, g, pid, {name}) {
        if (pid !== reader(s)) return laugh(s, pid, name)
        if (s.turned || name !== 'line' + s.at) return
        s.turned = true
        if (!s.cast.includes(pid, s.at + 1) && !s.gains[pid].reader) { pay(s, pid, 'reader'); s.aired.push(pid) }
      },
      next: turnPage,
      share: true,
      phone(s, g, pid) {
        if (pid !== reader(s)) return laugher(s, g, pid)
        const text = spoken(s.lines[s.at].bits, s.slots), next = s.cast[s.at + 1]
        return {
          id: `r${s.round}-${s.at}`, title: s.lines[s.at].how, calm: true,
          // The smaller type of a hint, so that a long line and its button fit.
          ...(text.length > 130 ? {hint: text} : {say: text}),
          controls: [{kind: 'button', name: 'line' + s.at, label: isLast(s) ? 'And good night' : next === pid ? 'Next line' : `Over to ${next ? g.name(next) : 'Roy'}`}],
        }
      },
      tv: (s, g) => ({key: 'air' + s.round, music: null, bare: true, look: look(s, 'air'), body: studio(person(reader(s), g, s.at % 3 === 2 ? 'sad' : 'calm', g.name(reader(s))), {picture: s.card.pic, below: caption(s, g)})}),
    },
    roll: {
      secs(s) {
        const all = phrases(s.lines[s.at].bits, s.slots), p = all[s.part]
        return p.n * PACE + (s.part === all.length - 1 ? isLast(s) ? 6 : 4.5 : all[s.part + 1].at !== undefined ? .5 : breath(p, s.slots))
      },
      next(s, g) {
        s.roy = true
        if (s.part >= phrases(s.lines[s.at].bits, s.slots).length - 1) return turnPage(s, g)
        s.part++
        return 'roll'
      },
      act(s, g, pid, {name}) { laugh(s, pid, name) },
      phone: laugher,
      tv(s, g) {
        const p = phrases(s.lines[s.at].bits, s.slots)[s.part]
        return {key: 'air' + s.round, music: BED, bare: true, look: look(s, 'air'), ping: [`${s.round}-${s.at}-${s.part}`, `anchor${p.at === undefined ? '' : 'loud'}${Math.min(20, p.n)}`],
          body: studio(roy(s, p, s.part), {picture: s.card.pic, below: caption(s, g)})}
      },
    },

    vote: {
      secs: 40,
      wait: (s, g) => g.ids.filter(id => s.votes[id] === undefined && s.ballots[id]?.length),
      act(s, g, pid, {name, value}) {
        if (name !== 'funny' || s.votes[pid] !== undefined || !Number.isInteger(value)) return
        if (s.slots[value]?.who === pid) throw new Nope('That one is yours.')
        if (s.ballots[pid]?.includes(value)) s.votes[pid] = value
      },
      next: afterVote,
      phone: (s, g, pid) => s.votes[pid] !== undefined || !s.ballots[pid]?.length ? {say: 'Noted.', hint: 'Look innocent.'} : {
        id: `v${s.round}`, say: 'Which line was the funniest?',
        controls: [{kind: 'choose', name: 'funny', wide: true, options: s.ballots[pid].map(i => ({id: i, label: s.slots[i].shown}))}],
      },
      tv: s => ({key: 'vote' + s.round, look: look(s), music: HUSH, sfx: 'whoosh', body: script(s)}),
    },

    // Its author taps a name too, so that nobody can be told by a phone lying idle.
    source: {
      secs: s => three(s) ? 15 : 25,
      wait: (s, g) => g.ids.filter(id => !s.guesses[id]),
      act(s, g, pid, {name, value}) {
        if (name !== 'who' || s.guesses[pid]) return
        if (!g.ids.includes(value) || value === pid) throw new Nope('Point at somebody else.')
        s.guesses[pid] = value
      },
      next(s, g) {
        const {who} = s.slots[s.pick]
        for (const id of g.ids) if (id !== who && s.guesses[id]) s.guesses[id] === who ? pay(s, id, 'spotted') : pay(s, who, 'fooled')
        return 'lights'
      },
      phone(s, g, pid) {
        if (s.guesses[pid]) return s.slots[s.pick].who === pid ? {say: `You are blaming ${g.name(s.guesses[pid])}.`, hint: 'Look innocent.'} : {say: 'Noted.', hint: 'Watch their faces.'}
        const x = s.slots[s.pick], controls = [{kind: 'choose', name: 'who', options: others(g, pid)}]
        return x.who === pid ? {title: x.shown, say: 'You wrote this. Who gets the blame?', hint: `You get ${worth(s, 'fooled')} for each person who guesses wrong.`, controls}
          : {title: x.shown, say: 'Who wrote that?', hint: `A right guess pays ${worth(s, 'spotted')}.`, controls}
      },
      tv: (s, g) => ({key: 'source' + s.round, look: look(s), music: HUSH, sfx: 'boom', body: source(s, g, false, html`<div class="rg-lower"><b class="rg-tab">${verdict(s)}Who wrote it?</b>${three(s) ? '' : asked(s)}${inContext(s)}<small>The writer is trying to pin it on somebody else.</small></div>`)}),
    },
    lights: {
      secs: 3, next: () => 'unmask', phone: () => ({}),
      tv: (s, g) => ({key: 'lights' + s.round, look: look(s), music: null, sfx: 'drum', body: source(s, g, false, html`<div class="rg-lower"><b class="rg-tab">Our source</b><p>${s.picks.includes(s.pick) ? 'The funniest line of the bulletin was written by' : 'That line was written by'}</p></div>`)}),
    },
    unmask: {
      secs: s => three(s) ? 6 : 8, phone: () => ({}),
      next(s, g) {
        if (late(s)) nightly(s)
        return 'sorry'
      },
      tv(s, g) {
        const x = s.slots[s.pick], right = g.ids.filter(id => id !== x.who && s.guesses[id] === x.who), wrong = g.ids.filter(id => id !== x.who && s.guesses[id] && s.guesses[id] !== x.who)
        const blamed = s.guesses[x.who], fell = wrong.filter(id => s.guesses[id] === blamed)
        return {key: 'unmask' + s.round, look: look(s), music: null, sfx: 'tada', body: source(s, g, true, html`<div class="rg-lower"><b class="rg-tab">${g.name(x.who)}</b>${three(s) ? asked(s) : ''}<p class="a"><em>${said(x)}</em></p>
          ${fee(s, s.pick) ? html`<small>${fee(s, s.pick)}</small>` : ''}<small>${right.length ? `${list(right.map(g.name))} knew: +${worth(s, 'spotted')}${right.length > 1 ? ' each' : ''}.` : wrong.length ? '' : 'Nobody knew.'}${wrong.length ? ` ${g.name(x.who)} fooled ${right.length ? wrong.length > 3 ? count(wrong.length, 'person', 'people') : list(wrong.map(g.name)) : 'everybody'}: +${wrong.length * worth(s, 'fooled')}.` : ''}</small>${blamed ? html`<small>${g.name(x.who)} tried to pin it on ${g.name(blamed)}${fell.length ? `, and ${list(fell.map(g.name))} believed it` : ', and nobody believed it'}.</small>` : ''}</div>`)}
      },
    },

    // Who wrote every line that got a vote, and the scores. Last of all, the
    // line of the night.
    sorry: {
      secs: s => 6 + Math.min(6, s.slots.filter(x => x.funny).length) + (s.nights.length ? 3 : 0),
      next(s, g) {
        if (late(s)) return 'end'
        s.round++
        commission(s, g)
        return 'write'
      },
      phone: () => ({}),
      tv(s, g) {
        const won = s.slots.map((x, i) => i).filter(i => s.slots[i].funny || i === s.pick && !s.picks.length).sort((a, b) => s.slots[b].funny - s.slots[a].funny)
        const read = g.players.filter(p => s.gains[p.id]?.reader).map(p => p.name), [night] = s.nights, shared = s.nights.length > 1
        return {key: 'sorry' + s.round, look: look(s), sfx: night ? 'tada' : 'teletype', body: html`<section class="rg-sorry ${won.length > 4 ? 'many' : ''}"><h2>${won.length ? 'Who wrote what' : 'Nobody wrote anything'}</h2>
          <ul>${won.map((i, n) => { const x = s.slots[i]; return html`<li class="${s.picks.includes(i) ? 'won' : ''}" style="--i:${n}">${face(g.color(x.who), s.picks.includes(i) ? 'win' : 'done', 60)}<div><b>${g.name(x.who)}</b><p class="a">${said(x)}</p></div>${x.funny ? html`<span class="fee">${count(x.funny, 'vote')}<br>+${x.funny * worth(s, 'vote')}</span>` : ''}</li>` })}</ul>
          ${night ? html`<p class="night">${shared ? html`Line of the night, shared: <b>${list(s.nights.map(x => g.name(x.who)))}</b> +${worth(s, 'night')} each` : html`Line of the night${s.settled ? `, on ${count(night.laughs, 'laugh')}` : ''}: <b>${g.name(night.who)}</b>, ${said(night)} +${worth(s, 'night')}`}</p>` : ''}
          <ol>${[...g.players].sort((a, b) => s.points[b.id] - s.points[a.id]).map(p => html`<li>${face(p.color, 'calm', 50)}<span>${p.name}</span> <b>${s.points[p.id]}</b>${gained(s, p.id) ? html`<i>+${gained(s, p.id)}</i>` : ''}</li>`)}</ol>
          ${read.length ? html`<p class="air">${list(read)} read the news: +${worth(s, 'reader')}${read.length > 1 ? ' each' : ''}</p>` : ''}</section>`}
      },
    },
  },

  results(s, g) {
    const best = s.nights.length > 2 ? [`Line of the night, shared by ${list(s.nights.map(x => g.name(x.who)))}`]
      : s.nights.map(x => `Line of the night, from ${g.name(x.who)}: ${/[.!?]$/.test(x.shown) ? `“${x.shown}”` : x.shown}`)
    // Whoever came last has the last word, if they wrote anything that can be said.
    const last = [...g.ids].sort((a, b) => s.points[a] - s.points[b])[0], word = s.slots.find(x => x.who === last && QUOTED.has(x.shape) && !s.nights.some(y => y.shown === x.shown))
    return {points: s.points, lines: [...best, word ? `And the last word goes to ${g.name(last)}: “${word.shown}”` : s.roy ? 'Roy has been put back in his box.' : ''].filter(Boolean)}
  },
}
