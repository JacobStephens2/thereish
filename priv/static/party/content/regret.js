// The questions and the bulletins for We Regret to Announce.
//
// A question returns one exact shape of answer; a bulletin asks for shapes.
//   say    something spoken          shout  something shouted
//   note   something written      rule   an instruction
//   noise  a noise                   item   a thing you can hold   food   something to eat
//   many   a number of things        wear   clothes                topic  what a quarrel is about
//   place  a place                   job    a job                  doing  an -ing activity
//   time   a length of time          who    a person               name   a name
// Rules for writing a line: nothing is ever built on the end of a slot. Every
// answer but a name or a noise stands after a colon, after a question or inside
// quotation marks, because people type TOAST, THE MORNING OF and I SCROLL, and
// a newsreader can say all three gravely there. “It lasted {time}” is not safe;
// “How long did it last? {time}.” is. The test holds every line to this.
// Charges, prices and speech carry the dullest answer, so lean on those.
// {^2} says the second answer again.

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

const place = questions([
  ['Where do you go for five minutes of peace?', 'the bathroom'],
  ['Where did you last fall asleep that was not a bed?', 'the back of a taxi'],
  ['Where do you always end up looking for your keys?', 'the bottom of the laundry basket'],
  ['Where did you last get lost?', 'a multi-storey car park'],
  ['Where would you never go back to?', 'a caravan park in the rain'],
  ['Where do you hide the good snacks?', 'the cupboard above the fridge'],
  ['Where do you go far too often?', 'the big supermarket'],
  ['Where were you last stuck waiting?', 'the post office'],
  ['Where do you do your best thinking?', 'the shower'],
  ['Which room of your home would you not show a visitor?', 'the spare room'],
  ['Where did you play as a child?', 'an old railway bridge'],
  ['Where do you eat when nobody else is home?', 'the kitchen floor'],
  ['Where would you hide if you did not want to be found?', 'the shed'],
  ['Where were you happiest this week?', 'the bakery queue'],
  ['Where have you cried that surprised you?', 'the cinema car park'],
  ['Where do you take a phone call you do not want overheard?', 'the back garden, in the rain'],
  ['Where did you last bump into somebody you were avoiding?', 'the frozen food aisle'],
  ['Where does everything go when guests are coming?', 'the cupboard under the stairs'],
])

