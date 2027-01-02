// The questions and the bulletins for We Regret to Announce.
//
// A question returns one exact shape of answer; a bulletin asks for shapes.
//   say    something spoken          shout  something shouted
//   note   something written         rule   an instruction
//   noise  a noise                   item   a thing you can hold
//   food   something to eat          wear   clothes
//   many   a number of things        topic  what a quarrel is about
//   job    a job                     doing  a habit
// People answer loosely: TALK TOO MUCH AND THEN NEED A WEE. So nothing is ever
// built on the end of an answer. Things, food and clothes stand after a colon or
// in quotation marks; everything else is always a quotation: what somebody said,
// wrote, shouted or was charged with. Quotation marks survive anything. Lengths
// of time did not, whatever we did, and there are none. The test checks.

const questions = list => list.map(([q, eg, adult]) => adult ? {q, eg, adult} : {q, eg})

const say = questions([
  ['How do you answer the phone?', 'Hello?'],
  ['Somebody asks how you are. What do you say?', 'Not too bad, thanks'],
  ['What do you say first when you walk into a shop?', 'Just looking'],
  ['What do you say when somebody sneezes?', 'Bless you'],
  ['What did you last say to a person you do not know?', 'After you'],
  ['What do you say when you stand up after sitting for a long time?', 'Right, then'],
  ['How do you end a phone call that has gone on too long?', 'Right, anyway, I will let you go'],
  ['What is your excuse when you are late?', 'You would not believe the traffic'],
  ['What do you say to a dog you have just met?', 'And who are you, then?'],
  ['You unwrap a present and hate it. What do you say?', 'Oh, you should not have'],
  ['What did your parents always say as you left the house?', 'Have you got a coat?'],
  ['The waiter asks if everything is all right. It is not. What do you say?', 'Lovely, thank you'],
  ['What do you tell yourself when the alarm goes off?', 'Five more minutes'],
  ['You have forgotten somebody’s name. What do you say to them?', 'There you are!'],
  ['What do you say when somebody asks what you want for dinner?', 'I do not mind, you choose'],
  ['What do you say to get away from a party early?', 'We should let you get on'],
  ['What do you tell the dentist about flossing?', 'Most days, yes'],
  ['What do you say when you are losing a board game?', 'It is only a game'],
  ['Somebody hands you a baby without warning. What do you say to it?', 'Hello, you'],
  ['What do you say to a computer that has frozen?', 'Not now. Please, not now'],
  ['Somebody takes a chip off your plate. What do you say?', 'You said you were not hungry'],
  ['What would your family say is your catchphrase?', 'I am just resting my eyes'],
  ['Somebody says “we need to talk”. What do you say?', 'What have I done now?'],
  ['What do you say to a spider in the bath?', 'One of us has to leave'],
  ['You walk into a door. What do you say to the door?', 'I am so sorry'],
  ['What did a teacher say to you over and over?', 'It is your own time you are wasting'],
  ['What do you say when somebody shows you forty holiday photos?', 'Oh, is that the hotel?'],
  ['What do you say when guests praise a meal that you know was bad?', 'It is just something I threw together'],
  ['What do you say to a self-checkout that is telling you off?', 'I did put it in the bag'],
  ['What do you say when a child asks a question you cannot answer?', 'Ask your grandmother'],
  ['What useless fact do you tell people? Say it.', 'An octopus has three hearts'],
  ['What do you say about the weather, every single time?', 'At least the garden needed it'],
  ['What do you say to a guest who is leaving your home?', 'Text me when you get back'],
  ['What do you say when you see the bill?', 'We only had two starters'],
  ['What do you say to a house plant that is dying?', 'Come on, you were fine yesterday'],
  ['What do you ask in the first five minutes at somebody else’s home?', 'Where is your bathroom?'],
  ['You know that you are wrong. What do you say?', 'I think we are both right'],
  ['What do you say when somebody else is driving?', 'It is a thirty here'],
  ['What do you say when you are asked to dance?', 'Maybe the next one'],
  ['What do you tell the hairdresser when it is too short?', 'No, I love it'],
  ['What small lie do you tell most often?', 'I am nearly there'],
  ['It is late. What do you say to make your guests go home?', 'Well, you have a long drive'],
  ['What do you say to yourself in the mirror?', 'That will have to do'],
  ['A friend asks you to help them move house. What do you say?', 'My back is not what it was'],
  ['You are caught eating the last one. What do you say?', 'It was about to go off'],
  ['What do you say to a cat that is sitting in your chair?', 'No, no, you stay there'],
  ['Threaten a printer, in your own words.', 'I know where the window is'],
  ['You are offered a second slice. What do you say?', 'Only if it is going spare'],
  ['Complain about this room, in one sentence.', 'It is a bit warm by the window'],
  ['Say something true and kind about somebody in your family.', 'She always gives the dish back clean'],
  ['What do you hope people say when you have left the room?', 'He always rinses his cup'],
  ['What did you nearly say today, and then did not?', 'Is that my jumper?'],
  ['A child has drawn a picture of you. What do you say?', 'Is that my nose?'],
  ['What question do you ask most often at home?', 'Who moved the scissors?'],
  ['What do you say as you pour a second glass?', 'It would be rude not to', true],
  ['What do you say the morning after a long night?', 'Never again', true],
])

const shout = questions([
  ['What do you shout when you come home?', 'Only me'],
  ['You drop a plate in a full restaurant. What do you shout?', 'Sorry'],
  ['What do you shout when somebody has left all the lights on?', 'Are we made of money?'],
  ['What do you shout through the house most often?', 'Has anyone seen my keys?'],
  ['What do you shout at the television?', 'Look behind you'],
  ['A bird is eating your lunch. What do you shout at it?', 'That was for me'],
  ['A car takes your parking space. What do you shout? Keep it clean.', 'I was waiting for that'],
  ['You are in the bath and the doorbell rings. What do you shout?', 'Leave it with next door'],
  ['What do you shout to say that dinner is ready?', 'It is going cold'],
  ['What do you shout up the stairs when you are late?', 'We said ten o’clock'],
  ['What did a parent shout from the back door when you were small?', 'Not in your good shoes'],
  ['Somebody has used all the hot water. What do you shout?', 'Other people live here too'],
  ['Your team is losing. What do you shout?', 'Wake up, the lot of you'],
  ['What would you like to shout at your neighbours?', 'It is two in the morning'],
  ['A dog has run off with your shoe. What do you shout?', 'Drop it. Drop it. Good boy'],
  ['You see a friend across a busy street. What do you shout?', 'I still have your ladder'],
  ['Somebody is about to sit on your glasses. What do you shout?', 'Not there'],
  ['You have locked yourself out. What do you shout through the letterbox?', 'It is only me'],
  ['The internet has stopped working. What do you shout?', 'Is it just mine?'],
  ['A wasp has got in. What do you shout?', 'Nobody move'],
])

const note = questions([
  ['What did you last search for online? The one you will admit to.', 'how to unshrink a jumper'],
  ['Copy out the last text you sent, near enough.', 'on my way, do we need milk'],
  ['What is written on a note or a magnet on your fridge?', 'Bin day is Thursday'],
  ['Write the start of your next shopping list.', 'Eggs, foil, the good bread'],
  ['What would you write to a neighbour who plays loud music?', 'I also liked this song, once'],
  ['What do you write in a leaving card for somebody you hardly know?', 'All the best for the future'],
  ['What do you text back when you are too tired to reply properly?', 'haha yes exactly'],
  ['What would you write on your own lunch in a shared fridge?', 'This has been licked'],
  ['Write a one-line review of your own cooking.', 'Filling, if nothing else'],
  ['Write a one-line review of your sofa.', 'Comfortable, but you find things in it'],
  ['What has been on your to-do list the longest? Write it as it stands.', 'Ring the dentist'],
  ['Write an out-of-office message that is completely honest.', 'I am here, I am just not answering'],
  ['What would you put on a sign for your bedroom door?', 'Knock, then go away'],
  ['What was the last email you ignored about?', 'Final reminder: your opinion matters'],
  ['What would you write on a postcard from your own kitchen?', 'Weather mild. Food average'],
  ['What did you last write on the back of your hand or an envelope?', 'gas man, Tuesday, 8 to 6'],
  ['What did you last text to the wrong person?', 'He is still talking. Save me', true],
])

const rule = questions([
  ['What rule does your home have that visitors find odd?', 'Nobody touches the thermostat'],
  ['What advice did an older relative always give you?', 'Never go to bed with wet hair'],
  ['What is the one rule for loading your dishwasher?', 'Knives point down'],
  ['What should nobody do to you before nine in the morning?', 'Do not ask me anything yet'],
  ['Somebody is minding your home. What is your one instruction?', 'Jiggle the back door key'],
  ['What is the rule in your car?', 'No hot food with the windows up'],
  ['What were you told as a child never to do?', 'Do not swallow the pips'],
  ['What advice do you give but never follow?', 'Get an early night'],
  ['What is your rule about the last biscuit or cookie?', 'Ask first, then take it anyway'],
  ['How do you make your shower work? Tell a guest.', 'Turn it left, then wait'],
  ['What must a person do to get along with you on holiday?', 'Let me sit by the window'],
  ['What is the rule about your phone charger?', 'Put it back where you found it'],
  ['Give one instruction for sharing a blanket with you.', 'Stay on your own side'],
  ['How do you get your oldest appliance to work? Give the instruction.', 'Give it a kick on the left'],
  ['What would you tell somebody before they meet your family?', 'Do not mention the caravan'],
  ['What should people do when you are hungry?', 'Leave food and back away'],
])

const noise = questions([
  ['Spell the noise you make when you sit down after a long day.', 'Oooof'],
  ['Spell the noise you make lifting something heavy.', 'Hnnngh'],
  ['Spell the noise you make when a good pudding arrives.', 'Ooooh'],
  ['Something you own makes a noise it should not. Spell the noise.', 'tick tick clunk'],
  ['Spell your own sneeze, exactly as it sounds.', 'Ha-CHOOF'],
  ['Spell the noise you make getting into cold water.', 'hoo hoo hoo'],
  ['Spell the noise you use to call a cat.', 'pspspsps'],
  ['Spell the noise that comes through the wall from next door.', 'thud, thud, laugh'],
  ['Spell the noise you make in your sleep, going by reports.', 'hhhhhnk-shoo'],
  ['Spell the noise you make when you drop your phone.', 'Nononono'],
  ['You bite into something far too hot. Spell the noise.', 'hah hah hah hah'],
  ['Spell the noise you make when somebody shows you a tiny sock.', 'Awwwww'],
  ['Hum the start of a song that is stuck in your head. Spell it.', 'dum dum dum DAH'],
  ['Spell the noise you make when you find a seat on a full train.', 'Aaaah'],
])

