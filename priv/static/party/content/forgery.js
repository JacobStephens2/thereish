// Moments for the forgers: [what happened and how {name} answers, then two
// forgeries by the game]. One sentence makes both versions, so the writer and the
// forger always answer the same thing: "@" is You or {name}, "@'s" is Your or
// {name}'s, "say~s" is say or says, "<is>" is are or is, and [a|b] is anything else.
// Each ends where somebody starts to speak or write, so only their very words fit.
// The game's lines are what a funny friend would write. They never claim a pet, a
// partner or a job, which the room could check, and the two pull different ways.
const GROWN_UP = true

const PROMPTS = [
  // Messages
  ["@ <is> an hour late. @ text~s:", "Nearly there, just putting my shoes on", "Start without me and hide me some food"],
  ["@ <is> waiting outside. @ text~s:", "I can see you. You're not even dressed", "Here. No rush. It's only raining"],
  ["A text says \"We need to talk\". @ answer~s:", "Wrong number", "Is this about the chair?"],
  ["The party starts in an hour and @ want~s to stay home. @ text~s:", "I have a headache booked for eight", "Something has come up. It's my sofa"],
  ["A friend sends a photo of a new baby. @ answer~s:", "Congratulations! Who is it meant to look like?", "Lovely. Does it do anything yet?"],
  ["Nobody has answered @ for two days. @ text~s:", "Blink if you can read this", "Fine, I'm choosing the restaurant"],
  ["A friend asks for help moving house. @ answer~s:", "Which day? I'm busy that day", "I can carry the cushions"],
  ["@ <has> sent a rude text to the wrong person. Next, @ text~s:", "Ha, someone must have stolen my phone", "So now you know how I feel"],
  ["It is an old friend's birthday. @ write~s in the card:", "You don't look a day over tired", "I was going to get you something"],
  ["The group chat asks who is free on Friday. @ answer~s:", "Depends who's asking", "Free, yes. Willing, no"],
  ["@ get~s a voice message that lasts six minutes. @ answer~s:", "Is there a book of this?", "Great, yes, agreed"],
  ["At midnight a text says \"Are you awake?\" @ answer~s:", "No", "Why, are you outside?"],
  ["@ text~s from the supermarket:", "I've lost the list and bought nine lemons", "They've moved the eggs. I may never come home"],
  ["A text says \"Guess who I just saw\". @ answer~s:", "If it's my boss, I'm not here", "I hate this game. Who?"],
  ["@ <is> losing an argument by text. @ send~s one last message:", "Fine. You're right. Happy?", "My battery is dying, so I win"],
  ["A friend sends a long, loving message. @ answer~s:", "What do you want?", "Thanks, you too, bye"],
  ["The plane lands. @ text~s:", "Alive", "Down safely. I clapped"],
  ["A friend texts \"Home safe?\" @ answer~s:", "Home. Shoes off. Eating cheese", "Nearly. I got talking to a fox"],
  ["An old schoolfriend writes \"We must catch up\". @ answer~s:", "We must! Who is this?", "Are you selling candles?"],
  ["@ need~s a very big favour. @ text~s:", "You know how I never ask for anything", "Do you still have that van?"],
  ["A friend texts \"I'm outside\". @ <is> in the shower. @ answer~s:", "So am I. Which door?", "Just locking up now"],
  ["A nice stranger texts @ by mistake. @ answer~s:", "Not me, but I hope Linda is all right", "I'm free on Tuesday, whoever you are"],
  ["@ <has> broken a friend's favourite mug. @ text~s:", "Your mug has had a small accident. So has the floor", "How attached are you to blue?"],
  ["@ cook~s dinner and post~s a photo. @ write~s under it:", "Tastes better than it looks. It has to", "The black bits are herbs"],
  ["A friend still owes @ money. @ text~s:", "I like your new shoes. Did I pay for the left one?", "My wallet still talks about it"],
  ["@'s phone is at one percent. @ text~s:", "Tell everyone I was brave", "If I go quiet, enjoy it"],
  ["@ <has> big good news. @ text~s everyone:", "Sit down. No, properly", "It finally happened and I cried on a bus"],
  ["\"What do you want for dinner?\" @ answer~s:", "Anything you like, but not that", "Toast, and to be left alone with it"],
  ["\"Be honest, do you like my haircut?\" @ answer~s:", "It will grow", "Did you pay for that?"],
  ["A friend texts \"I'm bored\". @ answer~s:", "Come and clean my oven", "Have you tried sleeping?"],
  ["A friend texts \"Can I call you?\" @ answer~s:", "Who's in trouble?", "Can't you just type it?"],
  ["After three weeks a friend writes \"Sorry, only just seen this\". @ answer~s:", "No worries, the fire is out now", "Too late, I've moved"],
  ["Everyone laughs at a joke in the chat. @ do~es not get it. @ write~s:", "Ha ha! Which bit?", "I'm laughing, but please explain"],
  ["@ <has> lost everyone in a crowd. @ text~s:", "I'm next to the tall man", "I live here now. Send my post"],
  ["\"Did you remember?\" @ answer~s:", "Yes. What?", "I remembered that I forgot"],
  ["@ <has> been in a waiting room for two hours. @ text~s:", "I've read all the leaflets. I have everything", "The man beside me is eating an egg"],
  ["\"Are you nearly ready?\" @ answer~s:", "Yes, just getting out of bed", "Define ready"],
  ["The family chat has ninety new messages. @ write~s:", "Can someone give me the short version?", "I agree with whoever is winning"],
  ["@ <is> stuck on a broken train. @ text~s:", "A stranger is sharing out nuts. We're a family now", "If I start walking I'll be home by March"],

  // Work
  ["@ <is> annoyed and start~s an email. The first line:", "I'll try to keep this polite", "As I have now said four times"],
  ["@ finish~es an email to the boss. The last line:", "Yours until five o'clock", "Sent from under my desk"],
  ["Someone finished the office milk. @ email~s everybody:", "I know who you are and I know you like cereal", "I hope it was off"],
  ["@ <is> away. @'s automatic reply says:", "I'm on a beach. You're not", "If it's urgent, no it isn't"],
  ["@ sign~s a goodbye card for a colleague nobody knows. @ write~s:", "Good luck! We should have talked", "I'll miss your lunches"],
  ["The boss asks \"Any questions?\" @ say~s:", "Is this going to be every week?", "Could you repeat the bit after hello?"],
  ["@ join~s a video call. @ say~s:", "Can you hear me? I can see up your nose", "I'm wearing a shirt and that's all I promise"],
  ["Job interview: \"What is your greatest weakness?\" @ answer~s:", "Interviews", "Biscuits, then mornings"],
  ["@ call~s in sick. @ say~s:", "You don't want what I've got. It's mostly tiredness", "I've been ill since about nine on Sunday night"],
  ["Somebody heats up fish at work. @ say~s:", "What died in there?", "I'm moving my desk outside"],
  ["A meeting will not end. @ say~s:", "I have to go, my house is ringing", "Has anyone got a pillow?"],
  ["A room of strangers wants to hear about @. @ say~s:", "I was told there would be sandwiches", "I'm {name} and I'd like to sit down now"],
  ["@ arrive~s at work an hour late. @ say~s:", "Good afternoon. Carry on", "My bed wouldn't let go"],
  ["The boss is standing behind @. @ say~s loudly:", "Anyway, back to all this work", "What a lovely boss we have"],
  ["The printer is broken again. @ say~s to it:", "You had one job", "Just tell me what you want"],

  // Notes and signs
  ["A car is parked badly. @ leave~s a note on it:", "Did you park this or drop it?", "My gran says she could do better, and she's in Spain"],
  ["Somebody ate @'s lunch. @ stick~s a note on the fridge:", "I sneezed on that", "I hope it was worth it"],
  ["The neighbour has bought a drum kit. @ write~s a note:", "I've bought a trumpet", "Do you take requests? Mine is silence"],
  ["A friend is minding @'s home. @ leave~s one note:", "Talk to the plants. Not about me", "Don't open the cupboard in the hall"],
  ["@ put~s a sign on the front door:", "Nobody is in. I'm hiding", "If you're selling something, so am I"],
  ["It has rained all week. @ write~s a postcard:", "Wish you were here instead of me", "We've seen the museum. Four times"],
  ["An awful present comes in the post. @ write~s back:", "It's exactly what I deserve", "I've never had one of these before, or wanted to"],
  ["@ <is> stuck on a desert island. The message in @'s bottle:", "Bring sun cream and a different book", "I'm fine. Don't tell my family"],
  ["@ write~s in the guest book of a creaky old cottage:", "Lovely stay. Who was the old lady?", "We found four spiders and named them all"],
  ["@ pack~s lunch for a loved one and slip~s in a note:", "I ate the biscuit. Love you", "Swap nothing. I know about Tuesday"],
  ["Someone opens @'s secret diary. The first line:", "If you're reading this, it's about you", "Today I had two lunches"],
  ["The cement is wet and nobody is looking. @ write~s in it:", "Sorry about your path", "I was told not to do this"],
  ["@ move~s out and leave~s a note for the next person:", "The noise is normal", "Don't make friends with number nine"],
  ["@ <is> moving house. The label on @'s last box:", "Things I own for no reason", "Cables. Don't ask"],
  ["@ leave~s a note for the delivery driver:", "I'm in. I'm just in my pyjamas", "Hide it from everyone, including me"],
  ["@ wrap~s a present very badly. The tag says:", "It's mostly tape", "I was in a hurry and it shows"],
  ["@ put~s a note in the office suggestion box:", "A nap room, or at least a nap chair", "Fewer suggestions"],
  ["@ <has> just broken the coffee machine. @'s note on it:", "It was like this when I kicked it", "Try tea. Try being happy"],
  ["@ go~es out early and leave~s a note on the table:", "Back by six. I've counted the biscuits", "If I'm late for dinner, have mine"],
  ["There is one slice of cake left. @ leave~s a note on it:", "I've licked this", "Nobody would know but you"],
  ["@ lose~s a glove. @'s poster says:", "One glove missing. The other one is very upset", "Small reward. Very small"],

  // Out loud, without thinking
  ["@ unwrap~s a truly awful present. @ say~s:", "Oh! It's a thing", "You really didn't have to. At all"],
  ["@ wake~s up on a normal morning. @ say~s:", "Not this again", "Who invented mornings?"],
  ["@ stub~s a toe in front of small children. @ say~s:", "Fiddlesticks and jam", "Everyone leave the room, please"],
  ["@ shout~s at the television:", "He's right behind you!", "I could do that, and I've got a bad knee"],
  ["@ walk~s into a friend's beautiful new home. @ say~s:", "So this is where all the money went", "Which room is mine?"],
  ["@'s food is cold. @ tell~s the waiter:", "It's lovely. Could it also be hot?", "Nothing's wrong, I always cry a bit"],
  ["The bill arrives. @ say~s:", "I only had the soup", "Nobody make eye contact"],
  ["@ <has> forgotten a friend's name. @ say~s:", "There you are, you!", "Remind me how you spell it"],
  ["@ <is> losing a board game. @ say~s:", "I'm letting everyone feel good", "Who made these rules?"],
  ["@ win~s a board game. @ say~s:", "I'd like to thank nobody", "Shall we take a photo of the board?"],
  ["Someone takes the last slice of pizza. @ say~s:", "I hope it's cold", "No, you have it. I'll remember this"],
  ["Someone pushes in front of @ in a line. @ say~s:", "Sorry, was I standing in your way?", "The back is over there. It's lovely"],
  ["@ meet~s a dog in the street. @ say~s to it:", "Finally, someone worth talking to", "Hello, sir. How's business?"],
  ["A cat ignores @. @ say~s to it:", "I didn't want to stroke you anyway", "My lap is warm and I've got ham"],
  ["A wasp lands by @'s plate. @ say~s to it:", "Take the jam. Just go", "We both know how this ends"],
  ["@'s computer freezes. @ say~s to it:", "I've only ever been nice to you", "Think about what you've done"],
  ["The voice in the car says to turn around. @ say~s:", "You turn around", "We're not speaking any more"],
  ["@ drive~s past a field of cows. @ say~s:", "Cows!", "Look at them, not a single bill to pay"],
  ["Someone finds an old photo of @. @ say~s:", "I paid money for that haircut", "Burn it, please"],
  ["@ give~s the mirror a pep talk:", "You've got this. You haven't got much else", "Nobody will notice the shirt"],
  ["A very long film ends. @ say~s:", "Who was the man with the hat?", "I feel older"],
  ["@ get~s into freezing water. @ say~s:", "It's lovely once your legs go", "Tell my boss I tried"],
  ["@ sit~s down after a very long day. @ say~s:", "If anyone needs me, they don't", "This chair and I are getting married"],
  ["@ want~s to go home from a party. @ say~s:", "I'll just say goodbye to the cheese", "Right. I said right an hour ago"],
  ["A stranger tells @ to cheer up. @ say~s:", "This is me cheered up", "You first"],
  ["Someone pays @ a compliment. @ say~s:", "Say it again, slower", "It was in the sale"],
  ["Someone sneezes for the fifth time. @ say~s:", "Bless you. That's the last one you get", "Are you trying to take off?"],
  ["@ sit~s next to a film star on a train. @ say~s:", "Did you want the window?", "You look like someone, but taller"],
  ["@ drop~s a plate in a restaurant. @ say~s:", "Thank you, I'm here all week", "That one was ugly anyway"],
  ["The hairdresser holds up the mirror. @ say~s:", "Lovely. Can you put it back?", "So that's what people see when I leave"],
  ["A tourist asks @ the way. @ <has> no idea. @ say~s:", "Left, then ask someone better", "Follow that man. He looks sure"],
  ["@ <is> caught eating at midnight. @ say~s:", "The fridge called me", "This is breakfast. I'm early"],
  ["\"What are you thinking about?\" @ answer~s:", "Sausages", "Something I said in 2009"],
  ["Someone drags @ onto the dance floor. @ say~s:", "I only know the one move", "Stand back. I've got elbows"],
  ["The doctor asks \"What seems to be the problem?\" @ say~s:", "The internet says I've got a week", "Where would you like me to start?"],
  ["The alarm goes off. @ say~s:", "That can't be right", "Five more hours"],
  ["The lights go out. @ say~s:", "Nobody steal my chair", "Did we pay for that?"],
  ["Someone starts a story @ <has> heard before. @ say~s:", "Is this the one where you're the hero?", "Ooh, this is good. He falls in"],
  ["@ see~s the price of a coffee. @ say~s:", "Does that include the chair?", "I only wanted one"],
  ["The phone rings during dinner. @ say~s:", "If it's for me, I've moved", "Nobody breathe"],
  ["The doorbell rings. Nobody is expected. @ say~s:", "Get down!", "Quick, somebody put trousers on"],
  ["\"Can I try some of yours?\" @ say~s:", "You may look at it", "One chip. I'm counting"],
  ["It rains on the picnic. @ say~s:", "The sandwiches needed it", "We're staying. I paid for parking"],
  ["There is a spider in the bath. @ say~s to it:", "You can have it until nine", "Do you pay rent?"],
  ["@ cannot find the keys. @ say~s:", "They were in my hand. This hand", "Who has been tidying?"],
  ["Everyone has read the famous book except @. @ say~s:", "The ending really surprised me", "I preferred the cover"],
  ["@'s plant is dying. @ say~s to it:", "I gave you water in May", "The last one tried harder"],
  ["@ find~s a parking space right outside. @ say~s:", "Now we can never leave", "This is the best day of my life"],
  ["A baby cries as soon as @ hold~s it. @ say~s:", "I know. I feel the same", "Take it back, I think it's full"],
  ["Someone gives @ advice nobody asked for. @ say~s:", "Let me write that down nowhere", "And how's your life going?"],
  ["Everyone has just sung \"Happy Birthday\" to @. @ say~s:", "Some of you were very flat", "I never know where to look"],
  ["@ wake~s up in front of the television. @ say~s:", "I was listening with my eyes shut", "Why is everyone older?"],
  ["A friend is driving too fast. @ say~s:", "I'm not saying anything. Red light", "Do you need both hands for that?"],
  ["@ reach~es the top of a very big hill. @ say~s:", "There had better be a cafe", "Who took all the air?"],
  ["Someone turns the heating up. @ say~s:", "Put a coat on! Put two on", "Oh, so we're rich now"],
  ["@ hang~s up after a very annoying call. @ say~s:", "Did I definitely hang up?", "Lovely woman. I hope she steps on a plug"],
  ["The plane starts to shake. @ say~s:", "I'd like to get off here, please", "Is the pilot doing that on purpose?"],
  ["A magician picks @ from the crowd. @ say~s:", "I want my watch back", "If I vanish, feed my plants"],
  ["\"Can I help you?\" asks the shop assistant. @ say~s:", "I came in because it was warm", "Just touching everything, thanks"],
  ["A child beats @ at a game. @ say~s:", "Well done. Bed", "I was playing by the grown-up rules"],
  ["The self-checkout will not work. @ say~s to it:", "There is nothing unexpected in my bag", "I'd like to speak to your mother"],
  ["@'s phone rings in the cinema. @ whisper~s:", "It's nobody. It's my mother", "Everyone stay calm"],
  ["@ walk~s into a room and forget~s why. @ say~s:", "And here we are", "Whatever it was, it can wait"],
  ["Someone spills a drink on @. @ say~s:", "I was too dry anyway", "At least it was yours"],
  ["A friend is on holiday photo number ninety. @ say~s:", "Is there one without you in it?", "And then you flew home?"],
  ["A child draws a very unkind picture of @. @ say~s:", "You've got my ears exactly", "Is that me or a potato?"],
  ["@ trip~s over in a busy street. @ say~s:", "I meant to lie down", "Who put the ground there?"],
  ["The waiter says \"Enjoy your meal\". @ say~s:", "You too. Oh no", "I'll let you know"],
  ["A stranger on the train wants to chat. @ say~s:", "This is my stop. They all are", "Careful, I've got a long story too"],
  ["@'s team loses again. @ say~s:", "I only like the scarf", "We were good until it started"],
  ["\"Guess how much this cost.\" @ say~s:", "Too much, by your face", "Nothing. You stole it"],
  ["A friend is reversing into a tiny space. @ shout~s:", "Plenty of room! Not any more", "Back, back, back, that was a wall"],
  ["A child asks \"Why?\" for the tenth time. @ say~s:", "Ask your teacher, she gets paid", "Because the moon says so"],
  ["A friend tells @ a huge secret. @ say~s:", "I've already told three people", "When you say nobody, do you mean nobody?"],
  ["The suitcase will not close. @ say~s:", "I need all six hats", "Get on top and bounce"],
  ["@ open~s the curtains and see~s snow. @ say~s:", "Well, that's work cancelled", "Quick, before somebody walks on it"],
  ["A bird gets into the house. @ say~s:", "It lives here now. We can move", "Nobody panic! I'm panicking"],
  ["Someone begins \"No offence, but\". @ say~s:", "Let me sit down for this", "Go on then, ruin my day"],
  ["@ <is> building a wardrobe from a box. @ say~s:", "It's meant to lean", "Nine screws left over. Bonus"],
  ["@ <has> been in a museum for twenty minutes. @ say~s:", "I've seen enough pots", "Is the gift shop part of it?"],
  ["Everyone has ordered except @. @ say~s:", "Come back to me. Go round again", "What's the biggest thing you have?"],
  ["@ get~s off a roller coaster. @ say~s:", "I left my lunch up there", "Again! No. Wait. No"],
  ["The elevator stops between two floors. @ say~s:", "Who has snacks? I'm making a list", "I didn't even want to go up"],
  ["It turns out @ [were|was] right all along. @ say~s:", "I won't say it. I might sing it", "Could I have that in writing?"],
  ["Someone hands @ the karaoke microphone. @ say~s:", "This one is for my enemies", "Does it have an off button?"],
  ["A quiz is about to begin. @ tell~s the team:", "I only know about ducks", "If it's sport, I'll be in the toilet"],
  ["The lights go on and everyone shouts \"Surprise!\" @ say~s:", "I nearly hit someone", "Am I in the wrong house?"],
  ["@ taste~s a friend's terrible soup. @ say~s:", "Mm! What was it?", "You can really taste the water"],
  ["Someone asks @ to hold a snake. @ say~s:", "It can hold itself", "Which end is the kind one?"],
  ["Someone wants a photo of @. @ say~s:", "Get my good side. You may have to look for it", "Hurry up, I can only smile once"],

  // Excuses
  ["@ give~s up a new hobby after a week. @ say~s:", "I finished it", "I only wanted the shoes"],
  ["@ want~s to leave early. @ say~s:", "I've run out of talking", "I left a potato in the oven"],
  ["A police officer stops @'s car. @ say~s:", "Is this about the singing?", "I was hurrying home so I could slow down"],
  ["\"Why did you not pick up the phone?\" @ say~s:", "I was watching it until it stopped", "I thought it was you"],
  ["@ forgot a friend's birthday. @ say~s:", "I was waiting for the fuss to die down", "I didn't want to remind you how old you are"],
  ["The dentist asks about flossing. @ say~s:", "I think about it every day", "What have my teeth told you?"],
  ["@ return~s a library book nine years late. @ say~s:", "I had to look up some of the words", "Is there a second one?"],
  ["@ <is> ten, with no homework. @ tell~s the teacher:", "I did it in my head", "I left it at home to keep it safe"],
  ["Friends invite @ to go camping. @ say~s:", "I have a house. It was expensive", "Will it be outside?"],
  ["\"Have you watched that show yet?\" @ say~s:", "No, but I've nodded about it a lot", "I'm saving it for when I'm ill"],
  ["@ serve~s a burnt dinner. @ say~s:", "That's how the French do it", "Start from the middle"],
  ["Someone wants to throw out @'s box of old cables. @ say~s:", "One of those is important", "You'll be sorry when it's 1998 again"],
  ["\"Who ate the last chocolate?\" @ say~s:", "What colour was it?", "Let's not look back"],
  ["Visitors arrive and the place is a mess. @ say~s:", "We've been burgled by children", "Step over it, everyone does"],
  ["@'s fifth parcel this week arrives. @ say~s:", "It was cheaper to buy two", "What does it look like? Oh. That's mine"],
  ["@ [were|was] not listening and now <has> to answer. @ say~s:", "I think we all know what I think", "Yes? No. Which one is good?"],
  ["It is @'s turn to wash up. @ say~s:", "It needs to soak until Thursday", "I did a fork on Sunday"],
  ["@ fell asleep during a friend's story. @ say~s:", "I shut my eyes to picture it", "So did he get the boat back?"],
  ["@ <has> lost a thing borrowed from a friend. @ say~s:", "It's very safe, wherever it is", "Did you like it a lot, or a normal amount?"],
  ["@ <is> lost and will not admit it. @ say~s:", "I've always wanted to see this wall", "Trust me, that tree is new"],

  // Speeches and big moments
  ["@ give~s a toast at a cousin's wedding. The first line:", "I was not the first choice for this", "Please raise your glasses. Mine's empty"],
  ["@ win~s an award. The whole speech:", "At last", "I'd like to thank my bed"],
  ["@ <is> about to jump out of a plane. @ say~s:", "Which string is it?", "I thought this was the line for the toilet"],
  ["@ <is> the first person on Mars. @ say~s:", "It looked bigger online", "Somebody needs to sweep up in here"],
  ["@'s team is ten goals down at half-time. @ tell~s the players:", "Has anyone tried running?", "They're only better than us at football"],
  ["@ write~s a life story. The first line:", "It was not my fault", "I was a beautiful baby, and then it stopped"],
  ["@ <is> flying the plane and it gets bumpy. @ announce~s:", "That was a cloud. I think", "Hold on to something. Not me"],
  ["A time machine takes @ back to age fifteen. @ shout~s:", "Put the scissors down", "Buy a house. Any house"],
  ["The news asks @ about a very small fire. @ say~s:", "I've seen bigger toast", "Is this live? Hello, everyone"],
  ["A spaceship lands. @ say~s to the alien:", "You can't park there", "Take me with you"],
  ["There is a ghost in the kitchen. @ say~s to it:", "Put the kettle on while you're up", "You can stay, but no moaning"],
  ["There is a burglar on the stairs. @ say~s:", "Shoes off, please", "If you find my passport, shout"],
  ["A genie gives @ one wish. @ say~s:", "Can I pay extra for two?", "Make my back stop doing this"],
  ["@ know~s nobody at the party. @ say~s to a stranger:", "Shall we pretend to be old friends?", "I was only following the snacks"],
  ["@ introduce~s everyone here to a king. @ say~s:", "I found them like this", "Count the spoons, sir"],
  ["A caller gets @'s voicemail. It says:", "You could have texted", "It's {name}. I'm looking at the phone right now"],
  ["@ leave~s a voicemail:", "It's me. You know who", "Nothing important, so this will take four minutes"],
  ["@ rule~s the world for a day. @ announce~s:", "Monday is cancelled", "Everyone go home and be quiet"],
  ["Everyone raises a glass and looks at @. @ say~s:", "To me, for getting dressed", "Cheers. Can we eat now?"],
  ["@ <is> shipwrecked with everyone here. @ say~s:", "We eat the loudest one first", "Well, I'm not sharing a hut"],
  ["@ tell~s a bedtime story in one sentence:", "A bear went to bed, and so will you", "Everyone got eaten, goodnight"],
  ["A friend is crying. @ say~s:", "Who do I need to shout at?", "There, there. I've got half a sandwich"],
  ["@ get~s home. @ call~s out:", "I'm back! Nobody ask how it went", "What's that smell and can I eat it?"],
  ["@ end~s a phone call. The last words:", "Okay. Bye. Yes. Bye. No. Bye", "I'll let you go, because I want to"],
  ["The whole family sits down to eat. @ say~s:", "No phones, no politics, no peas", "Whoever is last gets the wobbly chair"],
  ["New neighbours move in. @ say~s:", "Which of you plays the drums?", "The last people were lovely. No pressure"],
  ["A six-year-old asks what @ do~es all day. @ say~s:", "I press buttons until it gets dark", "I wait for lunch, then I wait for home"],
  ["@ open~s a new supermarket. The whole speech:", "Where's the free cheese?", "I name this shop. That's all I was told"],

  // Verdicts
  ["@ slept through a film. @'s review:", "Very restful. Four stars", "The seats were the best character"],
  ["@ <has> been camping. @'s review:", "Like home, but with everything taken away", "A slug got in my shoe and I let him"],
  ["@ review~s being a grown-up:", "Mostly bins", "Too many passwords"],
  ["@ review~s this evening so far:", "The company is mixed", "I've sat on worse chairs"],
  ["Someone asks about @'s singing. @ say~s:", "Brave", "The shower has never complained"],
  ["Someone asks about @'s driving. @ say~s:", "Everyone got there in the end", "That wall came out of nowhere"],
  ["A friend's play was long and terrible. @ say~s to the friend:", "You were so loud!", "I can't believe you learned it all"],
  ["@ look~s at a painting that is all one colour. @ say~s:", "I think it's upside down", "We've got that in the bathroom"],
  ["@ survive~s a children's party. @ say~s:", "There's jelly in my ear", "I've been a horse for two hours"],
  ["@ <is> on the front page. The headline:", "{name} denies everything", "Nobody hurt as {name} makes toast"],
  ["There is a care label sewn into @. It says:", "Do not wake. Do not iron", "Falls apart if left out overnight"],

  // What they come out with
  ["It is three in the morning. @ type~s into the search box:", "Can you be allergic to your job", "How old is too old for a bunk bed"],
  ["@ <has> a small cold. @ say~s:", "Tell my story", "I'm fine. Bring soup and a doctor"],
  ["Dinner is ready. @ shout~s up the stairs:", "It's getting cold and so am I", "I'm eating yours!"],
  ["The zombies are coming. @ say~s:", "Trip up someone slow", "I'll just finish my tea"],
  ["It is New Year. @ promise~s:", "This year I will drink water", "I'll be nicer to almost everyone"],
  ["The guests have finally gone. @ say~s:", "Trousers off", "I thought they'd never stop having fun"],
  ["Ten minutes into the film, @ ask~s:", "Is he the bad one?", "Have we seen this?"],
  ["Someone tells @ to relax. @ say~s:", "I am relaxed! Look at my face!", "I was, until you said that"],
  ["A salesperson calls. @ say~s:", "I'm not in", "How long have you got? I'm lonely"],
  ["There is a noise downstairs at night. @ whisper~s:", "You go. You've had a good life", "If it's a burglar, ask him to lock up"],
  ["Nobody laughs at @'s joke. @ say~s:", "I'll wait", "It went really well in the mirror"],
  ["@ <is> in an elevator with one stranger. @ say~s:", "So. Up", "I like your buttons"],
  ["@ break~s a vase in a shop. @ say~s:", "It jumped", "How much is half of one?"],
  ["The dancing starts at a wedding. @ say~s:", "Hold my shoes", "I'll guard the cake"],
  ["@ <is> bursting with a secret. @ say~s:", "I know something and I'm being so brave about it", "Ask me. Go on. Ask me anything"],

  // Not in front of Grandma
  ["@ <has> had three glasses of wine. @ text~s:", "You're my best friend. Who is this?", "I've bought a canoe", GROWN_UP],
  ["@ wake~s up with a hangover. @ say~s:", "Turn the carpet down", "Whose hat is this?", GROWN_UP],
  ["It is midnight at the bar. @ tell~s the bartender:", "Surprise me, but cheaply", "You're the only one who listens", GROWN_UP],
  ["@'s gravestone says:", "I told you I was tired", "Keep off the grass", GROWN_UP],
  ["A message from @, to be played at the funeral:", "Nobody wear beige", "Stop crying and check under the bed", GROWN_UP],
  ["@ join~s a dating app. The first message:", "I'm better from the left", "Do you own a ladder? I have a gutter", GROWN_UP],
  ["@ want~s to set the mood. @ say~s:", "I've changed the sheets", "I bought a candle. It smells of ham", GROWN_UP],
  ["@ <is> tipsy at lunch. @ say~s:", "I'm not drunk, the table moved", "Let's never go back to work", GROWN_UP],
  ["@ walk~s in on a friend in the bath. @ say~s:", "Nice boat", "I saw nothing, and well done", GROWN_UP],
  ["Everyone is walking home at two in the morning. @ announce~s:", "I know a shortcut through that pond", "Chips! Who's with me?", GROWN_UP],
  ["@ <is> not drinking tonight. @ say~s:", "I promised my liver one evening off", "Somebody has to remember this", GROWN_UP],
  ["The first date went very well. @ text~s:", "I've told my mother about you", "You left your scarf. I'm wearing it", GROWN_UP],
  ["The first date went very badly. @ text~s:", "You seem nice. I'm moving to Peru", "Thanks for the chips", GROWN_UP],
  ["A parent opens the wrong drawer. @ say~s:", "It's for my back", "Close it and we'll never speak of this", GROWN_UP],
  ["It turns out to be a nudist beach. @ say~s:", "I'm keeping my socks on", "Eyes up! Not that far up", GROWN_UP],
  ["@ <is> now a ghost. @ say~s to the first visitor:", "Somebody has moved my chair", "Boo. You never watered the plant", GROWN_UP],
  ["The couple in the next hotel room is noisy. @ shout~s:", "Well done, both!", "Some of us have an early breakfast", GROWN_UP],
  ["@ turn~s down a kiss. @ say~s:", "I've just had onion. I'm thinking of you", "You're lovely. So is that door", GROWN_UP],
  ["@ <is> a hundred and one. @'s very last words:", "Is there any cake?", "Delete my search history", GROWN_UP],
  ["Someone offers @ the drink @ swore off for ever. @ say~s:", "We've made up, me and gin", "I can still taste 2014", GROWN_UP],
  ["The taxi driver asks if it was a good night. @ say~s:", "I've got one shoe. You tell me", "Can you go past the kebab shop slowly?", GROWN_UP],
  ["The lights go out at bedtime. @ say~s:", "Your feet are like fish", "Did you lock the door? Did you really?", GROWN_UP],
  ["@'s will has a surprise in it. It says:", "My chair goes to whoever cried the most", "I was never allergic. It was your cooking", GROWN_UP],
  ["Friends fold @ into a taxi. @ say~s:", "I can walk! Which way is down?", "I love you. And you. And this seat belt", GROWN_UP],
]

