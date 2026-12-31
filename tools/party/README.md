# Tools for the party pack

They drive real browser windows with Playwright, which has to be installed (`npm i -g playwright`). Start the server first: `mix phx.server`. `PARTY` names another address, such as `PARTY=http://localhost:4010/party/index.html`. Pictures land in `out/`.

| Command | What it does |
| --- | --- |
| `node snap.cjs <game> <players> out/<name> [how many]` | bots play a game; a picture of every new moment |
| `python3 sheet.py out/<sheet>.jpg tv 4 out/<name>-*.png` | puts those pictures on one sheet (needs Pillow) |
| `node phones.cjs` | is the button on the screen on short phones, when drawing and pinning? |
| `node tv.cjs` | the store rules a browser can show: focus, a lost line, a hidden app |
| `node relay.cjs` | a TV and phones through the real server |
| `node room.cjs` | the same through an imitation of the try-out page's shared room, losing one message in twelve |
| `node playtest.cjs` | plays a game by command, one phone at a time |
| `try/build.sh` | builds the page where the pack can be tried without a server |

`playtest.md` is the briefing for a cold play: somebody who has never seen the game plays all four friends and says where they were lost. Give it to a fresh agent, never to one that has read the code.
