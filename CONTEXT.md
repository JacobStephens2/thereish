# Thereish

Shared language for a couch word game for Jacob and his wife — two players by default, more when friends join — with a machine author-scribe. Glossary only; the design itself lives in docs/design-brief.md.

## Language

**Room**:
Where a set of Seats plays Pages together — N seats, two by default — with private phone views and, when there is a screen for it, a public stage view. A Room of four phones and no stage is still a Room. The Room's play (its Game, Pacing, Pages, Occupancy, Voice and Room facts) is decided by one pure module, and the Room's process only performs it.
_Avoid_: game, session, lobby, table

**Code**:
The four-letter word a Room is known by, read aloud so others can join. The Scribe picks it with a nod to the creator's past play when there is any; otherwise it is drawn at random.
_Avoid_: slug, link, room id, PIN, join code

**Stage**:
The Room's public screen — a laptop on the table, holding no Seat — where the reveal is performed to everyone at once while the phones go quiet. Any phone can make its device the Stage; a Room without one is still a Room.
_Avoid_: display, TV, big screen, host screen, dashboard, "the laptop" (in copy)

**Game**:
The rules themselves, as a pure function: what a Room's state is, what each event does to it, and what a given Seat may see. It is not a synonym for Room — a Room is the process and the people; the Game is only the ruling.
_Avoid_: engine, state machine, logic, rules service

**Seat**:
A place in a Room held by a player under a name. It carries a stable id and its own Chronicle history, and may be claimed by an Account later.
_Avoid_: player (the person), user, slot

**Side**:
Retired (ADR-0015). A grouping of Seats that played together as a unit - two couples at a table as two Sides on the same Bookends. Kept so Chronicles that hold side verdicts from earlier nights can still be read.
_Avoid_: team, pair (pair is the Assayer's two Bridges), couple (informal copy only), squad

**Account**:
An identity that has claimed one or more Seats' histories, so a person's play across rooms and evenings can be read together. Never required to join a Room.
_Avoid_: user, login, profile

**Page**:
One self-contained unit of play — ends cleanly in one sitting (about 10–15 minutes) and chains into the next. Every Page played is written into the Chronicle. A Page is played by the Seats that gave for it when the Author was asked; a Seat that joins after that watches the Page and plays from the next one.
_Avoid_: board, round, hand, session, match

**Chapter**:
A themed run of Pages exploring one meaning-space — a place, an era, a season of life, a thinker's vein. A direction, not yet a mechanism: since Pages are written at the table from Gives (ADR-0011) nothing groups them.
_Avoid_: campaign, level, theme pack, world, mode

**Give**:
A theme a player supplies to open a Page — improv's audience suggestion, which may be a place, feeling, idea, or anything else. Each Seat supplies a Give, secret to its giver until the Page's first reveal; player-facing language also says Give / Gives.
_Avoid_: setting, gift, suggestion, request, custom theme, prompt

**Mask**:
The small picture a Seat wears for one Page, drawn by the Limner to make that Seat's Give recognizable in a shared illustration style. Its giver sees it as soon as it is ready, everyone else sees it at the first Attempt's reveal after the Bridges are committed, and it stays with the Page in the Chronicle as the Seat's marker. A Seat whose Mask could not be drawn wears its colour's dot instead; the dot is never stored as a picture.
_Avoid_: avatar, icon (in copy), profile picture, token, sigil, portrait

**Steward**:
The one seam through which the game talks to generative models — language, music, sound, and pictures. The Author, the Assayer, the Scribe, the Foley, and the Limner are its roles; model choice, caching, hedging, A/B assignment, spend, and guardrails live behind it.
_Avoid_: Keeper (the earlier name), AI, "the LLM", model service, brain

**Author**:
The machine role that writes a Page at the table: the Bookends, drawn from the Seats' Gives, in the seconds after the last Give lands — one per Give at a Full table, two from two different Gives otherwise. It wrote Pages ahead of play, with Bait, until ADR-0011.
_Avoid_: generator, constructor, game master, "the LLM"

**Assayer**:
The machine role that measures at the reveal — how close the Bridges landed — and writes its reasoning into the Chronicle rather than saying it aloud. It grades; it never rules. (A nod to my wife's daily lab assays.)
_Avoid_: judge, referee, grader, meter, reader, umpire

**Scribe**:
The machine role that writes the Chronicle after play — records, recaps, callbacks.
_Avoid_: logger, narrator, historian

**Foley**:
The machine role that makes what the Room hears — the stings, the Repertoire, and the Track written for a Page's Gives. (Named for the theatre's sound artist; the stage, the beat and the reveal are already its vocabulary.)
_Avoid_: composer, sound designer, DJ, audio service

**Limner**:
The machine role that draws — a Mask for every Seat at the top of every Page, in one house style so a night's Masks read as a set. (Named for the illustrator of a manuscript's pages.) Lives behind the Steward like the other roles.
_Avoid_: illustrator, image model, artist, "the image AI", painter

