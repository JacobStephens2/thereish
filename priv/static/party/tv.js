// The big screen. Draws the lobby, whichever game is on, and the winner.
import {html, raw, text, list} from './kit.js'
import {morph} from './morph.js'
import {face} from './faces.js'
import {runHost} from './host.js'
import {tvNet} from './net/index.js'
import {MAX_SEATS} from './table.js'
import * as sound from './sound.js'

const REMOTE = !!(globalThis.tizen || globalThis.PalmSystem || globalThis.PartyApp)

const THEME = {bpm: 108, swing: .22, voices: [
  {type: 'triangle', gain: .3, len: 2.2, cut: 900, notes: '43 . . 43 . . 50 . 48 . . 48 . . 47 . 45 . . 45 . . 52 . 50 . . 50 . 47 45 .'},
  {type: 'square', gain: .06, len: 1.1, cut: 2200, notes: '. . 67+71 . . . 67+71 . . . 67+72 . . . 67+72 . . . 69+72 . . . 69+72 . . . 69+74 . . . 66+74 .'},
  {type: 'sine', gain: .16, len: 1.8, notes: '79 . 78 79 . 74 . . 76 . . . 72 . . . 76 . 74 76 . 72 . . 74 . . 71 69 . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .'},
], drums: {kick: 'x.......x.......', hat: '..x...x...x...x.', wood: '......x.......x.'}}

// Enough people for the pack, but not for this game.
const short = (t, g) => t.players.length >= 3 && t.players.length < g.min