const item = questions([
  ['What did you last buy that you cannot eat?', 'light bulbs'],
  ['What did you last hold, before your phone?', 'a mug'],
  ['What is the most useless thing in your kitchen drawer?', 'a melon baller'],
  ['What is at the bottom of your bag or your coat pocket?', 'a squashed cereal bar'],
  ['What do you never leave home without, apart from your phone?', 'a packet of tissues'],
  ['What is under your bed?', 'one slipper'],
  ['What did you borrow and never give back?', 'a neighbour’s ladder'],
  ['People and pets are safe. What else would you save from a fire?', 'a box of old photos'],
  ['What did you last lose?', 'the lid of a flask'],
  ['What did you buy and use exactly once?', 'a bread machine'],
  ['What is lying near your front door that should not be?', 'a broken umbrella'],
  ['Look to your left. What is the first thing you see?', 'a lamp with no bulb'],
  ['What do you keep because it might come in handy?', 'a box of old cables'],
  ['What is the oldest thing in your bathroom cabinet?', 'a very old bottle of sun cream'],
  ['What did you break and never confess to?', 'a blue vase'],
  ['What did you last mend with sticky tape?', 'a pair of reading glasses'],
  ['Which toy did you love most?', 'a one-eyed rabbit'],
  ['What is the worst present you have been given?', 'a candle shaped like a foot'],
  ['Which thing in your home does nobody know how to use?', 'the third remote control'],
  ['What have you won, ever?', 'a very small trophy'],
  ['What did you badly want as a child and never get?', 'a trampoline'],
  ['What is on top of your wardrobe or your tallest cupboard?', 'an empty suitcase'],
  ['What did you last pick up off the floor?', 'a wet towel'],
  ['What was in the last parcel you opened?', 'a replacement shower head'],
  ['What do you use when you cannot find a bookmark?', 'an old train ticket'],
  ['What have you carried from home to home and never unpacked?', 'a foot spa'],
  ['What is the last thing you would lend to a friend?', 'a good pair of scissors'],
  ['What do you always pack and never use?', 'a travel iron'],
  ['What would you hide in a drawer before your mother visited?', 'an ashtray from Tenerife', true],
])

const food = questions([
  ['What did you have for breakfast?', 'toast'],
  ['What sandwich would you like right now?', 'a ham sandwich'],
  ['What in your fridge should have been thrown out?', 'half a jar of pesto'],
  ['What do you eat straight from the packet, standing up?', 'grated cheese'],
  ['What is for dinner when you cannot be bothered?', 'toast, then more toast'],
  ['What food did you hate as a child?', 'boiled cabbage'],
  ['What do you eat when you are ill?', 'tinned tomato soup'],
  ['What is the oddest sandwich you honestly enjoy?', 'a peanut butter and pickle sandwich'],
  ['What did you last burn?', 'a tray of garlic bread'],
  ['What snack do you hide from other people?', 'the last of the good chocolate'],
  ['What was the last thing you ate?', 'a banana and two crackers'],
  ['What has been in your freezer the longest?', 'a bag of peas from last winter'],
  ['What food do you only pretend to like?', 'olives'],
  ['What can you cook well? Just the one thing.', 'a tuna pasta bake'],
  ['What do you eat at midnight?', 'cold roast potatoes'],
  ['What do you always order, wherever you go?', 'a cheese omelette'],
  ['What do you put on food that horrifies other people?', 'ketchup and more ketchup'],
  ['What did you last eat in the car?', 'most of a baguette'],
  ['What do you make when guests arrive without warning?', 'crackers and whatever cheese there is'],
  ['What food have you had an argument about?', 'pineapple on pizza'],
  ['What did your school serve that you still think about?', 'grey mashed potato'],
  ['What did you last eat and instantly regret?', 'a third bowl of crisps'],
  ['What is the most ordinary thing you find delicious?', 'buttered toast'],
  ['What would you smuggle into a cinema?', 'a whole roast chicken'],
])

const many = questions([
  ['What do you own far too many of, and how many?', 'eleven tote bags'],
  ['What have you started and never finished, and how many?', 'three jigsaw puzzles'],
  ['What is on your bed that is not a person, and how many?', 'six pillows'],
  ['What do you have too much of in your kitchen? Count it.', 'nine wooden spoons'],
  ['How many tabs or messages are waiting on your phone? Say which.', '212 unread emails'],
  ['What do you drink all day, and how many?', 'five cups of tea'],
  ['Which plants have you killed, and how many?', 'three basil plants'],
  ['Count something you can see from where you are sitting.', 'four cushions'],
  ['What is in your sock drawer that has lost its partner? How many?', 'fourteen odd socks'],
  ['What did you collect as a child, and how many did you have?', 'forty erasers'],
  ['What is lying in the back of your car or your hallway? Count it.', 'two umbrellas'],
  ['What could you eat in one sitting, and how many?', 'eight pancakes'],
  ['What have you bought more than once by mistake, and how many?', 'four jars of cumin'],
  ['What have you got in your pockets or your bag? Count the commonest thing.', 'seven old receipts'],
  ['What have you lost over the years, and how many?', 'at least nine umbrellas'],
  ['What can you not get through a day without, and how many?', 'three coffees'],
  ['How many photos, songs or notes are on your phone? Say which.', '11,000 photos'],
  ['What did you eat yesterday? Pick one thing and count it.', 'four biscuits'],
  ['What is in your freezer? Pick one thing and count it.', 'nine fish fingers'],
  ['What lives in your home, apart from you, and how many?', 'one cat and two spiders'],
  ['What is in your wallet or purse that is not money? Count it.', 'three loyalty cards'],
  ['How many chargers, cables or remotes do you own? Say which.', 'fourteen chargers'],
  ['What do you always buy too many of at the shop, and how many?', 'six bananas'],
  ['What would you need to be happy on a desert island? Give a number.', 'two books and a hammock'],
])

const wear = questions([
  ['What is on your feet right now?', 'odd socks'],
  ['What is the oldest thing you still wear?', 'a rugby shirt from school'],
  ['What do you wear when nobody is coming round?', 'a dressing gown and a hat'],
  ['What do you wear to take the rubbish out?', 'a coat over pyjamas'],
  ['What do you sleep in?', 'a T-shirt from a fun run'],
  ['Which piece of clothing should you have thrown out years ago?', 'a fleece with a hole in it'],
  ['What were you made to wear as a child?', 'a scratchy yellow jumper'],
  ['What is the brightest thing in your wardrobe?', 'a pair of orange trousers'],
  ['What do you put on when the heating is off?', 'two jumpers and a blanket'],
  ['What did you wear in a photo you hope is lost?', 'a velvet waistcoat'],
  ['What do you wear to paint a wall?', 'old jeans and a shower cap'],
  ['What would you wear to a wedding if nobody could complain?', 'slippers and a good jacket'],
  ['What have you bought to wear and never worn?', 'a pair of white jeans'],
  ['What was your worst fancy dress costume?', 'a bin bag and a paper crown'],
])

const topic = questions([
  ['What did you last complain about?', 'the new parking machine'],
  ['What did you last argue about with somebody you like?', 'how to load the dishwasher'],
  ['What could you talk about for an hour without stopping?', 'other people’s kitchens'],
  ['What does everybody love that you find overrated?', 'brunch'],
  ['What does your family bicker about every holiday?', 'the way to the beach'],
  ['What tiny thing can ruin your day?', 'a wet sleeve'],
  ['What do you only pretend to understand?', 'mortgages'],
  ['What did you last change your mind about?', 'mushrooms'],
  ['What small crime do you judge strangers for?', 'leaving a shopping trolley anywhere'],
  ['What do you miss about being nine?', 'the long summer holidays'],
  ['What are you afraid of that cannot hurt you?', 'moths'],
  ['What is wrong with the street you live on?', 'the speed bumps'],
  ['What last made you laugh until it hurt?', 'a man chasing his own hat'],
  ['What have you been putting off?', 'a trip to the dentist'],
  ['What would you ban tomorrow?', 'leaf blowers'],
  ['What makes you lose patience fastest?', 'slow walkers'],
  ['What has nobody ever managed to teach you?', 'long division'],
  ['What do you check twice before you go out?', 'the oven'],
  ['What do your neighbours do that you have never mentioned?', 'the drumming'],
  ['What is a bit too important to you?', 'the right mug'],
  ['What are you quietly proud of?', 'a very straight hedge'],
  ['What would you talk about on a date with somebody dull?', 'the wine list', true],
])

const doing = questions([
  ['What did you do last night?', 'watching television'],
  ['What did you do first this morning?', 'looking for my glasses'],
  ['What will you do as soon as you get home?', 'taking my shoes off'],
  ['How do you waste time when you should be working?', 'looking at houses online'],
  ['What do you do when you have the place to yourself?', 'dancing in the kitchen'],
  ['What do you do at a red light?', 'singing to the radio'],
  ['What do you do better than anybody else here?', 'wrapping presents'],
  ['What were you told off for at school?', 'talking during assembly'],
  ['What do you do when you cannot sleep?', 'planning imaginary speeches'],
  ['What do you do while you are on the phone?', 'walking round the table'],
  ['What were you doing this time yesterday?', 'putting the washing away'],
  ['What do you do that annoys the people you live with?', 'leaving cupboard doors open'],
  ['How do you avoid talking to somebody in the street?', 'pretending to read a sign'],
  ['Which chore do you hate most?', 'changing the duvet cover'],
  ['What do you do in the kitchen when nobody is looking?', 'drinking milk from the carton'],
  ['What are you no longer allowed to do at home?', 'whistling before breakfast'],
  ['What do you do while the kettle boils?', 'staring out of the window'],
  ['What was the most exercise you took this week?', 'running for a bus'],
  ['What would you be doing now if you were not here?', 'watching old quiz shows'],
  ['What do you do when you are nervous?', 'tidying other people’s shelves'],
  ['What do you do at a party when you know nobody?', 'talking to the dog'],
])

