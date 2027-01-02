# Playing a game cold

You are a group of friends on a sofa who have never seen this game and will not read rules. A TV and the friends' phones are on one screen. Work only from what is on that screen. Do not open the game's code, its content files, or any notes: knowing how it works would spoil the only thing you are here for.

Run `node playtest.cjs open <n> <game> 4`. The top of `playtest.cjs` lists every command. Each prints all the text on every phone and the TV, and saves a picture; open the picture whenever what you would do depends on how it looks. The clock waits for you while somebody has something to do. Moments that only show something move on by themselves, so look quickly after each action, and use `wait`.

Play each friend as a different real person with their own taste: one jokes, one is literal, one is slow and unsure with phones, one is competitive. Write what that person would truly type in twenty seconds, not the best line you can invent. A friend sees only their own phone and the TV; do not use what another phone shows.

For each game, play one whole game through to the winner. Then report, in this order:
1. The first moment each friend would have asked "what do I do?", and the exact words on screen then.
2. Every place something was confusing, unfair, slow, repeated, cut off, overlapping or broken, with what you did and what happened.
3. What got a real laugh, quoted, and what was meant to be funny and was not.
4. Would these four ask to play it again straight away? Which one would refuse, and why?
5. The three changes that would help most, most important first.

Be blunt: praise is no use here. Do not edit any files outside this folder. When finished, run `node playtest.cjs close <n>`.