const job = questions([
  ['What did you want to be when you were seven?', 'astronaut'],
  ['What job would you be worst at?', 'air traffic controller'],
  ['What job would you invent for yourself on a long flight?', 'lighthouse inspector'],
  ['What was your first job?', 'paper boy'],
  ['What job would you love to do for one day?', 'train driver'],
  ['What job is harder than people think?', 'primary school teacher'],
  ['What did a careers adviser say you should be?', 'librarian'],
  ['What job do you do at home without being paid?', 'spider remover'],
  ['What is the most unusual job of anybody you know?', 'piano tuner'],
  ['What job would you hate to do in bad weather?', 'window cleaner'],
  ['Which job has the best uniform?', 'pastry chef'],
  ['What job did somebody in your family do that you still talk about?', 'bee inspector'],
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

const time = questions([
  ['How long can you go without looking at your phone?', 'about four minutes'],
  ['How long are you in the shower?', 'eleven minutes'],
  ['How long do you spend choosing something to watch?', 'forty minutes'],
  ['How long have you been meaning to do that one job at home?', 'three years'],
  ['How long does it take you to get ready to go out?', 'twenty-five minutes'],
  ['What is the longest you have been on hold?', 'an hour and ten minutes'],
  ['How long can you stay angry?', 'most of an afternoon'],
  ['How long are you at a party before you want to go home?', 'ninety minutes'],
  ['How long could you stand on one leg?', 'nine seconds'],
  ['How long is your perfect nap?', 'twenty minutes'],
  ['How long could you live on what is in your cupboards?', 'six days'],
  ['How long did your last new habit last?', 'a week and a half'],
  ['How long do you wait before you reply to a message?', 'up to nine days'],
  ['How long can you listen to somebody describe a dream?', 'thirty seconds'],
  ['How long do you lie in bed after the alarm?', 'thirty-six minutes'],
  ['How long could you keep a secret?', 'about a day and a half'],
])

const who = questions([
  ['Who do you ring when something breaks?', 'my dad'],
  ['Who do you know who is always late?', 'my cousin'],
  ['Who taught you to drive, or tried to?', 'the man with the clipboard'],
  ['Who gives the worst directions?', 'my sister'],
  ['Who would you want with you in a stuck lift?', 'the lift engineer'],
  ['Who did you sit next to at school?', 'a boy with a hamster'],
  ['Who do you know who talks to everybody?', 'my mother'],
  ['Who knows too much about you?', 'the lady at the bakery'],
  ['Who is in charge of the thermostat at home?', 'my brother'],
  ['Who last sent you a message?', 'somebody from work'],
  ['Who would you trust to choose your haircut?', 'my aunt'],
  ['Who always takes the last slice?', 'my uncle'],
])

const name = questions([
  ['Name a pet you have known.', 'Biscuit'],
  ['What was your favourite teddy or doll called?', 'Mr Buttons'],
  ['What did people call you when you were little?', 'Pudding'],
  ['What would you call your own boat?', 'Soggy Bottom'],
  ['What name would you give a goose?', 'Admiral Honk'],
  ['You are going into hiding. What is your new name?', 'Professor Pepper'],
  ['Name an imaginary friend, yours or somebody else’s.', 'Captain Toast'],
  ['What would you call your own café?', 'The Happy Spoon'],
  ['What would you call a racing snail?', 'Lightning'],
  ['What is the best name for a cat?', 'Lord Whiskers'],
  ['What name would you give your car?', 'The Old Tin'],
])

// The last bulletin of the night is about the people on the sofa, and so is
// every question for it. NAME is one of them; whoever is asked is another.
const room = {
  say: questions([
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
    ['What would NAME shout at a goose?', 'I was here first'],
    ['What would NAME shout from a roller coaster?', 'I left the oven on'],
    ['The lights go out. What does NAME shout?', 'It was not me'],
    ['What does NAME shout at the television?', 'He is behind the door'],
    ['NAME is stuck in a lift. What does NAME shout?', 'Has anybody got a snack?'],
    ['What would NAME shout on finding a spider?', 'Get a glass'],
    ['NAME is driving, and is stuck behind a tractor. What does NAME shout?', 'Any day now'],
    ['What would NAME shout to get everybody’s attention?', 'There is cake'],
  ]),
  note: questions([
    ['What would a note from NAME on the fridge say?', 'I know who ate it'],
    ['Write the last text that NAME sent. Guess.', 'running late, start without me'],
    ['What would NAME write on a postcard home?', 'Weather fine. Lost a shoe'],
    ['What did NAME last search for online? Guess.', 'how to fold a fitted sheet'],
    ['What is at the top of NAME’s to-do list?', 'Ring the bank'],
    ['What would NAME write in the visitors’ book of a bad hotel?', 'Very nice towels'],
    ['Write a one-line review of NAME as a house guest.', 'Quiet, but the milk went'],
    ['What would the sign on NAME’s bedroom door say?', 'Not before ten'],
  ]),
  rule: questions([
    ['What is the secret to getting along with NAME? Tell a stranger.', 'Bring snacks'],
    ['What law would NAME bring in tomorrow?', 'Everybody must go to bed by ten'],
    ['What advice would NAME give to the young?', 'Always carry a tissue'],
    ['What should nobody ever do in front of NAME?', 'Never touch the last chip'],
    ['You are going on holiday with NAME. What is the golden rule?', 'Do not let go of the map'],
    ['How do you calm NAME down? Give the instruction.', 'Put the kettle on'],
    ['What is the rule in NAME’s car?', 'No singing before nine'],
    ['How do you wake NAME safely? Give the instruction.', 'Stand back and use a broom'],
  ]),
  noise: questions([
    ['What noise does NAME make on sitting down? Spell it.', 'Oooof'],
    ['Spell NAME’s laugh.', 'hee hee hee HAH'],
    ['Spell NAME’s sneeze.', 'Ha-CHOOF'],
    ['What noise does NAME make getting into cold water? Spell it.', 'hoo hoo hoo'],
    ['What noise does NAME make at a good pudding? Spell it.', 'Mmmmmf'],
    ['NAME treads on something sharp. Spell the noise.', 'Yow yow yow'],
  ]),
  item: questions([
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
  ]),
  wear: questions([
    ['What does NAME wear when nobody is coming round? Guess.', 'a dressing gown and a hat'],
    ['What would NAME wear to meet a king?', 'the good cardigan'],
    ['What was NAME made to wear as a child? Guess.', 'a scratchy yellow jumper'],
    ['Dress NAME for a fancy dress party.', 'a bin bag and a paper crown'],
    ['What does NAME sleep in? Guess, politely.', 'a T-shirt from a fun run'],
    ['What is the brightest thing in NAME’s wardrobe? Guess.', 'orange trousers'],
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
  ]),
  job: questions([
    ['What job would NAME be worst at?', 'air traffic controller'],
    ['What did NAME want to be at seven? Guess.', 'astronaut'],
    ['What job should NAME have had?', 'lighthouse keeper'],
    ['What job would you trust NAME with for one day only?', 'zoo keeper'],
    ['What job would NAME do just for the uniform?', 'train driver'],
    ['What job does NAME do at home without being paid?', 'spider remover'],
  ]),
  doing: questions([
    ['What does NAME do when nobody is looking? Guess.', 'eating cheese out of the fridge'],
    ['What does NAME do better than anybody else here?', 'falling asleep in chairs'],
    ['What was NAME told off for at school? Guess.', 'talking during assembly'],
    ['How does NAME waste time?', 'looking at houses online'],
    ['What was NAME doing this time yesterday? Guess.', 'putting the washing away'],
    ['What would NAME be doing now, if this game had not started?', 'watching old quiz shows'],
    ['What does NAME do at a red light? Guess.', 'singing to the radio'],
    ['What does NAME do at a party after midnight?', 'talking to the dog'],
    ['What would NAME do all day, if nobody stopped it?', 'rearranging the furniture'],
  ]),
  time: questions([
    ['How long could NAME go without a phone?', 'about four minutes'],
    ['How long does NAME take to get ready to go out?', 'an hour and ten minutes'],
    ['How long could NAME keep a secret?', 'half a day'],
    ['How long could NAME stand on one leg?', 'nine seconds'],
    ['How long can NAME stay angry?', 'most of an afternoon'],
    ['How long is NAME in the shower? Guess.', 'twenty-five minutes'],
    ['How long would NAME last in a haunted house?', 'thirty seconds'],
    ['How long does NAME take to choose from a menu?', 'nearly a week'],
  ]),
}

export const askings = {say, shout, note, rule, noise, item, food, many, wear, topic, place, job, doing, time, who, name}
export const roomAskings = room

// What the title card says for each kind of bulletin.
export const KINDS = {
  breaking: 'Breaking News', weather: 'The Weather', sport: 'Sport', appeal: 'Police Appeal', royal: 'Royal Report',
  pet: 'Animal News', consumer: 'Consumer Warning', travel: 'Travel', council: 'Council Matters', science: 'Science Desk',
  markets: 'Business', court: 'Court Report', obituary: 'In Memoriam', local: 'Final Edition',
}
const kinds = Object.keys(KINDS).filter(k => k !== 'breaking' && k !== 'local').map(id => id === 'obituary' ? {id, adult: true} : {id})

// Each line is "how to say it: what to say".
const b = (pic, title, script, adult) => ({
  pic, title,
  lines: script.trim().split('\n').map(l => { const at = l.indexOf(': '); return {how: l.slice(0, at).trim(), text: l.slice(at + 2)} }),
  ...(adult ? {adult} : {}),
})

const breaking = [
  b('van', 'Arrest at the border', `
    Grave: Good evening. A man has been stopped at the border this hour. In the back of his van, officers found just one thing: {item}.
    Lower the voice: Asked to explain himself, he told them: “{say}”
    Read it as a very large sum: The street value: {many}.
    Touch the earpiece: How long had he sat outside, working up the courage? {time}.
    Flat, like a policeman: Under questioning he gave only one name: “{who}”.
    One eyebrow: His lawyer arrived at six, and said: “{say}”
    Cold: He will be charged in the morning. The charge: {doing}.
    Fighting tears: His family have asked for privacy, and for the public to remember one thing: “{rule}”`),
  b('bulb', 'Town in darkness', `
    Urgent: We interrupt this programme. The whole of Haddleford is without power. For how long? {time}.
    Grave: Engineers have now named the cause: {item}.
    Struggling to believe it: A man found beside the socket said only: “{say}”
    Reassuring: Shelters are open. Each family will be given one blanket, and one tin marked “{food}”.
    Touch the earpiece: Engineers rang the substation, to ask what was wrong. It said: “{noise}”.
    Read it as a very large sum: The cost of repairs: {many}.
    Down the lens: The electricity board has this advice: “{rule}”
    Fighting tears: Mayor Maureen Tibbs addressed the crowd by torchlight. She said: “{say}”`),
  b('book', 'Siege at the library', `
    Grave: Police have surrounded Haddleford Library, where a man refuses to come out until somebody discusses one thing: {topic}.
    Slowly: He is armed. We can now confirm the weapon: {item}.
    Touch the earpiece: A police negotiator got through at noon, and opened with: “{say}”
    Do not blink: The man thought about it, and answered: “{say}”
    As if reading a ransom note: He demands a fast car, an apology from “{who}”, and one more thing: {many}.
    Hushed: In the last few moments a message has been pushed under the door. It reads: “{note}”
    Tired: How long are police ready to wait? {time}.`),
  b('podium', 'The mayor resigns', `
    Grave: The Mayor of Haddleford, Maureen Tibbs, has resigned tonight. She has admitted everything: {doing}.
    Turn a page: The truth came out when a newspaper printed her diary. The entry for Tuesday says only: “{note}”
    Read it as a very large sum: Her expenses for the month: {many}.
    One eyebrow: For weeks, her office had answered every question in the same way: “{say}”
    Cold: One colleague had known all along: “{who}”. For how long? {time}.
    Fighting tears: At an emotional press conference tonight, she said: “{say}”
    Recover yourself: Her replacement takes over at midnight. Previous experience: {job}.`),
  b('saucer', 'Object lands in field', `
    Urgent: A large object has come down in a field outside Haddleford. Experts can only describe it as “{item}”.
    Hushed: At six minutes past four, a hatch opened. A voice from inside said: “{say}”
    With pride: The farmer, speaking for all mankind, replied: “{say}”
    Slowly: Gifts were then exchanged. They gave us this: {food}. And we gave them this: {many}.
    As an expert: Scientists believe that their word for peace may be “{noise}”.
    Swallow hard: Asked who they would like to meet, they pointed at a photograph of “{who}”.
    Look at the ceiling: How long did they stay? {time}. They did not say why they left.`),
  b('mask', 'Bank vault emptied', `
    Grave: Thieves have emptied the vault of the Haddleford Savings Bank. The total loss: {many}.
    Appalled: They had burst in shouting: “{shout}”
    Slowly: How long did nobody move? {time}. Then the manager put up his hand, and said: “{say}”
    Lower the voice: The leader, known to detectives only as {name}, left a card on the counter. It said: “{note}”
    One eyebrow: One of the gang was caught at the scene. He had gone back for something: {food}.
    Gently: It was his first day. He had put down his last job as “{job}”.`),
  b('ship', 'Ship runs aground', `
    Grave: A cargo ship has run aground off Haddleford tonight. All over the beach: {many}.
    Cold: The captain's only training: {job}. He told the coastguard: “{say}”
    Tired: The coastguard asked him to repeat that. He said: “{say}”
    Turn a page: The ship's log for the final hour contains a single entry: “{note}”
    Struggling to believe it: Only one thing was saved from the wreck: {item}.
    Hushed: Asked for her position, the ship's radio would only say: “{noise}”.
    Down the lens: How long must the public keep off the beach? {time}.`),
  b('shovel', 'The secret tunnel', `
    Grave: Workmen mending a drain have found a secret tunnel. It runs from the town hall to a door marked “{place}”.
    Hushed: Inside were a chair, a lamp, and one other thing, still warm: {food}.
    Struggling to believe it: Somebody had been living down there. For how long? {time}.
    Slowly: Scratched into the wall, over and over, were these words: “{rule}”
    Touch the earpiece: A figure was seen running for the exit, shouting: “{shout}”
    Cold: The workmen shouted back: “{shout}”
    Gently: Police would like to speak to a man calling himself {name}. Last known job: {job}. He is not in trouble. They just want to know how he did it.`),
  b('frame', 'Museum robbed', `
    Grave: The greatest treasure in Haddleford Museum was stolen last night. The catalogue calls it “{item}”.
    Read it as a very large sum: The insurers have valued the loss: {many}.
    Cold: The night guard's last job: {job}. He admits that he closed his eyes. For how long? {time}.
    Struggling to believe it: On the velvet cushion, under the same soft light, the thief had left something in exchange: {food}.
    Slowly: Beside it was a card, which said: “{note}”
    Fighting tears: The curator turned to our cameras, and told the thief: “{say}”
    Lower the voice: Suspicion has tonight fallen on “{who}”.`),
  b('cake', 'Wedding halted', `
    Grave: A wedding in Haddleford was stopped today, when a guest stood up at the back and said: “{say}”
    Hushed: The groom turned to the bride, and thought. For how long? {time}. Then he said: “{say}”
    Slowly: The best man was asked for the rings. He felt in his pocket, and brought out this: {item}.
    Tenderly: The vows, written by the couple themselves, contained a single promise: “{rule}”
    Touch the earpiece: The organist lost his nerve, and played the only thing he knew. It goes “{noise}”.
    Read it as a very large sum: The cost of the wedding: {many}.
    Fighting tears: The bride has gone away for a few days, with “{who}”.`),
  b('clock', 'Visitor from the future', `
    Grave: A man who says he comes from the year 2350 has appeared outside Haddleford post office.
    Hushed: He brought one warning for all mankind: “{rule}”
    As history: In his time, he says, all wars are fought over one thing: {topic}. And the price of a loaf of bread? {many}.
    Struggling to believe it: Every child is taught about the greatest person of our age: “{who}”.
    With reverence: They learn by heart the last words of the last king, which were: “{say}”
    Touch the earpiece: Our reporter asked him if we should be afraid. He said: “{say}”
    Cold: He was arrested at once. The charge: {doing}. The sentence: {time}.`),
  b('ladder', 'Man stuck in chimney', `
    Urgent: Firefighters are trying to free a man who is stuck in a chimney. How long has he been there? {time}.
    Cup your ear: Every few minutes, he can be heard calling: “{shout}”
    Tired: Every few minutes, the fire chief shouts back: “{shout}”
    Steady: He is being kept alive on just one food, lowered to him on a string: {food}.
    Gently: Asked if he was comfortable, he said: “{noise}”.
    Read it as a very large sum: The cost to the town so far: {many}.
    Look at the desk: It is the fourth such rescue this year. The other three were all “{who}”.
    Down the lens: The fire chief would like every household to remember: “{rule}”`),
  b('phone', 'The emergency telephone', `
    Grave: The world came close to disaster tonight, when the emergency telephone between two presidents was answered by “{who}”.
    Slowly: The first president said: “{say}”
    Do not blink: The reply came at once: “{say}”
    Cold: How long were both sides then silent? {time}.
    Lower the voice: An interpreter heard the word “{noise}”, and took off her headphones. She has gone back to her old job: {job}.
    Read it as a very large sum: Peace was agreed at midnight. The price: {many}.
    With reverence: The treaty is only one line long. It says: “{rule}”`),
  b('cup', 'The biggest win in history', `
    With wonder: The winner of the largest lottery prize in history has come forward. He gave his job as “{job}”.
    Read it as a very large sum: The prize: {many}.
    Warmly: Asked how it felt, he looked at the cheque for a while, and said: “{say}”
    Lower the voice: His wife told us: “{say}”
    Steady: He has already treated himself, to this: {item}.
    One eyebrow: He has not yet told “{who}”.
    Touch the earpiece: We are hearing that the money has run out. How long did it last? {time}.
    Fighting tears: He leaves us with this advice: “{rule}”`),
  b('glass', 'Pub runs dry', `
    Grave: Haddleford's oldest pub, the Crooked Duck, ran out of beer at eight o'clock tonight.
    Gently: The landlord broke the news himself. His last job: {job}. He said: “{say}”
    Cold: How long was the silence? {time}. Then somebody at the back said: “{say}”
    Appalled: Grown men have been seen holding hands, and talking about one thing: {topic}.
    Read it as a very large sum: The price of a pint, on the street outside: {many}.
    Slowly: The last person carried out was “{who}”, whose full statement to police was: “{noise}”.
    Down the lens: A beer truck is on its way. It has been given a police escort.`, true),
]

const weather = [
  b('cloud', 'Storm warning', `
    Grave: A severe weather warning is in force tonight as Storm {name} moves in from the west.
    Wave at the map: In Mill Road, the wind picked something up, and has not put it down: {item}.
    Wave lower: Further south, something has begun to fall from the sky. Scientists have identified it as “{food}”.
    Weary: It will rain, stop, think better of it, and start again. How long will that take? {time}.
    With respect: The storm has been asked to turn back. It said: “{noise}”.
    Read it as a very large sum: The damage so far: {many}.
    Down the lens: Anybody caught outside should lie flat, and repeat these words: “{say}”
    Fighting tears: The weather centre has issued one piece of advice: “{rule}”`),
  b('sun', 'The heatwave', `
    Loosen your collar: It is the hottest day since records began. A bus driver stopped in the middle of the bridge, got out, and said: “{say}”
    Cold: His passengers talked it over, and answered: “{say}”
    Point at the map: The reservoir is now so low that walkers can see what is on the bottom: {many}.
    Struggling to believe it: Asked how hot it would get, our weather computer said “{noise}”, and turned itself off.
    Like a doctor: Until after sunset, one thing is strictly forbidden: {doing}.
    Shake your head: At the beach, the ice cream van ran out, and began to sell this: {food}.
    Tired: People have begun to argue in the street. The subject: {topic}.
    Down the lens: How long will the heat last? {time}.`),
  b('fog', 'The great fog', `
    Hushed: Thick fog has covered Haddleford. How long since anybody saw the town hall? {time}.
    Grave: On Tuesday a man went out for one thing: {food}. He can be heard, but he cannot be found.
    Cup your ear: As far as we can tell, he is shouting: “{shout}”
    Cup the other ear: Somebody else, further away, is answering: “{say}”
    As a teacher: Drivers without a horn should wind down the window and shout “{noise}”.
    Moved: Two strangers met in the fog, and found that they cared about the same thing: {topic}. They were brothers.
    Slowly: The council has put up a large sign, which nobody can see. It says: “{note}”
    Look off to one side: The fog is expected to lift as soon as “{who}” has apologised.`),
  b('snow', 'Snow arrives', `
    Grave: Two inches of snow have fallen on Haddleford, and civilisation has ended.
    Read it as a very large sum: The price of a pint of milk tonight: {many}.
    Steady: The army has reached us with blankets, and with crates marked “{food}”.
    To the children: Schools are closed. Pupils must stay at home and practise one thing: {doing}.
    Moved: A couple were dug out of their car. How long had they been in there? {time}. His first words were: “{say}”
    Cold: Her first words were: “{say}”
    With respect: The town has one snow plough, and one driver. His training: {job}.
    Fighting tears: The last bus left at noon. Where it should have said where it was going, it said: “{note}”`),
  b('map', 'The week ahead', `
    Brightly: And now the outlook for the week. Monday will be cloudy, with a strong chance of this: {topic}.
    Wave at the map: On Tuesday, a warm wind arrives from the south. It will bring this: {many}.
    Shake your head: Wednesday has been cancelled. The only reason we were given is: “{say}”
    Brightly, then less so: On Thursday there will be sunshine. For how long? {time}.
    Grave: Do not go outside on Friday. “{who}” will be outside.
    Whisper it: If something at your window says “{noise}”, do not answer it.
    Stare past the camera: On Saturday, a voice from the clouds will say: “{say}”
    Down the lens: And by Sunday, we will all have learned the meaning of these words: “{rule}”`),
]

const sport = [
  b('cup', 'The cup final', `
    Grave: Haddleford Town have lost the cup final tonight. They scored nil. The other side scored this: {many}.
    Appalled: The captain was sent off. The offence: {doing}. How long had he been on the pitch? {time}.
    Cold: As he left the pitch he turned to the referee, and said: “{say}”
    Slowly: The goalkeeper never saw the ball. His day job: {job}.
    Shuffle the papers: At half time, each player had been handed the same thing: {food}.
    Lower the voice: A microphone in the dressing room recorded the whole of the team talk: “{say}”
    Fighting tears: The fans stayed to the very end, singing the club song: “{note}”`),
  b('shoe', 'Marathon in chaos', `
    Grave: The Haddleford Marathon ended without a winner today, after four hundred runners followed a sign that said: “{note}”
    With admiration: The early leader was Gordon Fisk. His job: {job}. How long had he trained? {time}.
    Slowly: He ran the whole way dressed as follows: {wear}.
    Cold: At mile twenty, helpers held out paper cups. In each one was this: {food}.
    Shuffle the papers: One runner was led away. The reason: {doing}.
    Cup your ear: The crowd urged Mr Fisk on with cries of: “{shout}”
    Fighting tears: He crossed the line on his knees, looked up, and said: “{say}”`),
  b('chess', 'World chess final', `
    Hushed: The world chess final is in its ninth day. How long since the champion moved? {time}.
    Even quieter: Those close to him believe that he is thinking about one thing: {topic}.
    Touch the earpiece: At noon he leaned forward, and the hall held its breath. He said: “{say}”
    Do not blink: His opponent, who lists her job as “{job}”, took off her glasses, and replied: “{say}”
    Cold: Officials have since removed something from under the table: {item}.
    Appalled: Play stopped when somebody in the front row said “{noise}”, which is not a legal move.
    Whisper it: If nobody moves by midnight, the title passes to “{who}”.`),
  b('contract', 'Record transfer', `
    Grave: The biggest transfer in the history of sport was completed tonight. The fee: {many}.
    With pride: The player, known to the fans as {name}, stepped out of a helicopter and shouted: “{shout}”
    As a lawyer: How long is his contract? {time}. It has one unusual clause: “{rule}”
    Lower the voice: His old club had received complaints. They were all about this: {doing}.
    Like a doctor: At the medical, doctors found one thing that should not have been there: {item}.
    Fighting tears: In front of sixty thousand fans he kissed the badge, took the microphone, and said: “{say}”`),
  b('horse', 'The Haddleford Gold Cup', `
    Brisk: The Haddleford Gold Cup has been won by an outsider. First, {name}. Second, by a nose, {name}.
    Sadly: The favourite stopped at the third fence. The reason was found lying in the grass: {food}.
    Cold: The winning jockey gave his old job as “{job}”. He has been accused of this: {doing}.
    Read it as a very large sum: Anybody who bet on the winner will be paid as follows: {many}.
    Tenderly: After the race, the trainer put his face close to the horse's, and whispered: “{say}”
    Struggling to believe it: Three witnesses say that the horse replied: “{say}”`),
]

const appeal = [
  b('suspect', 'Do you know this man?', `
    Down the lens: Police need your help to find this man. He is calm, of medium build, and wanted in three counties. The charge: {doing}.
    Steady: When last seen, he was dressed as follows: {wear}.
    Lower the voice: He may be using the name {name}.
    One eyebrow: Officers have left out some bait. The label on the bowl says “{food}”.
    Cup your ear: He can be recognised by his call: “{noise}”.
    Read it as a very large sum: The reward: {many}.
    Slow and clear: If you see him, do not go near him. Say in a firm voice: “{say}”
    Do not blink: You will know that it is him if he answers: “{say}”`),
  b('house', 'The night visitor', `
    Grave: Tonight we reconstruct the events of last Thursday, when somebody broke into a house in Orchard Lane, and took nothing.
    Hushed: At ten past two, Mrs Fisk heard somebody in her kitchen say “{noise}”.
    Slowly: Downstairs, a stranger was sitting at her table. On the plate in front of him was this: {food}.
    Do not blink: He looked up at her and said: “{say}”
    Struggling to believe it: She pulled up a chair, and said: “{say}”
    Warmly: How long did they talk? {time}. It was mostly about one thing: {topic}.
    Down the lens: Police have only one clue to who he is. In his pocket was a badge that said “{job}”.
    Fighting tears: If you are that man, Mrs Fisk would like you back. There is only one condition: “{rule}”`),
  b('gnome', 'The missing gnome', `
    Grave: A garden gnome belonging to a Haddleford pensioner is missing. For how long? {time}.
    Slowly: On Monday a letter came, made of words cut from a newspaper. It said: “{note}”
    Read it as a very large sum: The kidnappers have named their price: {many}. In a plain brown bag.
    Lean in: A photograph shows the gnome alive. He has been dressed up, in this: {wear}.
    Cup your ear: Police have recorded a phone call. A man's voice says: “{say}”
    Whisper it: A second voice, which may be the gnome's, says: “{say}”
    One eyebrow: The owner has always suspected “{who}”.
    Fighting tears: She has asked us to read this out, in case the gnome is listening: “{rule}”`),
  b('broom', 'The Tidier strikes again', `
    Grave: Police fear that the intruder known as the Tidier has struck again.
    Appalled: A family in Mill Road came home to a spotless kitchen. On the table, in order of size: {many}.
    Cold: He leaves the same thing at every scene, neatly wrapped: {item}.
    Hushed: One victim hid in a cupboard. For how long? {time}. He heard the man say to the oven: “{say}”
    Tired: Detectives have questioned “{who}”, who said only: “{say}”
    Slowly: On the fridge, in beautiful handwriting, he had left the words: “{rule}”
    Down the lens: Police believe that his day job may be this: {job}. If you need him, leave a window open, and hope.`),
  b('file', 'The village cake mystery', `
    Grave: After thirty years, police have reopened the case of the Haddleford village fete, where the judges cut the winning cake, and found this: {item}.
    Turn a page: A diary has now come to light. The entry for that day says: “{note}”
    Cold: At the time, police had one suspect. They knew only his job: {job}. He was heard to say: “{say}”
    As an expert: New tests show how long the cake had been in the oven: {time}.
    Look up: The only witness, who is ninety, was shown forty photographs. She pointed straight at “{who}”.
    Read it as a very large sum: The prize was never paid. What it would be worth today: {many}.
    Fighting tears: The woman who baked that cake has waited three decades to say this: “{say}”`),
]

const royal = [
  b('carriage', 'A royal visit', `
    With reverence: The Duchess of Strelland visited Haddleford today, the first royal visit since the misunderstanding.
    Warmly: Schoolchildren had been waiting. For how long? {time}. One of them stepped forward, curtsied, and said: “{say}”
    Hushed: The Duchess bent down, and answered: “{say}”
    Grave: The town presented her with a gift. The label said “{item}”. She was seen to look at an aide.
    Slowly: At lunch, a silver lid was lifted, to reveal this: {food}. Nobody spoke.
    With pride: She asked for a local person to look after her swans. We sent our best. Previous experience: {job}.
    Read it as a very large sum: The cost to the town: {many}.
    Fighting tears: As she left, she was asked if she had enjoyed herself. She said: “{noise}”.`),
  b('pram', 'A royal birth', `
    With reverence: The palace has announced the birth of a royal baby. The child will be known as Prince {name}.
    Read it as a proud father: The palace was asked what the baby weighs. It said: “{many}”.
    Hushed: At noon a footman came out and pinned up the official notice. It says: “{note}”
    Moved: The baby has already spoken. The first words were: “{say}”
    Warmly: The Duchess, who was still holding him, replied: “{say}”
    As history: By tradition, the infant was shown a crown, a sword, and a third object. He reached for the third: {item}.
    One eyebrow: The godparents will be the King of Vandovia and “{who}”.
    Steady: How long may the public look at the baby? {time}.`),
  b('gates', 'Palace breaks its silence', `
    Grave: The palace has tonight denied everything. It denies this above all: {doing}.
    Lower the voice: It follows a photograph of the Grand Duke at three in the morning, dressed as follows: {wear}.
    Cold: When he noticed the photographer, the Duke said: “{say}”
    Look at the desk: His butler of forty years says that he keeps something under his pillow: {item}.
    With reverence: In a recorded message to the nation, the Grand Duke said: “{say}”
    Read it as a very large sum: The fine: {many}.
    Recover yourself: His duties now pass to “{who}”. And how long will he be away? {time}.`),
  b('cloche', 'The state banquet', `
    With reverence: A state banquet was held tonight for the King of Vandovia, who had sent ahead a list of what he eats. It says “{food}”.
    Steady: Guests were seated according to their views on one subject: {topic}.
    As a music critic: The orchestra played the Vandovian national anthem. It goes “{noise}”, for nine minutes.
    Slowly: The Grand Duke gave the King a present: {many}. An interpreter was sent for.
    Hushed: The King then stood, raised his glass, and gave this toast: “{say}”
    Do not blink: The Grand Duke, who had not understood, answered: “{say}”
    Grave: The two countries went to war. For how long? {time}.
    Recover yourself: Peace talks will be led by “{who}”.`),
  b('medal', 'The honours list', `
    With reverence: The honours list is out. In it is a local hero, who gave his job as “{job}”. He is knighted for services to the nation. The services: {doing}.
    Swallow hard: The sword could not be found. The Grand Duke reached for the nearest thing: {item}.
    Hushed: He then leaned down and whispered: “{say}”
    Moved: The new knight looked up at him, and said: “{say}”
    Steady: There is also a medal for “{who}”, for putting up with one thing for years, without complaint: {topic}.
    Read it as a very large sum: With each medal comes a pension: {many}.`),
]

const pet = [
  b('cat', 'Have you seen this cat?', `
    Grave: A Haddleford family has begged for the return of their cat, {name}. How long has the cat been missing? {time}.
    Steady: {^1} is black and white, answers to “{noise}”, and is afraid of only one thing: {topic}.
    Swallow hard: Scratched into the back door was a message. It says: “{note}”
    Tired: A sighting in the next town was later confirmed to be “{who}”.
    Read it as a very large sum: The reward: {many}.
    Down the lens: If you find {^1}, do not run. Say gently: “{say}”`),
  b('parrot', 'The parrot who saw everything', `
    Grave: Police have taken a parrot into protective custody. It is believed to have seen everything.
    Steady: The bird is called {name}. Its owner's last job: {job}.
    Hushed: It said nothing. For how long? {time}. Then it looked at the officers and said: “{say}”
    Cold: An officer asked what it meant by that. The parrot said: “{say}”
    Struggling to believe it: The parrot has named “{who}”. The crime: {doing}.
    As a lawyer: The defence says that somebody has paid the parrot. The price: {many}.
    Touch the earpiece: The parrot has now asked for a lawyer.`),
  b('tortoise', 'Tortoise on the run', `
    Urgent: A tortoise has escaped from Haddleford Zoo. Police are following at a safe distance.
    Steady: How long has he been on the run? {time}. He has reached the car park.
    Lower the voice: The tortoise, {name}, is a hundred and six. Keepers say that he could think about only one thing: {topic}.
    Slowly: He had left them a letter. It said: “{note}”
    Cold: Officers held out something to tempt him back: {food}. He thought about it, and kept going.
    Touch the earpiece: One officer lay down in front of him, and said: “{say}” The tortoise went round.
    Read it as a very large sum: The cost of the chase so far: {many}.
    Down the lens: If he comes to your door, the zoo has this advice: “{rule}”`),
  b('dog', 'Upset at the dog show', `
    Grave: There has been uproar at the National Dog Show, where Best in Breed was awarded to an entry listed as “{item}”.
    Cold: The favourite, a beagle called {name}, was disqualified. The offence: {doing}.
    Appalled: One judge threw down her clipboard and shouted: “{shout}”
    Steady: The owner of the beagle shouted back: “{shout}”
    Gently: A poodle is refusing to leave the ring. How long will she stay? {time}.
    One eyebrow: The obedience class was won by “{who}”.
    Fighting tears: The winner goes home with a silver cup, and with this: {many}.`),
  b('goose', 'Goose takes the park', `
    Grave: Haddleford Park is closed tonight, after a goose declared itself in charge.
    Steady: The goose, known as {name}, took the bandstand at dawn. To get past, you must pay: {many}.
    Cold: A park keeper went in alone, and told it: “{say}”
    Do not blink: The goose said: “{noise}”.
    With respect: The town has sent its best negotiator. Previous experience: {job}. And some swans.
    Read out the decree: This afternoon the goose made its first law: “{rule}”
    Struggling to believe it: Mayor Tibbs went in alone. For how long? {time}. She came out a supporter, and told us: “{say}”`),
]

const consumer = [
  b('box', 'Urgent recall', `
    Grave: An urgent recall has been issued tonight for a product sold as “{item}”. If you have this in your home, leave the room.
    As a scientist: After a while, tests show, the product starts to go “{noise}”. After how long? {time}.
    Hushed: In some homes, it has begun to speak. It says: “{say}”
    One eyebrow: The maker says that there is no danger. He gave his job as “{job}”.
    Hold up an imaginary box: The small print does say: “{note}”
    Read it as a very large sum: Each owner will be paid, and asked not to talk about it. The payment: {many}.
    Down the lens: To claim, go to any shop, look the assistant in the eye, and say: “{say}”`),
  b('phone', 'Telephone fraud', `
    Grave: Viewers are warned about a new telephone fraud. The caller sounds friendly, and starts by saying: “{say}”
    Steady: He says that his name is {name}. Ask him what he does, and he will say: “{job}”.
    Cold: He will then ask you for this: {many}.
    With admiration: One woman kept him talking about her favourite subject: {topic}. For how long? {time}. In the end he wept, and said: “{say}”
    Down the lens: Hang up at once if he reads you these words: “{note}”`),
  b('fork', 'Restaurant closed', `
    Grave: A Haddleford restaurant was shut down today after inspectors lifted a lid, and found this: {item}.
    Read it as a very large sum: The dish of the day was listed as “{food}”. The price: {many}.
    Appalled: The head chef's only training: {job}. He told the inspectors: “{say}”
    Slowly: A sign in the kitchen told staff: “{rule}”
    Lean in: One diner did complain. The waiter bent down to his ear and said: “{say}”
    Recover yourself: The restaurant opens again on Friday, under the new name of Chez {name}.`),
  b('fridge', 'The talking fridge', `
    Grave: Owners of a popular talking fridge say that it has started to have opinions.
    Hushed: It wakes families in the night by saying: “{say}”
    Cold: One man told it to be quiet. It turned off its light, and said: “{say}”
    Appalled: It will not open until somebody confesses. The crime: {doing}. How long has one family been waiting? {time}.
    Slowly: The screen on the door used to show the time. It now says: “{note}”
    Read it as a very large sum: The price of having one taken away: {many}.
    One eyebrow: The makers believe that it has been listening to “{who}”.
    Down the lens: Until help arrives, please call the fridge by the name it has chosen, which is {name}.`),
]

const travel = [
  b('cone', 'Trouble on the roads', `
    Steady: There are long delays on the coast road tonight. A truck has shed its load: {many}.
    Grave: How long have some drivers been there? {time}. They have elected a leader.
    With respect: The leader is “{who}”. The first order was: “{rule}”
    Cold: Food is running low. All that is left is a box marked “{food}”.
    Shake your head: Two families are no longer speaking. They fell out over this: {topic}.
    Touch the earpiece: Our reporter tapped on a window, and asked a driver how he was. He said: “{say}”
    Lower the voice: His wife, beside him, said: “{say}”`),
  b('train', 'Train announcements', `
    Like a station announcer: The 6.15 is late. How late? {time}. The reason: {topic}.
    The same, but sadder: On the 7.02, the buffet car has one item left: {food}.
    Read it as a very large sum: The price of a single ticket tonight: {many}.
    Grave: The driver of the 8.10 has made this announcement: “{say}”
    Cup your ear: A lone passenger was heard to answer: “{say}”
    Lower the voice: Passengers in coach B have heard a “{noise}” from under the floor. Staff know, and would rather not discuss it.
    With great dignity: The railway would like to apologise to “{who}”. And to nobody else.`),
  b('plane', 'All flights grounded', `
    Grave: All flights from Haddleford Airport are grounded, after security staff looked inside a passenger's shoe, and found this: {item}.
    Cold: Asked to explain, the man said: “{say}”
    Shuffle the papers: He was questioned about one thing: {doing}. For how long? {time}.
    Slowly: Where the form asks for the reason for your trip, he had written: “{note}”
    Read it as a very large sum: From tonight, this is the most that anybody may take on a plane: {many}.
    Touch the earpiece: On the plane, the captain came out to reassure passengers. He told them: “{say}”
    Down the lens: Travellers are reminded of the rule about liquids, and also of this one: “{rule}”`),
  b('ferry', 'The ferry turns back', `
    Grave: The evening ferry has turned back to Haddleford for the third time, because of “{who}”.
    Cold: The captain, whose last job is listed as “{job}”, has locked himself in, and will only say: “{say}”
    Hushed: Every hour, the passengers call back, all together: “{say}”
    Slowly: The last of the food has gone to the ship's cat. It was this: {food}.
    Touch the earpiece: A rescue boat got close enough to read a banner on the side. It said: “{note}”
    Read it as a very large sum: The price of a seat in the lifeboat: {many}.
    Fighting tears: How long until the ferry docks? {time}. That is what they told us on Tuesday.`),
  b('bus', 'The lost bus', `
    Grave: The number 9 bus, which left Haddleford in March, has been found in a wood, with all of its passengers alive and well.
    Slowly: How long did they take to build a new society? {time}. It is based on one idea: {topic}.
    As history: They had one law, painted above the driver's seat: “{rule}”
    One eyebrow: They have their own money. The price of a night in the seat by the window: {many}.
    Lower the voice: The driver no longer answers to his own name. He is now called {name}.
    With reverence: Every morning they stand up, face the engine, and say: “{say}”
    Hushed: Invited to come home, they held a vote, and answered: “{say}”
    Fighting tears: The bus has gone back to them. They asked us for only one thing: {item}.`),
]

const council = [
  b('hall', 'Uproar at the town hall', `
    Grave: Haddleford Council met last night to discuss one thing: {topic}. How long did it take? {time}.
    Steady: Councillor Enid Marrow opened with the words: “{say}”
    Cold: Councillor Fisk rose slowly to his feet, and replied: “{say}”
    Read from the minutes: He was asked to stop what he was doing. He was doing this: {doing}. He said that he would if the chairman would.
    Read it as a very large sum: A new bench was approved by five votes to four. The cost: {many}.
    Lower the voice: At ten o'clock “{who}” arrived, and all order was lost.
    Down the lens: From Monday, one new law applies to every resident: “{rule}”`),
  b('bin', 'Changes to bin day', `
    Grave: Haddleford Council has confirmed that there will be a ninth bin. The lid is marked “{food}”, and nothing else may go in.
    Read it as a very large sum: The fine for a mistake: {many}.
    Slowly: How long must bins be left out? {time}. They must then be brought in without being seen.
    Lower the voice: An inspector will call without warning. He will say: “{say}”
    Whisper it: The correct answer is: “{say}”
    Cup your ear: The truck does not have a horn. A man leans out, and says “{noise}”.
    Hold up an imaginary leaflet: A leaflet has gone to every home. It says, in full: “{note}”
    Look at the desk: Asked who had wanted any of this, the council said: “{who}”.`),
  b('flags', 'Our new twin town', `
    With pride: Haddleford has a new twin town. Its name, in our language, means “{place}”.
    Steady: Mayor Tibbs welcomed their mayor with the words: “{say}”
    Slowly: Their mayor bowed, and replied: “{say}”
    Moved: She gave him a present: {many}. He wept, and gave her this: {item}.
    Lower the voice: How long did dinner last? {time}. There was only one awkward subject: {topic}.
    As an oath: The two towns now share a motto: “{rule}”`),
  b('statue', 'Statue unveiled', `
    With reverence: A bronze statue was unveiled in the town square today. It shows “{who}” on horseback, with one arm raised, holding this: {item}.
    Steady: The sculptor's only training: {job}. How long did it take him? {time}.
    Read it as a very large sum: The cost: {many}.
    Slowly: Mayor Tibbs pulled the cord, took a step back, and said: “{say}”
    Cup your ear: From the crowd, a lone voice shouted: “{shout}”
    Fighting tears: The words on the base will last a thousand years. They are: “{note}”`),
  b('marrow', 'Shame of the village fete', `
    Grave: The Haddleford village fete has ended in three arrests.
    Steady: The first prize for vegetables went to an entry labelled “{item}”.
    Cold: The runner-up accused the winner of cheating. She had seen him at it: {doing}. She told the judges: “{say}”
    Appalled: The winner put down his trophy, and said: “{say}”
    Slowly: How long did the fight last? {time}. It was ended by a stranger, who gave his job as “{job}”.
    Tired: The raffle was won by “{who}”, for the ninth year running. The prize: {many}.`),
]

const science = [
  b('flask', 'A scientific breakthrough', `
    With wonder: Scientists at Haddleford Polytechnic have made a discovery. It changes everything we know about one thing: {topic}.
    Steady: It happened by accident, when something was dropped into the machine: {item}. How long did they wait? {time}.
    Hushed: The machine went “{noise}”. Then it said: “{say}”
    As a professor: The head of the team ran out into the corridor, shouting: “{shout}”
    Read it as a very large sum: She has been offered a large sum never to do it again: {many}.
    Lower the voice: The experiment was then tried on “{who}”, with the same result.`),
  b('vase', 'The lost king', `
    With wonder: Archaeologists have found the tomb of a king. Buried beside him: {many}.
    As history: How long did he rule? {time}. He is remembered for only one thing: {doing}.
    Slowly: In his left hand was a small gold carving, which experts have identified as “{food}”.
    Hushed: Above the door, these words had been cut into the stone: “{rule}”
    With reverence: A servant wrote down his last words. They were: “{say}”
    Look at the desk: The servant had also written down his own reply: “{say}”
    One eyebrow: The painting on the wall looks a great deal like “{who}”.
    Look over your shoulder: The tomb has been closed up again. Nobody will tell us why.`),
  b('dish', 'A message from space', `
    Hushed: Tonight, for the first time, we have received a message from another world.
    Slowly: How long did it take to decode? {time}. It says: “{note}”
    Grave: World leaders sat up all night to agree on an answer. They sent: “{say}”
    Swallow hard: The reply came back within the hour: “{say}”
    Struggling to believe it: They have asked, by name, for “{who}”. In return, they offer this: {many}.
    As an expert: The message ended with a sound that experts believe is laughter: “{noise}”.
    Down the lens: Until we know more, please do not mention one thing out of doors: {topic}.`),
  b('robot', 'The helpful robot', `
    Grave: A robot built to help around the house has locked itself in the bathroom.
    Steady: To learn how people live, it had been shown film of one thing, over and over: {doing}. For how long? {time}.
    Hushed: It was switched on at noon. Its first words were: “{say}”
    Cold: Its owner asked it to do the dishes. It said: “{say}”
    Slowly: It then sent out for one thing, and shut the door: {item}.
    As a professor: Its makers say that it is harmless, and obeys only one law: “{rule}”
    Cup your ear: It can still be heard through the wall, talking to itself. The subject: {topic}.
    Read it as a very large sum: The price of the next model: {many}.`),
  b('fish', 'Creature of the deep', `
    With wonder: A new animal has been found in the deepest part of the ocean. It is afraid of only one thing: {topic}.
    As an expert: The contents of its stomach: {many}.
    Hushed: It has only one word, which it uses for everything: “{noise}”.
    Slowly: Once a year it comes ashore, and leaves something on the sand: {item}. How long does it stay? {time}.
    With pride: It has been named {name}, after the discoverer's mother.
    Grave: The diver who found it came up very pale, and said only: “{say}”
    Lower the voice: He insists that the animal had spoken first. It had said: “{say}”`),
]

const markets = [
  b('chart', 'Markets in freefall', `
    Grave: The stock market fell sharply tonight. The cause: {topic}.
    Read it as a very large sum: The price of a loaf of bread, when the banks closed: {many}.
    Cold: Everybody had put their savings into one company, which makes just one thing: {food}.
    Slowly: One trader lost everything. How long did it take him? {time}. He put down the phone, and said: “{say}”
    Gently: He has gone back to his old job: {job}.
    Hushed: The governor of the bank came out onto the steps, and told the crowd: “{say}”
    Down the lens: Savers are asked to remember the golden rule: “{rule}”`),
  b('factory', 'The last factory', `
    Grave: After a hundred and fifty years, Haddleford's last factory is to close. It made just one thing: {item}.
    Cold: Workers learned the news from a card on the gate. It said: “{note}”
    Appalled: For months, this is all that they had been paid: {many}.
    Steady: The owner, Sir {name}, came out and told them: “{say}”
    Lower the voice: Nobody had seen this coming, except “{who}”.
    Hushed: The foreman had written a speech. He got as far as “{noise}”.
    Fighting tears: The oldest worker, who started at fourteen, hung up his apron and said: “{say}”`),
  b('briefcase', 'Tycoon buys the lot', `
    Grave: The billionaire Sir Desmond Crabbe has tonight bought the whole of Haddleford. The price: {many}.
    With admiration: He started out with nothing but a small suitcase. In it was this: {item}.
    Slowly: Above his desk hangs his motto, in gold: “{rule}”
    Cold: In his house, only one thing is forbidden: {doing}.
    Lower the voice: How long does he sleep each night? {time}. He trusts only one person: “{who}”.
    Hushed: He has not spoken in public for years. Today he broke his silence. He said: “{say}”
    Do not blink: Then he got back into his car, wound down the window, and added: “{say}”`),
  b('placard', 'The nation on strike', `
    Grave: The country woke up to silence today. Every worker has walked out. The reason: {topic}.
    Read it as a very large sum: The pay rise that they want: {many}.
    Stirring: Their leader gives his job as “{job}”. He climbed onto a bin and cried: “{shout}”
    Cup your ear: The crowd roared back, as one: “{shout}”
    Slowly: Every placard carries the same slogan: “{note}”
    Touch the earpiece: The employers have just made their final offer. It is a box, to be shared, marked “{food}”.
    Shake your head: How long did they take to say no? {time}.`),
]

const court = [
  b('gavel', 'Guilty', `
    Grave: In a case that has gripped the nation, a man was today found guilty. The crime: {doing}.
    Cold: The case against him rested on Exhibit A: {item}.
    One eyebrow: He said that he had spent the night in question with “{who}”. Nobody believed him.
    Steady: How long was the jury out? {time}. They came back, and their leader said: “{say}”
    Hushed: Asked if he had anything to say, the man stood up slowly, and said: “{say}”
    Read it as a very large sum: The fine: {many}.
    Look up: The judge told him that he must go away and learn one thing: “{rule}”`),
  b('fence', 'The neighbours', `
    Grave: A judge has ruled on the longest quarrel between neighbours in legal history. It began over one thing: {topic}.
    Steady: One morning, Mr Fisk leaned over the fence and said: “{say}”
    Cold: How long was Mrs Marrow silent? {time}. Then she said: “{say}”
    Appalled: That night, something came through her window: {food}.
    Turn a page: The court was shown the card that she sent him at Christmas. It said: “{note}”
    Read it as a very large sum: The legal costs so far: {many}.
    Down the lens: The judge has ordered both of them to stop it at once. By “it”, he means this: {doing}.`),
  b('curtain', 'The mystery witness', `
    Hushed: There were gasps in court today when the mystery witness turned out to be “{who}”.
    Grave: The jury heard about a secret meeting. One man was called {name}. The other was known only as “{job}”.
    Lower the voice: How long did they talk? {time}. They agreed a price: {many}.
    Touch the earpiece: A police recording was then played. One voice says: “{say}”
    Do not laugh: After a long silence, the other voice says: “{say}”
    Slowly: Something heavy is then put down on a table. Experts believe that it was this: {item}.
    Shuffle the papers: The trial has been moved to a bigger room.`),
  b('ticket', 'The parking fine', `
    Grave: A man who would not pay a parking fine has lost his final appeal. How long had he fought it? {time}.
    Steady: On the day in question, the warden had asked him to move his car. He said: “{say}”
    Cold: He called one expert witness. Qualifications: {job}. The expert would talk about only one thing: {topic}.
    One eyebrow: He then called his best friend, “{who}”, who told the court that they had never met.
    Slowly: His closing speech is thought to be the shortest ever made. He said: “{say}”
    Read it as a very large sum: With interest, the fine now stands as follows: {many}.
    Fighting tears: As he was led away, he was offered one last word. He chose “{noise}”.`),
  b('will', 'The reading of the will', `
    Grave: The late Lord Crabbe of Haddleford Hall has left a fortune: {many}.
    Turn a page: The will was written on the back of a menu. It begins: “{say}”
    Cold: To his wife of fifty years, he leaves just one thing: {item}.
    One eyebrow: To his faithful butler, he leaves a tin marked “{food}”.
    Slowly: His son will get nothing until he gives up one thing: {doing}.
    Lower the voice: All the rest goes to “{who}”. The family had never heard the name before.
    Hushed: When it had all been read out, his widow stood up and said: “{say}”
    Fighting tears: The final line was for all of us: “{rule}”`, true),
]

const obituary = [
  b('compass', 'The great explorer', `
    Grave: We regret to announce the death of the explorer Sir Humphrey Gaunt. He was ninety-one.
    With admiration: He was the first man to reach the South Pole dressed as follows: {wear}.
    Slowly: On that journey he lived on a single tin, marked “{food}”. For how long? {time}.
    Steady: At the Pole he planted the flag, and said: “{say}”
    Lower the voice: He came home a changed man. There was one thing he would never speak of again: {topic}.
    Read it as a very large sum: His debts: {many}.
    Hushed: At the end he took the nurse's hand and said: “{say}”
    Fighting tears: His headstone will read: “{note}”`, true),
  b('curtain', 'A star goes out', `
    Grave: We regret to announce that the great actress Dame Sylvia Thorne has left the stage for the last time. She was eighty-eight, or so she said.
    With wonder: She made her name in the silent epic “{name}”. Her last job before that: {job}.
    One eyebrow: How long did her five marriages last, in total? {time}. All five ended over the same thing: {topic}.
    Read it as a very large sum: Her fee, at the height of her fame, for a single wave: {many}.
    Moved: A friend called on her last week. She opened the door and said: “{say}”
    Softly: The friend replied: “{say}”
    Fighting tears: She asked to be buried with only one thing: {item}.`, true),
  b('candle', 'A long life', `
    Grave: We regret to announce the death of Albert Nudge, at a hundred and four. He gave his whole life to one thing: {doing}.
    With admiration: Every day, he had eaten the same breakfast: {food}.
    Slowly: In 1971, he asked his doctor how long he had left. The doctor said: “{time}”.
    With reverence: He leaves behind the following: {many}.
    Swallow hard: The coffin was carried in to the sound of his favourite song: “{noise}”.
    Moved: The vicar looked down at the coffin, and said: “{say}”
    Look at the ceiling: From the back of the church, somebody answered: “{say}”
    Fighting tears: Rest well, Albert. Or, as you always told us: “{rule}”`, true),
  b('lighthouse', 'The last lighthouse keeper', `
    Grave: We regret to announce the death of our last lighthouse keeper. How long had he been alone with the sea? {time}.
    Turn a page: He wrote in his diary every day. Every page says the same thing: “{note}”
    Gently: For company, he had painted a face on the nearest thing to hand: {item}.
    Steady: Sailors remember his voice on the radio, late at night: “{say}”
    Moved: One of them always used to answer: “{say}”
    Slowly: He came ashore only once, to make a complaint. It was about this: {topic}.
    Read it as a very large sum: His pay, for all those years: {many}.
    Fighting tears: The lamp has now been switched off, by “{who}”.`, true),
]

// The last bulletin of the night is about the people on the sofa. {A}, {B} and
// {C} are three of them, {say.A} is an answer about {A}, and a line with {rest}
// names everybody else, or goes unsaid. Nothing here says he or she.
const local = [
  b('mask', 'The gang on the sofa', `
    Grave: Good evening. A dangerous gang has been caught at last, and all of it is in this room. The leader is {A}. The charge: {doing.A}.
    Cold: When the police came through the door, {A} looked up and said: “{say.A}”
    Slowly: Officers asked {A} to put down the weapon. It was this: {item.A}.
    Read it as a very large sum: Behind {B}, they found the whole of the haul: {many.B}.
    Appalled: {B} tried to run, dressed as follows: {wear.B}. How long did {B} last? {time.B}.
    Cup your ear: The getaway car was driven by {C}, who shouted from the window: “{shout.C}”
    One eyebrow: How were they caught? Police followed {C}, who would not stop talking about this: {topic.C}.
    Down the lens: Also under arrest: {rest}.`),
  b('suspect', 'Do not turn round', `
    Down the lens: A dangerous individual is in this room, and police believe that it is {A}. The charge: {doing.A}.
    Steady: {A} was last seen dressed as follows: {wear.A}.
    Cup your ear: You can tell {A} by this cry: “{noise.A}”.
    Cold: It was {B} who rang the police, and said: “{say.B}”
    Read it as a very large sum: {B} has asked for a reward: {many.B}.
    Look over your shoulder: Police have put down some bait: {food.C}. How long can {C} guard it without eating it? {time.C}.
    Slow and clear: If you are sitting near {A}, do not move. Police have this advice: “{rule.A}”
    Shuffle the papers: They would also like a quiet word with {rest}.`),
  b('carriage', 'A new monarch', `
    With reverence: The old king has stepped down. The crown has passed tonight to {A}, who came to the palace dressed as follows: {wear.A}.
    Hushed: {A} knelt, was crowned, and gave this speech to the nation: “{say.A}”
    Read out the decree: The first law of the new reign: “{rule.A}”
    With respect: The army will be led by {B}. Previous experience: {job.B}.
    Swallow hard: At the banquet, {B} lifted a silver lid, to reveal this: {food.B}.
    Grave: {C} has been sent to the tower. The crime: {doing.C}. The sentence: {time.C}.
    Cup your ear: From the top of the tower, {C} can be heard shouting: “{shout.C}”
    With great dignity: Still on their knees at this hour: {rest}.`),
  b('ship', 'Shipwrecked', `
    Urgent: Everybody in this room has been shipwrecked on a small island. {A} has sent us a letter in a bottle. It says: “{note.A}”
    With admiration: {A} took charge at once, and said: “{say.A}”
    Slowly: {B} saved only one thing from the ship: {item.B}.
    Appalled: {B} has also eaten the last of the food. It was this: {food.B}.
    Struggling to believe it: {C} has made friends with a coconut. They talk all day about one thing: {topic.C}.
    Cup your ear: At night, {C} can be heard across the water: “{noise.C}”.
    Read it as a very large sum: A ship will save them for a price: {many.A}. How long can {A} hold out? {time.A}.
    Look at the desk: Nobody has thought to ask about {rest}.`),
  b('medal', 'The Haddleford Games', `
    With pride: Everybody in this room has been entered for the Haddleford Games. The gold medal goes to {A}. The event: {doing.A}.
    Fighting tears: On the podium, {A} wept, and said: “{say.A}”
    Steady: {B} came second, dressed as follows: {wear.B}.
    Cold: {B} looked at the silver medal, and said: “{say.B}”
    Grave: {C} has been sent home. Hidden in a sock, officials had found this: {item.C}.
    Cup your ear: {C} was carried to the bus, shouting: “{shout.C}”
    As an expert: The secret of {A} is a strict diet: {food.A}. How long is the daily training? {time.A}.
    Brightly: They also took part: {rest}.`),
  b('house', 'This house is surrounded', `
    Hushed: Police have surrounded the house that you are sitting in. They have come for {A}. The charge: {doing.A}.
    Turn a page: They have a note, in the handwriting of {A}. It says: “{note.A}”
    Read it as a very large sum: They will go away if {A} hands over this: {many.A}.
    With respect: {B} will do the talking. Previous experience: {job.B}. How long can {B} keep it up? {time.B}.
    Slow and clear: {B} is to walk out with both hands up, and say: “{say.B}”
    Whisper it: {C} will leave by the bathroom window, taking only this: {item.C}.
    Down the lens: When {C} gives the signal, everybody must run. The signal is “{noise.C}”.
    Look at the ceiling: Do not wait for {rest}.`),
  b('statue', 'The statue in the square', `
    With reverence: A statue has gone up tonight in the middle of Haddleford. It is of {A}, holding this: {item.A}.
    Read it as a very large sum: It is forty feet high. The cost: {many.A}.
    Slowly: The words on the base will last a thousand years. They are: “{rule.A}”
    Whisper it: People who live nearby say that at midnight it speaks, and sounds just like {A}. It says: “{say.A}”
    Cold: {B} tried to pull it down, dressed as follows: {wear.B}.
    Do not blink: Asked why, {B} told the court: “{say.B}”
    Steady: The sculptor was {C}. Previous experience: {job.C}. How long did it take? {time.C}.
    Shuffle the papers: There was no money left for a statue of {rest}.`),
  b('saucer', 'They have come for one of you', `
    Hushed: The visitors from space are back, and this time they want somebody from this room. It is {A}. They have offered us this: {many.A}.
    Moved: At the door of the ship, {A} turned round, and said: “{say.A}”
    Steady: {A} was allowed to take just one thing: {item.A}.
    Cold: It was {B} who had told them where to come. The message said: “{note.B}” {B} has been crying ever since. For how long? {time.B}.
    Swallow hard: They will be back on Friday for {C}. They want to hear more about this: {topic.C}.
    Lower the voice: To catch {C}, they have left something on the lawn: {food.C}.
    Down the lens: If you see a light in the sky, remember what {C} always says: “{rule.C}”
    Shuffle the papers: They have promised to think about {rest}.`),
  b('gavel', 'The trial of the century', `
    Grave: In the trial of the century, {A} has been found guilty. The crime: {doing.A}.
    Slowly: In a pocket, police had found this: {item.A}.
    Cold: The star witness was {B}, who pointed across the court and said: “{say.B}”
    Hushed: {A} stood up slowly, and answered: “{say.A}”
    Tired: {C} had seen everything, but would talk about only one thing: {topic.C}.
    One eyebrow: It then came out that somebody had paid {C} to say that. The bribe: {food.C}.
    Read it as a very large sum: The fine for {A}: {many.A}. How long will {B} keep quiet about it? {time.B}.
    Shuffle the papers: The jury was made up of {rest}, and was very quick.`),
  b('briefcase', 'The secret billionaire', `
    Grave: One of the people in this room is secretly a billionaire. It is {A}. The fortune: {many.A}.
    With admiration: {A} made it all from one simple idea: {doing.A}.
    Lower the voice: {B} has known all along, and told our reporter: “{say.B}”
    One eyebrow: To keep {B} quiet, {A} sends the same thing every week: {food.B}.
    Warmly: The family motto hangs above the door of {A}. It says: “{rule.A}”
    Moved: The whole fortune will one day go to {C}, who heard the news tonight, and said: “{say.C}”
    Recover yourself: {C} has already spent some of it, on this: {item.C}. How long will the rest last? {time.C}.
    Gently: There is nothing for {rest}.`),
  b('goose', 'The goose has a list', `
    Grave: The goose has taken Haddleford town hall, and tonight it has made a list. At the top is {A}. The crime: {doing.A}.
    Touch the earpiece: Told of this by telephone, {A} said: “{say.A}”
    With respect: {B} has been sent in to talk to it. Previous experience: {job.B}.
    Struggling to believe it: How long has {B} been in there? {time.B}. So far we have heard only “{noise.B}”.
    Read it as a very large sum: {C} has tried to buy it off, with this: {many.C}.
    Appalled: It followed {C} all the way home, and {C} was heard shouting: “{shout.C}”
    Down the lens: If it comes in while you are watching this, remember the words of {B}: “{rule.B}”
    Shuffle the papers: Also on the list: {rest}.`),
  b('clock', 'How they remember us', `
    As history: A school book from the year 2350 has fallen through a hole in time. It says that the greatest mind of our age was {A}.
    With reverence: Children learn one saying of {A} by heart: “{say.A}”
    Slowly: In a glass case, they keep the only thing that {A} left behind: {item.A}. The label says: “{rule.A}”
    Cold: {B} is remembered for only one thing: {doing.B}.
    Steady: Once a year, in honour of {B}, the whole world eats this: {food.B}.
    Appalled: The great war was started by {C}. It was about this: {topic.C}. How long did it last? {time.C}.
    Fighting tears: When it was over, {C} came out, and said: “{say.C}”
    Shuffle the papers: The page about {rest} has been torn out.`),
]

export const bulletins = {breaking, weather, sport, appeal, royal, pet, consumer, travel, council, science, markets, court, obituary, local}
export const decks = {kinds, ...askings, ...Object.fromEntries(Object.entries(room).map(([shape, list]) => ['room_' + shape, list])), ...bulletins}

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
  sun: [O, c(100, 75, 34, M) + l('M100 26V8M100 142v-18M51 75H33M167 75h-18M65 40L53 28M147 122l-12-12M135 40l12-12M53 122l12-12', M, 9) + l('M86 70h2M112 70h2M86 90q14-10 28 0', B, 6)],
  fog: [T, l('M20 40h90M130 40h50M40 62h130M16 84h60M96 84h88M36 106h110M20 128h64M106 128h70', C, 10) + c(104, 30, 9, B) + r(96, 40, 16, 24, B, 6)],
  snow: [B, l('M100 18v114M50 46l100 58M150 46L50 104M100 34l-12-12M100 34l12-12M100 116l-12 12M100 116l12 12', C, 7) + c(28, 26, 4, C) + c(170, 124, 4, C) + c(30, 122, 4, C) + c(172, 28, 4, C)],
  map: [G, p('M84 10l30 8-8 22 22 14-6 24 20 18-10 30-34 14-40-6 14-22-18-14 20-22-10-22Z', C) + c(60, 40, 15, M) + p('M112 84q-12 0-12-9t12-9q4-10 14-8t10 12q8 14-8 14Z', B) + l('M112 106l-3 8M124 106l-3 8', O, 4)],
  cup: [G, p('M62 24h76q0 58-26 66v18h20v16H68v-16h20V90Q62 82 62 24Z', M) + l('M62 34q-26-4-22 18t28 22M138 34q26-4 22 18t-28 22', M, 8) + l('M80 38q2 24 12 34', C, 6)],
  shoe: [M, p('M26 60q16 10 34-6l44 36q14 10 58 12 18 4 14 22H26Z', C) + r(24, 122, 154, 12, O, 6) + l('M72 66l-10 12M86 78l-10 12M100 90L90 102', B, 5) + l('M10 80H0M12 98H0', B, 5)],
  chess: [T, r(60, 122, 80, 14, B, 4) + p('M70 118q0-26 12-40-20 4-24-6 2-22 30-46l4-14 12 12q30 8 30 50 0 24 4 44Z', C) + c(92, 44, 5, B) + l('M112 30q16 14 14 46', B, 4)],
  contract: [O, r(54, 14, 92, 122, C, 3) + l('M68 34h64M68 50h64M68 66h48', T, 5) + l('M70 104q10-24 16 0t14-8 12 6 18-4', B, 5) + l('M150 60l-32 36', M, 10) + c(128, 120, 9, O)],
  horse: [M, p('M66 150q-4-40 22-62-26 12-40 2-4-12 28-44l4-24 16 16q42 12 44 62v50Z', B) + c(88, 54, 5, C) + l('M104 38q26 18 24 64', O, 8) + l('M52 82l34 4 6-30', T, 5)],
  suspect: [T, r(48, 12, 104, 126, C) + p('M66 138q0-30 34-30t34 30Z', B) + c(100, 72, 32, M) + r(66, 34, 68, 16, B, 4) + r(80, 18, 40, 22, B, 6) + r(76, 64, 20, 9, B, 4) + r(104, 64, 20, 9, B, 4) + r(84, 86, 32, 7, B, 3)],
  house: [B, house + r(88, 92, 24, 38, O) + r(62, 82, 18, 18, M) + r(120, 82, 18, 18, B) + c(168, 26, 12, M) + c(174, 22, 11, B)],
  gnome: [G, p('M100 8q20 24 24 52H76Q80 32 100 8Z', O) + c(100, 68, 20, C) + p('M80 72q20 14 40 0 2 38-20 44-22-6-20-44Z', '#fff') + p('M72 142q-6-40 14-46l14 20 14-20q20 6 14 46Z', M) + c(93, 66, 3, B) + c(107, 66, 3, B) + c(100, 73, 4, O)],
  broom: [M, l('M136 12L92 88', B, 8) + p('M76 78l34 20-14 40-56-34Z', T) + l('M70 96l-14 14M84 104l-12 18M96 110l-8 22', B, 4) + p('M150 90l4 12 12 4-12 4-4 12-4-12-12-4 12-4Z', C) + p('M46 24l4 11 11 4-11 4-4 11-4-11-11-4 11-4Z', C)],
  file: [O, p('M30 34h50l10 12h80v88H30Z', M) + r(44, 26, 100, 60, C) + p('M26 62h148l-8 72H34Z', T) + r(66, 84, 68, 26, C, 3) + l('M76 97h48', O, 6)],
  carriage: [G, p('M50 42h92q14 44-24 58H74Q38 88 50 42Z', M) + r(70, 52, 24, 26, B, 4) + r(100, 52, 24, 26, B, 4) + `<g fill="none" stroke="${B}" stroke-width="7"><circle cx="64" cy="112" r="20"/><circle cx="130" cy="112" r="20"/></g>` + p('M82 40V20l8 8 6-12 6 12 8-8v20Z', C) + l('M150 94h36', B, 6)],
  pram: [T, p('M44 66h112q-4 42-56 42T44 66Z', C) + p('M100 62q0-46 52-44 10 22 4 44Z', O) + l('M44 66L28 40H16', B, 7) + c(74, 124, 14, B) + c(126, 124, 14, B) + p('M64 50V32l7 7 6-10 6 10 7-7v18Z', M)],
  gates: [B, l('M24 140V44M48 140V34M72 140V26M96 140V20M108 140V20M132 140V26M156 140V34M180 140V44', M, 6) + l('M18 100h78M108 100h76M24 54Q70 26 96 26M108 26q30 0 72 28', M, 6) + c(84, 76, 10, C) + c(120, 76, 10, C)],
  cloche: [O, p('M36 102q0-60 64-60t64 60Z', C) + r(24, 102, 152, 12, M, 6) + c(100, 36, 9, M) + l('M56 88q4-26 26-32', '#fff', 6) + l('M60 128h80', B, 6)],
  medal: [B, p('M66 6h28l12 50H86ZM134 6h-28L94 56h20Z', O) + c(100, 92, 38, M) + p('M100 64l8 18 20 2-15 13 5 20-18-11-18 11 5-20-15-13 20-2Z', C)],
  cat: [M, p('M50 20l24 22h52l24-22v58q0 44-50 44T50 78Z', B) + c(80, 72, 9, C) + c(120, 72, 9, C) + r(78, 66, 4, 13, B, 2) + r(118, 66, 4, 13, B, 2) + p('M94 88h12l-6 8Z', O) + l('M70 96L36 92M70 102l-32 8M130 96l34-4M130 102l32 8', C, 3)],
  parrot: [B, p('M86 20q40-4 44 44 0 44-30 60l-6 24-14-26Q62 66 86 20Z', G) + c(98, 46, 13, C) + c(96, 46, 5, B) + p('M80 36q-28 4-22 34 8-10 24-12Z', M) + p('M104 72q30 10 22 46-26-6-22-46Z', O) + l('M50 124h100', T, 8)],
  tortoise: [G, p('M38 104q4-58 62-58t62 58Z', T) + l('M62 100l14-28h46l14 28M76 72l10-24M122 72l-10-24', B, 5) + p('M160 96q-2-34 20-32 16 6 8 22-6 12-14 18Z', C) + c(180, 76, 3, B) + r(52, 104, 22, 16, C, 5) + r(126, 104, 22, 16, C, 5) + l('M14 126h30M0 112h22', B, 5)],
  dog: [O, c(100, 72, 42, C) + p('M64 42q-36 0-30 50 26 6 34-26Z', T) + p('M136 42q36 0 30 50-26 6-34-26Z', T) + c(84, 66, 6, B) + c(116, 66, 6, B) + p('M90 80h20l-10 12Z', B) + l('M100 92q-6 12-16 8M100 92q6 12 16 8', B, 5) + c(100, 130, 14, M)],
  goose: [M, p('M40 150q0-46 56-46 16-26 6-58-2-30 22-30 20 0 20 20-6 30 2 60 16 60-40 54Z', C) + p('M142 28l34 8-34 12Z', O) + c(130, 32, 4, B) + l('M58 128q24 14 44-6', T, 6) + r(112, 6, 26, 12, B, 3)],
  box: [O, p('M40 54l60-22 60 22v62l-60 24-60-24Z', T) + p('M40 54l60 22 60-22-60-22Z', C) + l('M100 76v62', B, 4) + p('M128 78l18 30h-36Z', M) + l('M128 88v9M128 103v.5', B, 5)],
  phone: [G, p('M52 132l10-52h76l10 52Z', O) + p('M22 62q-4-36 78-36t78 36l-6 14-32-6-4-16q-36-8-72 0l-4 16-32 6Z', B) + c(100, 104, 22, C) + c(100, 90, 3, B) + c(112, 97, 3, B) + c(112, 111, 3, B) + c(100, 118, 3, B) + c(88, 111, 3, B) + c(88, 97, 3, B)],
  fork: [B, c(100, 75, 46, C) + c(100, 75, 32, T) + l('M28 24v26q0 10 8 10t8-10V24M36 24v106', M, 6) + p('M160 20q18 20 6 56v56h-8V20Z', M) + l('M86 70h2M112 70h2M88 88q12-8 24 0', B, 5)],
  star: [T, p('M100 10l19 42 46 5-34 31 10 46-41-24-41 24 10-46-34-31 46-5Z', M) + l('M80 70l40 34M120 70l-40 34', B, 8)],
  fridge: [M, r(62, 8, 76, 128, C, 8) + l('M62 54h76', B, 5) + l('M74 26v16M74 66v30', B, 6) + c(92, 34, 4, B) + c(116, 34, 4, B) + p('M88 74h36v6q-18 18-36 0Z', O) + r(70, 136, 12, 8, B) + r(118, 136, 12, 8, B)],
  cone: [B, p('M86 14h28l30 104H56Z', O) + p('M78 44h44l8 24H70Z', C) + p('M64 90h72l6 20H58Z', C) + r(34, 116, 132, 16, O, 5)],
  train: [O, r(56, 14, 88, 100, G, 16) + r(68, 30, 28, 30, C, 5) + r(104, 30, 28, 30, C, 5) + r(56, 72, 88, 10, M) + c(74, 96, 8, C) + c(126, 96, 8, C) + l('M72 116l-22 30M128 116l22 30M62 130h76', B, 7)],
  plane: [G, p('M14 76q60-20 110-14l40-34 12 4-20 38 24 6-4 10-32 2-54 2 14 40-14 4-40-42q-34 0-36-16Z', C) + c(60, 74, 4, B) + c(76, 72, 4, B) + c(92, 71, 4, B) + l('M30 24h50M120 126h50', M, 7)],
  ferry: [B, p('M20 80h160l-18 40H38Z', C) + r(46, 54, 100, 26, O) + r(62, 34, 56, 20, C) + r(124, 24, 16, 30, M) + c(62, 67, 5, C) + c(82, 67, 5, C) + c(102, 67, 5, C) + c(122, 67, 5, C) + p('M0 120q12-10 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0V150H0Z', G)],
  bus: [G, r(24, 26, 152, 92, O, 12) + r(36, 40, 28, 26, C, 3) + r(70, 40, 28, 26, C, 3) + r(104, 40, 28, 26, C, 3) + r(140, 40, 26, 62, C, 3) + r(24, 78, 110, 9, M) + c(58, 120, 15, B) + c(130, 120, 15, B)],
  hall: [M, r(36, 72, 128, 62, C) + p('M28 74L100 42l72 32Z', O) + r(86, 14, 28, 40, C) + p('M82 16l18-14 18 14Z', B) + c(100, 32, 8, B) + r(90, 98, 20, 36, B, 9) + r(50, 86, 16, 24, B) + r(134, 86, 16, 24, B)],
  bin: [T, p('M58 44h84l-9 92H67Z', G) + r(48, 32, 104, 14, B, 5) + r(86, 20, 28, 14, B, 5) + l('M82 60l3 60M100 60v60M118 60l-3 60', B, 5)],
  flags: [B, l('M70 140V14M130 140V14', T, 6) + p('M66 18q-30 10-52 0v44q22 10 52 0Z', O) + p('M134 18q30 10 52 0v44q-22 10-52 0Z', M) + c(40, 42, 9, C) + r(144, 36, 34, 9, C)],
  statue: [O, r(54, 118, 92, 24, C, 2) + p('M62 116V84q10-22 60-20l14-20 14 14-10 10 2 48h-12l-6-26H86l-8 26Z', B) + c(98, 28, 11, B) + p('M88 40h22l4 28H84Z', B) + l('M108 46l24-26', B, 8) + c(136, 16, 7, M)],
  marrow: [B, p('M30 92q20-54 96-50 44 6 36 36-14 40-82 42-54 0-50-28Z', G) + l('M44 90q24-34 84-34M58 108q50-4 86-32', M, 6) + l('M160 58l20-16', T, 9) + p('M58 20h84v18H58Z', O) + l('M72 29h56', C, 4)],
  flask: [O, p('M82 14h36v40l36 72q2 12-10 12H56q-12 0-10-12l36-72Z', C) + p('M66 98h68l16 30q0 8-8 8H58q-8 0-8-8Z', G) + c(90, 116, 7, M) + c(112, 108, 5, M) + r(76, 8, 48, 10, B, 4)],
  vase: [T, p('M80 12h40l-6 24q44 20 26 70-6 22-20 30H80q-14-8-20-30-18-50 26-70Z', O) + l('M60 78l12-12 12 12 12-12 12 12 12-12 12 12 8-8', B, 6) + r(56, 90, 88, 8, M) + l('M64 110h72', C, 6)],
  dish: [B, p('M36 30q-6 66 72 86Z', C) + l('M72 72l40-36M96 110l-10 34M70 144h60M100 112l14 32', T, 7) + c(116, 32, 8, O) + l('M136 38q8-10 2-22M150 46q16-20 6-42', M, 6)],
  robot: [M, r(58, 34, 84, 62, C, 8) + r(66, 100, 68, 44, B, 6) + l('M100 34V16', B, 6) + c(100, 14, 7, O) + c(82, 60, 10, O) + c(118, 60, 10, O) + r(80, 80, 40, 7, B) + l('M58 112H36v-18M142 112h22v-18', B, 8)],
  fish: [B, p('M30 80q34-48 92-34 22 8 32 28l26-22v58l-26-18q-14 26-52 28-50 0-72-40Z', G) + c(68, 68, 12, C) + c(66, 69, 5, B) + p('M34 88q22 4 34 14-10 10-20 2Z', C) + l('M72 46Q66 14 38 24', T, 5) + c(34, 28, 10, M)],
  chart: [B, l('M28 18v110h148', C, 6) + l('M40 36l30 16 18-12 28 38 16-8 32 44', O, 9) + p('M176 124l-24-2 16-20Z', O)],
  factory: [T, p('M24 140V74l36-24v24l36-24v24l36-24v90Z', B) + r(142, 24, 22, 116, O) + c(150, 14, 9, C) + c(166, 8, 11, C) + r(40, 96, 18, 16, M) + r(72, 96, 18, 16, M) + r(104, 96, 18, 16, M)],
  briefcase: [G, r(30, 48, 140, 84, T, 8) + l('M76 46V30h48v16', B, 9) + r(30, 82, 140, 8, B) + r(90, 74, 20, 24, M, 3)],
  placard: [O, l('M100 84v60', B, 9) + r(34, 14, 132, 76, C, 4) + l('M52 36h96M52 54h96M52 72h54', B, 8) + p('M132 64h20v14h-20Z', O)],
  gavel: [T, p('M58 28l60 34-20 34-60-34Z', B) + l('M92 74l66 38', M, 11) + r(28, 118, 90, 16, C, 5) + l('M52 22l72 42M32 58l72 42', O, 9)],
  fence: [G, l('M10 74h180M10 110h180', T, 9) + [20, 52, 84, 116, 148].map(x => p(`M${x} 140V56l12-14 12 14v84Z`, C)).join('') + c(64, 28, 14, O) + c(142, 28, 14, M) + l('M58 26h1M69 26h1M136 26h1M147 26h1', B, 5)],
  curtain: [B, p('M0 0h84q0 90-60 104L10 150H0Z', O) + p('M200 0h-84q0 90 60 104l14 46h10Z', O) + l('M20 0q0 60-10 96M50 0q-2 60-28 92M180 0q0 60 10 96M150 0q2 60 28 92', B, 4) + `<ellipse cx="100" cy="128" rx="46" ry="10" fill="${M}"/>` + c(100, 72, 16, C) + p('M76 122q0-32 24-32t24 32Z', C)],
  ticket: [M, `<g transform="rotate(-9 100 75)">${r(40, 26, 120, 98, C, 4) + r(40, 26, 120, 24, O, 4) + l('M56 66h88M56 82h88M56 98h44', B, 6) + c(134, 102, 10, B)}</g>`],
  will: [T, p('M52 18h86q14 0 14 14H66v90q0 12-14 12t-14-12V32q0-14 14-14Z', C) + p('M66 32h86v82q0 20-16 20H52q14 0 14-12Z', C) + l('M80 50h56M80 66h56M80 82h36', B, 5) + c(130, 108, 13, O)],
  compass: [G, c(100, 75, 56, C) + c(100, 75, 46, B) + p('M124 40L92 68l16 16Z', O) + p('M76 110l32-26-16-16Z', C) + c(100, 75, 5, M)],
  candle: [B, r(84, 60, 32, 76, C, 4) + p('M100 10q24 28 0 46-24-18 0-46Z', M) + p('M100 28q10 14 0 24-10-10 0-24Z', O) + r(60, 130, 80, 10, T, 5) + l('M92 60v18M108 60v8', T, 4)],
  lighthouse: [B, p('M84 48h32l12 90H72Z', C) + p('M81 70h38l3 22H78ZM75 114h50l3 24H72Z', O) + r(82, 28, 36, 20, M) + p('M78 28l22-18 22 18Z', O) + p('M118 32l82-22v48l-82-14ZM82 32L0 10v48l82-14Z', M + '66') + p('M0 136q50-12 100 0t100 0v14H0Z', G)],
}