// The same shapes, asked about somebody at the table. NAME is that person, and
// whoever is asked is another.
const roomAskings = {
  say: questions([
    ['What does NAME say on getting into a cold sea?', 'It is fine once you are in'],
    ['NAME opens a present and hates it. What does NAME say?', 'Oh, you should not have'],
    ['What does NAME say to end a phone call?', 'Right, I will let you go'],
    ['NAME is caught eating the last biscuit. What does NAME say?', 'It was going soft'],
    ['A stranger asks NAME to dance. What does NAME say?', 'Maybe the next one'],
    ['What does NAME say to a child who will not stop asking why?', 'Because it just is'],
    ['NAME falls over in the street. What does NAME say?', 'I meant to do that'],
    ['What does NAME say in the back seat of a car?', 'Are we nearly there?'],
    ['NAME sees the bill. What does NAME say?', 'We only had two starters'],
    ['What would NAME say to a bear?', 'Good dog'],
    ['What does NAME say far too often?', 'Oh, for goodness sake'],
    ['What would NAME say to a police officer at three in the morning?', 'I can explain the ladder'],
    ['How does NAME say goodbye?', 'Right, I am off'],
    ['What would NAME say to a talking dog?', 'Do you want a biscuit?'],
    ['NAME has just broken your best mug. What does NAME say?', 'It was like that already'],
    ['What does NAME say when the food arrives?', 'Ooh, that looks nice'],
    ['A king knocks at NAME’s door. What does NAME say?', 'Shoes off, please'],
    ['What is NAME’s usual excuse for being late?', 'I could not find my other shoe'],
    ['What would NAME say on meeting a ghost?', 'Are you stopping for tea?'],
    ['What does NAME say when losing at a game?', 'Nobody explained the rules'],
    ['What would NAME say after winning a million?', 'I had better ring my mother'],
    ['NAME has to make a speech. How does it start?', 'I have not prepared anything'],
    ['What is NAME going to say in the next ten minutes?', 'Is it my turn?'],
    ['You turn up at midnight with a suitcase. What does NAME say?', 'How long is this for?'],
    ['Ask NAME “How are you?” What is the answer?', 'Not too bad'],
    ['How does NAME answer the phone?', 'Hello, who is this?'],
    ['NAME is shown a very ugly baby. What does NAME say?', 'What tiny hands'],
    ['What would NAME say to a waiter who brought the wrong food?', 'No, no, this is perfect'],
  ]),
  shout: questions([
    ['What would NAME shout from the bath?', 'We are out of towels'],
    ['NAME is losing a race. What does NAME shout?', 'Wait for me'],
    ['What would NAME shout up the stairs?', 'It is going cold'],
    ['What would NAME shout at a wasp?', 'Not in my hair'],
    ['NAME has won a raffle. What does NAME shout?', 'I never win anything'],
    ['A seagull takes lunch from NAME. What does NAME shout?', 'That was for me'],
    ['What would NAME shout at a goose?', 'I was here first'],
    ['What would NAME shout from a roller coaster?', 'I left the oven on'],
    ['The lights go out. What does NAME shout?', 'It was not me'],
    ['What does NAME shout at the television?', 'He is behind the door'],
    ['NAME is stuck in a lift. What does NAME shout?', 'Has anybody got a snack?'],
    ['What would NAME shout on finding a spider?', 'Get a glass'],
    ['NAME is driving, and is stuck behind a tractor. What does NAME shout?', 'Any day now'],
    ['What would NAME shout to get everybody’s attention?', 'There is cake'],
    ['NAME has found a mouse. What does NAME shout?', 'It looked at me'],
    ['What would NAME shout at a football match?', 'Mind your knees'],
    ['NAME is first to the top of a mountain. What does NAME shout?', 'Is there a café?'],
    ['What would NAME shout at the sea?', 'Keep it down'],
    ['NAME has lost the car in a car park. What does NAME shout?', 'It was blue'],
    ['The alarm clock goes off. What does NAME shout?', 'Five more minutes'],
  ]),
  note: questions([
    ['What would NAME write in a birthday card, in a hurry?', 'Happy birthday. Sorry about the vase'],
    ['What would NAME put on a T-shirt?', 'Ask me about my knees'],
    ['What would NAME write on a wall?', 'I was here first'],
    ['Write an honest dating advert for NAME, in one line.', 'Good with dogs, bad with maps'],
    ['What would a note from NAME on the fridge say?', 'I know who ate it'],
    ['Write the last text that NAME sent. Guess.', 'running late, start without me'],
    ['What would NAME write on a postcard home?', 'Weather fine. Lost a shoe'],
    ['What did NAME last search for online? Guess.', 'how to fold a fitted sheet'],
    ['What is at the top of NAME’s to-do list?', 'Ring the bank'],
    ['What would NAME write in the visitors’ book of a bad hotel?', 'Very nice towels'],
    ['Write a one-line review of NAME as a house guest.', 'Quiet, but the milk went'],
    ['What would the sign on NAME’s bedroom door say?', 'Not before ten'],
    ['What would NAME write on a leaving card for the boss?', 'Best of luck to the next lot'],
    ['What does a message from NAME usually look like?', 'ok. ok. sorry, ok'],
    ['What would NAME write to the council?', 'The swings are too small'],
    ['What is the first thing in NAME’s diary for tomorrow?', 'Nothing before eleven'],
    ['What would NAME write in wet cement?', 'Sorry about this'],
  ]),
  rule: questions([
    ['What does NAME tell everybody to do, all the time?', 'Put a coat on'],
    ['What is the rule about touching food that belongs to NAME?', 'Ask twice, then do not'],
    ['NAME has written on a sign for the kitchen. What is the order?', 'Wash it up now, not later'],
    ['What would NAME tell you to do in an emergency?', 'Stay calm and find a biscuit'],
    ['What is the secret to getting along with NAME? Tell a stranger.', 'Bring snacks'],
    ['What law would NAME bring in tomorrow?', 'Everybody must go to bed by ten'],
    ['What advice would NAME give to the young?', 'Always carry a tissue'],
    ['What should nobody ever do in front of NAME?', 'Never touch the last chip'],
    ['You are going on holiday with NAME. What is the golden rule?', 'Do not let go of the map'],
    ['How do you calm NAME down? Give the instruction.', 'Put the kettle on'],
    ['What is the rule in NAME’s car?', 'No singing before nine'],
    ['How do you wake NAME safely? Give the instruction.', 'Stand back and use a broom'],
    ['NAME is running a school. What is the first rule?', 'No running, unless there is cake'],
    ['What would NAME tell you to do with your life?', 'Get a proper coat'],
    ['You are about to cook for NAME. What is the one rule?', 'Nothing green'],
    ['What must nobody touch in the home of NAME?', 'Leave the remote where it is'],
  ]),
  noise: questions([
    ['NAME is carrying something heavy. Spell the noise.', 'Hnnngh'],
    ['Spell the snore of NAME. Guess.', 'hhhhhnk-shoo'],
    ['What noise does NAME make on sitting down? Spell it.', 'Oooof'],
    ['Spell NAME’s laugh.', 'hee hee hee HAH'],
    ['Spell NAME’s sneeze.', 'Ha-CHOOF'],
    ['What noise does NAME make getting into cold water? Spell it.', 'hoo hoo hoo'],
    ['What noise does NAME make at a good pudding? Spell it.', 'Mmmmmf'],
    ['NAME treads on something sharp. Spell the noise.', 'Yow yow yow'],
    ['What noise does NAME make on seeing a puppy? Spell it.', 'Awwwww'],
    ['NAME has lost the keys again. Spell the noise.', 'Gnnnnh'],
    ['What does NAME sound like when singing? Spell it.', 'laa la LAAAH'],
    ['NAME bites into something far too hot. Spell the noise.', 'hah hah hah'],
    ['What noise does NAME make on getting out of bed? Spell it.', 'Urrrrgh'],
    ['Spell the noise NAME would make on a trampoline.', 'wheeeEEEP'],
  ]),
  item: questions([
    ['What is the oddest thing in the home of NAME? Guess.', 'a stuffed badger'],
    ['What would NAME use as a weapon?', 'a rolled-up newspaper'],
    ['What is NAME never seen without?', 'a large water bottle'],
    ['What is in NAME’s bag or pockets right now? Guess one thing.', 'a squashed cereal bar'],
    ['What would NAME save from a fire? People and pets are safe.', 'the good scissors'],
    ['What would NAME take to a desert island?', 'an inflatable armchair'],
    ['What does NAME own that nobody needs?', 'a second waffle iron'],
    ['What would you give NAME as a present, with ten minutes to shop?', 'a torch'],
    ['What is under NAME’s bed? Guess.', 'one slipper'],
    ['What would NAME borrow and never give back?', 'a ladder'],
    ['What would NAME buy at a car boot or yard sale?', 'a lamp shaped like a duck'],
    ['What does NAME lose most often?', 'the other glove'],
    ['What would NAME steal from a hotel?', 'a very small kettle'],
    ['What would be in a museum about NAME?', 'a chewed pencil'],
    ['What would NAME win at a fair?', 'a giant blue bear'],
    ['What is NAME secretly very fond of?', 'a wooden spoon'],
  ]),
  food: questions([
    ['What would NAME eat every day, if allowed?', 'cheese on toast'],
    ['What does NAME eat at midnight? Guess.', 'cold roast potatoes'],
    ['What is the one thing that NAME can cook?', 'a tuna pasta bake'],
    ['What food would NAME never share?', 'the last of the good chocolate'],
    ['What is at the back of NAME’s fridge? Guess.', 'half a jar of pesto'],
    ['What would NAME smuggle into a cinema?', 'a whole roast chicken'],
    ['What did NAME have for breakfast? Guess.', 'half a banana'],
    ['What does NAME only pretend to like?', 'olives'],
    ['What would NAME order, wherever you went?', 'a cheese omelette'],
    ['What would NAME serve to a king?', 'fish fingers, cut up small'],
    ['What food could you use to trap NAME?', 'a warm sausage roll'],
    ['What did NAME refuse to eat as a child? Guess.', 'boiled cabbage'],
    ['What would NAME eat off the floor?', 'a fallen chip'],
    ['What does NAME put in a sandwich?', 'crisps and more crisps'],
  ]),
  many: questions([
    ['What does NAME own too many of, and how many?', 'eleven tote bags'],
    ['What could NAME eat in one sitting, and how many?', 'eight pancakes'],
    ['What has NAME lost over the years, and how many?', 'nine umbrellas'],
    ['What gets NAME through the day, and how many?', 'five cups of tea'],
    ['What is waiting on NAME’s phone, and how many? Guess.', '212 unread emails'],
    ['What does NAME have on the bed, and how many? Guess.', 'six pillows'],
    ['What has NAME started and never finished, and how many?', 'three jigsaw puzzles'],
    ['You could swap NAME for something. What, and how many?', 'two goats and a kettle'],
    ['What would NAME bring to a picnic, and how many?', 'forty napkins'],
    ['What is hidden in NAME’s home, and how many? Guess.', 'nine bars of chocolate'],
    ['What could NAME carry in one go, and how many?', 'eleven shopping bags'],
  ]),
  wear: questions([
    ['What will NAME still be wearing in twenty years?', 'those boots'],
    ['What would NAME wear to rob a bank?', 'a bobble hat and sunglasses'],
    ['It is the hottest day of the year. What is NAME wearing?', 'a wool coat'],
    ['What does NAME wear when nobody is coming round? Guess.', 'a dressing gown and a hat'],
    ['What would NAME wear to meet a king?', 'the good cardigan'],
    ['What was NAME made to wear as a child? Guess.', 'a scratchy yellow jumper'],
    ['Dress NAME for a fancy dress party.', 'a bin bag and a paper crown'],
    ['What does NAME sleep in? Guess, politely.', 'a T-shirt from a fun run'],
    ['What is the brightest thing in NAME’s wardrobe? Guess.', 'orange trousers'],
    ['What would NAME wear on the moon?', 'a ski suit and flip-flops'],
    ['What should NAME never have bought to wear?', 'white leather trousers'],
    ['What would NAME wear to a first date?', 'a shirt with parrots on it'],
    ['Put NAME in a uniform. What is it?', 'a lifeguard’s shorts and a top hat'],
    ['What does NAME wear to take the rubbish out? Guess.', 'a coat over pyjamas'],
  ]),
  topic: questions([
    ['What could NAME talk about for an hour?', 'the best way to the airport'],
    ['What makes NAME lose patience fastest?', 'slow walkers'],
    ['What is NAME afraid of that cannot hurt anybody?', 'moths'],
    ['What is a bit too important to NAME?', 'the right mug'],
    ['What would NAME ban tomorrow?', 'leaf blowers'],
    ['What did NAME last complain about?', 'the parking'],
    ['What does NAME only pretend to understand?', 'cricket'],
    ['What is NAME quietly proud of?', 'a very straight hedge'],
    ['What would NAME start an argument about?', 'how to make tea'],
    ['What has nobody ever managed to teach NAME?', 'reversing'],
    ['What does NAME know far too much about?', 'trains'],
    ['What would NAME write a whole book about?', 'my enemies, the pigeons'],
    ['What tiny thing can ruin NAME’s day?', 'a wet sleeve'],
    ['What does everybody love, except NAME?', 'brunch'],
  ]),
  job: questions([
    ['What job would NAME be worst at?', 'air traffic controller'],
    ['What did NAME want to be at seven? Guess.', 'astronaut'],
    ['What job should NAME have had?', 'lighthouse keeper'],
    ['What job would you trust NAME with for one day only?', 'zoo keeper'],
    ['What job would NAME do just for the uniform?', 'train driver'],
    ['What job does NAME do at home without being paid?', 'spider remover'],
    ['What job would NAME have in a circus?', 'lion’s hairdresser'],
    ['What job would NAME have had 500 years ago?', 'turnip inspector'],
    ['What job would NAME have on a ship?', 'assistant cook'],
    ['What job does NAME look as if they do?', 'wedding magician'],
  ]),
  doing: questions([
    ['What does NAME do that drives other people mad?', 'leaving cupboard doors open'],
    ['What does NAME always end up doing at a wedding?', 'dancing with somebody’s uncle'],
    ['What is NAME no longer allowed to do? Guess.', 'choosing the music'],
    ['What does NAME do when nobody is looking? Guess.', 'eating cheese out of the fridge'],
    ['What does NAME do better than anybody else here?', 'falling asleep in chairs'],
    ['What was NAME told off for at school? Guess.', 'talking during assembly'],
    ['How does NAME waste time?', 'looking at houses online'],
    ['What was NAME doing this time yesterday? Guess.', 'putting the washing away'],
    ['What would NAME be doing now, if this game had not started?', 'watching old quiz shows'],
    ['What does NAME do at a red light? Guess.', 'singing to the radio'],
    ['What does NAME do at a party after midnight?', 'talking to the dog'],
    ['What would NAME do all day, if nobody stopped it?', 'rearranging the furniture'],
    ['What does NAME do on a long train journey?', 'eating lunch at ten past nine'],
    ['What does NAME do when the music starts?', 'pointing at the ceiling'],
    ['What would NAME do for a small amount of money?', 'eating a raw onion'],
    ['What does NAME do while everybody else is tidying up?', 'looking for a special cloth'],
  ]),
}

