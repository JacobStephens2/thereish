// A phone at the table. It shows what the TV tells it to and sends back taps.
import {html, text} from './kit.js'
import {mountControls} from './controls.js'
import {face} from './faces.js'

const nameKey = 'party:name', idKey = 'party:id'
const keep = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v) } catch { return null } }

export async function phone(app, code) {
  let id = keep(idKey)
  if (!id) { id = crypto.randomUUID?.() ?? [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); keep(idKey, id) }
  const screen = phoneScreen(app, m => link?.send(m))
  let link
  const connect = async () => {
    try {
      const {phonePort} = await import('./net/index.js')
      link = await phonePort(code, id, {message: m => screen.hear(m), tv: on => screen.tv(on), trouble: on => screen.trouble(on), refused: () => screen.hear({t: 'nope', text: 'That did not get through. Try something smaller.'})})
      link.send({t: 'hello'})
    } catch (e) {
      const gone = e?.reason === 'no_table'
      app.className = 'phone'
      app.innerHTML = text(html`<section class="ask"><h1>${gone ? `No table called ${code.toUpperCase()}` : 'No connection'}</h1><p>${gone ? 'Check the four letters on the TV.' : 'Check the wifi, then try again.'}</p><button class="go">${gone ? 'Type it again' : 'Try again'}</button></section>`)
      app.querySelector('button').onclick = () => { if (gone) location.hash = ''; else connect() }
    }
  }
  connect()
}

