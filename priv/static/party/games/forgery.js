// Everyone answers once as themselves and forges a friend. The room then tries to
// pick each person's real words out of the forgeries. Half the people are voted on
// after one forgery each, the rest after another. Three or four people have time for
// second turns. In the last vote everybody forges whoever is last, for double points.
import {html, raw, line, same, plain, list, count, Nope} from '../kit.js'
import {face} from '../faces.js'
import {prompts, examples, last} from '../content/forgery.js'

const AGAIN = 3, FINAL = 4 // acts: two halves, a round for small tables, the last vote
const MAX = 90, LAST_MAX = 60
// Every vote pays somebody the same: the finder and the found, or the forger.
const EACH = 100, TWIN = 300

// ---- Words ----

// Everybody's words stay as they typed them: the capitals and the full stop are
// often the joke. So that habits do not give a person away, the game's own line
// takes on the habits of somebody at the desk.
export function copy(text, like) {
  const letters = like.replace(/[^\p{L}]/gu, '')
  const t = letters.length > 2 && letters === letters.toUpperCase() && letters !== letters.toLowerCase() ? text.toUpperCase() : letters && like === like.toLowerCase() ? text.toLowerCase().replaceAll("'", like.includes("'") ? "'" : '') : text
  return like.endsWith('.') && /[\p{L}\p{N}]$/u.test(t) ? t + '.' : t
}
// A space before a full stop is a habit of the thumb, and only one person here has it.
// A line that is too long ends at a whole word. The phone lets one letter more be typed
// than fits, which is how a line that was stopped is told from one that just fitted.
function typed(value, max) {
  const t = line(value, max + 1).replace(/\s+([.,!?;:…]+)(?=\s|$)/g, '$1'), all = [...t]
  return all.length <= max ? t : [...all.join('').replace(/^(.{20,})\s\S*$/u, '$1')].slice(0, max).join('')
}
const alike = (a, b) => a === b || same(a, b)

// Two lines a voter could not tell apart: enough of the same telling words.
const COMMON = new Set("a an the and or but so as at by for from in of on to up with i im ive ill id me my you your it its this that there is are was were be am do did does have had has will would can could just what not dont we our us".split(' '))
const telling = t => new Set(plain(t).split(' ').filter(w => w && !COMMON.has(w)))
const shared = (a, b) => [...telling(a)].filter(w => telling(b).has(w)).length
export const near = (a, b) => { const n = shared(a, b); return n > 1 || (n === 1 && Math.min(telling(a).size, telling(b).size) < 3) }

