# Writing a game for the party pack

A game is three files: `games/<id>.js` (rules and what each screen shows), `games/<id>.css` (its look, everything under `.g-<id>`), `content/<id>.js` (its cards). It has a test in `test/party/<id>.test.js`. A game never touches the page, a timer, the network, `Math.random` or `Date`.

## The game object (default export of games/<id>.js)

```js
export default {
  id: 'pin', name: 'Put a Pin in It', tagline: 'one short line on the shelf card, under 60 letters',
  min: 3, max: 8, minutes: 8,
  music: {bpm, swing, voices, drums},       // a small score, see sound.js; its own mood
  decks: {things: [...]},                   // from content/<id>.js; cards may carry adult: true
  setup(g) { return {step: 'intro', ...} }, // plain JSON only
  steps: {
    intro: {secs: 7, next: () => 'write', phone: () => ({}), tv: (s, g) => ({body: html`...`})},
    write: {
      secs: 60,                             // number or (s, g) => number
      wait: (s, g) => [ids still to act],   // leaving this out makes the step a reveal beat that plays itself
      act(s, g, pid, {name, value}) { ... },// check everything; throw new Nope('Plain reason.') to refuse
      next: (s, g) => 'reveal',             // all are in, or time ran out. Do scoring here. 'end' finishes
      phone: (s, g, pid) => view,
      tv: (s, g) => view,
    },
  },
  results: (s, g) => ({points: {pid: n}, title?: 'own headline', lines?: ['one or two closing lines'], winners?: [ids]}),
}
```

`g` gives: `g.players` ([{id, name, color}], in this game's order), `g.ids`, `g.name(id)`, `g.color(id)`, `g.rand()`, `g.pick(list)`, `g.shuffle(list)`, `g.deal(deckName, n)` (cards this table has not seen, family filter applied), `g.passing` (true when one phone is passed round: then nothing can be simultaneous and nobody is timed), `g.family`.

- `secs` for writing 60 to 90, for tapping 20 to 30, for a reveal beat 3 to 9. The table may stretch the first two. A step may enter itself again (return its own name) for the next card.
- Time can run out with nobody having answered. Every `next` must cope with no answers, one answer, equal answers, and a player who has left (`g.players` still names them; `wait` skips them for you).
- Remember who has answered in the state, so `wait` can leave them out. Let people change an answer only if you keep them in `wait`.

## Phone view

`{title, say, hint, controls: [...], id?}`. `say` is the big line. No controls means the phone goes quiet and says "Look up"; after answering, return something short and warm (or nothing). `live` is for what moves many times a second (`point` uses it: {dots: [{x, y, kind, label, color}], lit, beat}): a view that differs only there reaches the controls without redrawing the phone. Send it only to phones that need it, rounded. `id` only if a step shows several different questions in turn (without it, the step number is used; drafts and stale taps are matched on it). Set `id` to a fresh value for each new question within one step.

Controls ({kind, name, ...}); the answer arrives at `act` as {name, value}. `optional: true` on any control that a player may ignore (bots skip it):
- `text` {placeholder, max, button, rows, value} gives a string. Clean it with `line(value, max)`.
- `choose` {options: [{id, label, sub, color, off, drawing}], picks, exact: false, wide, label, button} gives an id, or a list of ids when picks > 1.
- `match` {rows: [{id, label, not: [optionIds]}], options: [{id, label, color}], repeat} gives {rowId: optionId}.
- `pad` {words: {n, s, e, w}, color} gives {x, y} from 0 to 1, y growing downwards. `slider` {min, max, left, right, label, unit}. `button` {label, quiet} gives true.
- `draw` {inks} gives strokes. Store `cleanDrawing(value)`; show with `drawing(strokes)`, both from `../controls.js`.
- `point` {marks: [{x, y, icon}], at, rest} streams {x, y} about 14 times a second while touched; with `rest: 350` also {x, y, rest: true} once the finger has been still that many milliseconds, or lifts. Keep that in `wait` so the step stays open; make `act` cheap.

A step may set `share: true`: in one-phone mode the control then sits under the TV picture, both visible.

## TV view

`{body: html`...`, key?, sfx?, music?, look?, bare?}`. Text inside html`` is escaped; never use raw() on anything a player typed. The stage is 16:9; size everything in `calc(N*var(--u))` where 100u is the full height and 177.8u the full width. Nothing under 2.6u, nothing in the bottom 14u while players are answering (the shell shows faces and ticks there), nothing in the top 9u (name, code, clock). It must also hold together on an upright phone (one-phone mode; there `--u` is 1% of the width, so keep content under about 90u wide or let it wrap: use flex-wrap and `@container (max-aspect-ratio:1/1)`). `bare: true` hides the row of faces.
The TV is redrawn often. While `key` (default: the step) stays the same only differences are applied, so entrance animations run once; change `key` for each new beat. `sfx` is a name or list from sound.js, played when the key changes. `ping: [token, soundName]` plays one sound inside a moment whenever the token changes. `music: null` is silence. `look` adds a class to the whole TV.

`face(color, mood, size)` from `../faces.js` draws a player (moods calm, done, win, sad, wow, away). Always show a player's name with their face, never colour alone.

## Tone

Plain, warm, dry. A tired person must know what to do from the phone's big line alone. No rules page: teach by doing, with at most one short sentence at a time. Never force anyone to speak or perform. Never tease about looks, money, exes, intelligence, bodies, religion or politics. `adult: true` marks drink, innuendo and death. No exclamation marks except in a player's own words or a true shout.
