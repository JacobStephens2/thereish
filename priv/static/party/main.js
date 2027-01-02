// Which screen is this? A TV, a phone at a table, or one phone for everybody.
import {html, text} from './kit.js'

const app = document.getElementById('app')
const load = {
  tv: () => import('./tv.js').then(m => m.tv(app)),
  pass: () => import('./pass.js').then(m => m.pass(app)),
  // The spares are here too, to be worked on.
  look: () => { globalThis.partySpares = true; return import('./look.js').then(m => m.look(app)) },
}

let running = false
function door() {
  const code = location.hash.slice(1)
  running = !!code
  // Screens are lower case and table codes upper, since PASS and LOOK are codes too.
  if (load[code]) return load[code]()
  if (/^[a-z]{4}$/i.test(code)) return import('./phone.js').then(m => m.phone(app, code))
  // A TV has no use for the question, and a phone nearly always came to join.
  if (globalThis.partyDoor) return partyDoor(app)
  app.className = 'door'
  app.innerHTML = text(html`<h1>Biscuits and<br>Accusations</h1>
    <form><label for="code">Join a game</label><input id="code" maxlength="4" placeholder="CODE" autocapitalize="characters" autocomplete="off" spellcheck="false"><button class="go">Join</button></form>
    <nav><a class="big" href="#tv">This is the big screen</a><a class="big" href="#pass">Play with one phone</a></nav>
    <footer><a href="https://thereish.app/">Play Thereish</a></footer>`)
  app.querySelector('form').onsubmit = e => { e.preventDefault(); const c = app.querySelector('input').value.trim(); if (/^[a-z]{4}$/i.test(c)) location.hash = c.toUpperCase() }
}
// Leaving a game for another screen starts clean; from the door nothing is on yet.
addEventListener('hashchange', () => running ? location.reload() : door())
door()