// Two lines that say the same thing in nearly the same words. The second writer is
// asked for another.
const FILLER = new Set('a an the and so oh ok okay very much really just please im i am it is its my me you your to well'.split(' '))
const gist = t => new Set(plain(t.replace(/['’]/g, '')).split(' ').filter(w => w && !FILLER.has(w)))
export function close(a, b) {
  if (alike(a, b)) return true
  const x = gist(a), y = gist(b), both = [...x].filter(w => y.has(w)).length
  return both > 0 && both / (x.size + y.size - both) > .75
}

// ---- Who forges whom ----

// Two halves of writing and voting. Everybody forges one person in each, and
// whoever is voted on in a half has two forgeries by the end of it. Nobody forges
// themselves, or the same person twice. With an odd number, somebody in the first
// half is already forging for the second.
export function plan(g, order) {
  const half = order.length >> 1, first = order.slice(0, half), second = order.slice(half), odd = second.length > half
  const twice = list => list.flatMap(id => [id, id])
  const slots = [...twice(first), ...(odd ? [second[0]] : []), ...twice(second).slice(odd ? 1 : 0)]
  const jobs = Object.fromEntries(order.map(id => [id, [id]]))
  const fill = k => k === slots.length || g.shuffle(order.filter(id => jobs[id].length === (k < order.length ? 1 : 2) && !jobs[id].includes(slots[k])))
    .some(id => { jobs[id].push(slots[k]); if (fill(k + 1)) return true; jobs[id].pop(); return false })
  fill(0)
  return {jobs, halves: [first, second]}
}
const behind = (s, g, ids) => g.shuffle(ids).sort((a, b) => s.points[a] - s.points[b])
// Who gets another turn when everybody has had one: the two furthest behind, and never
// anyone who leads or shares the lead. If all are level, two names are drawn.
export function seconds(s, g) {
  const rank = behind(s, g, g.ids), lead = Math.max(...g.ids.map(id => s.points[id])), below = rank.filter(id => s.points[id] < lead)
  const level = !below.length, pool = level ? rank : below, again = pool.slice(0, 2), cut = s.points[again.at(-1)]
  const tied = pool.filter(id => s.points[id] === cut)
  return {again, level, tied: tied.some(id => !again.includes(id)) ? tied : []}
}
// The last vote is about whoever is last when it comes, then whoever has been asked
// about least, and then a name from a hat.
export function starOf(s, g) {
  const rank = behind(s, g, g.ids), tied = rank.filter(id => s.points[id] === s.points[rank[0]])
  const fresh = tied.filter(id => !s.again.includes(id)), left = fresh.length ? fresh : tied
  return {star: left[0], tied: tied.length > 1 ? tied : [], level: tied.length === g.ids.length, hat: left.length > 1}
}
// The last vote pays double: enough to settle a close night, not to undo one. The TV
// only says that last place can still win when that is so.
// That takes two friends who spot them, and the lowest two will do.
export function canWin(s, g) {
  const rest = g.ids.filter(id => id !== s.star).map(id => s.points[id]).sort((a, b) => a - b)
  return rest.every((n, i) => n + (i < 2 ? EACH * 2 : 0) < s.points[s.star] + EACH * 4)
}

// Prompts for an evening should not come back to the same thing: one about parking is
// enough. A few more than needed are dealt, and those with most in common are left.
const PLAIN = new Set('frie some text says answ writ note firs line ever very with from than there this that they what when have been were asks tell shou name about into after next befo'.split(' ').map(w => w.slice(0, 4)))
const topics = p => [...new Set((plain(p.you).match(/\p{L}{4,}/gu) || []).map(w => w.slice(0, 4)).filter(w => !PLAIN.has(w)))]
function fresh(g, n, had) {
  const pool = g.deal('prompts', n + 3), clash = p => topics(p).filter(t => had.includes(t)).length
  return Array.from({length: n}, () => {
    const best = pool.reduce((a, b) => clash(b) < clash(a) ? b : a)
    pool.splice(pool.indexOf(best), 1)
    had.push(...topics(best))
    return best
  })
}
function stage(s, g, act, order, jobs) {
  const cards = fresh(g, order.length, s.topics)
  Object.assign(s, {act, page: 0, late: false, redo: {}, jobs, order, at: -1, cards: []})
  order.forEach((id, i) => { s.said[id] = {}; s.prompt[id] = cards[i] })
  return 'write'
}
// With two people getting a second turn, they tell the truth and forge each other, and
// the rest forge them both. With one, everybody forges that one.
const extra = (s, g) => stage(s, g, AGAIN, s.again, Object.fromEntries(g.ids.map((id, i) => [id, s.again.includes(id) ? [id, ...s.again.filter(x => x !== id)] : i % 2 ? s.again : [...s.again].reverse()])))
const finale = (s, g) => stage(s, g, FINAL, [s.star], Object.fromEntries(g.ids.map(id => [id, [s.star]])))

// ---- The case on the desk ----

const HOUSE = 'house'
const called = (g, id) => id === HOUSE ? 'the game' : g.name(id)
const cap = t => t.charAt(0).toUpperCase() + t.slice(1)

const target = s => s.order[s.at]
const each = s => s.act === FINAL ? EACH * 2 : EACH
// The sheets somebody owes right now. Each has its own moment and its own clock, so
// a slow writer loses one at most. A phone going round does two in its first visit.
const sheets = (s, g, pid) => s.late ? s.order.filter(id => id === pid) : g.passing && s.act === 1 ? s.jobs[pid].slice(0, 2) : [s.jobs[pid][s.page]]
const owed = (s, g, pid) => sheets(s, g, pid).filter(to => s.said[to][pid] === undefined)
const real = s => s.cards.find(c => c.real)
const forgers = c => c.by.slice(c.real ? 1 : 0)
const people = c => forgers(c).filter(id => id !== HOUSE)
const votesFor = (s, c) => Object.keys(s.votes).filter(id => s.votes[id] === c.id)
const open = (s, pid) => s.cards.filter(c => !c.by.includes(pid))
// Somebody who wrote the target's very words has nothing right left to choose.
const voters = (s, g) => g.ids.filter(id => id !== target(s) && !real(s).by.includes(id) && open(s, id).length > 1)
const asked = (s, g) => !g.passing && !s.fav && s.cards.some(c => !c.real)
const them = (s, g, id) => s.prompt[id].them.replaceAll('{name}', () => g.name(id))
const add = (s, id, n) => { s.points[id] += n }

const small = g => g.ids.length < 5
function nextCase(s, g) {
  while (++s.at < s.order.length) {
    const id = target(s), said = s.said[id], cards = []
    for (const by of [id, ...g.ids.filter(x => x !== id)]) {
      if (said[by] === undefined) continue
      const twin = cards.find(c => alike(c.text, said[by]))
      if (twin) twin.by.push(by)
      else cards.push({text: said[by], by: [by], real: by === id})
    }
    if (!cards.length) continue
    // The game forges one too, except in the last vote, which belongs to the friends,
    // and more wherever a sheet is missing: with four on the desk, somebody who wrote one still has three to choose from. It holds back
    // a line that is close to one on the desk, unless there would be too few.
    const full = Math.max(4, cards.length + (s.act < FINAL ? 1 : 0)), likeness = t => Math.max(...cards.map(c => shared(c.text, t)))
    if (cards.some(c => c.real)) {
      const lines = g.shuffle(s.prompt[id].house).map(h => h.replaceAll('{name}', () => g.name(id))).sort((a, b) => likeness(a) - likeness(b))
      for (const clash of [near, alike]) for (const text of lines) {
        if (cards.length < full && !cards.some(c => alike(c.text, text) || clash(c.text, text))) cards.push({text: copy(text, g.pick(cards.filter(c => c.by[0] !== HOUSE)).text), by: [HOUSE], real: false})
      }
    }
    Object.assign(s, {cards: g.shuffle(cards).map((c, i) => ({...c, id: 'ABCDEFGH'[i]})), votes: {}, fav: null, word: null, offer: null, beats: [], beat: -1, teased: false})
    if (!real(s)) { for (const c of s.cards) for (const f of c.by) add(s, f, each(s)); return 'blank' }
    s.cases++
    return voters(s, g).length ? 'vote' : 'read'
  }
  if (s.act === FINAL) return s.best ? 'best' : 'end'
  if (s.act === 1) {
    Object.assign(s, {act: 2, page: 2, redo: {}, late: false, order: s.halves[1], at: -1})
    s.next = 'half'
    return small(g) || g.passing ? 'write' : 'lap'
  }
  s.next = s.act === 2 && small(g) && !g.passing ? 'again' : 'last'
  if (s.next === 'again') Object.assign(s, seconds(s, g))
  else Object.assign(s, starOf(s, g))
  return 'lap'
}

// No card pays anybody more than two votes' worth, so that nobody runs away with the
// night. In the comeback round only the two it is about are paid for fooling, and being
// spotted pays them for three friends: the others have a lead to defend.
const helper = (s, f) => s.act === AGAIN && !s.level && !s.again.includes(f)
const fooledPay = (s, c, f) => helper(s, f) ? 0 : Math.min(EACH * 2, votesFor(s, c).length * each(s))
const likedPay = (s, c, f) => Math.min(EACH, EACH * 2 - fooledPay(s, c, f))
// A subject nobody spotted is a mystery, and that is worth something too.
function ownPay(s) {
  const n = votesFor(s, real(s)).length
  return n ? Math.min(s.act === AGAIN && !s.level ? 3 : 2, n) * each(s) : Object.keys(s.votes).length ? EACH : 0
}

// Everything this case pays, and why. The score and the phones both read it.
export function pays(s) {
  const out = []
  const n = each(s)
  for (const c of s.cards) {
    const who = votesFor(s, c)
    if (c.real) {
      for (const to of who) out.push({to, n, kind: 'spotted'})
      if (ownPay(s)) out.push({to: target(s), n: ownPay(s), kind: who.length ? 'known' : 'mystery', who})
      for (const to of people(c)) out.push({to, n: n + TWIN - EACH, kind: 'twin'})
    } else for (const to of people(c)) {
      if (who.length) out.push({to, n: fooledPay(s, c, to), kind: 'fooled', who})
      if (c.id === s.fav && likedPay(s, c, to)) out.push({to, n: likedPay(s, c, to), kind: 'approved'})
    }
  }
  return out
}
export function score(s) {
  for (const p of pays(s)) {
    add(s, p.to, p.n)
    if (!['approved', 'twin', 'mystery'].includes(p.kind)) s[p.kind][p.to] += p.kind === 'spotted' ? 1 : p.who.length
  }
  for (const c of s.cards) {
    // The forgery the room will want read out again at the end.
    const worth = c.real ? 0 : votesFor(s, c).length + (s.fav === c.id ? .5 : 0)
    if (people(c).length && worth > (s.best?.worth ?? 0)) s.best = {worth, text: c.text, by: people(c), as: target(s), fooled: votesFor(s, c), ask: s.prompt?.[target(s)].them ?? ''}
  }
  s.beats = running(s)
}
const SAYS = {
  spotted: (s, g) => `You spotted ${g.name(target(s))}`, known: (s, g, p) => `${list(p.who.map(g.name))} spotted you`,
  fooled: (s, g, p) => `You fooled ${list(p.who.map(g.name))}`, approved: (s, g) => `${g.name(target(s))} liked your forgery`, twin: () => 'Word for word', mystery: () => 'Nobody spotted you. A mystery',
}
// The whole of it on the phone. Word for word keeps its secret until the TV says it.
function receipt(s, g, pid) {
  const all = pays(s).filter(p => p.to === pid), mine = all.filter(p => p.kind !== 'twin' || s.step === 'twin'), sum = mine.reduce((n, p) => n + p.n, 0)
  const pick = s.cards.find(c => c.id === s.votes[pid]), wrong = pick && !pick.real ? `Fooled by ${list(pick.by.map(f => called(g, f)))}` : ''
  const why = mine.map(p => `${SAYS[p.kind](s, g, p)}${p.n ? `, +${p.n}` : ''}.`)
  if (sum) return {say: `+${sum}`, hint: [...why, wrong && wrong + '.'].filter(Boolean).join(' ')}
  return all.length ? mine.length ? {say: why[0].slice(0, -1)} : {say: 'Wait for it'} : wrong ? {say: wrong} : {}
}

// Which sheets are stamped together, and in what order. It follows the vote, so
// the room cannot tell from the first stamp how the rest will fall.
export function running(s) {
  const truth = real(s).id, cast = Object.keys(s.votes).length, found = votesFor(s, real(s)).length
  const fakes = s.cards.filter(c => !c.real).map(c => [votesFor(s, c).length, c.id]).sort((a, b) => a[0] - b[0])
  const ids = fakes.map(f => f[1]), flops = fakes.filter(f => !f[0]).map(f => f[1]), hits = fakes.filter(f => f[0]).map(f => f[1])
  // In the last vote every forgery that worked gets a blow of its own, and the best of
  // them stays on the desk beside the truth until the end.
  if (s.act === FINAL) {
    const rival = ids.at(-1), rest = hits.filter(id => id !== rival)
    return [[...flops.filter(id => id !== rival), ...rest.slice(0, -2)], ...rest.slice(-2).map(id => [id]), [truth, ...(rival ? [rival] : [])]].filter(b => b.length)
  }
  if (cast && found === cast) return [[truth, ...ids]]
  if (!cast || !hits.length) return [ids, [truth]].filter(b => b.length)
  if (found && s.cases % 2 === 0) return [[truth], ids]
  return [[...flops, ...hits.slice(0, -1)], hits.slice(-1), [truth]].filter(b => b.length)
}
const lastStamp = s => s.beat === s.beats.length - 1
// The last blow belongs to the target, whose phone asks for a word from the very
// start of it: buttons that were redrawn halfway used to swallow the tap.
function strike(s, g) {
  const next = s.beats[s.beat + 1]
  if (s.act === FINAL && !s.teased && (s.beat + 2 === s.beats.length || (next.length === 1 && votesFor(s, s.cards.find(c => c.id === next[0])).length))) { s.teased = true; return 'tease' }
  s.teased = false
  s.beat++
  return lastStamp(s) && !g.passing ? 'last' : 'stamp'
}
const after = (s, g) => people(real(s)).length ? 'twin' : nextCase(s, g)

// The target answers the room, so what there is to say depends on the vote. The lines
// are dealt like cards, so a table does not hear one twice.
function offer(s, g) {
  const cast = Object.keys(s.votes), right = cast.filter(v => s.votes[v] === real(s).id), wrong = cast.filter(v => !right.includes(v)), split = right.length && wrong.length
  const special = [...(split && right.length === 1 ? ['right'] : []), ...(split && wrong.length === 1 ? ['wrong'] : []), ...(s.fav === 'none' ? ['refused'] : s.fav ? ['liked'] : [])]
  const usual = !cast.length ? 'silent' : !right.length ? 'none' : !wrong.length ? 'all' : 'some'
  // With two voters who disagree, each of them gets a line to their name.
  const [a, b] = special.length > 1 && cast.length < 3 && split ? special : [special.length ? g.pick(special) : 'silent', usual]
  const fill = deck => g.deal(deck, 1)[0].replaceAll('{r}', () => g.name(right[0])).replaceAll('{w}', () => g.name(wrong[0])).replaceAll('{f}', () => `‘${s.cards.find(c => c.id === s.fav).text.replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')}’`)
  s.offer = {a: fill(a), b: fill(b)}
}

// ---- Drawing ----

const petals = n => Array.from({length: n}, (_, i) => `<ellipse cx="50" cy="50" rx="47" ry="17" transform="rotate(${i * 180 / n} 50 50)"/>`).join('')
const ROSE = raw(`<svg class="rose" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width=".7">${petals(12)}<circle cx="50" cy="50" r="48"/></g></svg>`)
const SEAL = raw(`<svg viewBox="0 0 120 120" aria-hidden="true"><defs><path id="fg-ring" d="M60 60m-39 0a39 39 0 1 1 78 0a39 39 0 1 1 -78 0"/></defs><circle cx="60" cy="60" r="57" fill="#4a2196"/><circle cx="60" cy="60" r="53.5" fill="none" stroke="#fff" stroke-width="1.6"/><circle cx="60" cy="60" r="34" fill="#fbf4f0"/><g fill="none" stroke="#4a2196" stroke-width=".5" opacity=".6" transform="translate(27 27) scale(.66)">${petals(12)}</g><text fill="#fff" font-size="18" font-weight="900"><textPath href="#fg-ring" textLength="243" lengthAdjust="spacing">GENUINE ★ GENUINE ★ </textPath></text></svg>`)
// Worn rubber: the ink is torn at the edges and thin in places.
const WORN = raw('<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="fg-worn" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.8" result="d"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -9 8.1" result="m"/><feComposite in="d" in2="m" operator="in"/></filter></svg>')

const LAMP = raw('<svg class="face" viewBox="0 0 100 100" aria-hidden="true"><path d="M46 4h8v26h-8z" fill="#fbf4f0"/><path d="M10 66Q14 26 50 26T90 66Z" fill="#e0355a"/><ellipse cx="50" cy="76" rx="26" ry="9" fill="#fffbe2"/></svg>')

const photo = (g, id, mood = 'calm') => html`<span class="photo">${face(g.color(id), mood, 90)}</span>`

function example(s, g, told) {
  const [who, friend] = s.sample.ids.map(g.name), {moment, truth, fake, flip} = s.sample
  const sheet = (text, real) => html`<li data-key="${real ? 'real' : 'fake'}" class="${told ? real ? 'real fresh' : 'forged fresh' : ''}"><article>${ROSE}<p class="${size(text)}">${text}</p><footer>${told && !real ? html`<span class="stamp">Forged</span>` : html`<span class="sign">${who}</span>`}${told && real ? html`<span class="seal">${SEAL}${face(g.color(s.sample.ids[0]), 'win', 60)}</span>` : ''}</footer></article><p class="earns">${!told ? '' : real ? `Spot the real ${who}: ${EACH} for you, ${EACH} for ${who}` : `Fall for this one: ${EACH} for ${friend}, who wrote it`}</p></li>`
  const both = [sheet(truth, true), sheet(fake, false)]
  return html`${WORN}<section class="desk example ${told ? 'hit' : 'enter'}"><header>${photo(g, s.sample.ids[0], told ? 'win' : 'calm')}<div><p>${told ? `${friend} forged the other one` : `For example: ${moment.replaceAll('{name}', () => who)}`}</p><h2>${told ? `That is so ${who}` : `Which one is the real ${who}?`}</h2></div></header><ol class="sheets n2">${flip ? both.reverse() : both}</ol></section>`
}
const size = t => t.length < 19 ? 'xl' : t.length < 40 ? 'l' : t.length < 64 ? 'm' : 's'

const approval = (s, g, c) => { const who = people(c), n = who.length && likedPay(s, c, who[0]); return html`<li class="fav">${g.name(target(s))} ${!who.length ? 'prefers the game' : `approves${n ? ` +${n}${who.length > 1 ? ' each' : ''}` : ''}`}</li>` }
// What the forger said may be quoted in the last word, which then has its own marks.
const quoted = t => t.includes('‘') ? t : `“${t}”`
const INSULTS = ['“How dare you”', '“Not in a hundred years”', '“The nerve”', '“Who, me?”']

// The one picture the whole game turns on: a person's file and the sheets that
// all claim to be theirs. Every beat is this picture with more ink on it.
function desk(s, g, {kicker, head, mood = 'calm', gain = 0, now = [], enter = false, faces = false, quote = false, only = null, busy = ''}) {
  const on = only ? s.cards.filter(c => only.includes(c.id)) : s.cards
  const id = target(s), blank = s.step === 'blank', out = blank ? s.cards.map(c => c.id) : s.beats.slice(0, s.beat + 1).flat(), shut = !blank && s.beat >= 0 && lastStamp(s)
  return html`${WORN}<section class="desk ${now.length ? 'hit' : ''} ${enter ? 'enter' : ''}">
    <header>${photo(g, id, mood)}<div><p>${kicker}</p><h2 class="${quote ? 'quote' : ''} ${String(head).length > 60 ? 'longer' : String(head).length > 26 ? 'long' : ''}">${head}</h2></div>${gain ? html`<strong class="gain"><b>${g.name(id)}</b>+${gain}</strong>` : busy ? html`<p class="busy">${busy}</p>` : ''}</header>
    <ol class="sheets n${on.length} ${on.length > 4 ? 'grid' : ''} ${faces && (on.length > 4 || on.some(c => votesFor(s, c).length > 2)) ? 'counted' : ''} ${faces && on.some(c => votesFor(s, c).length > 4) ? 'crowd' : ''}">${on.map((c, i) => {
      const shown = out.includes(c.id), forged = shown && !c.real, genuine = shown && c.real, v = votesFor(s, c), by = forgers(c)
      const paid = f => f === HOUSE ? 0 : blank ? each(s) : fooledPay(s, c, f)
      return html`<li data-key="${c.id}" style="--i:${i};--s:${Math.max(0, now.indexOf(c.id))}" class="${forged ? 'forged' : ''} ${genuine ? 'real' : ''} ${now.includes(c.id) ? 'fresh' : ''} ${shut && forged ? 'spent' : ''}">
        <article>${ROSE}<span class="tab"><i>${c.id}</i>${forged ? html`<span class="by">${by.map(f => html`<span>${f === HOUSE ? LAMP : face(g.color(f), paid(f) ? 'win' : 'calm', 40)}<b>${cap(called(g, f))}</b>${paid(f) ? html`<em>+${paid(f)}</em>` : ''}</span>`)}</span>` : ''}</span>
          <p class="${size(c.text)}">${c.text}</p>
          <footer>${forged ? html`<span class="stamp">Forged</span>` : html`<span class="sign">${g.name(id)}</span>`}${genuine ? html`<span class="seal">${SEAL}${face(g.color(id), mood, 60)}</span>` : ''}</footer>
        </article>
        <ul class="fell ${v.length > 2 ? 'many' : ''}">${faces && (s.act !== FINAL || shown || only) ? html`${v.map((p, k) => html`<li data-key="${p}" style="--k:${k}">${face(g.color(p), forged ? 'sad' : genuine ? 'win' : 'calm', 40)}<b>${g.name(p)}</b>${genuine && v.length < 2 ? html`<em>+${each(s)}</em>` : ''}</li>`)}${genuine && v.length > 1 ? html`<li><em>+${each(s)} each</em></li>` : ''}${forged && s.fav === c.id ? approval(s, g, c) : ''}${forged && s.fav === 'none' ? html`<li class="fav no">${g.name(id)}: ${INSULTS[i % INSULTS.length]}</li>` : ''}` : ''}</ul>
      </li>`
    })}</ol></section>`
}
const HOUSES = ['The game wrote none of these', 'One was written by the game', 'Two were written by the game']
const reading = (s, g) => desk(s, g, {kicker: `Which one is the real ${g.name(target(s))}? ${HOUSES[s.cards.filter(c => c.by[0] === HOUSE).length]}`, head: them(s, g, target(s)), enter: true, busy: s.step === 'vote' && asked(s, g) ? `${g.name(target(s))} is picking the best forgery` : ''})

function verdict(s, g) {
  const name = g.name(target(s)), cast = Object.keys(s.votes).length, found = votesFor(s, real(s)).length
  if (people(real(s)).length) return `The real ${name}, and not only ${name}`
  if (!cast) return `This was the real ${name}`
  if (!found) return `Nobody spotted ${name}`
  return found === cast ? `${cast === 1 ? 'The only vote' : cast === 2 ? 'Both of you' : `All ${cast}`} spotted ${name}` : `${found} of ${cast} spotted ${name}`
}
function fooling(s, g, cards) {
  const hits = cards.filter(c => votesFor(s, c).length), who = c => list(c.by.map(f => called(g, f)))
  if (hits.length) return cap(hits.map((c, i) => { const v = votesFor(s, c); return `${who(c)} fooled ${v.length < 3 ? list(v.map(g.name)) : v.length}` }).join(', '))
  const liked = cards.find(c => c.id === s.fav)
  if (liked) return `Nobody believed it, but ${g.name(target(s))} ${people(liked).length ? 'approves' : 'prefers the game'}`
  if (s.fav === 'none') return `Nobody believed it, and ${g.name(target(s))} is insulted`
  return cards.length > 1 ? 'Nobody believed these' : 'Nobody believed this one'
}
// Stamps come quicker as the evening warms up.
const brisk = (s, slow, fast) => Math.max(fast, slow - .25 * (s.cases - 1))

function stamped(s, g, now) {
  const id = target(s), cards = s.cards.filter(c => now.includes(c.id)), found = votesFor(s, real(s)).length
  const out = s.beats.slice(0, s.beat + 1).flat().includes(real(s).id), truth = now.includes(real(s).id)
  return desk(s, g, {
    kicker: s.step === 'said' ? verdict(s, g) : s.fav === 'none' && !out ? `${g.name(id)} says none of these will do` : them(s, g, id),
    head: s.step === 'said' ? s.word ? quoted(s.offer[s.word]) : `${g.name(id)} has nothing to add` : truth || !cards.length ? verdict(s, g) : fooling(s, g, cards), quote: !!s.word,
    only: pair(s), mood: !out ? s.fav === 'none' ? 'sad' : 'calm' : found ? 'win' : 'sad', gain: out ? ownPay(s) : 0, faces: true, now,
  })
}
// The last reveal: one sheet at a time, alone under the lamp, and then the last two
// together. First who believed it, then who wrote it.
const ahead = s => s.act === FINAL ? s.beat + (s.step === 'tease' ? 1 : 0) : -1
const pair = s => ahead(s) === s.beats.length - 1 ? s.beats.at(-1) : null
const alone = s => { const b = s.beats[ahead(s)], c = b?.length === 1 && s.cards.find(x => x.id === b[0]); return c && (c.real || votesFor(s, c).length) ? c : null }
const spot = (s, g, now = []) => alone(s) ? solo(s, g, alone(s)) : s.step === 'tease' ? desk(s, g, {kicker: them(s, g, target(s)), head: `One of these is the real ${g.name(target(s))}`, faces: true, only: pair(s), enter: true}) : stamped(s, g, now)
function solo(s, g, c) {
  const id = target(s), name = g.name(id), v = votesFor(s, c), told = s.step !== 'tease', n = v.length
  const head = !told ? `${n < 3 ? list(v.map(g.name)) : n} ${n === 1 ? 'believes' : 'believe'} this is ${name}`
    : s.step === 'said' ? s.word ? quoted(s.offer[s.word]) : `${name} has nothing to add`
    : c.real ? verdict(s, g) : `${cap(list(c.by.map(f => called(g, f))))} wrote it`
  return html`${WORN}<section class="solo ${told ? 'told' : ''}"><p class="ask">${them(s, g, id)}</p><article class="${told ? c.real ? 'real fresh' : 'forged fresh' : ''}">${ROSE}<p class="${size(c.text)}">${c.text}</p><footer><span class="sign">${name}</span>${!told ? '' : c.real ? html`<span class="seal">${SEAL}${face(g.color(id), n ? 'win' : 'sad', 60)}</span>` : html`<span class="stamp">Forged</span>`}</footer></article>
    <h2 class="${s.step === 'said' && s.word ? 'quote' : ''} ${head.length > 34 ? 'long' : ''}">${head}</h2>
    <ul>${told && c.real && n ? html`<li class="paid">${face(g.color(id), 'win', 60)}<b>${name}</b><em>+${ownPay(s)}</em></li>` : ''}${told && !c.real ? people(c).map(f => html`<li class="paid">${face(g.color(f), 'win', 60)}<b>${g.name(f)}</b><em>+${fooledPay(s, c, f)}</em></li>`) : ''}${v.map(p => html`<li data-key="${p}">${face(g.color(p), !told ? 'calm' : c.real ? 'win' : 'sad', 60)}<b>${g.name(p)}</b>${told && c.real ? html`<em>+${each(s)}</em>` : ''}</li>`)}${told && s.fav === c.id ? approval(s, g, c) : ''}</ul></section>`
}
function lastWord(s, g, pid) {
  const got = receipt(s, g, pid)
  if (pid !== target(s) || s.step === 'said') return got.say || pid !== target(s) ? got : {say: 'And that is that'}
  return {title: got.hint, say: 'Your last word?', controls: [{kind: 'choose', name: 'word', wide: true, options: Object.entries(s.offer).map(([id, label]) => ({id, label}))}]}
}
function speak(s, g, pid, {name, value}) {
  if (pid !== target(s) || name !== 'word' || !['a', 'b'].includes(value)) throw new Nope('That one is not yours to say.')
  s.word = value
}

const dark = s => s.act === FINAL ? 'dusk' : undefined
function blow(s, g) {
  const now = s.beats[s.beat], fakes = s.cards.filter(c => now.includes(c.id) && !c.real), found = votesFor(s, real(s)).length
  const cry = now.includes(real(s).id) ? found ? ['tada'] : ['aww'] : s.fav === 'none' && fakes.length ? ['honk'] : fakes.some(c => votesFor(s, c).length) ? ['laugh'] : []
  return {key: `stamp${s.act}-${s.at}-${s.beat}`, music: null, look: dark(s), sfx: [...now.map(() => 'thunk'), ...cry], body: spot(s, g, now)}
}

const MUSIC = {bpm: 92, swing: .3, voices: [
  {type: 'triangle', gain: .42, len: 1.1, cut: 700, notes: '38 . . . 45 . . 44 45 . . . 41 . 40 . 38 . . . 45 . . 46 45 . 43 . 41 . 40 39'},
  {type: 'triangle', gain: .17, len: .7, cut: 2600, notes: '. . 65+69 . . . 65+69 . . . 64+67 . . . 64+67 . . . 65+69 . . . 65+70 . . . 64+67 . . 61+67 . .'},
  {type: 'triangle', gain: .2, len: .8, cut: 3000, notes: '. . . . . . . . 74 . 77 76 74 . . . 73 . 74 . . . . . . . . . . . . . . . . . . . . . 81 . 80 79 77 . 76 . 74 . . . 69 . . . . . . . . . . .'},
], drums: {wood: '....x.......x..x', hat: '......x.......x.'}}

export default {
  id: 'forgery', name: 'Yours, Allegedly', tagline: 'Forge your friends, word for word', min: 3, max: 8, minutes: 9,
  music: MUSIC,
  decks: {prompts, examples, ...last},

  setup(g) {
    const zero = () => Object.fromEntries(g.ids.map(id => [id, 0]))
    const order = g.shuffle(g.ids), had = [], cards = fresh(g, order.length, had)
    const s = {step: 'example', act: 1, page: 0, late: false, at: -1, cases: 0, cards: [], star: null, again: [], points: zero(), fooled: zero(), spotted: zero(), known: zero(), next: '', level: false, tied: [], hat: false, topics: had, redo: {}, best: null,
      ...plan(g, order), said: Object.fromEntries(order.map(id => [id, {}])), prompt: Object.fromEntries(order.map((id, i) => [id, cards[i]])), sample: {...g.deal('examples', 1)[0], ids: g.shuffle(g.ids).slice(0, 2), flip: g.rand() < .5}}
    s.order = s.halves[0]
    return s
  },

  steps: {
    // The whole idea in one picture, and what it pays.
    example: {secs: 4.6, next: () => 'told', phone: () => ({say: 'Just an example', hint: 'Look at the TV.'}), tv: (s, g) => ({sfx: ['whoosh', 'teletype'], body: example(s, g, false)})},
    told: {secs: 6, next: () => 'write', phone: () => ({say: 'You are next'}), tv: (s, g) => ({sfx: ['thunk', 'thunk', 'laugh'], body: example(s, g, true)})},

    write: {
      secs: s => s.late ? 30 : 40,
      wait: (s, g) => g.ids.filter(id => owed(s, g, id).length),
      act(s, g, pid, {name, value}) {
        const [to] = owed(s, g, pid)
        if (!to || name !== (to === pid ? 'truth' : 'forgery')) throw new Nope('That one is handed in. Look up.')
        if (typeof value !== 'string') throw new Nope('Type something first.')
        const v = typed(value, s.act === FINAL ? LAST_MAX : MAX)
        if (!v) throw new Nope('Type something first.')
        const start = plain(g.name(to))
        if (to !== pid && start && new RegExp(`^${start} (would|always|says|d) `).test(plain(v) + ' ')) throw new Nope(`Write it as ${g.name(to)}, word for word.`)
        // Word for word with the truth is the best thing that can happen here.
        const twin = pid !== to && s.said[to][to] !== undefined && alike(s.said[to][to], v)
        for (const [by, text] of Object.entries(s.said[to])) {
          if (by === pid || twin || !close(text, v) || (pid === to && alike(text, v))) continue
          if (pid !== to) throw new Nope('Somebody has nearly that already. Try another.')
          // The truth goes first, so a forger who was quicker writes again.
          if (by !== to && sheets(s, g, by).includes(to)) { delete s.said[to][by]; s.redo[by] = (s.redo[by] || 0) + 1 }
        }
        s.said[to][pid] = v
      },
      next(s, g) {
        const has = id => s.said[id][id] !== undefined
        if (s.act === 1 && s.page === 0 && !g.passing) {
          // Whoever has told the truth is voted on first. Nobody has forged yet, so
          // the plan can still change.
          const all = [...s.halves[0], ...s.halves[1]]
          if (!s.halves[0].every(has)) Object.assign(s, plan(g, [...all.filter(has), ...all.filter(id => !has(id))]))
          s.order = s.halves[0]
          s.page = 1
          s.redo = {}
          return 'write'
        }
        if (s.act === AGAIN && !s.page && s.order.length > 1) { s.page = 1; s.redo = {}; return 'write' }
        // Without the truth there is nothing to vote on, so it is worth asking twice,
        // unless nobody is writing at all.
        if (!s.late && !g.passing && !s.order.every(has) && s.order.some(id => Object.keys(s.said[id]).length)) { s.late = true; return 'write' }
        return nextCase(s, g)
      },
      phone(s, g, pid) {
        const [to] = owed(s, g, pid)
        if (!to) return {say: 'Look up', hint: s.act === 1 && !s.page ? '' : 'Look innocent.'}
        const own = to === pid, name = g.name(to)
        return {
          id: `w${s.act}-${s.page}-${s.late}-${to}-${own ? 0 : s.redo[pid] || 0}`,
          title: own ? s.late ? 'Write as yourself. We need the truth.' : 'Write as yourself. Tell the truth.' : `Write as ${name}. Fool the others.`,
          say: own ? s.prompt[to].you : them(s, g, to), hint: !own && s.redo[pid] ? 'Somebody wrote nearly that. Try another.' : '',
          controls: [{kind: 'text', name: own ? 'truth' : 'forgery', placeholder: own ? 'Your very words' : `${name}'s very words`, max: (s.act === FINAL ? LAST_MAX : MAX) + 1, rows: 3, button: 'Hand it in'}],
        }
      },
      tv(s, g) {
        const owing = g.ids.filter(id => owed(s, g, id).length).map(g.name), star = s.act === FINAL && g.name(s.star)
        const head = s.late ? `Still waiting for the truth${owing.length ? ` from ${list(owing)}` : ''}` : star ? `Everybody writes as ${star}` : s.act === AGAIN ? s.page ? 'One more forgery each' : `${s.level ? 'Round two' : 'Comeback round'}: ${list(s.order.map(g.name))}` : g.passing && s.act === 1 ? 'Tell the truth, then forge a friend' : ['First, the truth about you', 'Now write as a friend', 'Now write as another friend'][s.page]
        const pay = s.late ? '' : star ? `Fool your friends for ${each(s)}. Spot the real one for ${each(s)}` : s.act === AGAIN ? s.page ? 'Everybody forges this time' : `${list(s.order.map(g.name))} ${s.order.length > 1 ? 'tell' : 'tells'} the truth. The others forge them` : g.passing || s.page ? `Fool your friends for up to ${EACH * 2}` : `Spot a friend for ${EACH}. Be spotted for up to ${EACH * 2}`
        return {look: 'back', bare: true, body: html`${WORN}<section class="passes"><h2>${head}</h2><ul class="n${g.ids.length}">${g.players.map(p => { const done = !owed(s, g, p.id).length; return html`<li data-key="${p.id}">${ROSE}${photo(g, p.id, done ? 'done' : 'calm')}<div><b>${p.name}</b><span class="slots">${s.jobs[p.id].map((t, i) => html`<i class="${t === p.id ? '' : 'red'} ${s.said[t][p.id] !== undefined ? 'on' : ''} ${i === s.page ? 'now' : ''}"></i>`)}</span></div></li>` })}</ul><p class="pay">${pay}</p></section>`}
      },
    },

    vote: {
      secs: s => 14 + 3 * s.cards.length,
      // The target is asked something too, and gets to finish answering.
      wait: (s, g) => [...voters(s, g).filter(id => !s.votes[id]), ...(asked(s, g) ? [target(s)] : [])],
      act(s, g, pid, {name, value}) {
        const c = s.cards.find(x => x.id === value)
        if (pid === target(s)) {
          if (name !== 'fav' || (value !== 'none' && (!c || c.real))) throw new Nope('Pick one of the forgeries.')
          s.fav = value
          return
        }
        if (!c) throw new Nope('Pick one of the sheets.')
        if (name !== 'pick' || !voters(s, g).includes(pid)) throw new Nope('You know too much to vote here.')
        if (s.votes[pid]) throw new Nope('You have already picked.')
        if (c.by.includes(pid)) throw new Nope('You wrote that one.')
        s.votes[pid] = c.id
      },
      next(s, g) { score(s); offer(s, g); return Object.keys(s.votes).length && s.act !== FINAL ? 'faces' : strike(s, g) },
      phone(s, g, pid) {
        const id = target(s), name = g.name(id)
        if (pid === id) return asked(s, g) ? {say: 'Which forgery is most like you?', hint: `It can pay its writer ${EACH}.`, controls: [{kind: 'choose', name: 'fav', wide: true, options: [...s.cards.filter(c => !c.real).map(c => ({id: c.id, label: c.text})), {id: 'none', label: 'None of them. The nerve'}]}]} : {say: 'Keep a straight face', hint: 'They are looking for the real you.'}
        if (s.votes[pid]) return {}
        if (!voters(s, g).includes(pid)) return {say: 'You know too much', hint: 'Sit this vote out. You will see why.'}
        return {say: `Which one is the real ${name}?`, hint: them(s, g, id), controls: [{kind: 'choose', name: 'pick', wide: true, options: s.cards.map(c => ({id: c.id, label: `${c.id}. ${c.text}`, off: c.by.includes(pid), sub: c.by.includes(pid) ? 'Your forgery' : ''}))}]}
      },
      tv: (s, g) => ({look: dark(s), sfx: ['whoosh', 'teletype'], body: reading(s, g)}),
    },

    // Nobody can vote, because everybody wrote the same thing. The sheets still
    // get their moment before the ink comes out.
    read: {secs: 6, next(s, g) { score(s); offer(s, g); return strike(s, g) }, phone: () => ({}), tv: (s, g) => ({sfx: ['whoosh', 'teletype'], body: reading(s, g)})},

    faces: {
      secs: s => s.cases === 1 ? 2.6 : 1.5, next: strike, phone: () => ({}),
      tv: (s, g) => ({sfx: ['tick', 'tick', 'tick'], music: null, body: desk(s, g, {kicker: them(s, g, target(s)), head: `The real ${g.name(target(s))}?`, faces: true})}),
    },

    // Only in the last vote: who believed it, before who wrote it.
    tease: {
      secs: s => pair(s) ? 5 : 3, next: strike, phone: () => ({}),
      tv: (s, g) => ({key: `tease${s.beat}`, sfx: ['whoosh', 'tick', 'tick', 'tick'], music: null, look: dark(s), body: spot(s, g)}),
    },

    stamp: {
      secs: s => alone(s) ? 4 : brisk(s, 3.4, 2.6) + (lastStamp(s) ? 2 : 0), next: (s, g) => lastStamp(s) ? after(s, g) : strike(s, g), phone: () => ({}), tv: blow,
    },
    last: {secs: (s, g) => g.ids.length > 5 ? 8 : 10, wait: s => s.word ? [] : [target(s)], act: speak, next: () => 'said', phone: lastWord, tv: (s, g) => ({...blow(s, g), bare: true})},
    said: {
      secs: s => s.word ? 5 : 3, next: after, phone: lastWord,
      tv: (s, g) => ({key: `said${s.act}-${s.at}`, sfx: s.word ? 'pop' : [], music: null, look: dark(s), body: spot(s, g)}),
    },

    // Somebody wrote exactly what the target wrote. Nothing in this game is
    // better than that, so it gets the whole screen.
    twin: {
      secs: 6, next: (s, g) => nextCase(s, g), phone: receipt,
      tv(s, g) {
        const id = target(s), who = people(real(s)), n = real(s).text
        return {sfx: ['gavel', 'win'], music: null, look: 'word', body: html`${WORN}<section class="twin"><h2>Word for word</h2><div><figure>${face(g.color(id), 'wow', 140)}<figcaption>${g.name(id)}</figcaption></figure><p class="${size(n)}">${n}</p>${who.map(f => html`<figure>${face(g.color(f), 'win', 140)}<figcaption>${g.name(f)}<em>+${each(s) + TWIN - EACH}</em></figcaption></figure>`)}</div><p class="end">${list(who.map(g.name))} ${who.length > 1 ? 'are' : 'is'} now legally ${g.name(id)}</p></section>`}
      },
    },

    blank: {
      secs: 6, next: (s, g) => nextCase(s, g), phone: (s, g, pid) => s.said[target(s)][pid] === undefined ? {} : {say: `+${each(s)}`, hint: `For writing one as ${g.name(target(s))}.`},
      tv: (s, g) => ({sfx: s.cards.map(() => 'thunk'), music: null, body: desk(s, g, {kicker: them(s, g, target(s)), head: `${g.name(target(s))} was busy, so friends filled it in`, now: s.cards.map(c => c.id)})}),
    },

    // The scores so far, whose turn comes next, and why.
    lap: {
      secs: s => s.next === 'half' ? 5 : 8,
      next: (s, g) => s.next === 'last' ? finale(s, g) : s.next === 'again' ? extra(s, g) : 'write',
      phone: (s, g, pid) => s.next === 'last' && pid === s.star ? {say: 'The last vote is about you', hint: `${EACH * 2} for every friend who spots you.${canWin(s, g) ? ' You can still win.' : ''}`} : s.next === 'again' && s.again.includes(pid) ? {say: 'You get another turn', hint: `${EACH} for every friend who spots you.`} : {},
      tv(s, g) {
        const rank = [...g.players].sort((a, b) => s.points[b.id] - s.points[a.id]), top = Math.max(1, s.points[rank[0].id]), star = s.star && g.name(s.star)
        const level = s.level ? 'Everybody is level' : `${list(s.tied.map(g.name))} are level${s.next === 'last' ? ' in last place' : ''}`
        const [head, why, pay] = s.next === 'last' ? [`Last vote: everybody is ${star}`, !s.tied.length ? `${star} is last${canWin(s, g) ? ', and can still win' : ''}` : s.hat ? `${level}, so we drew a name` : `${level}, and ${star} has had fewer turns`, 'Double points']
          : s.next === 'again' ? [`${s.level ? 'Round two' : 'Comeback round'}: ${list(s.again.map(g.name))}`, s.level || s.tied.length ? `${level}, so we drew names` : s.again.length > 1 ? 'They are the furthest behind' : 'Everybody else is in the lead', s.level ? '' : s.again.length > 1 ? 'Only they can score by fooling' : `Only ${g.name(s.again[0])} can score by fooling`] : ['The scores so far']
        return {sfx: 'bell', look: 'back', body: html`<section class="ledger"><h2>${head}</h2><ol>${rank.map((p, i) => html`<li style="--i:${i};--w:${s.points[p.id] / top}">${face(p.color, i ? 'calm' : 'win', 50)}<b>${p.name}</b><i></i><span>${s.points[p.id]}</span></li>`)}</ol>${why ? html`<p class="note">${why}</p>` : ''}${pay ? html`<p class="double">${pay}</p>` : ''}</section>`}
      },
    },

    best: {
      secs: 7, next: () => 'end', phone: (s, g, pid) => s.best.by.includes(pid) ? {say: 'That was you'} : {},
      tv: (s, g) => ({sfx: ['gavel', 'win'], music: null, look: 'word', body: html`${WORN}<section class="twin best"><h2>Forgery of the night</h2><p class="ask">${s.best.ask.replaceAll('{name}', () => g.name(s.best.as))}</p><div><p class="${size(s.best.text)}">${s.best.text}</p>${s.best.by.map(f => html`<figure>${face(g.color(f), 'win', 140)}<figcaption>${g.name(f)}</figcaption></figure>`)}</div><p class="end">${list(s.best.by.map(g.name))} as ${g.name(s.best.as)}${s.best.fooled.length ? `, and it fooled ${s.best.fooled.length < 3 ? list(s.best.fooled.map(g.name)) : s.best.fooled.length}` : ''}</p></section>`}),
    },
  },

  results(s, g) {
    const top = tally => { const n = Math.max(...g.ids.map(id => tally[id])), who = g.ids.filter(id => tally[id] === n); return n && who.length < 3 ? list(who.map(g.name)) : '' }
    const lines = [], prizes = [['Finest forger', top(s.fooled)], ['Sharpest eye', top(s.spotted)], ['Most like themselves', top(s.known)]].filter(p => p[1])
    if (prizes.length) lines.push(prizes.map(p => p.join(': ')).join('. ') + '.')
    return {points: s.points, lines}
  },
}
