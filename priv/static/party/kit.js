// Small shared tools. No dependencies, and nothing here touches the page.

// The only way a game refuses an action. The text is shown on that phone.
export class Nope extends Error {}

const RAW = Symbol('raw')
const ESC = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ESC[c])
export const raw = s => ({[RAW]: String(s)})
const put = v =>
  v === null || v === undefined || v === false || v === true ? ''
  : Array.isArray(v) ? v.map(put).join('')
  : v[RAW] !== undefined ? v[RAW]
  : esc(v)

// html`<b>${name}</b>` escapes every value unless it is itself html`` or raw().
export const html = (parts, ...vals) => raw(parts.reduce((out, p, i) => out + p + (i < vals.length ? put(vals[i]) : ''), ''))
export const text = h => (h && h[RAW] !== undefined ? h[RAW] : esc(h))

// A seeded generator kept as one number in the state, so a game replays exactly.
export const roll = box => {
  box.seed = (box.seed + 0x6d2b79f5) | 0
  let t = Math.imul(box.seed ^ (box.seed >>> 15), 1 | box.seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
export const shuffled = (list, rand) => {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// One line of text from a phone: trimmed, single-spaced, never longer than max.
export const line = (v, max = 60) => [...String(v ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, max).join('')

// Two answers are the same if only case, spacing, accents, articles or a plain
// ending differ: "The Tides" is "tide".
export const plain = s => {
  let w = line(s, 200).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim()
  w = w.replace(/^(a|an|the|some|my|your|our) (?=.)/, '')
  return w.split(' ').map(x => x.length > 4 && /(sses|shes|ches|xes|zes)$/.test(x) ? x.slice(0, -2) : x.length > 4 && x.endsWith('ies') ? x.slice(0, -3) + 'y' : x.length > 3 && x.endsWith('s') && !/(ss|us|is)$/.test(x) ? x.slice(0, -1) : x).join(' ')
}
export const same = (a, b) => plain(a) !== '' && plain(a) === plain(b)

export const list = names => names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names.at(-1)
export const count = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`
