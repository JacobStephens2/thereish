// Everything a phone can be asked to do. A game says which control it wants
// and gets back {name, value}; it never draws a phone itself.
import {html, text} from './kit.js'

const INK = ['#1b1b1f', '#e5383b', '#1d6bf3', '#17a366', '#ffb703', '#8b5a3c', '#ff7ac0', '#ffffff']
export const inks = INK

// A drawing is a list of strokes: [ink, width, x, y, x, y, ...] on a 0..1000 square.
export const drawing = strokes => html`<svg viewBox="0 0 1000 1000" class="ink">${(Array.isArray(strokes) ? strokes : []).map(strokeSvg)}</svg>`
const num = v => Math.max(0, Math.min(1000, Math.round(Number(v) || 0)))
function strokeSvg(s, i) {
  const pts = []
  for (let k = 2; k + 1 < s.length; k += 2) pts.push(num(s[k]) + ' ' + num(s[k + 1]))
  if (pts.length === 1) pts.push(pts[0])
  return html`<path style="--i:${i}" pathLength="1" d="M${pts.join('L')}" fill="none" stroke="${INK[s[0]] || INK[0]}" stroke-width="${Math.max(4, Math.min(80, Number(s[1]) || 12))}" stroke-linecap="round" stroke-linejoin="round"/>`
}
// Which of four signs a place leans to, as one or two of n, s, w and e in the
// order they read aloud. A full turn is cut into eight equal slices, so a hair
// to the side of one sign does not count as the next.
export const lean = (x, y) => [Math.abs(y) > Math.abs(x) * .4142 || (!x && !y) ? (y < 0 ? 'n' : 's') : null, Math.abs(x) > Math.abs(y) * .4142 ? (x < 0 ? 'w' : 'e') : null].filter(Boolean)
// What a phone sends is checked here before a game stores it.
export const cleanDrawing = v => (Array.isArray(v) ? v : []).slice(0, 300).filter(Array.isArray)
  .map(s => [Number(s[0]) | 0, Math.max(4, Math.min(80, Number(s[1]) || 12)), ...s.slice(2, 802).map(num)]).filter(s => s.length >= 4)

const memory = new Map() // half-finished answers, kept while the same question is up

// Gives back two functions. `flush` sends whatever was made but never sent, for
// when the clock is about to run out on somebody mid-sentence. `live` hands the
// view's `live` to any control that shows something moving, without a redraw.
export function mountControls(root, view, send) {
  root.textContent = ''
  const unsent = new Map(), moving = []
  for (const c of view.controls || []) {
    const make = KINDS[c.kind]
    if (!make) throw new Error('No control called ' + c.kind)
    const box = document.createElement('div')
    box.className = 'ctl ctl-' + c.kind
    const key = view.id + '/' + c.name
    const give = value => { unsent.delete(c.name); send({name: c.name, value}) }
    const hears = make(box, c, give, {get: () => memory.get(key), set: (v, ready = true) => { memory.set(key, v); ready ? unsent.set(c.name, v) : unsent.delete(c.name) }})
    if (hears) moving.push(hears)
    root.append(box)
  }
  fit(root)
  document.fonts?.ready.then(() => fit(root))
  return {
    flush() { for (const [name, v] of [...unsent]) if (typeof v === 'string' ? v.trim() : v.length !== 0) { unsent.delete(name); send({name, value: v}) } },
    live(v) { for (const hear of moving) hear(v) },
  }
}

// Paper and maps give up size until the button under them is on the screen, so
// nothing has to float over a drawing to be found.
function fit(root) {
  const square = root.querySelector('.sheet, .pad')
  if (!square) return
  const app = root.closest('.phone')
  if (!app) return
  // In the look-round page each phone is a box that scrolls by itself.
  square.style.width = ''
  const boxed = getComputedStyle(app).overflowY === 'auto'
  const over = boxed ? app.scrollHeight - app.clientHeight : app.getBoundingClientRect().bottom + scrollY - innerHeight
  if (over > 0) square.style.width = Math.max(200, square.offsetWidth - over) + 'px'
}

