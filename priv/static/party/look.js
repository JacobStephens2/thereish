// The TV and four phones side by side, all live, for trying a game alone and
// for taking pictures. Bots may hold any seat: #look, then "Let them play".
import {html, text} from './kit.js'
import {runHost} from './host.js'
import {tvScreen} from './tv.js'
import {phoneScreen} from './phone.js'
import {localNet} from './net/local.js'
import {answer} from './games/bots.js'
import {roll} from './kit.js'

const NAMES = ['Ana', 'Marcus', 'Jo', 'Grandad', 'Priya', 'Tom', 'Bea', 'Lou']

export function look(app) {
  const net = localNet(), n = Number(new URLSearchParams(location.search).get('n')) || 4
  let h, auto = false
  app.className = 'look'
  app.innerHTML = text(html`<div class="l-tv"></div><nav><button data-l="auto">Let them play</button><button data-l="one">Answer for them once</button><button data-l="skip">Move on</button></nav><div class="l-phones">${NAMES.slice(0, n).map(() => html`<div></div>`)}</div>`)
  const screen = tvScreen(app.querySelector('.l-tv'), {solo: true, onCommand: (c, m) => h.do(c, m)})
  h = runHost({net, key: 'party:look' + n, onChange: t => screen.show(t)})
  net.host(h.handlers)
  const views = {}
  const lines = NAMES.slice(0, n).map((name, i) => {
    const id = 'look' + i
    let line
    const pane = phoneScreen(app.querySelectorAll('.l-phones > div')[i], m => line.send(m))
    line = net.phone(id, m => { if (m.t === 'view') views[id] = m; pane.hear(m) })
    line.send({t: 'join', name})
    return {id, line}
  })
  const box = {seed: 7}
  const round = () => {
    for (const {id, line} of lines) {
      const m = views[id]
      if (m?.phase === 'play' && m.view?.turn) { const a = answer(m.view, () => roll(box)); if (a) line.send({t: 'act', view: m.view.id, ...a}) }
    }
  }
  setInterval(() => { screen.clock(h.table); if (auto) round() }, 900)
  app.querySelector('nav').onclick = e => {
    const l = e.target.dataset.l
    if (l === 'auto') { auto = !auto; e.target.textContent = auto ? 'Stop them' : 'Let them play' }
    if (l === 'one') round()
    if (l === 'skip') h.do('skip')
  }
  globalThis.party = {h, round, views}
}
