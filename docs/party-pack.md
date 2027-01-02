# The party pack

It is sold as **Biscuits and Accusations**. In the code and the docs it is the party pack, and its address stays `/party`.

Short games for three to eight people (Knock Once needs four), one TV and a phone each. Why it is built this way is in [ADR-0027](adr/0027-the-pack-runs-on-the-tv.md).

## Where things are

| Path | What it is |
| --- | --- |
| `priv/static/party/` | the pack: the TV, the phones and the games, as plain files with no build step |
| `priv/static/party/games/README.md` | how to write a game |
| `lib/thereish/party.ex` | the relay between a TV and its phones |
| `desktop/` | the Steam program, in Electron |
| `tv/` | the Samsung, LG and Fire TV apps |
| `test/party/` | the games' tests |
| `tools/party/` | bots that photograph a game, checks on phones and the TV, and the cold-play kit |

## The games

Five are in the box: Half Octopus, We Regret to Announce, Yours, Allegedly, Knock Once and Put a Pin in It. Two are spares: I Smell a Plant and Hold the Ladder. `games/index.js` decides which is which, and `/party#look` offers the spares too.

Two ids in the code do not give the name away: `forgery` is Yours, Allegedly and `oath` is I Smell a Plant.

## Trying it

`/party` on a running server is the real thing: open it on a big screen, scan the code with three phones. Two other ways need only one device:

- `/party#pass` passes one phone round.
- `/party#look` shows the TV and four phones on one screen, with bots that can play for them.

## Testing it

```sh
for t in test/party/*.test.js; do node --test $t; done
mix test test/thereish/party_test.exs test/thereish_web/channels
```

The tests play hundreds of whole games with bots that lie, leave and send nonsense. They cannot say whether a game is fun.

## Building it

```sh
cd desktop && npm ci && npm run pack:win   # dist/win-unpacked
cd tv && npm ci && npm run build           # out/samsung and an .ipk for LG
cd tv && npm run firetv                    # the same, and an .apk for Fire TV; needs an Android SDK
```

All of them talk to `https://thereish.app`; set `PARTY_SERVER` for another server. The Steam upload, the Samsung signature and the store pages need the owner's accounts.

Televisions need Chromium 105 or newer: Samsung sets from 2024, LG sets with webOS 24, and Fire TV with Fire OS 7.