const KINDS = {
  text(box, c, send, draft) {
    box.innerHTML = text(html`${c.drawing ? html`<div class="seen">${drawing(c.drawing)}</div>` : ''}<form><textarea id="in-${c.name}" rows="${c.rows || 2}" maxlength="${c.max || 40}" placeholder="${c.placeholder || ''}" aria-label="${c.label || c.placeholder || 'Your answer'}" autocapitalize="sentences" autocomplete="off" enterkeyhint="send"></textarea><button class="go">${c.button || 'Send'}</button></form>`)
    const input = box.querySelector('textarea'), form = box.querySelector('form')
    input.value = draft.get() ?? c.value ?? ''
    const fresh = () => { draft.set(input.value); form.classList.toggle('empty', !input.value.trim()) }
    fresh()
    input.oninput = fresh
    input.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); form.requestSubmit() } }
    form.onsubmit = e => { e.preventDefault(); if (input.value.trim()) send(input.value); else input.focus() }
  },

  choose(box, c, send) {
    // `picks` more than one means tick several, then send.
    const many = (c.picks || 1) > 1
    const on = new Set()
    box.innerHTML = text(html`${c.label ? html`<p class="lbl">${c.label}</p>` : ''}<div class="opts ${c.wide ? 'wide' : ''}">${c.options.map(o => html`<button type="button" data-id="${o.id}" ${o.off ? html`disabled` : ''} style="${o.color ? '--c:' + o.color : ''}">${o.drawing ? drawing(o.drawing) : ''}<span>${o.label}</span>${o.sub ? html`<small>${o.sub}</small>` : ''}</button>`)}</div>${many ? html`<button type="button" class="go" disabled>${c.button || 'Send'}</button>` : ''}`)
    const go = box.querySelector('.go')
    box.querySelectorAll('.opts button').forEach((b, i) => {
      b.onclick = () => {
        const id = c.options[i].id
        if (!many) return send(id)
        on.has(id) ? on.delete(id) : on.size < c.picks && on.add(id)
        b.setAttribute('aria-pressed', on.has(id))
        go.disabled = c.exact === false ? !on.size : on.size !== c.picks
      }
    })
    if (go) go.onclick = () => send([...on])
  },

  // Match each row to one option: {rows: [{id, label}], options: [{id, label, color}]}.
  match(box, c, send, draft) {
    const got = draft.get() || {}
    box.innerHTML = text(html`${c.rows.map(r => html`<fieldset data-row="${r.id}"><legend>${r.label}</legend><div class="opts">${c.options.filter(o => !(r.not || []).includes(o.id)).map(o => html`<button type="button" data-id="${o.id}" style="${o.color ? '--c:' + o.color : ''}"><span>${o.label}</span></button>`)}</div></fieldset>`)}<button type="button" class="go">${c.button || 'Lock it in'}</button>`)
    const go = box.querySelector('.go')
    const paint = () => {
      box.querySelectorAll('fieldset').forEach(f => f.querySelectorAll('button').forEach(b => {
        b.setAttribute('aria-pressed', String(got[f.dataset.row]) === b.dataset.id)
        // An option used on one row is greyed on the others unless they repeat.
        b.classList.toggle('used', !c.repeat && Object.entries(got).some(([r, v]) => String(v) === b.dataset.id && r !== f.dataset.row))
      }))
      go.disabled = c.rows.some(r => got[r.id] === undefined)
    }
    c.rows.forEach((r, i) => box.querySelectorAll('fieldset')[i].querySelectorAll('button').forEach(b => {
      b.onclick = () => {
        const id = c.options.find(o => String(o.id) === b.dataset.id).id
        if (!c.repeat) for (const k of Object.keys(got)) if (got[k] === id && k !== String(r.id)) delete got[k]
        got[r.id] = id; draft.set(got, c.rows.every(r => got[r.id] !== undefined)); paint()
      }
    }))
    go.onclick = () => send({...got})
    paint()
  },

  // Drag a pin on a square with a word on each side. Sends {x, y} from 0 to 1,
  // x growing east and y growing south. With `says` ({name, n, s, e, w, mid,
  // bog}) the signs it stands by light up, and a line under the map reads out
  // the sentence they make; within `bog` of the middle it reads `mid`, and
  // `idle` before there is a pin.
  pad(box, c, send, draft) {
    const w = c.words
    box.innerHTML = text(html`<div class="pad" tabindex="0" role="application" aria-label="Map. Drag the pin, or use the arrow keys."><b class="n">${w.n}</b><b class="s">${w.s}</b><b class="w">${w.w}</b><b class="e">${w.e}</b><i class="pin" style="--c:${c.color || '#ff5a4e'}"><em>${c.label || ''}</em></i></div>${c.says ? html`<p class="saying" aria-live="polite"></p>` : ''}<button type="button" class="go">${c.button || 'Drop the pin'}</button>`)
    const pad = box.querySelector('.pad'), pin = box.querySelector('.pin'), go = box.querySelector('.go')
    let at = draft.get()
    const paint = () => { pin.hidden = !at; go.disabled = !at; if (at) { pin.style.left = at.x * 100 + '%'; pin.style.top = at.y * 100 + '%'; draft.set(at) } read() }
    const read = () => {
      if (!c.says) return
      const by = at ? Math.hypot(at.x - .5, at.y - .5) < c.says.bog ? [] : lean(at.x - .5, at.y - .5) : null
      for (const k of ['n', 's', 'e', 'w']) pad.querySelector('.' + k).classList.toggle('lit', !!by?.includes(k))
      const line = by ? `${c.says.name} ${by.map(k => c.says[k]).join(' and ') || c.says.mid}.` : c.says.idle || `${c.says.name}…`, out = box.querySelector('.saying')
      if (out.textContent !== line) out.textContent = line
    }
    const move = e => { const r = pad.getBoundingClientRect(); at = {x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))}; paint() }
    pad.onpointerdown = e => { pad.setPointerCapture(e.pointerId); move(e) }
    pad.onpointermove = e => { if (pad.hasPointerCapture(e.pointerId)) move(e) }
    pad.onkeydown = e => {
      const d = {ArrowLeft: [-.03, 0], ArrowRight: [.03, 0], ArrowUp: [0, -.03], ArrowDown: [0, .03]}[e.key]
      if (!d) return
      e.preventDefault(); at ||= {x: .5, y: .5}
      at = {x: Math.max(0, Math.min(1, at.x + d[0])), y: Math.max(0, Math.min(1, at.y + d[1]))}; paint()
    }
    go.onclick = () => send(at)
    paint()
  },

  slider(box, c, send, draft) {
    box.innerHTML = text(html`<label class="lbl" for="in-${c.name}">${c.label || ''}</label><output></output><input type="range" id="in-${c.name}" min="${c.min}" max="${c.max}" step="${c.step || 1}"><div class="ends"><span>${c.left || c.min}</span><span>${c.right || c.max}</span></div><button type="button" class="go">${c.button || 'Lock it in'}</button>`)
    const r = box.querySelector('input'), out = box.querySelector('output')
    r.value = draft.get() ?? c.value ?? Math.round((c.min + c.max) / 2)
    const paint = touched => { out.textContent = r.value + (c.unit || ''); draft.set(r.value, !!touched) }
    r.oninput = () => paint(true); paint()
    box.querySelector('.go').onclick = () => send(Number(r.value))
  },

  button(box, c, send) {
    box.innerHTML = text(html`<button type="button" class="${c.quiet ? 'quiet' : 'go'}">${c.label}</button>`)
    box.querySelector('button').onclick = () => send(true)
  },

  // Finger drawing. Sends strokes; see drawing().
  draw(box, c, send, draft) {
    const colours = c.inks || [0, 1, 2, 3, 4, 5, 6, 7]
    box.innerHTML = text(html`<div class="sheet"><i class="rim"></i><canvas width="1000" height="1000" aria-label="Draw here"></canvas></div><div class="tools">${colours.map(i => html`<button type="button" class="dot" data-ink="${i}" style="--c:${INK[i]}" aria-label="Colour ${i + 1}"></button>`)}<button type="button" class="undo" aria-label="Undo">Undo</button><button type="button" class="fat" aria-label="Brush size">Thick</button></div><button type="button" class="go">${c.button || 'Done'}</button>`)
    const cv = box.querySelector('canvas'), x = cv.getContext('2d'), go = box.querySelector('.go')
    let strokes = draft.get() || [], ink = colours[0], fat = false, cur = null
    const one = s => { x.strokeStyle = INK[s[0]]; x.lineWidth = s[1]; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(s[2], s[3]); for (let i = 2; i + 1 < s.length; i += 2) x.lineTo(s[i], s[i + 1]); x.stroke() }
    const paint = () => { x.clearRect(0, 0, 1000, 1000); strokes.forEach(one); go.disabled = !strokes.length; draft.set(strokes); box.querySelectorAll('.dot').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.ink) === ink)); box.querySelector('.fat').setAttribute('aria-pressed', fat) }
    const at = e => { const r = cv.getBoundingClientRect(); return [num((e.clientX - r.left) / r.width * 1000), num((e.clientY - r.top) / r.height * 1000)] }
    // A line may start a finger's width off the paper: people begin on the edge.
    cv.parentNode.onpointerdown = e => { cv.setPointerCapture(e.pointerId); cur = [ink, fat ? 46 : 14, ...at(e)]; strokes.push(cur); one(cur) }
    cv.onpointermove = e => {
      if (!cur) return
      const [a, b] = at(e), n = cur.length
      if (Math.hypot(a - cur[n - 2], b - cur[n - 1]) < 7 || n > 780) return
      cur.push(a, b); one([cur[0], cur[1], ...cur.slice(-4)])
    }
    cv.onpointerup = cv.onpointercancel = () => { cur = null; paint() }
    box.querySelectorAll('.dot').forEach(b => { b.onclick = () => { ink = Number(b.dataset.ink); paint() } })
    box.querySelector('.fat').onclick = () => { fat = !fat; paint() }
    box.querySelector('.undo').onclick = () => { strokes.pop(); paint() }
    go.onclick = () => send(strokes)
    paint()
  },

  // A pointer that moves on the TV as the finger moves here. Sends {x, y} many
  // times a second while touched, so its game must treat each as "where I am".
  // With `rest` (milliseconds) it also sends {x, y, rest: true} once the finger
  // has stayed put that long, or lifts: a game has no clock to tell by.
  // The view's `live` may be {dots: [{x, y, kind, label, color}], lit, beat}:
  // other things moving here, the mark that is lit, and a count that is felt in
  // the hand each time it grows.
  point(box, c, send) {
    box.innerHTML = text(html`<div class="point" aria-label="Drag to move the pointer">${(c.marks || []).map(m => html`<span style="left:${m.x * 100}%;top:${m.y * 100}%">${m.icon ?? m.label}</span>`)}<i></i></div>`)
    const area = box.querySelector('.point'), dot = box.querySelector('i')
    let last = 0, at = c.at || {x: .5, y: .5}, timer, anchor = null, still, beat
    const paint = () => { dot.style.left = at.x * 100 + '%'; dot.style.top = at.y * 100 + '%' }
    const push = more => { last = Date.now(); send({x: Math.round(at.x * 1000) / 1000, y: Math.round(at.y * 1000) / 1000, ...more}) }
    const rest = () => { clearTimeout(timer); clearTimeout(still); if (area.isConnected) push({rest: true}) }
    const move = e => {
      const r = area.getBoundingClientRect()
      at = {x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))}
      paint(); clearTimeout(timer)
      const wait = 70 - (Date.now() - last)
      wait <= 0 ? push() : (timer = setTimeout(push, wait))
      // A finger held still is never quite still.
      if (c.rest && (!anchor || Math.hypot(at.x - anchor.x, at.y - anchor.y) > .03)) { anchor = at; clearTimeout(still); still = setTimeout(rest, c.rest) }
    }
    area.onpointerdown = e => { area.setPointerCapture(e.pointerId); move(e) }
    area.onpointermove = e => { if (area.hasPointerCapture(e.pointerId)) move(e) }
    if (c.rest) area.onpointerup = () => { anchor = null; rest() }
    paint()
    const spans = area.querySelectorAll('span'), dots = []
    return v => {
      const want = v.dots || []
      want.forEach((d, i) => {
        const el = dots[i] ||= area.appendChild(document.createElement('u'))
        el.className = d.kind || ''
        el.textContent = d.label || ''
        el.style.cssText = `position:absolute;pointer-events:none;left:${d.x * 100}%;top:${d.y * 100}%`
        if (d.color) el.style.setProperty('--c', d.color)
      })
      dots.splice(want.length).forEach(el => el.remove())
      spans.forEach((m, i) => m.classList.toggle('lit', i === v.lit))
      if (beat !== undefined && v.beat > beat) navigator.vibrate?.(60)
      beat = v.beat || 0
    }
  },
}