// The screen by itself, so the preview and the one-phone mode can use it too.
export function phoneScreen(app, send, opts = {}) {
  let shown = null, last = null, warn = 0, late = 0, note = 0, mounted = null, warned = null
  const host = (cmd, more = {}) => send({t: 'host', cmd, ...more})

  function frame(m, body, cls = '') {
    app.className = `phone ${m.game ? 'g-' + m.game : ''} ${cls}`
    app.style.setProperty('--me', m.me?.color || '#fff')
    app.innerHTML = text(html`${m.me ? html`<header>${face(m.me.color, 'calm', 34)}<b>${m.me.name}</b>${m.chief && m.phase === 'play' && !opts.solo ? html`<button class="menu" aria-expanded="false" aria-label="Game menu">Menu</button>` : ''}</header>` : ''}<p class="flash" role="alert" hidden></p>${body}`)
    const b = app.querySelector('.menu')
    if (b) b.onclick = () => menu(m)
  }

  function menu(m) {
    const d = document.createElement('dialog')
    d.innerHTML = text(html`<button data-c="skip">Move on</button><button data-c="pause">${m.paused ? 'Carry on' : 'Pause'}</button><button data-c="lobby">End this game</button><button data-c="">Close</button>`)
    d.onclick = e => { const c = e.target.dataset?.c; if (c === undefined && e.target !== d) return; d.remove(); if (c) host(c) }
    app.append(d); d.showModal()
  }

  function draw(m) {
    if (m.phase === 'join') {
      frame(m, html`<section class="ask"><h1>What do we call you?</h1><form><input id="name" maxlength="12" autocomplete="nickname" placeholder="Name" value="${keep(nameKey) || ''}"><button class="go">Sit down</button></form></section>`, 'joining')
      app.querySelector('form').onsubmit = e => { e.preventDefault(); const n = app.querySelector('input').value; keep(nameKey, n); send({t: 'join', name: n}) }
      return
    }
    if (m.phase === 'bench') return frame(m, html`<section class="ask"><h1>You are in from the next game</h1><p>Watch the TV until then.</p></section>`, 'quiet')
    if (m.phase === 'play') {
      const v = m.view
      const has = v.controls?.length
      frame(m, html`<section class="ask ${has ? '' : 'idle'}">${v.title ? html`<p class="title">${v.title}</p>` : ''}${v.say ? html`<h1>${v.say}</h1>` : ''}${v.hint ? html`<p class="hint">${v.hint}</p>` : ''}<div class="ctls"></div>${!v.say && !has ? html`<h1>Look up</h1>` : ''}${m.paused ? html`<p class="hint">Paused</p>` : ''}</section>`, has ? '' : 'quiet')
      mounted = mountControls(app.querySelector('.ctls'), v, a => send({t: 'act', view: v.id, ...a}))
      if (v.live) mounted.live(v.live)
      return
    }
    if (!m.chief) return frame(m, html`<section class="ask idle">${face(m.me.color, m.phase === 'over' ? (m.won ? 'win' : 'calm') : 'done', 150)}<h1>${m.phase === 'over' ? (m.won ? 'You won!' : 'Good game') : 'You are in'}</h1><p>${m.phase === 'over' ? `${m.chiefName} can start another.` : 'Look up at the TV.'}</p></section>`, 'quiet')
    // The first phone at the table picks the game.
    frame(m, html`<section class="pickgame"><h1>${m.phase !== 'over' ? 'Pick a game' : m.won ? 'You won! What next?' : 'What next?'}</h1><p>${m.people < 3 ? `${m.people} here. You need at least 3.` : `${m.people} here. Start when everyone is in.`}</p>${m.last ? html`<button class="go" data-g="${m.last}" ${m.people < (m.games.find(g => g.id === m.last)?.min ?? 0) ? html`disabled` : ''}>Play that again</button>` : ''}${m.games.map(g => html`<button class="gamebtn g-${g.id}" data-g="${g.id}" ${m.people < g.min ? html`disabled` : ''}><b>${g.name}</b><span>${m.people < g.min ? `Needs ${g.min} players` : g.tagline}</span></button>`)}
      <fieldset class="setup"><legend>Table</legend><button data-o="family" aria-pressed="${!!m.family}">Family cards only</button><button data-o="pace" aria-pressed="${m.pace > 1}">More time to type</button></fieldset>
      <details><summary>Someone left?</summary>${(m.roster || []).map(p => html`<button data-r="${p.id}">Remove ${p.name}</button>`)}</details></section>`, 'chief')
    app.querySelectorAll('[data-g]').forEach(b => { b.onclick = () => host('start', {game: b.dataset.g}) })
    app.querySelectorAll('[data-r]').forEach(b => { b.onclick = () => host('remove', {id: b.dataset.r}) })
    app.querySelector('[data-o=family]').onclick = () => host('set', {option: 'family', value: !m.family})
    app.querySelector('[data-o=pace]').onclick = () => host('set', {option: 'pace', value: m.pace > 1 ? 1 : 1.6})
  }

  const flash = (msg, ms = 3500) => {
    const f = app.querySelector('.flash')
    if (!f) return
    f.textContent = msg; f.hidden = false
    clearTimeout(note); note = setTimeout(() => { f.hidden = true }, ms)
  }

  const api = {
    hear(m) {
      if (m.t === 'nope') { navigator.vibrate?.(60); return flash(m.text) }
      if (m.t !== 'view') return
      clearTimeout(warn); clearTimeout(late)
      const {left, ...rest} = m
      // The same question redrawn would eat a half-typed word, so a view that
      // only repeats itself leaves the screen alone. `live` is what moves many
      // times a second, and goes to the controls that are already there.
      const {live, ...view} = m.view || {}
      const sig = JSON.stringify({...rest, view})
      if (sig !== shown) {
        const sameStep = last?.view && m.view && last.view.id === m.view.id && last.phase === m.phase
        const was = document.activeElement?.id, at = document.activeElement?.selectionStart
        draw(m)
        if (sameStep && was) { const el = document.getElementById(was); if (el && app.contains(el)) { el.focus(); try { el.setSelectionRange(at, at) } catch { /* sliders have no caret */ } } }
        if (!sameStep) { app.scrollTop = 0; scrollTo?.(0, 0); if (m.view?.turn) navigator.vibrate?.(30) }
      } else if (live) mounted?.live(live)
      shown = sig; last = m
      // A step that is short from the start needs no warning, and nor does a
      // phone whose owner is busy performing (a view with calm: true).
      if (left > 15000 && m.view?.turn && !m.view.calm) warn = setTimeout(() => { if (warned === m.view.id) return; warned = m.view.id; flash('Ten seconds left'); navigator.vibrate?.([40, 60, 40]) }, Math.max(0, left - 10000))
      if (left && m.view?.turn) late = setTimeout(() => mounted?.flush(), Math.max(0, left - 900))
    },
    tv(on) { app.classList.toggle('notv', !on); if (!on) flash('The TV has gone. Waiting for it to come back.', 1e9); else { const f = app.querySelector('.flash'); if (f) f.hidden = true; send({t: 'hello'}) } },
    trouble(on) { if (on) flash('Reconnecting…', 1e9); else { const f = app.querySelector('.flash'); if (f) f.hidden = true; send({t: 'hello'}) } },
  }
  return api
}
