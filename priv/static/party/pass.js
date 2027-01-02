// One phone, passed round the room. The TV and every player's phone take turns
// on the same glass; the table underneath is the same as with eight phones.
import {html, text} from './kit.js'
import {runHost} from './host.js'
import {tvScreen} from './tv.js'
import {phoneScreen} from './phone.js'
import {face} from './faces.js'
import {localNet} from './net/local.js'
import * as sound from './sound.js'

export function pass(app) {
  const net = localNet()
  let h, holder = null, ready = false, flash
  app.className = 'pass'
  app.innerHTML = '<div class="p-tv"></div><div class="p-hand" hidden></div><div class="p-seats" hidden></div>'
  const [tvEl, hand, seats] = app.children
  const screen = tvScreen(tvEl, {solo: true, onCommand: (cmd, m) => { if (cmd === 'start' && h.table.state.players.length < 3) return edit(); h.do(cmd, m) }})
  const pad = phoneScreen(hand, m => { h.handlers.message(holder, m) }, {solo: true})
  h = runHost({net, key: 'party:pass', passing: true, onChange: draw})
  net.host(h.handlers)
  net.send = (id, m) => { if (id === holder && ready && m.t === 'nope') pad.hear(m); if (m.t === 'nope') flash = m.text }

  function draw(table) {
    const t = table.state
    screen.show(table)
    const wait = table.waiting(Date.now())
    if (holder && !wait.includes(holder)) { holder = null; ready = false }
    if (!holder && wait.length) { holder = wait[0]; ready = false }
    hand.hidden = !holder
    const sticks = t.phase === 'play' && table.game.steps[t.s.step].share
    // Some steps need the whole room looking at the screen while one person
    // touches it; those put the control under the picture instead of over it.
    app.classList.toggle('both', !!(holder && ready && sticks))
    if (!holder) return
    const p = t.players.find(x => x.id === holder)
    if (!ready) {
      hand.className = 'p-hand phone handover'
      hand.style.setProperty('--me', p.color)
      hand.innerHTML = text(html`<section class="ask">${face(p.color, 'calm', 170)}<h1>Pass this to ${p.name}</h1><p>Everyone else, look away.</p><button class="go">I am ${p.name}</button></section>`)
      hand.querySelector('button').onclick = () => { sound.wake(); ready = true; draw(table) }
      return
    }
    pad.hear({...h.phoneState(holder), left: null, chief: false})
    hand.classList.add('p-hand')
  }

  function edit() {
    seats.hidden = false
    const t = h.table.state
    seats.className = 'p-seats phone'
    seats.innerHTML = text(html`<section class="ask"><h1>Who is playing?</h1><ul>${t.players.map(p => html`<li>${face(p.color, 'done', 40)}<b>${p.name}</b><button data-id="${p.color}" aria-label="Remove ${p.name}">Remove</button></li>`)}</ul>${t.players.length < 8 ? html`<form><input id="pname" maxlength="12" placeholder="Add a name" autocomplete="off"><button class="add">Add</button></form>` : ''}<p class="hint" role="alert">${flash || ''}</p><button class="go" ${t.players.length < 3 ? html`disabled` : ''}>${t.players.length < 3 ? `${3 - t.players.length} more to start` : 'Choose a game'}</button></section>`)
    flash = ''
    seats.querySelectorAll('[data-id]').forEach(b => { b.onclick = () => { h.do('remove', {id: b.dataset.id}); edit() } })
    const f = seats.querySelector('form')
    if (f) f.onsubmit = e => { e.preventDefault(); sound.wake(); h.handlers.message('p' + Math.random().toString(36).slice(2, 10), {t: 'join', name: f.querySelector('input').value}); edit(); seats.querySelector('input')?.focus() }
    seats.querySelector('.go').onclick = () => { seats.hidden = true }
  }
  for (const p of h.table.state.players) p.online = true
  draw(h.table)
  if (h.table.state.phase === 'lobby') edit()
  setInterval(() => screen.clock(h.table), 250)
  tvEl.addEventListener('click', e => { if (e.target.closest('.seats')) edit() })
}
