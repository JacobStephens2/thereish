// Everyone answers once as themselves and forges a friend or two. The room then
// tries to pick each person's real words out of the forgeries.
import {html, raw, line, same, plain, list, count, Nope} from '../kit.js'
import {face} from '../faces.js'
import {prompts, SAMPLES} from '../content/forgery.js'

const MAX = 90
// Every vote pays somebody the same: the finder and the found, or the forger.
const EACH = 100, TWIN = 300

// ---- Hiding how somebody types ----

const SPELL = Object.fromEntries("I I'm I've I'll I'd OK TV don't can't won't didn't doesn't isn't wasn't aren't couldn't wouldn't shouldn't haven't hasn't you're they're that's what's there's".split(' ').flatMap(w => [[w.toLowerCase(), w], [w.toLowerCase().replace("'", ''), w]]))
// These lose their apostrophe and become other words, so they are left alone.
for (const w of ['ill', 'id']) delete SPELL[w]

export function tidy(value, names = []) {
  let t = line(value, MAX).replace(/[’‘`´]/g, "'").replace(/[“”„]/g, '"').replace(/[–—]/g, '-')
    .replace(/^(["'])([^"]*)\1$/, '$2').replace(/\.{2,}/g, '…').replace(/([!?])[!?]+/g, run => run.includes('?') ? '?' : '!')
    .replace(/\s+([,.!?;:…])/g, '$1').replace(/([,;!?])(?=\p{L})/gu, '$1 ')
  const words = t.match(/[\p{L}\p{N}']+/gu) || []
  const shouting = words.join('').length > 3 && t === t.toUpperCase() && t !== t.toLowerCase()
  const title = words.length > 2 && words.filter(w => /^\p{Lu}/u.test(w)).length > words.length / 2
  t = t.replace(/[\p{L}\p{N}']+/gu, w => {
    const low = w.toLowerCase(), name = names.find(n => n.toLowerCase() === low)
    if (name || SPELL[low]) return name || SPELL[low]
    if (shouting || title) return low
    return w.length > 3 && w === w.toUpperCase() ? low : w
  })
  t = t.replace(/(^[^\p{L}\p{N}]*|[.!?…]\s+)(\p{Ll})/gu, (_, before, c) => before + c.toUpperCase())
  return t.replace(/[\s.,;:…]+$/, '') || (t && '…')
}
const alike = (a, b) => a === b || same(a, b)

// Two lines a voter could not tell apart: enough of the same telling words.
const COMMON = new Set("a an the and or but so as at by for from in of on to up with i im ive ill id me my you your it its this that there is are was were be am do did does have had has will would can could just what not dont we our us".split(' '))
const telling = t => new Set(plain(t).split(' ').filter(w => w && !COMMON.has(w)))
const shared = (a, b) => [...telling(a)].filter(w => telling(b).has(w)).length
export const near = (a, b) => { const n = shared(a, b); return n > 1 || (n === 1 && Math.min(telling(a).size, telling(b).size) < 3) }

// ---- Who forges whom ----

// Seats in a ring, each forging the people a fixed distance along. Nobody can
// land on themselves, everybody is forged equally often, and no pair repeats.
export function lapOf(g, n) {
  const ring = g.shuffle(g.ids)
  const steps = g.shuffle(ring.slice(1).map((_, i) => i + 1)).slice(0, n)
  return Object.fromEntries(ring.map((id, i) => [id, [id, ...steps.map(d => ring[(i + d) % ring.length])]]))
}
// Round two is about two people only, and everybody else forges them both.
export function finalOf(g, stars) {
  return Object.fromEntries(g.ids.map((id, i) => [id, stars.includes(id) ? [id, ...stars.filter(x => x !== id)] : i % 2 ? stars : [...stars].reverse()]))
}
function startLap(s, g, stars = g.ids) {
  const cards = g.deal('prompts', stars.length)
  Object.assign(s, {
    lap: s.lap + 1, page: 0, jobs: s.lap ? finalOf(g, stars) : lapOf(g, 2), said: Object.fromEntries(g.ids.map(id => [id, {}])),
    prompt: Object.fromEntries(stars.map((id, i) => [id, cards[i]])), order: g.shuffle(stars), at: -1, cards: [],
  })
}
// Three or four people have time for a short second round.
const laps = g => g.passing || g.ids.length > 4 ? 1 : 2

// The two with fewest points get round two to themselves: being spotted pays,
// however badly you forge.
export const starsOf = (s, ids) => [...ids].sort((a, b) => s.points[a] - s.points[b]).slice(0, 2)
// Whoever fooled fewest is shown what their next victim really wrote.
export function tipFor(s, ids) {
  const low = Math.min(...ids.map(id => s.fooled[id])), last = ids.filter(id => s.fooled[id] === low)
  return last.sort((a, b) => s.points[a] - s.points[b])[0]
}

// ---- The case on the desk ----

const HOUSE = 'house'
const called = (g, id) => id === HOUSE ? 'the house' : g.name(id)
const cap = t => t.charAt(0).toUpperCase() + t.slice(1)

const target = s => s.order[s.at]
const missing = (s, pid) => s.jobs[pid].filter(t => s.said[t][pid] === undefined)
// Each sheet has its own moment and its own clock, so a slow writer loses one
// at most. A phone going round does all of its owner's sheets in one visit.
const job = (s, g, pid) => g.passing ? missing(s, pid)[0] : s.page === 'late' ? missing(s, pid).find(t => t === pid) : missing(s, pid).find(t => t === s.jobs[pid][s.page])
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
    // The house forges too, wherever a sheet is missing. It holds back a line
    // that is close to one on the desk, unless there would be no choice at all.
    const full = g.ids.length > 5 ? 3 : 4, close = t => Math.max(...cards.map(c => shared(c.text, t)))
    if (cards.some(c => c.real)) {
      const lines = g.shuffle(s.prompt[id].house).map(h => tidy(h.replaceAll('{name}', () => g.name(id)), g.players.map(p => p.name))).sort((a, b) => close(a) - close(b))
      for (const [most, clash] of [[full, near], [3, alike]]) for (const text of lines) {
        if (cards.length < most && !cards.some(c => alike(c.text, text) || clash(c.text, text))) cards.push({text, by: [HOUSE], real: false})
      }
    }
    Object.assign(s, {cards: g.shuffle(cards).map((c, i) => ({...c, id: 'ABCD'[i]})), votes: {}, fav: null, word: null, offer: null, beats: [], beat: -1})
    if (!real(s)) { for (const c of s.cards) for (const f of c.by) add(s, f, EACH); return 'blank' }
    s.cases++
    return voters(s, g).length ? 'vote' : 'read'
  }
  return s.lap < laps(g) ? 'lap' : 'end'
}

// Everything this case pays, and why. The score and the phones both read it.
export function pays(s) {
  const out = []
  for (const c of s.cards) {
    const who = votesFor(s, c)
    if (c.real) {
      for (const to of who) out.push({to, n: EACH, kind: 'spotted'})
      if (who.length) out.push({to: target(s), n: who.length * EACH, kind: 'known', who})
      for (const to of people(c)) out.push({to, n: TWIN, kind: 'twin'})
    } else for (const to of people(c)) {
      if (who.length) out.push({to, n: who.length * EACH, kind: 'fooled', who})
      if (c.id === s.fav) out.push({to, n: EACH, kind: 'approved'})
    }
  }
  return out
}
export function score(s) {
  for (const p of pays(s)) {
    add(s, p.to, p.n)
    if (p.kind !== 'approved' && p.kind !== 'twin') s[p.kind][p.to] += p.kind === 'spotted' ? 1 : p.who.length
  }
  for (const c of s.cards) {
    // The forgery the room will want read out again at the end.
    const worth = c.real ? 0 : votesFor(s, c).length + (s.fav === c.id ? .5 : 0)
    if (people(c).length && worth > (s.best?.worth ?? 0)) s.best = {worth, text: c.text, by: people(c), as: target(s)}
  }
  s.beats = running(s)
}
const SAYS = {
  spotted: (s, g) => `You spotted ${g.name(target(s))}`, known: (s, g, p) => `${list(p.who.map(g.name))} spotted you`,
  fooled: (s, g, p) => `You fooled ${list(p.who.map(g.name))}`, approved: (s, g) => `${g.name(target(s))} liked your forgery`, twin: () => 'Word for word',
}
// The whole of it on the phone. Word for word keeps its secret until the TV says it.
function receipt(s, g, pid) {
  const all = pays(s).filter(p => p.to === pid), mine = all.filter(p => p.kind !== 'twin' || s.step === 'twin'), sum = mine.reduce((n, p) => n + p.n, 0)
  const pick = s.cards.find(c => c.id === s.votes[pid]), wrong = pick && !pick.real ? `Fooled by ${list(pick.by.map(f => called(g, f)))}` : ''
  const why = mine.map(p => `${SAYS[p.kind](s, g, p)}, +${p.n}.`)
  if (sum) return {say: `+${sum}`, hint: [...why, wrong && wrong + '.'].filter(Boolean).join(' ')}
  return all.length ? {say: 'Wait for it'} : wrong ? {say: wrong} : {}
}

// Which sheets are stamped together, and in what order. It follows the vote, so
// the room cannot tell from the first stamp how the rest will fall.
export function running(s) {
  const truth = real(s).id, cast = Object.keys(s.votes).length, found = votesFor(s, real(s)).length
  const fakes = s.cards.filter(c => !c.real).map(c => [votesFor(s, c).length, c.id]).sort((a, b) => a[0] - b[0])
  const ids = fakes.map(f => f[1]), flops = fakes.filter(f => !f[0]).map(f => f[1]), hits = fakes.filter(f => f[0]).map(f => f[1])
  if (cast && found === cast) return [[truth, ...ids]]
  if (!cast || !hits.length) return [ids, [truth]].filter(b => b.length)
  if (found && s.cases % 2 === 0) return [[truth], ids]
  return [[...flops, ...hits.slice(0, -1)], hits.slice(-1), [truth]].filter(b => b.length)
}
const lastStamp = s => s.beat === s.beats.length - 1
// The last blow belongs to the target, whose phone asks for a word from the very
// start of it: buttons that were redrawn halfway used to swallow the tap.
const strike = (s, g) => { s.beat++; return lastStamp(s) && !g.passing ? 'last' : 'stamp' }
const after = (s, g) => people(real(s)).length ? 'twin' : nextCase(s, g)

// The target answers the room, so what there is to say depends on the vote.
// {r} is the only one who was right, {w} the only one who was wrong.
const LAST = {
  all: ['I need some new material', 'You know me too well', 'Am I that obvious?', 'I feel very loved', 'I have no secrets left', 'Next time I will lie', 'That is what I get for being honest', 'So you do listen', 'I would like to be more mysterious', 'I should get out more', 'Somebody talked', 'Fine. That was me'],
  none: ['Have any of you ever met me?', 'I am going home', 'I am a mystery', 'Good. Keep it that way', 'Hello. Nice to meet you all', 'I stand by every word', 'I will be in the kitchen', 'Who do you all think I am?', 'I have never felt so alone', 'I thought we were close', 'My mother would have known', 'I was sitting right here'],
  some: ['I know who my friends are', 'Some of you may stay', 'Some of you were listening', 'I expected better from some of you', 'I am writing names down', 'We need to spend more time together', 'That has split the room', 'I will remember this on your birthdays', 'You had one job', 'Not bad. Not good', 'Those who knew, sit by me', 'I am moving some of you down the list'],
  right: ['At least {r} knows me', '{r} is my favourite now', '{r} gets my last chocolate', '{r}, you may sit next to me', '{r}, the rest of them are strangers to me', 'Everyone be more like {r}'],
  wrong: ['{w}, how could you?', 'We will talk later, {w}', '{w}, we have met', '{w}, look at me when I am talking', 'I had such hopes for {w}', '{w} can walk home'],
  liked: ['I wish I had written {f}', 'I may start saying {f}', '{f} is better than mine'],
  refused: ['I would never say those things', 'Nobody does me like me', 'Those were not even close'],
  silent: ['That really is me', 'I meant every word', 'You are all me now', 'I would like my words back', 'No further questions', 'You heard me', 'And I would say it again', 'That is all from me'],
}
function offer(s, g) {
  const cast = Object.keys(s.votes), right = cast.filter(v => s.votes[v] === real(s).id), wrong = cast.filter(v => !right.includes(v)), split = right.length && wrong.length
  const special = [...(s.fav === 'none' ? LAST.refused : s.fav ? LAST.liked : []), ...(split && right.length === 1 ? LAST.right : []), ...(split && wrong.length === 1 ? LAST.wrong : [])]
  const plainer = LAST[!cast.length ? 'silent' : !right.length ? 'none' : !wrong.length ? 'all' : 'some']
  const fresh = lines => g.shuffle(lines.filter(l => !s.used.includes(l)))
  const usual = [...fresh(plainer), ...fresh(LAST.silent), ...LAST.silent], b = usual[0], a = fresh(special)[0] ?? usual[1]
  s.used.push(a, b)
  const fill = l => l.replace('{r}', () => g.name(right[0])).replace('{w}', () => g.name(wrong[0])).replace('{f}', s.fav)
  s.offer = {a: fill(a), b: fill(b)}
}

// ---- Drawing ----

const petals = n => Array.from({length: n}, (_, i) => `<ellipse cx="50" cy="50" rx="47" ry="17" transform="rotate(${i * 180 / n} 50 50)"/>`).join('')
const ROSE = raw(`<svg class="rose" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width=".7">${petals(12)}<circle cx="50" cy="50" r="48"/></g></svg>`)
const SEAL = raw(`<svg viewBox="0 0 120 120" aria-hidden="true"><defs><path id="fg-ring" d="M60 60m-39 0a39 39 0 1 1 78 0a39 39 0 1 1 -78 0"/></defs><circle cx="60" cy="60" r="57" fill="#4a2196"/><circle cx="60" cy="60" r="53.5" fill="none" stroke="#fff" stroke-width="1.6"/><circle cx="60" cy="60" r="34" fill="#fbf4f0"/><g fill="none" stroke="#4a2196" stroke-width=".5" opacity=".6" transform="translate(27 27) scale(.66)">${petals(12)}</g><text fill="#fff" font-size="18" font-weight="900"><textPath href="#fg-ring" textLength="243" lengthAdjust="spacing">GENUINE ★ GENUINE ★ </textPath></text></svg>`)
// Worn rubber: the ink is torn at the edges and thin in places.
const WORN = raw('<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="fg-worn" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.5" result="d"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -9 7.5" result="m"/><feComposite in="d" in2="m" operator="in"/></filter></svg>')

const LAMP = raw('<svg class="face" viewBox="0 0 100 100" aria-hidden="true"><path d="M46 4h8v26h-8z" fill="#fbf4f0"/><path d="M10 66Q14 26 50 26T90 66Z" fill="#e0355a"/><ellipse cx="50" cy="76" rx="26" ry="9" fill="#fffbe2"/></svg>')

const photo = (g, id, mood = 'calm') => html`<span class="photo">${face(g.color(id), mood, 90)}</span>`
const FILE = raw('<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M6 20h32l9 11h47v53H6z" fill="#b80f2e"/><path d="M16 40h68v10H16z" fill="#fbf4f0"/><path d="M6 48h88v36H6z" fill="#d92646"/></svg>')

const letter = (s, g, caught) => html`${WORN}<section class="letter ${caught ? 'fresh' : 'typing'}"><article>${ROSE}<p>${s.sample.text}</p><footer><span class="sign">${g.name(s.sample.id)}</span>${caught ? html`<span class="stamp">Forged</span>` : ''}</footer></article><h2>${caught ? `${g.name(s.sample.id)} never wrote that. Your turn` : ''}</h2></section>`
const size = t => t.length < 19 ? 'xl' : t.length < 40 ? 'l' : t.length < 64 ? 'm' : 's'

const INSULTS = ['“How dare you”', '“Not in a hundred years”', '“The nerve”', '“Who, me?”']

// The one picture the whole game turns on: a person's file and the sheets that
// all claim to be theirs. Every beat is this picture with more ink on it.
function desk(s, g, {kicker, head, mood = 'calm', gain = 0, now = [], enter = false, faces = false, quote = false}) {
  const id = target(s), blank = s.step === 'blank', out = blank ? s.cards.map(c => c.id) : s.beats.slice(0, s.beat + 1).flat(), shut = !blank && s.beat >= 0 && lastStamp(s)
  return html`${WORN}<section class="desk ${now.length ? 'hit' : ''} ${enter ? 'enter' : ''}">
    <header>${photo(g, id, mood)}<div><p>${kicker}</p><h2 class="${quote ? 'quote' : ''} ${String(head).length > 48 ? 'long' : ''}">${head}</h2></div>${gain ? html`<strong class="gain"><b>${g.name(id)}</b>+${gain}</strong>` : ''}</header>
    <ol class="sheets n${s.cards.length}">${s.cards.map((c, i) => {
      const shown = out.includes(c.id), forged = shown && !c.real, genuine = shown && c.real, v = votesFor(s, c), by = forgers(c)
      const paid = f => f === HOUSE ? 0 : blank ? EACH : v.length * EACH
      return html`<li data-key="${c.id}" style="--i:${i};--s:${Math.max(0, now.indexOf(c.id))}" class="${forged ? 'forged' : ''} ${genuine ? 'real' : ''} ${now.includes(c.id) ? 'fresh' : ''} ${shut && forged ? 'spent' : ''}">
        <article>${ROSE}<span class="tab"><i>${c.id}</i>${forged ? html`<span class="by">${by.map(f => html`<span>${f === HOUSE ? LAMP : face(g.color(f), paid(f) ? 'win' : 'calm', 40)}<b>${cap(called(g, f))}</b>${paid(f) ? html`<em>+${paid(f)}</em>` : ''}</span>`)}</span>` : ''}</span>
          <p class="${size(c.text)}">${c.text}</p>
          <footer>${forged ? html`<span class="stamp">Forged</span>` : html`<span class="sign">${g.name(id)}</span>`}${genuine ? html`<span class="seal">${SEAL}${face(g.color(id), mood, 60)}</span>` : ''}</footer>
        </article>
        <ul class="fell ${v.length > 3 ? 'many' : ''}">${faces ? html`${v.map((p, k) => html`<li data-key="${p}" style="--k:${k}">${face(g.color(p), forged ? 'sad' : genuine ? 'win' : 'calm', 40)}<b>${g.name(p)}</b>${genuine && v.length < 4 ? html`<em>+${EACH}</em>` : ''}</li>`)}${genuine && v.length > 3 ? html`<li><em>+${EACH} each</em></li>` : ''}${forged && s.fav === c.id && people(c).length ? html`<li class="fav">${g.name(id)} approves${people(c).length > 1 ? ` both: +${EACH} each` : `: ${g.name(people(c)[0])} +${EACH}`}</li>` : ''}${forged && s.fav === 'none' ? html`<li class="fav no">${g.name(id)}: ${INSULTS[i % INSULTS.length]}</li>` : ''}` : ''}</ul>
      </li>`
    })}</ol></section>`
}
const HOUSES = ['', ' One is the work of the house', ' Two are the work of the house']
const reading = (s, g) => desk(s, g, {kicker: `Which one is the real ${g.name(target(s))}?${HOUSES[s.cards.filter(c => c.by[0] === HOUSE).length]}`, head: them(s, g, target(s)), enter: true})

function verdict(s, g) {
  const name = g.name(target(s)), cast = Object.keys(s.votes).length, found = votesFor(s, real(s)).length
  if (people(real(s)).length) return `The real ${name}, and not only ${name}`
  if (!cast) return `This was the real ${name}`
  if (!found) return `Nobody spotted ${name}`
  return found === cast ? `${cast === 1 ? 'The only vote' : cast === 2 ? 'Both of you' : `All ${cast}`} spotted ${name}` : `${found} of ${cast} spotted ${name}`
}
function fooling(s, g, cards) {
  const hits = cards.filter(c => votesFor(s, c).length), who = c => list(c.by.map(f => called(g, f)))
  if (hits.length) return cap(hits.map((c, i) => `${who(c)} ${i ? '' : 'fooled '}${votesFor(s, c).length}`).join(', '))
  if (cards.some(c => c.id === s.fav && people(c).length)) return `Nobody fell for it, but ${g.name(target(s))} approves`
  if (s.fav === 'none') return `Nobody fell for it, and ${g.name(target(s))} is insulted`
  const names = [...new Set(cards.flatMap(c => c.by))].map(f => called(g, f)), last = names.pop()
  return `Nobody fell for ${names.length ? `${names.join(', ')} or ` : ''}${last}`
}
// Stamps come quicker as the evening warms up.
const brisk = (s, slow, fast) => Math.max(fast, slow - .25 * (s.cases - 1))

function stamped(s, g, now) {
  const id = target(s), cards = s.cards.filter(c => now.includes(c.id)), found = votesFor(s, real(s)).length
  const out = s.beats.slice(0, s.beat + 1).flat().includes(real(s).id), truth = now.includes(real(s).id)
  return desk(s, g, {
    kicker: s.step === 'said' ? verdict(s, g) : s.fav === 'none' && !out ? `${g.name(id)} says none of these will do. The nerve` : them(s, g, id),
    head: s.step === 'said' ? s.word ? `“${s.offer[s.word]}”` : `${g.name(id)} has nothing to add` : truth || !cards.length ? verdict(s, g) : fooling(s, g, cards), quote: !!s.word,
    mood: !out ? s.fav === 'none' ? 'sad' : 'calm' : found ? 'win' : 'sad', gain: out ? found * EACH : 0, faces: true, now,
  })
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

function blow(s, g) {
  const now = s.beats[s.beat], fakes = s.cards.filter(c => now.includes(c.id) && !c.real), found = votesFor(s, real(s)).length
  const cry = now.includes(real(s).id) ? found ? ['tada'] : ['aww'] : s.fav === 'none' && fakes.length ? ['honk'] : fakes.some(c => votesFor(s, c).length) ? ['laugh'] : []
  return {key: `stamp${s.lap}-${s.at}-${s.beat}`, music: null, sfx: [...now.map(() => 'thunk'), ...cry], body: stamped(s, g, now)}
}

const MUSIC = {bpm: 92, swing: .3, voices: [
  {type: 'triangle', gain: .42, len: 1.1, cut: 700, notes: '38 . . . 45 . . 44 45 . . . 41 . 40 . 38 . . . 45 . . 46 45 . 43 . 41 . 40 39'},
  {type: 'triangle', gain: .17, len: .7, cut: 2600, notes: '. . 65+69 . . . 65+69 . . . 64+67 . . . 64+67 . . . 65+69 . . . 65+70 . . . 64+67 . . 61+67 . .'},
  {type: 'triangle', gain: .2, len: .8, cut: 3000, notes: '. . . . . . . . 74 . 77 76 74 . . . 73 . 74 . . . . . . . . . . . . . . . . . . . . . 81 . 80 79 77 . 76 . 74 . . . 69 . . . . . . . . . . .'},
], drums: {wood: '....x.......x..x', hat: '......x.......x.'}}

export default {
  id: 'forgery', name: 'Yours, Allegedly', tagline: 'Forge your friends, word for word', min: 3, max: 8, minutes: 10,
  music: MUSIC,
  decks: {prompts},

  setup(g) {
    const zero = () => Object.fromEntries(g.ids.map(id => [id, 0]))
    const s = {step: 'letter', lap: 0, cases: 0, points: zero(), fooled: zero(), spotted: zero(), known: zero(), tip: null, past: {}, used: [], best: null, sample: {id: g.pick(g.ids), text: g.pick(SAMPLES)}}
    startLap(s, g)
    return s
  },

  steps: {
    // The whole idea in one picture: words somebody here never wrote.
    letter: {secs: 3.4, next: () => 'slam', phone: () => ({}), tv: (s, g) => ({sfx: ['whoosh', 'teletype'], look: 'back', body: letter(s, g, false)})},
    slam: {secs: 3.8, next: () => 'write', phone: () => ({}), tv: (s, g) => ({sfx: 'thunk', look: 'back', body: letter(s, g, true)})},

    write: {
      secs: s => s.page === 'late' ? 30 : 50,
      wait: (s, g) => g.ids.filter(id => job(s, g, id)),
      act(s, g, pid, {name, value}) {
        const to = job(s, g, pid)
        if (!to || name !== (to === pid ? 'truth' : 'forgery')) throw new Nope('That one is handed in. Look up.')
        if (typeof value !== 'string') throw new Nope('Type something first.')
        const v = tidy(value, g.players.map(p => p.name))
        if (!v) throw new Nope('Type something first.')
        const start = plain(g.name(to))
        if (to !== pid && start && new RegExp(`^${start} (would|always|says|d) `).test(plain(v) + ' ')) throw new Nope(`Write it as ${g.name(to)}, word for word.`)
        s.said[to][pid] = v
      },
      next(s, g) {
        if (g.passing || s.page === 'late') return nextCase(s, g)
        if (++s.page < s.jobs[g.ids[0]].length) return 'write'
        // Without the truth there is nothing to vote on, so it is worth asking twice.
        const owing = s.order.filter(id => s.said[id][id] === undefined).length
        if (!owing || owing === s.order.length) return nextCase(s, g)
        s.page = 'late'
        return 'write'
      },
      phone(s, g, pid) {
        const to = job(s, g, pid)
        if (!to) return {say: missing(s, pid).length ? 'Look up' : 'All handed in', hint: 'Look innocent.'}
        const own = to === pid, name = g.name(to), past = !own && s.tip === pid && s.past[to]
        return {
          id: `w${s.lap}-${s.page}-${s.jobs[pid].indexOf(to)}`,
          title: own ? s.page === 'late' ? 'Write as yourself. We need the truth.' : 'Write as yourself. Tell the truth.' : `Write as ${name}. Fool the others.`,
          say: own ? s.prompt[to].you : them(s, g, to), hint: past ? `From the files, a real one by ${name}: “${past}”. Sound like that.` : '',
          controls: [{kind: 'text', name: own ? 'truth' : 'forgery', placeholder: own ? 'Your real answer' : `${name}'s words`, max: MAX, rows: 3, button: `Sign it ${name}`}],
        }
      },
      tv(s, g) {
        const owing = g.ids.filter(id => job(s, g, id)).map(g.name)
        const head = s.page === 'late' ? `Still waiting for the truth${owing.length ? ` from ${list(owing)}` : ''}` : s.lap > 1 ? s.page ? 'And one more forgery each' : `The truth from ${list(s.order.map(g.name))}, forgeries from the rest` : ['First, the truth about you', 'Now write as a friend', 'And as one more friend'][s.page]
        return {look: 'back', bare: true, body: html`${WORN}<section class="passes"><h2>${head}</h2><ul class="n${g.ids.length}">${g.players.map(p => { const all = s.jobs[p.id], done = !missing(s, p.id).length; return html`<li data-key="${p.id}">${ROSE}${photo(g, p.id, done ? 'done' : 'calm')}<div><b>${p.name}</b><span class="slots">${all.map((t, i) => html`<i class="${t === p.id ? '' : 'red'} ${s.said[t][p.id] !== undefined ? 'on' : ''} ${i === s.page ? 'now' : ''}"></i>`)}</span></div></li>` })}</ul><p class="pay">Spot the real one: ${EACH} each for you and them. Fool someone: ${EACH} for you.</p></section>`}
      },
    },

    vote: {
      secs: (s, g) => s.cards.length > 3 ? 28 : 23,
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
      next(s, g) { score(s); offer(s, g); return Object.keys(s.votes).length ? 'faces' : strike(s, g) },
      phone(s, g, pid) {
        const id = target(s), name = g.name(id)
        if (pid === id) return asked(s, g) ? {say: 'Which of these is most like you?', hint: `None of them is yours. Its forger gets ${EACH}. Keep a straight face.`, controls: [{kind: 'choose', name: 'fav', wide: true, options: [...s.cards.filter(c => !c.real).map(c => ({id: c.id, label: c.text})), {id: 'none', label: 'None of them. The nerve'}]}]} : {say: 'Keep a straight face', hint: 'They are looking for the real you.'}
        if (s.votes[pid]) return {}
        if (!voters(s, g).includes(pid)) return {say: 'You know too much', hint: 'Sit this vote out. You will see why.'}
        return {say: `Which one is the real ${name}?`, hint: them(s, g, id), controls: [{kind: 'choose', name: 'pick', wide: true, options: s.cards.map(c => ({id: c.id, label: `${c.id}. ${c.text}`, off: c.by.includes(pid), sub: c.by.includes(pid) ? 'Your forgery' : ''}))}]}
      },
      tv: (s, g) => ({sfx: ['whoosh', 'teletype'], body: reading(s, g)}),
    },

    // Nobody can vote, because everybody wrote the same thing. The sheets still
    // get their moment before the ink comes out.
    read: {secs: 6, next(s, g) { score(s); offer(s, g); return strike(s, g) }, phone: () => ({}), tv: (s, g) => ({sfx: ['whoosh', 'teletype'], body: reading(s, g)})},

    faces: {
      secs: s => s.cases === 1 ? 2.6 : 1.5, next: strike, phone: () => ({}),
      tv: (s, g) => ({sfx: ['tick', 'tick', 'tick'], music: null, body: desk(s, g, {kicker: them(s, g, target(s)), head: `The real ${g.name(target(s))}?`, faces: true})}),
    },

    stamp: {
      secs: s => brisk(s, 3.4, 2.6) + (lastStamp(s) ? 2 : 0), next: (s, g) => lastStamp(s) ? after(s, g) : strike(s, g), phone: () => ({}), tv: blow,
    },
    last: {secs: 10, wait: s => s.word ? [] : [target(s)], act: speak, next: () => 'said', phone: lastWord, tv: (s, g) => ({...blow(s, g), bare: true})},
    said: {
      secs: s => s.word ? 5 : 3, next: after, phone: lastWord,
      tv: (s, g) => ({key: `said${s.lap}-${s.at}`, sfx: s.word ? 'pop' : [], music: null, body: stamped(s, g, [])}),
    },

    // Somebody wrote exactly what the target wrote. Nothing in this game is
    // better than that, so it gets the whole screen.
    twin: {
      secs: 6, next: (s, g) => nextCase(s, g), phone: receipt,
      tv(s, g) {
        const id = target(s), who = people(real(s)), n = real(s).text
        return {sfx: ['gavel', 'win'], music: null, look: 'word', body: html`${WORN}<section class="twin"><h2>Word for word</h2><div><figure>${face(g.color(id), 'wow', 140)}<figcaption>${g.name(id)}</figcaption></figure><p class="${size(n)}">${n}</p>${who.map(f => html`<figure>${face(g.color(f), 'win', 140)}<figcaption>${g.name(f)}<em>+${TWIN}</em></figcaption></figure>`)}</div><p class="end">${list(who.map(g.name))} ${who.length > 1 ? 'are' : 'is'} now legally ${g.name(id)}</p></section>`}
      },
    },

    blank: {
      secs: 6, next: (s, g) => nextCase(s, g), phone: (s, g, pid) => s.said[target(s)][pid] === undefined ? {} : {say: `+${EACH}`, hint: `For writing one as ${g.name(target(s))}.`},
      tv: (s, g) => ({sfx: s.cards.map(() => 'thunk'), music: null, body: desk(s, g, {kicker: them(s, g, target(s)), head: `${g.name(target(s))} was busy, so friends filled it in`, now: s.cards.map(c => c.id)})}),
    },

    lap: {
      secs: 8,
      next(s, g) {
        s.tip = tipFor(s, g.ids)
        s.past = Object.fromEntries(g.ids.filter(id => s.said[id][id] !== undefined).map(id => [id, s.said[id][id]]))
        startLap(s, g, starsOf(s, g.ids))
        return 'write'
      },
      phone(s, g, pid) {
        const star = starsOf(s, g.ids).includes(pid), tip = tipFor(s, g.ids) === pid && 'You also get the files: what people really wrote, to help you forge.'
        return star ? {say: 'This one is about you', hint: tip || `Everyone who spots you pays you ${EACH}.`} : tip ? {say: 'You get the files', hint: 'We will show you what they really wrote, to help you forge.'} : {}
      },
      tv(s, g) {
        const rank = [...g.players].sort((a, b) => s.points[b.id] - s.points[a.id]), top = Math.max(1, s.points[rank[0].id])
        return {sfx: 'bell', look: 'back', body: html`<section class="ledger"><h2>Round two is about ${list(starsOf(s, g.ids).map(g.name))}</h2><ol>${rank.map((p, i) => html`<li style="--i:${i};--w:${s.points[p.id] / top}">${face(p.color, i ? 'calm' : 'win', 50)}<b>${p.name}</b><i></i><span>${s.points[p.id]}</span></li>`)}</ol><p class="files">${FILE}<span>${g.name(tipFor(s, g.ids))} gets to see the files</span></p></section>`}
      },
    },
  },

  results(s, g) {
    const top = tally => { const n = Math.max(...g.ids.map(id => tally[id])), who = g.ids.filter(id => tally[id] === n); return n && who.length < 3 ? list(who.map(g.name)) : '' }
    const lines = [], prizes = [['Finest forger', top(s.fooled)], ['Sharpest eye', top(s.spotted)], ['Most like themselves', top(s.known)]].filter(p => p[1])
    if (prizes.length) lines.push(prizes.map(p => p.join(': ')).join('. ') + '.')
    if (s.best) lines.push(`Forgery of the night: “${s.best.text}”, by ${list(s.best.by.map(g.name))} as ${g.name(s.best.as)}.`)
    return {points: s.points, lines}
  },
}