export const askings = {say, shout, note, rule, noise, item, food, many, wear, topic, doing}
export {roomAskings}

// Each line is "how to say it: what to say", with one answer in it. A line with
// {P} is about somebody at the table, and so is its question: P is that person.
// {1} is the person the first such line was about. A name may come round again on
// the next line or may not, so nothing leans on the line before, or says he or she.
const b = (pic, head, title, script, adult) => ({
  pic, head, title,
  lines: script.trim().split('\n').map(l => { const at = l.indexOf(': '); return {how: l.slice(0, at).trim(), text: l.slice(at + 2)} }),
  ...(adult ? {adult} : {}),
})

// First of the night: big news, with three people from the sofa in it.
const opening = [
  b('van', 'Breaking News', 'Arrest at the border', `
    Grave: Good evening. A man has been stopped at the border. In the back of his van, officers found just one thing: {item}.
    Lower the voice: Asked to explain himself, he told them: “{say}”
    Cold: {P} was in the passenger seat, dressed as follows: {wear}.
    Turn a page: His notebook was full of code. One page says only: “{note}”
    Flat, like a policeman: The charge sheet says: “{doing}”.
    One eyebrow: The van belongs to {P}, who told police: “{say}”
    Urgent: Police are still looking for {P}, who ran into the woods, shouting: “{shout}”
    Fighting tears: His family have asked for privacy, and for the public to remember one thing: “{rule}”`),
  b('bulb', 'Breaking News', 'Town in darkness', `
    Urgent: We interrupt this programme. The whole of Haddleford is without power. Engineers have named the cause: {item}.
    Struggling to believe it: A man was found beside the socket. He said only: “{say}”
    Grave: The switch had been left in the care of {P}, who told engineers: “{say}”
    Reassuring: Shelters are open. Each family will be given one blanket, and one tin marked “{food}”.
    Cup your ear: Somebody is going from door to door in the dark, saying “{noise}”.
    Hushed: {P} has the only candle in town, and will swap it for just one thing: {food}.
    Down the lens: The electricity board has this advice: “{rule}”
    Fighting tears: The crowd chose {P} to speak for all of them. The speech was short: “{shout}”`),
  b('book', 'Breaking News', 'Siege at the library', `
    Grave: Police have surrounded Haddleford Library. A man will not come out until somebody agrees with him about this: “{topic}”.
    Slowly: He is armed. We can now confirm the weapon: {item}.
    Touch the earpiece: A police negotiator got through at noon, and opened with: “{say}”
    Do not blink: The man thought about it, and answered: “{say}”
    Hushed: {P} is trapped inside, and has pushed a note under the door. It says: “{note}”
    As if reading a ransom note: He demands a fast car, and a sack marked “{many}”.
    Cup your ear: {P} was sent in to calm him down, and could be heard through the wall: “{say}”
    Fighting tears: The rescue will begin at midnight. It will be led by {P}, armed only with this: {item}.`),
  b('podium', 'Breaking News', 'The mayor resigns', `
    Grave: The Mayor of Haddleford, Maureen Tibbs, has resigned tonight, after a newspaper caught her in the act. The headline was: “{doing}”.
    Turn a page: It also printed her diary. The entry for Tuesday says only: “{note}”
    One eyebrow: For weeks, her office had answered every question in the same way: “{say}”
    Lower the voice: It was {P} who sold the story. The price: {food}.
    Cold: In her desk, under the town seal, police have found this: {item}.
    Hushed: She was seen last night with {P}, who told reporters: “{say}”
    Recover yourself: {P} takes over at midnight. The first order to the town is: “{rule}”
    Fighting tears: At the door, she turned to the cameras, and said: “{say}”`),
  b('saucer', 'Breaking News', 'Object lands in field', `
    Urgent: A large object has come down in a field outside Haddleford. Experts can only describe it as “{item}”.
    Hushed: At six minutes past four, a hatch opened. A voice from inside said: “{say}”
    With pride: {P} was walking past, and replied for all mankind: “{say}”
    Slowly: Gifts were exchanged. They gave us the secret of life. We gave them this: {food}.
    As an expert: Scientists believe that their word for peace may be “{noise}”.
    Turn a page: They have studied {P}, and sent a report to their leader. It says: “{note}”
    Swallow hard: They asked why human beings are so unhappy. {P} told them: “{topic}”.
    Look at the ceiling: They left at dawn, with one piece of advice for the earth: “{rule}”`),
  b('mask', 'Breaking News', 'Bank vault emptied', `
    Grave: Thieves have emptied the vault of the Haddleford Savings Bank. They burst in, shouting: “{shout}”
    Slowly: Nobody moved. Then the manager put up his hand, and said: “{say}”
    Appalled: The leader pointed something at him. Witnesses say that it was this: {item}.
    Lower the voice: {P} was in the queue, and has given police a full statement: “{say}”
    Read it as a very large sum: The vault had held the greatest treasure in town. The label says “{many}”.
    One eyebrow: Police have one clue. It fell out of the pocket of {P}: {item}.
    Hushed: The thieves left a card on the counter. It said: “{note}”
    Down the lens: The getaway driver was {P}, who is still out there, dressed as follows: {wear}.`),
  b('ship', 'Breaking News', 'Ship runs aground', `
    Grave: A cargo ship has run aground off Haddleford tonight. The captain told the coastguard: “{say}”
    Tired: The coastguard asked him to repeat that. He said: “{say}”
    Cold: At the time, {P} was at the wheel. The ship's log gives the reason: “{doing}”.
    Turn a page: The last message from the ship was tapped out in code. It said: “{note}”
    Struggling to believe it: Only one thing was saved from the wreck: {item}.
    With admiration: {P} swam ashore through the storm, crawled up the beach, and said: “{say}”
    Cup your ear: The ship can still be heard, out in the dark. It goes “{noise}”.
    Fighting tears: {P} gave up a place in the lifeboat, to make room for this: {food}.`),
  b('shovel', 'Breaking News', 'The secret tunnel', `
    Grave: Workmen mending a drain have found a secret tunnel. Inside were a chair, a lamp, and one other thing, still warm: {food}.
    Slowly: Scratched into the wall, over and over, were these words: “{rule}”
    Touch the earpiece: A figure was seen running for the exit, shouting: “{shout}”
    Struggling to believe it: The tunnel comes up in the kitchen of {P}, who told police: “{say}”
    Cold: It had been dug by hand, with this: {item}.
    Turn a page: There was also a diary. Every page says the same thing: “{note}”
    One eyebrow: A bed had been made up for {P}. On the pillow was this: {food}.
    Gently: Nobody is in trouble. Police only want {P} to stop what they call, in their report, “{doing}”.`),
  b('frame', 'Breaking News', 'Museum robbed', `
    Grave: The greatest treasure in Haddleford Museum was stolen last night. The catalogue calls it “{item}”.
    Cold: The guard saw the thief quite clearly. He told police: “{say}”
    Struggling to believe it: On the velvet cushion, under the same soft light, the thief had left something in exchange: {food}.
    Slowly: Beside it was a card, which said: “{note}”
    Lower the voice: Suspicion has fallen on {P}, whose only answer was: “{say}”
    Fighting tears: The curator turned to our cameras, and told the thief: “{say}”
    With reverence: The museum has a new treasure. It is a painting of {P}, dressed as follows: {wear}.
    Down the lens: It will be guarded day and night by {P}, who has orders to shout at visitors: “{shout}”`),
  b('cake', 'Breaking News', 'Wedding halted', `
    Grave: A wedding in Haddleford was stopped today, when {P} stood up at the back, and said: “{say}”
    Hushed: The groom turned to the bride, and said: “{say}”
    Do not blink: The bride lifted her veil, and answered: “{say}”
    Slowly: The best man was asked for the rings. He felt in his pocket, and brought out this: {item}.
    Touch the earpiece: The organist lost his nerve, and played the only thing he knew. It goes “{noise}”.
    Tenderly: The couple had written their own vows. There was only one: “{rule}”
    Appalled: By then, {P} had got to the cake, and had hidden something in it: {item}.
    Fighting tears: The bride has run away with {P}. They left a note. It says: “{note}”`),
  b('clock', 'Breaking News', 'Visitor from the future', `
    Grave: A man who says he comes from the year 2350 has appeared outside Haddleford post office. His first words were: “{say}”
    Hushed: He has brought one warning for all mankind: “{rule}”
    As history: In his time, he says, the whole world is at war, over this: “{topic}”.
    With reverence: Every child learns the famous speech by {P} that ended the last war: “{say}”
    Struggling to believe it: The holiest object in the world is kept under glass. It is this: {item}.
    One eyebrow: He shook hands with {P}, and begged for this, as a souvenir: {item}.
    Swallow hard: Then he saw {P}, and ran. In his time, there is a law against “{doing}”.
    Cold: Our reporter asked him if we should be afraid. He said: “{say}”`),
  b('ladder', 'Breaking News', 'Man stuck in chimney', `
    Urgent: Firefighters are trying to free a man who is stuck in a chimney. Every few minutes, he can be heard calling: “{shout}”
    Tired: Every few minutes, the fire chief shouts back: “{shout}”
    Steady: He is being kept alive on just one food, lowered to him on a string: {food}.
    Gently: {P} is talking to him through the fireplace, to keep him calm. So far: “{say}”
    Slowly: He has pushed out a note. It says: “{note}”
    One eyebrow: He was not alone in there. Wedged in beside him was {P}, dressed as follows: {wear}.
    Struggling to believe it: They have tried soap. At midnight, they will try this: {item}.
    Down the lens: The chimney belongs to {P}, who would like to remind him of the house rule: “{rule}”`),
  b('phone', 'Breaking News', 'The emergency telephone', `
    Grave: The world came close to disaster tonight, when {P} picked up the emergency telephone between two presidents, and said: “{say}”
    Slowly: The first president said: “{say}”
    Do not blink: The reply came at once: “{say}”
    Lower the voice: An interpreter heard the word “{noise}”, took off her headphones, and went home.
    Hushed: Both sides were ready for war, over this: “{topic}”.
    Cold: A general reached for the red button. In its place, somebody had put this: {item}.
    With admiration: The world was saved by {P}, who broke in and shouted: “{shout}”
    With reverence: There is now a peace treaty, written by {P}. It is only one line long: “{rule}”`),
  b('house', 'Police Appeal', 'The night visitor', `
    Grave: Last night, somebody broke into a house in Orchard Lane, and took nothing. Mrs Fisk heard a voice in her kitchen. It said “{noise}”.
    Hushed: She went down. A stranger was sitting at her table. On her best plate was this: {food}.
    Do not blink: He looked up at her and said: “{say}”
    Struggling to believe it: She pulled up a chair, and said: “{say}”
    Slowly: By morning he had gone. On the fridge, he had left a note: “{note}”
    Cold: Tonight, {P} heard the same man on the stairs, and shouted down: “{shout}”
    One eyebrow: Police have set a trap outside the home of {P}. The bait is this: {food}.
    Fighting tears: {P} would like him to move in, on one condition: “{rule}”`),
  b('fridge', 'Consumer Warning', 'The talking fridge', `
    Grave: Owners of a popular talking fridge say that it has started to have opinions. It wakes families in the night by saying: “{say}”
    Cold: One man told it to be quiet. It turned off its light, and said: “{say}”
    Appalled: It will not open until somebody confesses. So far, it has been told this: “{doing}”.
    Slowly: There is one food that it will not hold, and it throws it back into the room: {food}.
    One eyebrow: The makers say that it learned to talk in the kitchen of {P}. Its first word was “{noise}”.
    Lower the voice: It has begun to leave messages on its own door. Today's says: “{note}”
    Hushed: It has locked {P} inside. A voice from behind the milk says: “{say}”
    Down the lens: Until help arrives, {P} has this advice for all owners: “{rule}”`),
  b('goose', 'Animal News', 'Goose takes the park', `
    Grave: Haddleford Park is closed tonight, after a goose declared itself in charge. It will let nobody past without this: {food}.
    Cold: A park keeper went in alone, and told it: “{say}”
    Do not blink: The goose looked at him, and said “{noise}”.
    With respect: The army has sent in {P}, armed only with this: {item}.
    Read out the decree: This afternoon, the goose made its first law: “{rule}”
    Struggling to believe it: Mayor Tibbs was alone with it for an hour. She came out a supporter, and said: “{say}”
    One eyebrow: It has asked for {P} by name. It wants to talk about “{topic}”.
    Fighting tears: {P} climbed onto the bandstand, looked it in the eye, and shouted: “{shout}”`),
  b('glass', 'Breaking News', 'Pub runs dry', `
    Grave: Haddleford's oldest pub, the Crooked Duck, ran out of beer at eight o'clock tonight. The landlord broke the news himself. He said: “{say}”
    Cold: There was silence. Then somebody at the back said: “{say}”
    Appalled: Grown men have been seen holding hands, and talking about “{topic}”.
    Hushed: {P} took it badly, and had to be led outside, shouting: “{shout}”
    Slowly: Behind the bar, they have opened the emergency cupboard. In it was this: {food}.
    Look at the desk: The last one carried out was {P}, whose full statement to police was “{noise}”.
    Touch the earpiece: {P} is going from table to table, trying to swap this for a pint: {item}.
    Down the lens: A beer truck is on its way. In the dust on the back, somebody has written: “{note}”`, true),
  b('will', 'Court Report', 'The reading of the will', `
    Grave: The late Lord Crabbe of Haddleford Hall has left a great fortune. The will was written on the back of a menu. It begins: “{say}”
    Cold: To his wife of fifty years, he leaves just one thing: {item}.
    One eyebrow: To his faithful butler, he leaves a tin marked “{food}”.
    Slowly: His son will get nothing until he gives up what the will calls “{doing}”.
    Lower the voice: All the rest goes to {P}, who had never met him, and said: “{say}”
    Hushed: His widow stood up, and threw something at {P}. It was this: {item}.
    Touch the earpiece: {P} sang his favourite song at the graveside. It goes “{noise}”.
    Fighting tears: The final line was for all of us: “{rule}”`, true),
]

