// The eight people at the table. Each seat colour is always the same character,
// so a player can be told from across the room without reading a name.
import {html, raw} from './kit.js'
import {COLORS} from './table.js'

const BODIES = [
  'M50 8C78 8 92 30 92 55S76 94 50 94 8 80 8 55 22 8 50 8Z',
  'M20 10H80Q92 10 92 22V80Q92 94 78 94H22Q8 94 8 80V22Q8 10 20 10Z',
  'M50 4L61 20 80 14 80 34 97 44 86 60 94 78 74 80 67 97 50 86 33 97 26 80 6 78 14 60 3 44 20 34 20 14 39 20Z',
  'M50 6C60 6 64 16 70 24 84 40 94 54 90 72 86 90 68 95 50 95S14 90 10 72C6 54 16 40 30 24 36 16 40 6 50 6Z',
  'M14 94V46C14 22 30 6 50 6S86 22 86 46V94L74 84 62 94 50 84 38 94 26 84Z',
  'M50 24C58 6 92 6 94 36 96 64 70 80 50 95 30 80 4 64 6 36 8 6 42 6 50 24Z',
  'M50 6L94 50 50 95 6 50Z',
  'M22 30C22 10 78 10 78 30 98 34 98 62 82 68 84 94 16 94 18 68 2 62 2 34 22 30Z',
]
const MOUTHS = {
  calm: 'M38 64Q50 72 62 64', done: 'M34 60Q50 82 66 60Z', win: 'M30 56Q50 92 70 56Z', sad: 'M36 72Q50 58 64 72', wow: 'M43 68a7 8 0 1 0 14 0a7 8 0 1 0 -14 0',
}
export function face(color, mood = 'calm', size = 64) {
  const i = Math.max(0, COLORS.indexOf(color))
  const eyes = mood === 'win' ? '<path d="M28 46Q35 36 42 46M58 46Q65 36 72 46" fill="none" stroke="#17141f" stroke-width="5" stroke-linecap="round"/>'
    : mood === 'away' ? '<path d="M28 46H42M58 46H72" stroke="#17141f" stroke-width="5" stroke-linecap="round"/>'
    : '<circle cx="36" cy="44" r="9" fill="#fff"/><circle cx="64" cy="44" r="9" fill="#fff"/><g class="look"><circle cx="37" cy="45" r="4.5" fill="#17141f"/><circle cx="65" cy="45" r="4.5" fill="#17141f"/></g>'
  const m = MOUTHS[mood] || MOUTHS.calm
  return html`<svg class="face ${mood}" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"><path d="${BODIES[i]}" fill="${color}"/>${raw(eyes)}<path d="${m}" fill="${m.endsWith('Z') || mood === 'wow' ? '#17141f' : 'none'}" stroke="#17141f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`
}
