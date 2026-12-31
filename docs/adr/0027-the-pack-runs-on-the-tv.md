---
status: accepted
---

# The pack runs on the TV, and the server only passes messages

The party pack is a shelf of short games for three to eight people around one TV, with a phone each. Thereish proper runs its Game on the server, in the Room's process, and keeps every Page in the Chronicle. The pack does not. Decision (2026-12-31): **a pack game runs in the page on the TV**, and the server is a relay (`Thereish.Party`) that carries a phone's messages to its TV and the TV's messages to one phone. It knows no rules, reads no message and stores nothing.

The reason is that the pack is meant to be sold in places that are not this server: the web, Steam and television sets. The TV page is plain files, so the same files are the product in all three, and a phone is always a browser. If the games lived on the server, each of those would be a thin screen onto a machine we have to keep running and scale.

It also makes a night cost nearly nothing. The pack makes no model calls at the table; its cards are written ahead. What is left for the server is passing small messages, and one small machine passes them for hundreds of Tables at once.

The couch game is untouched. The pack has its own socket, its own processes and its own words, and shares with Thereish only the list that Codes are drawn from.

**Points are allowed in the pack.** ADR-0023 rejects them for Thereish because one leaderboard turns a co-op meaning game into a quiz. The pack's games are contests from the start and end with a winner. ADR-0023 still holds everywhere else.

## How the relay behaves

- A **Table** is one process under a drawn Code. It lives while its TV is there and two hours after, because a TV is refreshed, loses the wifi or is switched off at the wall. Then its Code is free again.
- The TV gets a key with its Code. Code and key together give the same Table back, and the newest TV wins. A wrong key opens a new Table and says nothing about the other one.
- The key is signed for its Code. After a deploy the server has forgotten every Table, but it can still tell that a TV was given that Code, so it opens the Table again under the same one. The game was on the TV all along, and the phones find it by themselves.
- A phone picks its own secret id, which is how it gets its seat back. Two phones never hear each other: there is no way in the module to send to everyone.
- Size, rate, Tables per address and Tables in all are limited in `config/config.exs` under `:party`.

## Considered options

- **The games in Elixir, one process per game, like a Room.** Rejected: it is what Thereish does and does well, but the pack would then need the server for its rules, its clock and its pictures, and the Steam and TV versions would be a second client to write.
- **Phones talking to the TV directly over WebRTC.** Rejected: it still needs a server to introduce them, fails on some home and guest wifi, and the failure is one nobody at a party can diagnose. The relay adds a trip to the server and always works the same way.
- **Phoenix PubSub or Presence, with a topic per Table.** Rejected: a topic reaches everyone on it, so one phone's secret card would be one mistake away from all of them. Presence would also put phones' ids, which are secrets, in front of every phone.
- **Tables in Postgres, so that a deploy loses nothing.** Rejected: the signed key gives the same result with nothing stored, and there is then nothing about the pack's players to keep or delete.

## Consequences

- The TV is trusted. Whoever holds the TV page can read every answer and change any score. Among friends in one room that is the same trust as holding the cards.
- A deploy interrupts a night for a few seconds and does not end it. This stops being true if `SECRET_KEY_BASE` changes, or if someone else has drawn the Code in between; then the TV gets a new one.
- There is no Chronicle of the pack: nothing to look back on, and no numbers on which games are played.
- Pack files are served with `no-cache`, so a browser asks about each one on every visit. The modules import each other by plain name, and a browser that kept some of them would run half of one version and half of the next.
- The socket accepts any origin, because a Steam or TV app does not come from ours. It reads no cookie, so there is nothing for another site to borrow.