// The second and the last are about the table and nobody else.
const room = [
  b('cup', 'Sport', 'The cup final', `
    Grave: Everybody in this room has lost the cup final, ten nil. {P} was in goal, wearing this: {wear}.
    Cold: As the tenth goal went in, {P} was heard to say: “{say}”
    Appalled: {P} was sent off. The referee wrote in his book: “{doing}”.
    Hushed: At half time, {P} gave the team talk. This was all of it: “{say}”
    Slowly: {P} had missed the whole of the first half, because of this: {food}.
    Cup your ear: From the bench, {P} kept up the same chant all afternoon: “{shout}”
    Struggling to believe it: {P} ran onto the pitch and hit the referee with this: {item}.
    Fighting tears: {P} has resigned as captain. The note on the door says: “{note}”`),
  b('medal', 'Sport', 'The Haddleford Games', `
    With pride: Everybody in this room has been entered for the Haddleford Games. The first gold medal goes to {P}. The event was “{doing}”.
    Fighting tears: On the podium, {P} wept, and said: “{say}”
    Steady: {P} ran the hundred metres, wearing this: {wear}.
    Appalled: {P} stopped halfway through the marathon, to eat this: {food}.
    Cold: {P} threw the javelin. It was not a javelin. Officials have now identified it: {item}.
    Cup your ear: All over the stadium, you could hear {P} shouting: “{shout}”
    Grave: {P} is accused of cheating, and told the judges: “{say}”
    Down the lens: {P} put out the flame, and left us with this thought for the future: “{rule}”`),
  b('gavel', 'Court Report', 'The trial of the century', `
    Grave: In the trial of the century, {P} stands accused. The crime was read out to the whole court: “{doing}”.
    Hushed: The judge asked for the truth. {P} rose slowly, and said: “{say}”
    Slowly: The weapon had been hidden in the home of {P}, under the bed: {item}.
    Cold: The star witness was {P}, who pointed across the court at {1}, and said: “{say}”
    One eyebrow: Somebody had paid {P} to say nothing. The bribe: {food}.
    Turn a page: A letter was read out, in the handwriting of {P}. It says: “{note}”
    Appalled: {P} came to court wearing this: {wear}.
    Look up: The judge gave the last word to {P}, who wants everybody here to go home and learn one thing: “{rule}”`),
  b('bus', 'Travel', 'The lost bus', `
    Grave: A bus that left Haddleford in March has been found in a wood. Everybody in this room is on it. {P} had been driving, and said: “{say}”
    As history: They have made their own laws. {P} painted the first one above the door: “{rule}”
    One eyebrow: They have their own money. It shows the face of {P}, and the words “{note}”
    Slowly: They have lived on one food, grown under the back seat by {P}: {food}.
    With reverence: Every morning, they stand up, turn to {P}, and chant “{noise}”.
    Cold: {P} tried to escape in the night, taking only this: {item}.
    Hushed: The front seats no longer speak to the back seats. It began when {P} brought up this: “{topic}”.
    Fighting tears: Invited to come home, they held a vote. {P} gave us their answer: “{say}”`),
  b('cloud', 'The Weather', 'Storm warning', `
    Grave: A great storm is heading straight for everybody in this room. Told of this, {P} said: “{say}”
    Wave at the map: The wind has picked up something that belongs to {P}, and will not put it down: {item}.
    Cup your ear: {P} was seen on a roof, shouting at the clouds: “{shout}”
    Struggling to believe it: In the south, it has begun to rain food. {P} is out with a bucket, catching this: {food}.
    Like a doctor: {P} was struck by lightning, feels quite well, and can now say only “{noise}”.
    Shake your head: {P} was warned to stop, and did not. The warning said: “{doing}”.
    Weary: {P} is trying to fly to safety, in a balloon made out of this: {wear}.
    Down the lens: Stay indoors tonight, and keep to the one golden rule. It comes from {P}: “{rule}”`),
  b('cloche', 'Royal Report', 'The state banquet', `
    With reverence: The king has asked everybody in this room to dinner. {P} came wearing this: {wear}.
    Hushed: The king bowed to {P}, who said: “{say}”
    Slowly: {P} had been asked to bring a dish. A silver lid was lifted, to reveal this: {food}.
    Swallow hard: {P} had also brought the king a present: {item}.
    As a music critic: {P} sang the national anthem. It went “{noise}”, for nine minutes.
    Look at the desk: The king was stuck next to {P} all evening, and heard a great deal about “{topic}”.
    Do not blink: Over the coffee, the king asked {P} only one question: “Why?” The answer was: “{say}”
    Fighting tears: {P} has been banned from the palace for life. The letter speaks only of “{doing}”.`),
  b('fork', 'Consumer Warning', 'Restaurant closed', `
    Grave: Everybody in this room has opened a restaurant, and it has been shut down. The head chef, {P}, told inspectors: “{say}”
    Slowly: They had lifted a lid, and found the dish of the day. {P} had made it out of this: {item}.
    Swallow hard: The only other dish on the menu is the invention of {P}: {food}.
    Appalled: A sign over the sink, put up by {P}, tells staff: “{rule}”
    Lean in: One diner did complain. {P} bent down to his ear, and said: “{say}”
    Cold: {P} met the guests at the door, wearing this: {wear}.
    Cup your ear: Something in the cellar goes “{noise}”. Staff believe that it is {P}.
    Down the lens: It has had only one review. {P} wrote it. It says: “{note}”`),
  b('flask', 'Science Desk', 'The copying machine', `
    With wonder: Scientists have made a perfect copy of {P}. It opened its eyes, and said: “{say}”
    Steady: {P} was asked to teach it how people live, and showed it this: “{doing}”.
    Slowly: It will not go to sleep without something that belongs to {P}: {item}.
    Hushed: It has begun to cook for {P}. Every meal is the same: {food}.
    Cold: It was left alone with {P} for one minute, and came out saying “{noise}”.
    Appalled: It has the strength of ten, and obeys only {P}, who has given it just one order: “{rule}”
    As a professor: {P} was in charge of the off switch, and ran down the corridor, shouting: “{shout}”
    Down the lens: There is now a copy of everybody here. The real {P} is the one who always comes back to “{topic}”.`),
  b('hall', 'Council Matters', 'Uproar at the town hall', `
    Grave: Haddleford has a new council, and everybody in this room is on it. {P} opened the first meeting with the words: “{say}”
    Read from the minutes: There has been a complaint about {P}. It says, in full: “{doing}”.
    Appalled: {P} has used the whole of the budget, on this: {item}.
    Steady: {P} spoke for two hours, without notes, on the subject of “{topic}”.
    One eyebrow: {P} ordered lunch for all forty councillors: {food}.
    Cold: {P} then banged on the table, and shouted: “{shout}”
    Lower the voice: Fresh paint has appeared on the wall outside. It looks like the work of {P}. It says: “{note}”
    Down the lens: From Monday, there is one new law for everybody. It comes from {P}: “{rule}”`),
  b('plane', 'Travel', 'All flights grounded', `
    Grave: Everybody in this room has been taken off a plane, after security staff stopped {P}, and found this inside a shoe: {item}.
    Cold: {P} looked at it for some time, and said: “{say}”
    Shuffle the papers: {P} was taken to a small room, and has signed a confession: “{doing}”.
    Hushed: {P} had been trying to keep the other passengers calm, by telling them: “{say}”
    Steady: There was only one meal on board. {P} had already eaten it: {food}.
    Struggling to believe it: {P} asked for a life jacket, and was handed this: {wear}.
    Cup your ear: {P} left by the emergency slide, shouting: “{shout}”
    Turn a page: Where the form asks for the reason for the trip, {P} had written: “{note}”`),
  b('parrot', 'Animal News', 'The parrot who saw everything', `
    Grave: A parrot that used to live with {P} has gone to the police. It says that it has heard this every day for years: “{say}”
    Swallow hard: It also does an impression of {P}, which goes “{noise}”.
    Cold: It was shown a photograph of {P}, covered its eyes with one wing, and said: “{doing}”.
    Lower the voice: {P} came to the cage at midnight, with a bribe: {food}.
    Touch the earpiece: To keep it safe, {P} has hidden the parrot under this: {wear}.
    As a lawyer: {P} spoke up for the parrot in court, and said: “{say}”
    Slowly: It has asked for something to be fetched from the house of {P}: {item}.
    Fighting tears: Every night, at nine, it repeats the words that {P} taught it: “{rule}”`),
  b('placard', 'Business', 'Everybody out', `
    Grave: Everybody in this room has gone on strike. The trouble began when {P} brought up “{topic}”.
    Stirring: {P} stood on a bin, and cried: “{shout}”
    Slowly: Every placard has the same words on it, painted by {P}: “{note}”
    Cold: The boss sent a car for {P}, who got out of it an hour later, and said only: “{say}”
    Read it as a very large sum: {P} has worked out what they are all owed: “{many}”.
    One eyebrow: {P} was seen to accept a present from the boss: {item}.
    Appalled: {P} has gone back to work, for just one plate of this: {food}.
    Fighting tears: It is over. {P} signed the deal, threw down the pen, and said: “{say}”`),
]

