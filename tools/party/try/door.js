// The front of the private try-out page. The games behind it are the real ones.
import {html, text} from './kit.js'
import {face} from './faces.js'
import {COLORS} from './table.js'
import {needs} from './try-needs.js'

const shot = g => html`<figure><img src="shots/${g.id}.jpg" alt="${g.name} on the TV" loading="lazy"><figcaption><b>${g.name}</b>${g.tagline}</figcaption></figure>`
globalThis.partySpares = true
const {games, spares} = await import('./games/index.js')

globalThis.partyDoor = app => {
  app.className = 'try'
  app.innerHTML = text(html`
    <nav class="bar"><claude-comment></claude-comment><claude-share></claude-share></nav>
    <section class="hero"><div><h1>Biscuits and<br>Accusations</h1><div class="faces">${COLORS.map(c => face(c, 'win', 58))}</div><p>Five games for 3 to 8 friends, and two spares. Knock Once needs four.</p></div>
      <div class="ways">
        <a class="way first" href="#pass"><b>Pass one phone round</b><span>Works now, on this device. Best on a phone or tablet.</span></a>
        <a class="way" href="#tv" data-room hidden><b>Use this screen as the TV</b><span>Then open this page on at least three phones signed in to your Claude account.</span></a>
        <div class="way" data-room hidden><b>This is a phone</b><form><input id="code" maxlength="4" placeholder="CODE" aria-label="Code on the TV" autocapitalize="characters" autocomplete="off" spellcheck="false"><button class="go">Join</button></form></div>
        <a class="way" href="#look"><b>Look round on your own</b><span>The TV and four phones on one screen. Bots can answer for them.</span></a>
      </div></section>
    <section><h2>In the box</h2><div class="shots">${games.filter(g => !spares.includes(g)).map(shot)}</div></section>
    <section><h2>Spares</h2><p>These two scored lowest when Claude played as four friends. If yours love one, it goes in.</p><div class="shots">${spares.map(shot)}</div></section>
    <section class="need"><h2>What Claude needs from you</h2><ul>${needs.map(n => html`<li><b>${n[0]}</b> ${n[1]}</li>`)}</ul></section>`)
  app.querySelector('form').onsubmit = e => { e.preventDefault(); const c = app.querySelector('#code').value.trim(); if (/^[a-z]{4}$/i.test(c)) location.hash = c.toUpperCase() }
  // Real phones need the page's shared room. Offer them only where it answers.
  globalThis.claude?.use?.('room').then(r => { if (r) app.querySelectorAll('[data-room]').forEach(x => { x.hidden = false }) }).catch(() => {})
}
await import('./main.js')