// Draws any state of a table into `el`. Shared by the TV, the one-phone mode
// and the preview, so there is one picture of each moment.
export function tvScreen(el, {link, onCommand, onMenu, solo = false} = {}) {
  let key = null, stage = null, ping = null
  const base = el.className
  el.innerHTML = '<div class="stage"></div><aside class="who"></aside><div class="top"></div>'
  stage = el.querySelector('.stage')
  const who = el.querySelector('.who'), top = el.querySelector('.top')
  const go = v => { const c = `${base} tv ${v}${el.classList.contains('offline') ? ' offline' : ''}`.trim(); if (el.className !== c) el.className = c }

  function lobby(t, table) {
    const join = link?.()
    const url = join?.url
    return html`<section class="lobby">
      <div class="logo"><h1>Thereish<br>party pack</h1></div>
      ${join ? html`<div class="join">${url ? html`<div class="qr">${raw(join.qr)}</div>` : ''}<div>${url ? html`<p>Scan, or go to <b>${url.replace(/^https?:\/\//, '').replace(/\/index\.html.*|#.*/g, '')}</b></p>` : html`<p>Open this page on your phone and type</p>`}<p class="code">${join.code}</p></div></div>` : link ? html`<p class="join">Opening your table…</p>` : ''}
      <ul class="seats">${Array.from({length: MAX_SEATS}, (_, i) => t.players[i]).map(p => p ? html`<li data-key="${p.id}" class="in">${face(p.color, p.online || solo ? 'done' : 'away', 96)}<b>${p.name}</b>${t.wins[p.id] ? html`<i>${'★'.repeat(Math.min(5, t.wins[p.id]))}</i>` : ''}</li>` : html`<li class="empty"><span></span></li>`)}</ul>
      <ul class="shelf">${table.games.map(g => html`<li><button class="card g-${g.id} ${short(t, g) ? 'short' : ''}" data-cmd="start" data-game="${g.id}" ${t.players.length < g.min ? html`disabled` : ''}><b>${g.name}</b><span>${g.tagline}</span><small>${short(t, g) ? `Needs ${g.min} players` : `${g.minutes} minutes`}</small></button></li>`)}</ul>
      ${t.players.length < 3 ? html`<p class="need">Three players to start. ${3 - t.players.length} to go.</p>` : html`<p class="need">${t.players[0].name}, pick a game on your phone.</p>`}
      ${onMenu ? html`<button class="menu" data-cmd="menu">Menu</button>` : ''}
    </section>`
  }

  function over(t, table) {
    const r = t.last, rank = Object.entries(r.points || {}).filter(([id]) => r.names[id]).sort((a, b) => b[1] - a[1])
    const g = table.games.find(x => x.id === r.game)
    return html`<section class="over">
      <h1>${r.title || (r.winners.length ? list(r.winners.map(id => r.names[id]?.name).filter(Boolean)) + (r.winners.length > 1 ? ' win' : ' wins') : 'All done')}</h1>
      <ol class="podium">${rank.map(([id, n], i) => html`<li style="--i:${i};--h:${Math.max(.12, n / Math.max(1, rank[0][1]))};--c:${r.names[id].color}" class="${r.winners.includes(id) ? 'best' : ''} ${r.marked?.includes(id) ? 'marked' : ''}">${face(r.names[id].color, r.winners.includes(id) ? 'win' : 'calm', 110)}<b>${r.names[id].name}</b><span>${n}</span></li>`)}</ol>
      ${(r.lines || []).map(l => html`<p class="line">${l}</p>`)}
      <nav>${g && !short(t, g) ? html`<button data-cmd="start" data-game="${r.game}">Play ${g.name} again</button>` : ''}<button data-cmd="lobby">Pick another game</button></nav></section>`
  }

  el.addEventListener('click', e => {
    sound.wake()
    const b = e.target.closest('[data-cmd]')
    if (b?.dataset.cmd === 'menu') return onMenu()
    if (b) onCommand?.(b.dataset.cmd, {game: b.dataset.game})
  })

  // A remote has nothing but the highlight, so there is always one. During a
  // game it would only be a stray box on a laptop, so there it waits for a key.
  let aimed = null
  const aim = k => {
    if (k === aimed) return
    aimed = k
    if (document.querySelector('.tvmenu[open]') || (k.includes('/') && !REMOTE)) return
    el.querySelector('.stage button:enabled, .top button')?.focus({preventScroll: true})
  }

  let lastTick = 0
  return {
    show(table) {
      const t = table.state
      let k, body, fx, score = THEME
      if (t.phase === 'lobby') { k = 'lobby'; body = lobby(t, table); go('home') }
      else if (t.phase === 'over') { k = 'over' + t.last.game + JSON.stringify(t.last.points); body = over(t, table); fx = 'win'; go('home g-' + t.last.game) }
      else {
        const v = table.tv()
        k = `${t.game}/${v.key ?? t.stepNo}`; body = v.body; fx = v.sfx
        score = v.music === undefined ? table.game.music ?? null : v.music
        go(`play g-${t.game} ${v.look || ''}`)
      }
      if (k !== key) {
        // A new moment is drawn fresh, so its entrances play from the start.
        const next = document.createElement('div')
        next.className = 'stage'
        next.innerHTML = text(body)
        stage.replaceWith(next); stage = next
        key = k
        if (fx) for (const [i, name] of [fx].flat().entries()) setTimeout(() => sound.sfx(name), i * 260)
      } else morph(stage, body)
      // A sound inside a moment: a symbol lighting up, a siren. Once per token.
      const hit = t.phase === 'play' ? table.tv().ping : null
      if (hit && ping !== hit[0]) sound.sfx(hit[1])
      ping = hit ? hit[0] : null
      sound.music(score)
      const waiting = table.waiting(Date.now()), asks = t.phase === 'play' && !!table.game.steps[t.s.step].wait
      const v = t.phase === 'play' ? table.tv() : {}
      morph(who, asks && !v.bare ? html`${t.playing.map(id => t.players.find(p => p.id === id)).filter(Boolean).map(p => html`<figure data-key="${p.id}" class="${waiting.includes(p.id) ? 'busy' : 'in'}">${face(p.color, waiting.includes(p.id) ? (p.online || solo ? 'calm' : 'away') : 'done', 60)}<figcaption>${p.name}</figcaption></figure>`)}` : html``)
      morph(top, t.phase === 'play' ? html`<b>${table.game.name}</b>${t.code ? html`<span>Join: ${t.code}</span>` : html`<span></span>`}${onMenu ? html`<button data-cmd="menu">Menu</button>` : html`<button data-cmd="skip">Move on</button>`}<time></time>${t.left !== null ? html`<strong class="paused">Paused</strong>` : ''}` : html``)
      if (onMenu) aim(k)
      this.clock(table)
    },
    clock(table) {
      const t = table.state, c = top.querySelector('time')
      if (!c) return
      const timed = t.phase === 'play' && t.due && table.game.steps[t.s.step].wait
      const secs = timed ? Math.max(0, Math.ceil((t.due - Date.now()) / 1000)) : null
      c.textContent = secs ?? ''
      c.className = secs === null ? '' : secs <= 10 ? 'hot' : secs > 99 ? 'long' : ''
      c.style.setProperty('--left', timed ? Math.max(0, (t.due - Date.now()) / t.span) : 1)
      if (secs !== null && secs <= 5 && secs !== lastTick) { lastTick = secs; if (secs) sound.sfx('tick') }
    },
  }
}