const local = [
  b('mask', 'Final Edition', 'The gang on the sofa', `
    Grave: Good evening. A dangerous gang has been caught at last, and all of it is in this room. The leader is {P}, who is wanted in nine countries for “{doing}”.
    Cold: When the police came through the door, {P} looked up and said: “{say}”
    Slowly: {P} was told to put down the weapon: {item}.
    Cup your ear: The getaway car was driven by {P}, who shouted from the window: “{shout}”
    Appalled: {P} tried to leave through the cat flap, in this disguise: {wear}.
    One eyebrow: How were they caught? Police followed {P}, who went on and on about “{topic}”.
    Hushed: {P} has told police everything. All it took was this: {food}.
    Down the lens: They plan to escape on Friday. {P} has had a note smuggled in. It says: “{note}”`),
  b('suspect', 'Final Edition', 'Do not turn round', `
    Down the lens: A dangerous individual is sitting in this room. It is {P}. The public has been warned about “{doing}”.
    Steady: {P} was last seen in this outfit: {wear}.
    Cup your ear: In the dark, you can tell {P} by this cry: “{noise}”.
    Cold: It was {P} who rang the police, and said: “{say}”
    Look over your shoulder: Police have left some food on the doorstep, and asked {P} not to eat it: {food}.
    Lower the voice: Nobody feels safe. {P} now sleeps with this under the pillow: {item}.
    Hushed: In a moment, {P} will stand up, and say: “{say}”
    Slow and clear: When that happens, stay calm, and do what {P} always tells us to do: “{rule}”`),
  b('carriage', 'Final Edition', 'A new monarch', `
    With reverence: The old king has stepped down. The crown has passed tonight to {P}, who was crowned in this: {wear}.
    Hushed: {P} was asked to say a few words to the nation. They were: “{say}”
    Read out the decree: All laws will now be made by {P}. So far there is only one: “{rule}”
    With respect: {P} will lead the army. Under “experience”, the form says: “{job}”.
    Swallow hard: To celebrate, {P} served the whole palace this: {food}.
    Grave: {P} has been sent to the tower. The crime was “{doing}”.
    Cup your ear: At midnight, {P} was heard on the palace roof, shouting: “{shout}”
    One eyebrow: {P} is next in line to the throne, and has sent a card to {1}. It says: “{note}”`),
  b('ship', 'Final Edition', 'Shipwrecked', `
    Urgent: Everybody in this room has been shipwrecked on a small island. {P} took charge at once, and said: “{say}”
    Slowly: {P} went back to the wreck for the one thing that mattered: {item}.
    Appalled: {P} has already eaten the last of the food: {food}.
    Struggling to believe it: {P} is engaged to a coconut. It all started with a long chat about “{topic}”.
    Steady: {P} has made new clothes for everybody, out of leaves. They look like this: {wear}.
    Cup your ear: At night, passing ships can hear {P} across the water: “{noise}”.
    Turn a page: {P} has sent us a letter in a bottle. It says: “{note}”
    Down the lens: A boat has found them. It has room for all but one. {P} stepped forward, and said: “{say}”`),
  b('house', 'Final Edition', 'This house is surrounded', `
    Hushed: There are forty police officers outside the house that you are sitting in. They have come for {P}. The warrant says: “{doing}”.
    Turn a page: They have been reading the private letters of {P}. The last one says: “{note}”
    Cold: They will go away if {P} hands over one thing: {item}.
    With respect: {P} will go out to talk to them. Under “experience”, the form says: “{job}”.
    Through a loudspeaker: {P} has already called out from the window: “{say}”
    Whisper it: {P} will leave by the back door, in this disguise: {wear}.
    Swallow hard: {P} has made friends with the police dogs, by feeding them this: {food}.
    Down the lens: When it is time to run, {P} will give the signal. Listen for this: “{noise}”.`),
  b('statue', 'Final Edition', 'The statue in the square', `
    With reverence: A statue of {P} has gone up in the middle of Haddleford. One arm is raised, holding this: {item}.
    Whisper it: At midnight, it speaks, in the voice of {P}. It says: “{say}”
    Slowly: The words on the base were chosen by {P}, and will last a thousand years: “{rule}”
    Cold: {P} climbed it last night, and was arrested. The officer wrote down: “{doing}”.
    Do not blink: {P} was asked for a kind word about the statue, and said: “{say}”
    Appalled: Somebody has dressed it up. Police think that it was {P}, because of the clothes: {wear}.
    One eyebrow: Pigeons will not go near it. They all sit on {P}, who feeds them this: {food}.
    Fighting tears: Tonight {P} stood in front of it, in the rain, and shouted: “{shout}”`),
  b('saucer', 'Final Edition', 'They have come for one of you', `
    Hushed: The visitors from space are back, and they want somebody from this room. It is {P}, who said: “{say}”
    Steady: {P} has packed a bag for space. There is only one thing in it: {item}.
    Cold: It was {P} who had told them where to come. The message said: “{note}”
    As an expert: They have been watching {P} for years. What puzzles them most is “{doing}”.
    Lower the voice: To catch {P}, they have left something on the lawn: {food}.
    Struggling to believe it: They think that {P} is the leader of the earth, because of the clothes: {wear}.
    Cup your ear: {P} is the only one of you who speaks their language. In it, the word for hello is “{noise}”.
    Down the lens: At the door of the ship, they turned round, and gave us some advice. They had learned it from {P}: “{rule}”`),
  b('briefcase', 'Final Edition', 'The secret billionaire', `
    Grave: Somebody in this room is secretly a billionaire. It is {P}, who made it all from one simple idea: “{doing}”.
    Lower the voice: In the family safe, under three locks, {P} keeps this: {item}.
    One eyebrow: {P} found out years ago, and has been paid to keep quiet, in this: {food}.
    Warmly: The whole fortune will one day go to {P}, who was told so tonight, and said: “{say}”
    Cold: {P} has been cut out of it, after an argument about “{topic}”.
    Appalled: {P} has already borrowed a million, and spent it on this: {wear}.
    Turn a page: {P} has sent a card to the tax office. It says: “{note}”
    Fighting tears: There is one condition. To see a penny, all of you must live by the words of {P}: “{rule}”`),
  b('goose', 'Final Edition', 'The goose has a list', `
    Grave: A goose has taken Haddleford town hall, and has made a list of everybody in this room. At the top is {P}. The crime: “{doing}”.
    Touch the earpiece: {P} heard the news by telephone, and said: “{say}”
    With respect: {P} has gone in to make peace, and has taken a gift: {item}.
    Struggling to believe it: The goose seems to like {P}. Through the door, we heard “{noise}”.
    Cold: {P} has tried to buy it off, with this: {food}.
    Appalled: It followed {P} all the way home. Neighbours heard shouts of: “{shout}”
    One eyebrow: It says that it will only talk to {P} in the proper clothes: {wear}.
    Down the lens: If it comes in while you are watching this, do as {P} says: “{rule}”`),
  b('clock', 'Final Edition', 'How they remember us', `
    As history: A school book has come back to us from the year 3000. It calls {P} the greatest mind of our age, because of these words: “{say}”
    With reverence: There is a temple to {P}, where pilgrims queue all night to look at this: {item}.
    Steady: Once a year, in honour of {P}, everybody on earth puts this on: {wear}.
    Appalled: {P} split the human race in two. The subject was “{topic}”.
    Cold: {P} is on the list of great criminals. Beside the name is one word of explanation, or a few: “{doing}”.
    Cup your ear: There is only one recording of {P}. All you can hear is “{noise}”.
    Hushed: Peace came at last, when {P} stepped up to the microphone, and said: “{say}”
    Down the lens: The last page is a message to all of you, from {P}: “{rule}”`),
  b('curtain', 'Final Edition', 'There is a ghost in this room', `
    Hushed: There is a ghost in this room. It is standing behind {P}, and it is whispering “{noise}”.
    Steady: It has been following {P} for years, and will not leave without this: {item}.
    Turn a page: It writes on the bathroom mirror of {P}. Today it wrote: “{note}”
    Cold: {P} saw it first, and said: “{say}”
    Struggling to believe it: It will not go near {P}. It is tired of hearing about “{topic}”.
    One eyebrow: It has been seen in clothes that belong to {P}: {wear}.
    Warmly: {P} feels sorry for it, and leaves this out on a plate: {food}.
    Down the lens: To send it away, you must all turn to {P}, who will shout: “{shout}”`),
  b('robot', 'Final Edition', 'One of you is a robot', `
    Grave: Somebody in this room is a robot. Experts say that it is {P}. What gave it away was “{doing}”.
    Touch the earpiece: Asked if this was true, {P} said: “{say}”
    Slowly: Under the floorboards, {P} had hidden the spare part: {item}.
    Cold: Every robot has a switch on its back. {P} found it, and pressed it. It went “{noise}”.
    Steady: Robots can run on only one fuel. {P} has just had some: {food}.
    Turn a page: {P} drew the plans, on the back of an envelope. They say: “{note}”
    Appalled: There may be more of them. Everybody was asked one simple question, and {P} said: “{say}”
    Down the lens: If you are worried about {P}, ask for a favourite subject. A human being would not say “{topic}”.`),
]