const curl = t => t.replace(/"([^"]*)"/g, '“$1”').replaceAll("'", '’')
const form = (t, you) => curl(t.replace(/\[([^|\]]*)\|([^\]]*)\]/g, you ? '$1' : '$2')
  .replace(/<is>/g, you ? 'are' : 'is').replace(/<has>/g, you ? 'have' : 'has').replace(/~e?s/g, end => you ? '' : end.slice(1))
  .replace(/@('s)?/g, (_, own, at, all) => you ? (/(^|[.?!]"? )$/.test(all.slice(0, at)) ? 'Y' : 'y') + (own ? 'our' : 'ou') : '{name}' + (own ?? '')))
export const prompts = PROMPTS.map(([t, one, two, adult]) => ({you: form(t, true), them: form(t, false), house: [one, two], ...(adult && {adult})}))

// The worked example at the start: {name} is somebody here, the truth is the odder of
// the two, and the forgery is what anybody would have guessed.
export const examples = [
  ["{name} is an hour late and texts:", "I am not late. You are all early", "So sorry! Nearly there"],
  ["{name} burns the dinner and says:", "It was like that in the shop", "Oh no. Shall we order pizza?"],
  ["{name} meets a king and says:", "Is that hat heavy?", "It is an honour, sir"],
  ["{name} drops a friend's phone in the sea and says:", "It wanted to be free", "I am so sorry, I will buy you a new one"],
  ["{name} is given a speeding ticket and says:", "Lovely handwriting", "Was I really going that fast?"],
  ["{name} is asked for a few words and says:", "A few words", "Thank you all so much for coming"],
  ["{name} finds a snake in the kitchen and says:", "Are you here about the mice?", "Nobody move"],
  ["{name} wins a cake and says:", "I need one fork", "Who wants a slice?"],
  ["{name} sits on a wet bench and says:", "I have decided to enjoy it", "Oh no, my trousers"],
  ["{name} is woken at four in the morning and says:", "Did we win?", "Do you know what time it is?"],
  ["{name} forgets a friend's birthday and texts:", "You do not look older, so I did not notice", "I am the worst. Happy birthday!"],
  ["{name} holds a new baby and says:", "We have the same hair", "So tiny!"],
  ["{name} falls off a chair and says:", "I was finished with it", "I am fine, I am fine"],
  ["{name} tries on a terrible hat and says:", "I will wear it home", "Be honest, is it me?"],
  ["{name} sees a whale and says:", "Who is steering?", "Quick, get a photo!"],
  ["{name} gets lost in a furniture shop and says:", "We live in this wardrobe now", "Have we been past this lamp?"],
  ["{name} is stopped by airport security and says:", "That is my emergency cheese", "Sorry, I forgot about the water"],
  ["{name} breaks a chair at a friend's house and says:", "You have a chair problem", "I will pay for that"],
  ["{name} gets soaked by a bus and says:", "And I had only just dried", "Did you see that?"],
  ["{name} comes last in a race and says:", "I wanted a longer go", "It is the taking part that counts"],
  ["{name} finds a spoon in a coat pocket and says:", "So it begins", "How did that get there?"],
  ["{name} meets the neighbour's new goat and says:", "At last, somebody sensible", "Is it allowed in the garden?"],
  ["{name} is asked to be quiet in a library and says:", "I was reading aloud to the books", "Sorry, sorry"],
  ["{name} opens a door marked Staff Only and says:", "I have been promoted", "Oops, wrong door"],
].map(([moment, truth, fake]) => ({moment, truth, fake}))

// What the subject may say when the ink is dry. {r} is the only one who was right, {w}
// the only one who was wrong, {f} the forgery the subject liked. Two friends may be all
// there are, so nothing here speaks of a crowd.
const lines = t => t.trim().split('\n').map(l => l.trim())
export const last = {
  all: lines(`
    I need some new material
    You know me too well
    Am I that obvious?
    I feel very loved
    I have no secrets left
    Next time I will lie
    That is what I get for being honest
    So you do listen
    I would like to be more mysterious
    I should get out more
    Somebody talked
    Fine. That was me
    Have you been reading my diary?
    I blame my face
    That was meant to be a hard one
    Same time next week, then
    I am changing all my passwords
    I thought it was quite subtle
    Well, now I have to become somebody else
    Give me a minute, I feel seen
    You could at least have pretended
    It is the kindest thing you have ever done to me
    So much for my double life
    I will be harder to read from tomorrow
    I am a very short book
    Please stop knowing me
    This is why I never win at cards
    Was it the spelling?
    It sounded cleverer in my head
    I suppose I do say that a lot
    Then who am I fooling?
    My lawyer told me not to write that
    Good. I was worried it was just me
    You may all have my spare key
    I am flattered and a bit frightened
    That is enough about me
    I would have spotted me too
    Full marks. No prize
    It is almost as if we have met
    I am going to need a disguise
    Right, who has been following me?
    I only have the one joke
    There goes my career as a spy
    I have been like this since I was four
    Nobody else would say it, would they?
    My cover is blown
    I did try to sound normal
    You win this one`),
  none: lines(`
    Have any of you ever met me?
    I am going home
    I am a mystery
    Good. Keep it that way
    Hello. Nice to meet you
    I stand by every word
    I will be in the kitchen
    Who do you think I am?
    I have never felt so alone
    I thought we were close
    My mother would have known
    I was sitting right here
    Shall I wear a name badge?
    So you have never listened. Not once
    That was the truest thing I have ever written
    I am the real one. Hello
    Years, we have known each other. Years
    I might as well be a lamp
    Perfect. Nobody can prove a thing
    I would like to swap friends
    You are all invited to get to know me
    It was me. It was me the whole time
    I hope you feel bad, and I hope it lasts
    Even I am starting to doubt it
    I have been replaced, and it went well
    My own handwriting, and everything
    I will start again. Hi
    Then I can say what I like from now on
    This explains my birthday presents
    I am more complicated than I look
    Was it too honest?
    Nobody. Not even by accident
    I shall be leaving you my nothing
    So that is how well this is going
    I could rob a bank
    I will draw you a diagram
    Did you think that was beneath me?
    I have never been so insulted by a silence
    I am taking my snacks with me
    The dog down the road knows me better
    Do I need to speak up?
    There will be a test on me next week
    I have layers
    You have just described a stranger. With confidence
    And you call yourselves my friends
    I am going to stand here until somebody says sorry
    Fooled you with the truth
    I feel like a ghost at my own party`),
  some: lines(`
    I know who my friends are
    Some of you may stay
    Some of you have just been promoted
    I expected better from some of you
    I am writing names down
    We need to spend more time together
    That has split the room
    I will remember this on your birthdays
    You had one job
    Not bad. Not good
    Those who knew, sit by me
    I am moving some of you down the list
    Half a hug each
    The seating plan has just changed
    I will be making two sizes of cake
    Interesting. Very interesting
    I saw that. I saw all of it
    There are two kinds of friend
    Some of you are getting socks this year
    Hands up who was guessing
    I would like a word with a few of you
    To those who knew: thank you. To the others: really?
    It is fine. It is fine. It is fine
    I will speak to the wrong ones one at a time
    My will is going to need another look
    Well, that was useful
    So it is like that, is it?
    Some of you are on the good biscuits from now on
    I did not know I was so divisive
    Partly cloudy, with friends
    This is going in the speech
    Some of you knew. Some of you know nothing
    I will be kind about it, in time
    Could the wrong ones please stand over there?
    I forgive you, in alphabetical order
    The correct ones may borrow my car
    I feel understood in places
    Keep the good ones, throw the others back
    Next year, a smaller party
    I have never seen so many people look at the floor
    Somewhere between love and a parking ticket
    Good news for some of you
    I shall be replying to some of your texts
    You can tell a lot from a vote
    We will say no more about it, until later
    Would the wrong people please wash up?
    A few of you have been paying attention
    I will take what I can get`),
  right: lines(`
    At least {r} knows me
    {r} is my favourite now
    {r} gets my last chocolate
    {r}, you may sit next to me
    {r} is the only one I am driving home
    Everyone be more like {r}
    {r}, we need to talk about how you knew that
    I am leaving everything to {r}
    {r} can have my good chair
    Thank you, {r}. I felt that
    {r} actually reads my messages
    If I go missing, ask {r}
    {r}, have you been in my house?
    {r} gets a proper birthday present
    Somebody give {r} a biscuit
    {r} and I will be at our own table
    {r}, stop looking so pleased
    I always said {r} was the clever one
    From now on {r} may speak for me
    {r} may have one favour. A small one
    {r} gets it. {r} has always got it
    I would trust {r} with my plants
    {r}, blink if you are secretly me
    One true friend. Hello, {r}`),
  wrong: lines(`
    {w}, how could you?
    We will talk later, {w}
    {w}, we have met
    {w}, look at me when I am talking
    I had such hopes for {w}
    {w} can walk home
    {w}, hand back the spare key
    I am not angry, {w}. I am just quiet
    {w}, what is my name?
    Somebody introduce me to {w}
    {w} is paying for dinner
    {w}, I have photos of us together
    Sleep well, {w}
    {w} is doing the dishes
    We all make mistakes. {w} makes them about me
    {w}, was it something I said?
    Everybody wave goodbye to {w}
    {w} may think about that in the hall
    {w}, this is going on your record
    I am taking {w} off the emergency list
    {w}, it was the one that sounded like me
    No cake for {w}
    {w}, I expected a card, at least
    It is always {w}`),
  liked: lines(`
    I wish I had written {f}
    I may start saying {f}
    {f} is better than mine
    I am having {f} printed on a mug
    I would vote for {f} too
    Give me {f} and I will say it was mine
    I have definitely thought {f}
    From now on, it is {f}
    {f} is going on my front door
    Somebody sew {f} on a cushion
    Who told you about {f}?
    I was so close to writing {f}`),
  refused: lines(`
    I would never say those things
    Nobody does me like me
    Those were not even close
    Who were those people?
    I have some notes for the forgers
    Is that what you think I sound like?
    I am sending the forgers back to school
    Somebody out there is being very badly copied
    I have been forged better by my bank
    Not one of them had my sparkle
    I am much funnier than that
    Leave being me to the professionals`),
  silent: lines(`
    That really is me
    I meant every word
    You are all me now
    I would like my words back
    No further questions
    You heard me
    And I would say it again
    That is all from me
    I was under oath
    Please do not clap
    I said what I said
    I would like that framed
    Let us never speak of this again
    I am available for weddings
    Write that down
    And I have more where that came from
    My agent will be in touch
    I have nothing to hide and nowhere to put it
    That was my best side
    I am as surprised as you are
    Strike that from the record
    I will not be taking this further
    History will be kind to me
    I regret nothing, so far
    It was funnier the first time
    Can we move on?
    I was tired when I wrote that
    Somebody fetch me a glass of water
    I am only human, as you can see
    Just as I planned
    I would do it all again, but slower
    Moving swiftly on`),
}