// A TV remote is arrow keys, OK and Back. A gamepad is turned into the same.
function remote(app, h) {
  const menu = document.createElement('dialog')
  menu.className = 'tvmenu'
  app.after(menu)
  const buttons = () => [...(menu.open ? menu : app).querySelectorAll('button:not([disabled])')].filter(b => b.offsetParent)

  // Moves to the nearest button that lies the way the arrow points.
  const step = (dx, dy) => {
    const all = buttons(), at = all.includes(document.activeElement) ? document.activeElement : null
    if (!at) return all[0]?.focus()
    const mid = b => { const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] }
    const [x, y] = mid(at)
    const near = all.filter(b => b !== at).map(b => { const [a, c] = mid(b), along = (a - x) * dx + (c - y) * dy, off = Math.abs((a - x) * dy) + Math.abs((c - y) * dx); return {b, along, far: along + off * 2} }).filter(o => o.along > 4).sort((a, b) => a.far - b.far)
    near[0]?.b.focus()
  }
  const leave = () => {
    if (globalThis.tizen) return tizen.application.getCurrentApplication().exit()
    if (globalThis.PartyApp) return PartyApp.exit() // Fire TV, see tv/firetv
    globalThis.close()
  }
  // Back stops the clock and asks, because one wrong press should not end an evening.
  const back = () => {
    const t = h.table.state, playing = t.phase === 'play'
    if (menu.open) return shut()
    if (playing && t.left === null) h.do('pause')
    menu.innerHTML = text(playing
      ? html`<h2>Paused</h2><button data-m="on">Carry on</button><button data-m="skip">Move on</button><button data-m="end">End this game</button><button data-m="sound">${sound.isMuted() ? 'Sound on' : 'Sound off'}</button>`
      : html`<h2>Leave the party pack?</h2><button data-m="on">Stay</button><button data-m="sound">${sound.isMuted() ? 'Sound on' : 'Sound off'}</button><button data-m="leave">Leave</button>`)
    menu.showModal(); menu.querySelector('button').focus()
  }
  const shut = () => { menu.close(); if (h.table.state.phase === 'play' && h.table.state.left !== null) h.do('pause') }
  menu.oncancel = e => { e.preventDefault(); shut() }
  menu.onclick = e => {
    const m = e.target.dataset.m
    if (!m) return
    if (m === 'sound') { sound.mute(!sound.isMuted()); e.target.textContent = sound.isMuted() ? 'Sound on' : 'Sound off'; return }
    shut()
    if (m === 'skip') h.do('skip')
    if (m === 'end') h.do('lobby')
    if (m === 'leave') leave()
  }

  addEventListener('keydown', e => {
    sound.wake()
    if (e.key === 'm') return sound.mute(!sound.isMuted())
    // 10009 is Samsung's Back, 461 is LG's.
    if (e.keyCode === 10009 || e.keyCode === 461 || e.key === 'Backspace' || e.key === 'Escape') { e.preventDefault(); return back() }
    const d = {ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1]}[e.key]
    if (d) { e.preventDefault(); step(...d) }
  })

  const held = new Set()
  const pads = () => {
    for (const p of navigator.getGamepads?.() || []) {
      if (!p) continue
      const [x, y] = p.axes, on = i => p.buttons[i]?.pressed
      const now = {l: on(14) || x < -.6, r: on(15) || x > .6, u: on(12) || y < -.6, d: on(13) || y > .6, a: on(0), b: on(1) || on(9)}
      for (const [k, v] of Object.entries(now)) {
        const id = p.index + k
        if (!v) { held.delete(id); continue }
        if (held.has(id)) continue
        held.add(id); sound.wake()
        k === 'a' ? document.activeElement?.click?.() : k === 'b' ? back() : step(...{l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1]}[k])
      }
    }
    requestAnimationFrame(pads)
  }
  addEventListener('gamepadconnected', pads, {once: true})
  return back
}

export async function tv(app) {
  let qr = ''
  const net = await tvNet().catch(() => null)
  const {default: qrcode} = await import('./vendor/qrcode.js')
  let info = null, h
  app.className = ''
  let menu
  const screen = tvScreen(app, {link: () => info && {...info, qr}, onCommand: (cmd, m) => h.do(cmd, m), onMenu: () => menu()})
  h = runHost({net, key: 'party:tv', onChange: t => screen.show(t)})
  screen.show(h.table)
  menu = remote(app, h)
  // The round waits while the line is down or another app is in front, then
  // goes on by itself, unless somebody had already paused it.
  const why = new Set()
  const hold = (reason, on) => {
    const t = h.table.state
    if (on) { if (why.size) why.add(reason); else if (t.phase === 'play' && t.left === null) { h.do('pause'); why.add(reason) } }
    else if (why.delete(reason) && !why.size && t.left !== null) h.do('pause')
  }
  document.addEventListener('visibilitychange', () => hold('hidden', document.hidden))
  // The server may hand back a different table after a long time away.
  const seat = got => {
    info = got; qr = ''
    if (info.url) { const q = qrcode(0, 'M'); q.addData(info.url); q.make(); qr = q.createSvgTag({cellSize: 4, margin: 2, scalable: true}) }
    h.table.state.code = info.code.toUpperCase()
    h.link({code: info.code, key: info.key})
  }
  const replaced = () => {
    h.close(); sound.music(null)
    app.innerHTML = text(html`<section class="ask"><h1>This table is open on another screen</h1><p><button class="go">Bring it back here</button></p></section>`)
    app.querySelector('button').onclick = () => location.reload()
  }
  try {
    info = await net.host({...h.handlers, trouble: on => { app.classList.toggle('offline', on); hold('line', on) }, moved: seat, replaced}, h.saved)
  } catch (e) {
    app.classList.remove('offline')
    app.innerHTML = text(html`<section class="ask"><h1>This screen cannot reach the internet</h1><p>Check its connection, then try again.</p><p><button class="go">Try again</button></p></section>`)
    app.querySelector('button').onclick = () => location.reload()
    app.querySelector('button').focus()
    addEventListener('online', () => location.reload())
    return console.error(e)
  }
  seat(info)
  setInterval(() => screen.clock(h.table), 250)
  try { await navigator.wakeLock?.request('screen') } catch { /* some TVs never sleep anyway */ }
}