export const bulletins = {opening, room, local}
export const decks = {...askings, ...Object.fromEntries(Object.entries(roomAskings).map(([shape, list]) => ['room_' + shape, list])), ...bulletins}

// The picture over the newsreader's shoulder, on a 200 by 150 card.
const B = '#2c150b', C = '#fbeed2', M = '#f2a31b', O = '#c9480f', G = '#6f7d2b', T = '#b97a45'
const r = (x, y, w, h, f, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}"/>`
const c = (x, y, s, f) => `<circle cx="${x}" cy="${y}" r="${s}" fill="${f}"/>`
const p = (d, f) => `<path d="${d}" fill="${f}"/>`
const l = (d, f, w = 6) => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const sea = p('M0 112q12-10 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0V150H0Z', B)
const house = p('M50 72L100 30l50 42v58H50Z', C) + p('M40 78L100 26l60 52-8 8-52-45-52 45Z', B)
export const PICS = {
  van: [M, r(28, 50, 96, 60, C, 6) + p('M124 66h26l20 24v20h-46Z', C) + p('M132 74h15l12 15h-27Z', B) + c(58, 112, 15, B) + c(146, 112, 15, B) + c(58, 112, 6, T) + c(146, 112, 6, T) + r(28, 76, 96, 9, O)],
  bulb: [B, c(100, 62, 40, M) + p('M82 92h36v18H82Z', M) + r(82, 108, 36, 8, C, 3) + r(85, 119, 30, 8, C, 3) + l('M88 66l8 10 8-20 8 10', B, 5) + l('M36 62H18M182 62h-18M56 20L44 8M144 20l12-12', M)],
  book: [G, r(40, 104, 120, 16, C) + p('M34 52L100 20l66 32Z', C) + r(46, 58, 14, 44, C) + r(78, 58, 14, 44, C) + r(108, 58, 14, 44, C) + r(140, 58, 14, 44, C) + r(28, 120, 144, 12, B) + c(100, 42, 7, O)],
  podium: [O, p('M58 70h84l-10 70H68Z', T) + r(50, 60, 100, 14, B, 3) + l('M86 60q-4-24 8-30M114 60q4-24-8-30', B, 5) + c(94, 28, 8, C) + c(106, 28, 8, C) + c(100, 104, 14, M)],
  saucer: [B, p('M64 96L40 150h120l-24-54Z', M + '88') + `<ellipse cx="100" cy="82" rx="74" ry="20" fill="${T}"/>` + p('M64 74q4-36 36-36t36 36q-36 12-72 0Z', C) + c(56, 84, 6, M) + c(86, 91, 6, M) + c(116, 91, 6, M) + c(146, 84, 6, M) + c(30, 24, 3, C) + c(168, 30, 3, C) + c(150, 14, 2, C)],
  mask: [M, p('M40 56q60-26 120 0 6 44-34 44-18 0-26-18-8 18-26 18-40 0-34-44Z', B) + c(74, 74, 12, C) + c(126, 74, 12, C) + c(76, 75, 5, B) + c(128, 75, 5, B) + l('M40 62L16 48M160 62l24-14', B, 7)],
  ship: [T, sea + p('M24 66l152 26-20 42H52Z', O) + r(74, 40, 34, 34, C) + r(82, 18, 14, 24, B) + r(114, 56, 26, 28, M) + c(84, 58, 5, B) + c(98, 60, 5, B)],
  shovel: [G, p('M0 104q50-14 100 0t100 0v46H0Z', B) + p('M60 150q0-46 40-46t40 46Z', '#000') + l('M150 20L118 82', T, 9) + p('M102 78l28 14-16 30q-26-4-26-20Z', C) + l('M140 14l22 12', B, 9)],
  frame: [O, r(46, 18, 108, 114, M, 4) + r(60, 32, 80, 86, B) + l('M74 46l52 58M126 46l-52 58', T, 3) + r(76, 122, 48, 12, C, 2) + c(100, 74, 14, C) + l('M100 68v7M100 80v1', B, 5)],
  cake: [T, r(40, 98, 120, 34, C, 5) + r(58, 66, 84, 34, C, 5) + r(76, 38, 48, 30, C, 5) + l('M40 104q10 12 20 0t20 0 20 0 20 0 20 0 20 0', O, 5) + l('M58 72q10 10 21 0t21 0 21 0 21 0', M, 5) + r(90, 14, 8, 24, B, 3) + p('M102 38l8-22 8 22Z', O)],
  clock: [O, c(100, 75, 56, B) + c(100, 75, 46, C) + l('M100 75V44M100 75l24 14', B, 7) + c(100, 75, 6, O) + c(100, 36, 3, B) + c(100, 114, 3, B) + c(61, 75, 3, B) + c(139, 75, 3, B)],
  ladder: [B, r(96, 34, 70, 116, O) + l('M96 62h70M96 90h70M96 118h70M131 34v28M114 62v28M148 62v28M131 90v28', B, 3) + r(88, 24, 86, 14, T, 2) + l('M30 150L74 30M56 150L98 34M39 126h26M48 102h26M57 78h25M66 54h24', C, 6) + l('M118 24q-6-16 4-20M144 24q6-16-4-20', M, 7)],
  glass: [G, p('M62 28h64l-6 96H68Z', C) + p('M69 96h51l-2 24H71Z', M) + l('M124 48q32-4 30 24t-34 24', C, 9) + l('M80 40v44M94 40v44M108 40v44', T, 4)],
  cloud: [B, p('M48 92q-28 0-28-24t28-24q8-28 40-28t40 26q36-4 40 24 0 26-32 26Z', C) + p('M96 84l-22 34h20l-10 28 36-42h-22l12-20Z', M) + l('M48 104l-8 18M146 104l-8 18M168 104l-6 14', T, 5)],
  cup: [G, p('M62 24h76q0 58-26 66v18h20v16H68v-16h20V90Q62 82 62 24Z', M) + l('M62 34q-26-4-22 18t28 22M138 34q26-4 22 18t-28 22', M, 8) + l('M80 38q2 24 12 34', C, 6)],
  suspect: [T, r(48, 12, 104, 126, C) + p('M66 138q0-30 34-30t34 30Z', B) + c(100, 72, 32, M) + r(66, 34, 68, 16, B, 4) + r(80, 18, 40, 22, B, 6) + r(76, 64, 20, 9, B, 4) + r(104, 64, 20, 9, B, 4) + r(84, 86, 32, 7, B, 3)],
  house: [B, house + r(88, 92, 24, 38, O) + r(62, 82, 18, 18, M) + r(120, 82, 18, 18, B) + c(168, 26, 12, M) + c(174, 22, 11, B)],
  carriage: [G, p('M50 42h92q14 44-24 58H74Q38 88 50 42Z', M) + r(70, 52, 24, 26, B, 4) + r(100, 52, 24, 26, B, 4) + `<g fill="none" stroke="${B}" stroke-width="7"><circle cx="64" cy="112" r="20"/><circle cx="130" cy="112" r="20"/></g>` + p('M82 40V20l8 8 6-12 6 12 8-8v20Z', C) + l('M150 94h36', B, 6)],
  cloche: [O, p('M36 102q0-60 64-60t64 60Z', C) + r(24, 102, 152, 12, M, 6) + c(100, 36, 9, M) + l('M56 88q4-26 26-32', '#fff', 6) + l('M60 128h80', B, 6)],
  medal: [B, p('M66 6h28l12 50H86ZM134 6h-28L94 56h20Z', O) + c(100, 92, 38, M) + p('M100 64l8 18 20 2-15 13 5 20-18-11-18 11 5-20-15-13 20-2Z', C)],
  parrot: [B, p('M86 20q40-4 44 44 0 44-30 60l-6 24-14-26Q62 66 86 20Z', G) + c(98, 46, 13, C) + c(96, 46, 5, B) + p('M80 36q-28 4-22 34 8-10 24-12Z', M) + p('M104 72q30 10 22 46-26-6-22-46Z', O) + l('M50 124h100', T, 8)],
  goose: [M, p('M40 150q0-46 56-46 16-26 6-58-2-30 22-30 20 0 20 20-6 30 2 60 16 60-40 54Z', C) + p('M142 28l34 8-34 12Z', O) + c(130, 32, 4, B) + l('M58 128q24 14 44-6', T, 6) + r(112, 6, 26, 12, B, 3)],
  phone: [G, p('M52 132l10-52h76l10 52Z', O) + p('M22 62q-4-36 78-36t78 36l-6 14-32-6-4-16q-36-8-72 0l-4 16-32 6Z', B) + c(100, 104, 22, C) + c(100, 90, 3, B) + c(112, 97, 3, B) + c(112, 111, 3, B) + c(100, 118, 3, B) + c(88, 111, 3, B) + c(88, 97, 3, B)],
  fork: [B, c(100, 75, 46, C) + c(100, 75, 32, T) + l('M28 24v26q0 10 8 10t8-10V24M36 24v106', M, 6) + p('M160 20q18 20 6 56v56h-8V20Z', M) + l('M86 70h2M112 70h2M88 88q12-8 24 0', B, 5)],
  fridge: [M, r(62, 8, 76, 128, C, 8) + l('M62 54h76', B, 5) + l('M74 26v16M74 66v30', B, 6) + c(92, 34, 4, B) + c(116, 34, 4, B) + p('M88 74h36v6q-18 18-36 0Z', O) + r(70, 136, 12, 8, B) + r(118, 136, 12, 8, B)],
  plane: [G, p('M14 76q60-20 110-14l40-34 12 4-20 38 24 6-4 10-32 2-54 2 14 40-14 4-40-42q-34 0-36-16Z', C) + c(60, 74, 4, B) + c(76, 72, 4, B) + c(92, 71, 4, B) + l('M30 24h50M120 126h50', M, 7)],
  bus: [G, r(24, 26, 152, 92, O, 12) + r(36, 40, 28, 26, C, 3) + r(70, 40, 28, 26, C, 3) + r(104, 40, 28, 26, C, 3) + r(140, 40, 26, 62, C, 3) + r(24, 78, 110, 9, M) + c(58, 120, 15, B) + c(130, 120, 15, B)],
  hall: [M, r(36, 72, 128, 62, C) + p('M28 74L100 42l72 32Z', O) + r(86, 14, 28, 40, C) + p('M82 16l18-14 18 14Z', B) + c(100, 32, 8, B) + r(90, 98, 20, 36, B, 9) + r(50, 86, 16, 24, B) + r(134, 86, 16, 24, B)],
  statue: [O, r(54, 118, 92, 24, C, 2) + p('M62 116V84q10-22 60-20l14-20 14 14-10 10 2 48h-12l-6-26H86l-8 26Z', B) + c(98, 28, 11, B) + p('M88 40h22l4 28H84Z', B) + l('M108 46l24-26', B, 8) + c(136, 16, 7, M)],
  flask: [O, p('M82 14h36v40l36 72q2 12-10 12H56q-12 0-10-12l36-72Z', C) + p('M66 98h68l16 30q0 8-8 8H58q-8 0-8-8Z', G) + c(90, 116, 7, M) + c(112, 108, 5, M) + r(76, 8, 48, 10, B, 4)],
  robot: [M, r(58, 34, 84, 62, C, 8) + r(66, 100, 68, 44, B, 6) + l('M100 34V16', B, 6) + c(100, 14, 7, O) + c(82, 60, 10, O) + c(118, 60, 10, O) + r(80, 80, 40, 7, B) + l('M58 112H36v-18M142 112h22v-18', B, 8)],
  briefcase: [G, r(30, 48, 140, 84, T, 8) + l('M76 46V30h48v16', B, 9) + r(30, 82, 140, 8, B) + r(90, 74, 20, 24, M, 3)],
  placard: [O, l('M100 84v60', B, 9) + r(34, 14, 132, 76, C, 4) + l('M52 36h96M52 54h96M52 72h54', B, 8) + p('M132 64h20v14h-20Z', O)],
  gavel: [T, p('M58 28l60 34-20 34-60-34Z', B) + l('M92 74l66 38', M, 11) + r(28, 118, 90, 16, C, 5) + l('M52 22l72 42M32 58l72 42', O, 9)],
  curtain: [B, p('M0 0h84q0 90-60 104L10 150H0Z', O) + p('M200 0h-84q0 90 60 104l14 46h10Z', O) + l('M20 0q0 60-10 96M50 0q-2 60-28 92M180 0q0 60 10 96M150 0q2 60 28 92', B, 4) + `<ellipse cx="100" cy="128" rx="46" ry="10" fill="${M}"/>` + c(100, 72, 16, C) + p('M76 122q0-32 24-32t24 32Z', C)],
  will: [T, p('M52 18h86q14 0 14 14H66v90q0 12-14 12t-14-12V32q0-14 14-14Z', C) + p('M66 32h86v82q0 20-16 20H52q14 0 14-12Z', C) + l('M80 50h56M80 66h56M80 82h36', B, 5) + c(130, 108, 13, O)],
}