**Speaker**:
The one device in a Room that plays what Foley makes — the Stage from the one tap that opens its sound, otherwise the phone that claimed it; claiming it silences whoever had it. A Stage nobody has tapped holds no Speaker: the browser's autoplay rule is met on purpose rather than discovered. Held by a device, not a Seat, so a phone with no Seat can hold it.
_Avoid_: audio device, output, host phone, "the sound", speakerphone

**Voice**:
Foley announcing an Attempt's Bookends, with optional speech of the Assayer's band word and Quip at the reveal. Voice belongs to the device holding the Speaker and stays off until enabled; its remembered choices initially enable Bookends and leave Verdict/Quip speech off.
_Avoid_: narration, TTS, voiceover, announcer, read-aloud

**Track**:
The instrumental Foley writes for one Page from its Gives. It is titled by the Scribe and kept, so the same Gives bring the same Track back — a song the Chronicle can remember. A Track belongs to its Page; it may still be what the Speaker is playing after that Page has closed, until the next Page's Track lands. A Page kept its Track when Foley's Track landed for it; a Track that failed or never finished is recorded with the Page but not kept, so the Repertoire never draws it.
_Avoid_: song (in code), background music, BGM, soundtrack, loop (a Repertoire draw is not this Page's Track)

**Prologue**:
The three sentences that tell a table what Thereish is and what a Meld is, spoken by Foley from the Stage's first tap the first time a Room with no Chronicle opens, and on request after that. A fixed script, kept in several readings so a repeat hearing is not the same take. It stays silent when Voice is off and shows its words on the Stage either way; a phone-only Room shows the words as a card instead. Skipping it is the Room's, remembered.
_Avoid_: tutorial, onboarding, intro (in code), how-to-play, rules screen, narration

**Vamp**:
The short instrumental Foley supplies from a Page's Gives while its Track is still being made — theatre's word for the band playing until the singer is ready. It is kept with the Page for playback in the Chronicle, but is not a Repertoire member.
_Avoid_: intro clip, placeholder track, bed (the listen report's word), stopgap, preview

**Repertoire**:
The instrumentals Foley may play when this night has no Track of its own on the Speaker yet — the five loops shipped with the game, and every Track that has been kept. A Room whose Chronicle already holds a Track is drawn from that Room's Tracks and the five loops; a Room with none is drawn from the whole set. The pick is a shuffle, not a fixed starter. A Room may mark a member Never so it is not drawn there again; the last remaining member cannot be.
_Avoid_: library, catalog, playlist, pool, house book, house loop (the loops are members; the set is the Repertoire)

**Occupancy**:
What the Speaker is playing for a Room right now: this Page's Track, its Vamp, a held-over Track, or a Repertoire draw.
_Avoid_: now playing (that is the Stage's label for it), soundtrack, audio state, music state

**Cue**:
A sound moment a screen plays because the Room's view changed: a Page's music, the Beat, a sting at the reveal, the ending, the Prologue, a stale Voice clip stopped, or the Stage's commit tick. A buzz in a hand is one too — a Cue the phone feels rather than hears, and the only kind a phone without the Speaker takes. Decided by Foley from the Room's view, and only played where the Speaker is, except the Stage's commit tick and the buzz. A Split reading is never one: it is read, not spoken (ADR-0024).
_Avoid_: event, push, sound effect, trigger

**House**:
An Occupancy that plays a shuffle from the Repertoire rather than this Page's Track. Not a verdict on the Track.
_Avoid_: house loop (the loops are Repertoire members), "house loop only" (the earlier switch)

**Never**:
A Room's verdict that one Repertoire member will not be drawn again in that Room. The file remains for every other Room.
_Avoid_: dismiss, hide, ban, skip (that is Next)

**Room fact**:
A setting or state the Room keeps across Pages rather than any one Page keeping it: who holds the Speaker, Quips on or off, Full table, Nudges on or off, the music setting, and whether the Prologue was skipped. Flipped from any device and kept with the Room, so a restart restores it.
_Avoid_: settings, config, preferences, switches

**Bookends**:
The words — or two-word phrases — an Attempt shows, two or more; each player writes the Bridge whose meaning spans all of them. On a Page's first Attempt they are the Author's, each drawn from a different Give and chosen to stand far apart; on every Attempt after a miss they are the Bridges carried forward. How many there are is the Room's rule: two, or at a Full table its Bookends per Give — one per Seat as the floor, so many a Give heads none of them, and a ceiling so a large table is not drowned (ADR-0022). Which Bridges a miss carries forward, and whose each one is, is one rule, read the same at the table and in the Chronicle.
_Avoid_: anchors (the earlier name), clues, prompt (collides with the model-prompt sense), pair, cue

**Full table**:
The Room's rule, on by default, that the Author draws from every Give and a miss carries every Seat's Bridge forward. The opening count is the number of Seats times Bookends per Give, capped for large tables and then raised to at least one Bookend per Seat (ADR-0022). At the shipped settings, two Seats open on four words. With Full table off, the Page opens on two Bookends and a miss carries the two Bridges that landed furthest apart. Any device can flip this Room fact, even while the Author is writing. Each Page keeps the value in force for the ask whose Bookends it plays. Try again makes a fresh ask under the current Room fact.
_Avoid_: settings page, difficulty, mode, N-bookend rule, "all bridges"

**Bridge**:
A player's answer — the word or phrase whose meaning spans the Bookends. Anything goes except a Bookend, a Nudge, or a Bridge this Page has already seen, root and all.
_Avoid_: answer, guess, submission

**Nudge**:
One public word a Seat may spend on a Page to point at a meaning nobody may write, barred for the rest of the Page like any Bookend or earlier Bridge. Nudges are a Room fact, on by default; turning them off takes effect from the next Page, leaving the current Page's allowance intact (ADR-0020).
_Avoid_: clue, hint, tell, bid, whisper

**Attempt**:
One try at a Page: a set of Bookends, a Bridge from every Seat, and one Verdict on all of them. A Page gets a fixed number of them, and a miss carries Bridges forward as the next Attempt's Bookends — every Seat's at a Full table, otherwise the two that landed furthest apart — so the Attempts of one Page are a converging arc rather than repeated guesses.
_Avoid_: try, turn, round, guess, retry

**Meld**:
A converged Bridge — the players' Bridges assayed close enough to count as one mind.
_Avoid_: match, hit, win

**Verdict**:
What the Assayer says about one Attempt's Bridges, read together. It gives a Closeness, the reasoning behind it, and the two Bridges that landed furthest apart. On a Page played with Full table off, a miss carries that pair forward. An Attempt the Assayer could not grade has no Verdict, which is a thing the game says out loud rather than a zero it invents.
_Avoid_: result, judgement, ruling (the players rule; the Assayer only grades)

**Split reading**:
When the Assayer's two orderings of the same Bridges differ by enough to show both. The Verdict's Closeness is their mean. The Split readings Room fact governs whether the two readings are shown, and they appear only in writing. “Believe the generous reading” proposes an Overrule for the reveal the Seat saw (ADR-0024).
_Avoid_: second opinion, disagreement, error, tie-break

**Quip**:
The Assayer's one line of comedy at the reveal, written about the Bridges the players actually wrote. It rides on the Verdict beside the reasoning and is not the grade's justification — it is what makes the graded number a punchline rather than a ruling. Also the Scribe's one line about the Room's Code, shown beneath the Code on the Code card, in the Stage's header beside the join line, and under each rejoin link on the front page.
_Avoid_: joke (on its own), flavour text, band script (the Author's prewritten fallback), roast

**Reaction**:
One of four words a Seat may send at a reveal — ooh, how, no way, yes — shown on the Stage and felt on the phones. The noise around a reveal, kept and never counted (ADR-0023).
_Avoid_: vote, rating, emoji, like, upvote

**Phase**:
Where a Page has got to — waiting for the Room to fill, bridging, assaying, revealed. It is derived from the state rather than stored in it, so nothing has to remember to advance it.
_Avoid_: status, step, stage (the laptop is the stage), state

**Closeness**:
How far an Attempt's Bridges are from being one mind, on the Ladder's scale — one reading for the whole set, which at two Seats is how near two words landed to each other. Three tight words and one stray read as close, not as a miss.
_Avoid_: score, similarity, distance, rating

**Call**:
The band a Seat names before the number arrives — from its own commit, while the others write, until the Beat ends. A Call stays its caller's own until every Bridge is in, then it is public. It settles nothing and counts for nothing: a Seat that does not call simply has no pin on the Rail (ADR-0023).
_Avoid_: bet, wager, prediction, score, guess

**Ladder**:
The scale a Closeness is read on and the bands it is read into — miss, adjacent, close, almost, meld, deep meld. A Meld starts at the floor of the meld band; deep meld is the top rung, the same word written twice. Boundaries are configuration, because every one of them is a calibration question the couch answers; the wording that dresses a band is the Assayer's.
_Avoid_: scale (on its own), rubric, tiers, grade bands

**Rail**:
How the Ladder is drawn: one scale with its bands in order, a line where a Meld starts, the Attempt's Closeness as a marker on it, and each Seat's Call as a pin. The bands are the Ladder's, read from the same configuration the grade is read against (ADR-0021).
_Avoid_: meter, gauge, scoreboard, progress bar

**Beat**:
The fixed pause between the last Bridge committed and the reveal. It is theatre, not a wait: the Assayer grades during it, the table makes its Calls in it, and a verdict that lands early is held until it is over.
_Avoid_: delay, loading, spinner, timeout

**Pacing**:
The Room's rules about time: the Beat before a reveal, the hold after it, how long the Author and the Assayer are waited on, and when each part of a Page happened. The Game keeps no clock; Pacing is where the Room's clock is read.
_Avoid_: clock, timer, scheduler, timing (that is the Chronicle's readout)

**Bait**:
Retired (ADR-0011). The obvious Bridge the Author used to plant, converging on which was a Meld on the lowest rung; kept here so the `bait_against_plain` lines in early Chronicles can be read.
_Avoid_: decoy, trap, red herring

**Band**:
One rung of the ladder the Assayer grades onto, named in words the players hear rather than by its number.
_Avoid_: tier, bucket, rank, grade (that's the number itself)

**Precedent**:
The cached verdict that future identical inputs inherit — the grade the players saw. Only a joint overrule rewrites it.
_Avoid_: cache entry, ruling, second opinion

**Overrule**:
A table's joint ruling that replaces one Attempt's grade. One Seat proposes a Closeness, every Seat playing the Page agrees, and any one of them declining withdraws it. Once agreed, it is the Verdict the table sees, it rewrites the Precedent (ADR-0006), and the Chronicle keeps it beside what the Assayer said. An Opinion never does any of this.
_Avoid_: correction (retired, ADR-0019), appeal, veto, override

**Recap**:
The Scribe's paragraph about one closed Page, written after play in the players' own words back to them. It carries no number because the grade is the Verdict's, and a Page the Scribe could not write about simply has none.
_Avoid_: summary, narration, AI summary, blurb

**Callback**:
The line in a Recap that reaches back to an earlier Page — the sentence next month that remembers tonight's candy cane. It touches the Chronicle and nothing else: a callback never becomes the Author's next Bookends. A Room with nothing behind it has no callback rather than an invented one.
_Avoid_: reference, easter egg, throwback, memory

**Chronicle**:
The persistent, player-visible record of one Room's play history — its Pages, Verdicts, overrules, retained media, and Opinions. Opinions evaluate the Assayer without rewriting recorded play; earlier corrections remain part of the record.
_Avoid_: save file, memory file, history, CONTEXT.md (that's this glossary)

**Digest**:
The Chronicle as a Steward role reads it before writing: every earlier Page in words, cut to what that role may know. The Scribe's never carries a grade. The Assayer's is only the last few Quips, so its comedy does not repeat itself.
_Avoid_: summary, history, context, memory

**Spend**:
What the Steward's calls cost, read from the Chronicle's rows by role and model, and never stored as a total.
_Avoid_: cost report, billing, ledger (the Spend page's subtitle aside)

**Opinion**:
A Seat's or the admin's Too harsh / Fair / Too kind reading of one Attempt's grade, as the Assayer gave it before any overrule. Given during play at the reveal or afterwards in the Chronicle. A reviewer's latest Opinion of an Attempt replaces their earlier ones; an Opinion never changes the Verdict or the Precedent (ADR-0019).
_Avoid_: fairness tap (the table's old name), rating, review, correction, feedback (on its own)

**Document**:
The Page as it was written at the table: its opening Bookends and where each came from, the Gives, the Author's meta, and the Full table rule it was written under. Built by the Game when the Author's Bookends land, kept with the Page in the Chronicle, and read back the same way however old the Page is.
_Avoid_: page map, payload, JSON, page data

**Entry**:
One closed Page as the Room hands it to the Chronicle: its Gives, Attempts, Bridges and Verdicts, the times Pacing recorded, the music Foley played and the Page's Assignment. Built when the Page closes; the Chronicle writes its play, Experiment outcomes and eligible Assignment links together, once (ADR-0003).
_Avoid_: record, row, payload, closed-page map

**Experiment**:
A declared A/B comparison with a fixed sample, whose Arms stay blinded until it is deliberately unblinded.
_Avoid_: test, trial, variant

**Arm**:
The side of an Experiment a Page is played under, given to the Page as its **Assignment** when the Author is asked for the Page.
_Avoid_: variant, bucket, group

**Assignment**:
The Arm an Experiment gives one Page, recorded blind when the Author is asked for it, and carried with the Page until its outcome is recorded. A Page whose Assignment could not be recorded plays under the default Arm and links no row.
_Avoid_: allocation, bucket, variant

**Pack**:
The party pack, sold as Biscuits and Accusations: a shelf of short games for a TV and a phone each, separate from Thereish and played at a Table. Its games may keep points, which Thereish does not (ADR-0027).
_Avoid_: Jackbox mode, minigames, bundle

**Table**:
A TV and the phones playing the Pack with it, known by a Code while it lasts. Unlike a Room it keeps nothing: the game is on the TV, and the server only passes messages.
_Avoid_: Room (which has a Chronicle), lobby, session, server
