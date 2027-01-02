// Fills in any phone, for finding faults. Its answers prove that a game does
// not break; they say nothing about whether it is fun.
const WORDS = ['soup', 'my cousin', 'a ladder', 'the moon', 'wet socks', 'Tuesday', 'cheese', 'a small goose', 'karaoke', 'the dentist', 'gravy', 'half a jar of pesto', 'keys', 'the last biscuit', 'a very long nap', 'bread']
export function answer(view, rand, only) {
  const cs = (view.controls || []).filter(c => !c.optional && (!only || only(c)))
  if (!cs.length) return null
  const c = cs[Math.floor(rand() * cs.length)]
  const pick = a => a[Math.floor(rand() * a.length)]
  const value = {
    text: () => pick(WORDS).slice(0, c.max || 40),
    choose: () => {
      const on = c.options.filter(o => !o.off)
      if ((c.picks || 1) === 1) return pick(on)?.id
      return on.map(o => [rand(), o.id]).sort((a, b) => a[0] - b[0]).slice(0, c.picks).map(x => x[1])
    },
    match: () => { const left = c.options.map(o => o.id); return Object.fromEntries(c.rows.map(r => { const ok = left.filter(o => !(r.not || []).includes(o)); const v = pick(ok.length ? ok : c.options.map(o => o.id)); if (!c.repeat) left.splice(left.indexOf(v), 1); return [r.id, v] })) },
    pad: () => ({x: rand(), y: rand()}),
    point: () => ({x: rand(), y: rand(), rest: true}),
    slider: () => c.min + Math.floor(rand() * (c.max - c.min + 1)),
    button: () => true,
    draw: () => Array.from({length: 3 + Math.floor(rand() * 5)}, () => { let x = 200 + rand() * 600, y = 200 + rand() * 600, a = rand() * 6.3; const s = [Math.floor(rand() * 7), rand() < .3 ? 46 : 14]; for (let i = 0; i < 26; i++) { s.push(Math.round(x), Math.round(y)); a += .25; x += Math.cos(a) * 26; y += Math.sin(a) * 26 } return s }),
  }[c.kind]()
  return {name: c.name, value}
}
