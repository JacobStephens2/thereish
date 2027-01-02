// The rungs. One card a line; {name} becomes one of the players; a star marks
// a card that stays out of a family game. A good card lets three people in six
// write the same word, and leaves the door open for one glorious wrong answer.
const cards = text => text.trim().split('\n').map(l => l.trim()).filter(Boolean)
  .map(l => l.startsWith('* ') ? {t: l.slice(2), adult: true} : {t: l})

// Rungs 1 to 3: most of the table should land on one word.
const easyYou = cards(`
A hot drink for {name}
The colour {name} wears most
{name} is a farm animal. Which one?
{name} is a piece of fruit. Which one?
{name} is a musical instrument. Which one?
Something {name} always loses
Something {name} is always holding
The room where {name} is usually found
{name}'s pizza topping
{name}'s job on a pirate ship
{name} gets one superpower. Which one?
The day of the week most like {name}
{name}'s ice cream flavour
How many alarms {name} needs in the morning
The vegetable {name} leaves on the plate
Asleep, singing or driving: {name} on a long trip
{name}'s part in the school play
The weather that suits {name}
What {name} puts on toast
What {name} eats at the cinema
{name}'s midnight snack
What {name} would save first from a flood
Where {name} falls asleep by accident
What {name} is looking for in the fridge
Where to find {name} at a party
What {name} says when the phone rings
{name}'s job in a rock band
Early, on time or late: which is {name}?
Tent, hotel or own bed: {name}'s perfect night
Cat, dog or goldfish: which is {name}?
Beach, city or mountains for {name}?
Driver, map reader or asleep in the back: {name}?
{name} is allowed one sauce for life
How {name} likes eggs
What {name} wears on their feet at home
What {name} takes home from a hotel
The last thing {name} looks at before sleep
The first thing {name} does in the morning
Something {name} is afraid of
{name}'s favourite season
A pet {name} could keep alive
What {name} does at a wedding
{name}'s sandwich filling
What {name} does when the zombies come
Something {name} does too loudly
{name}'s lucky number
The sort of film {name} picks
* The first drink {name} orders
* What {name} does after three drinks
`)

const easyAll = cards(`
A yellow fruit
Something that smells terrible
An animal you do not want in the bath
Something with stripes
Something a snowman needs
Something with a long neck
A noise that a cow does not make
Something a ghost says
Something in a sandwich
Something you need for camping
Something you blow
The first word on a birthday cake
Something with too many legs
Something a cat knocks over
Something you should never share
Something a witch owns
Something people climb
Something that disappears in the wash
Something that goes up and never comes down
The worst thing to step on barefoot
Something a baby throws
Something you shout on a roller coaster
A vegetable that is secretly a fruit
Something you count to fall asleep
Something stuck to a fridge
The farm animal in charge
Something in a pirate's pocket
A vegetable that children hide
Something found down the side of a sofa
Something in every bathroom
Something you eat with your fingers
Something that is always sticky
A creature that comes out at night
Something you say to a dog
A pet that does nothing
Something you eat when you are ill
An animal that would be a terrible dentist
Something inside a magician's hat
Something that drips
Something a king sits on
An animal that hates water
The slowest thing there is
Something you do with your eyes shut
Something a dog buries
Something too hot to eat straight away
Something that comes in pairs
The most boring colour
* Something you should never do naked
* A hangover cure
* A drink people swear they will never touch again
`)

// Rungs 4 to 7: two or three good answers, so you have to think of each other.
const midYou = cards(`
A food {name} would refuse
A word {name} says too much
What {name} is doing when they should be leaving
Something {name} has too many of
The excuse {name} always uses
The chore {name} gets out of
What {name} shouts at the television
The zoo animal most like {name}
A smell that means {name} is home
Something {name} forgets to pack
What {name} does when nobody is watching
What {name} orders when everyone else has salad
What {name} would say to an alien
What {name} would take to a desert island
How {name} escapes from a boring party
{name}'s job in a bank robbery
{name}'s job in a circus
{name}'s weakness, in one word
What gets {name} out of bed
The snack {name} will not share
What {name} would do with a free hour
What {name} says after stubbing a toe
What {name} rides first at the fair
{name} opens a shop. What does it sell?
What {name} would take home from this room
{name} before breakfast, in one word
{name} is a kitchen machine. Which one?
{name} is a vehicle. Which one?
{name} is a bird. Which one?
{name} is a garden creature. Which one?
What {name} would complain about on the moon
A sound {name} makes a lot
What {name} does on the first warm day
Something {name} blames on someone else
What {name} cooks when there is no food in
What {name} does when all the lights go out
What {name} checks twice before leaving
Something {name} would win a medal for
Who {name} calls first when in trouble
A subject that {name} can talk about for hours
What {name} does while on the phone
Where {name} goes when it gets too noisy
{name}'s part in a fairy tale
What {name} would happily pay someone else to do
What {name} would knit
What {name} brings to a picnic
* {name}'s breakfast after a very late night
* What {name} texts at two in the morning
* Where {name}'s ghost would live
`)

const midAll = cards(`
Something in every kitchen drawer
Something you hear at three in the morning
An animal that looks like it knows something
Something that wakes the whole street
A reason to stop the car
The noisiest thing in a kitchen
Something people only pretend to read
Something you cannot eat quietly
Something with buttons
An animal that is always wet
A bad present for a teenager
A job for someone who loves shouting
Something you open with your teeth
Something nobody ever throws away
Something in every grandparent's house
What people say when they are not fine
A food that is mostly air
A terrible word to hear from a pilot
Something you should not put in a microwave
An animal you could beat in a race
The first thing to run out at a party
A place where everybody whispers
Something left behind on a train
Something that is never where you left it
The worst seat in the car
Something in every waiting room
The most dangerous thing in a playground
Something you can never find the end of
What a cat is thinking about
Something you wear once and never again
A noise that means trouble
A food that gets everywhere
Something used once a year
Something round in this room
The best seat on a bus
* The first thing to run out at a wedding with a free bar
* Where people kiss when they think nobody can see
* The least romantic vegetable
`)

// Rungs 8 to 10: the answer is not in the question. It is in the room.
const hardYou = cards(`
Somewhere {name} should never drive
The first rule in {name}'s house
The last thing {name} would ever cook
{name} has been arrested. What for?
{name}'s secret talent
{name} has a statue. What is it holding?
{name} opens a museum. What is in it?
What {name} would hide in a suitcase
What {name} is thinking about right now
What {name} would do with a crown
What {name} would teach a parrot to say
{name} is a dog for a day. First job?
{name} lives in space. What do they miss?
Where {name} hides in hide and seek
{name}'s disguise
What {name} wins at the village fair
What is in {name}'s secret drawer
The sign on {name}'s bedroom door
What {name} would whisper to a horse
The picture on {name}'s flag
What {name} did at school instead of listening
Why {name} is not answering the phone
What {name} would do for a free sandwich
{name} wins a goose. Where does it sleep?
What {name} brings to a sword fight
What {name} would say to a bear
Something {name} would take apart and never fix
{name} starts a club. What is it about?
What {name} would sell from a van
Something {name} is quietly proud of
How {name} would cross a river
The first thing {name} says to a genie
What {name} does when the bus never comes
Something {name} is not allowed to touch
{name} is a room in a house. Which one?
{name} is a noise. Which one?
What {name} puts in every soup
What {name} would give a penguin for its birthday
The button {name} would press without asking
{name} is locked in a supermarket. First stop?
{name} is on a postage stamp. Doing what?
What {name} would do with a very long ladder
The kind of book {name} would write
What {name} would leave in a time capsule
* What is in {name}'s bedside drawer
* {name}'s flirting method, in one word
* What {name} would be caught doing with no clothes on
* What they will serve at {name}'s funeral
* The tattoo {name} would regret
`)

const hardAll = cards(`
Something that looks easy and is not
Something you should never say to a chef
Something you do not want to find in your shoe
The worst thing to spill on a carpet
A bad place to sneeze
Something two people should not try to carry
A bad thing to juggle
The wrong thing to wear to a wedding
An animal that should never learn to fly
An animal that would be rude if it could talk
A good place to hide a cake
A place where time goes slowly
Something to buy in the gift shop on the moon
Something that lives in the car for years
The worst thing to hear through a wall
Something that is better broken
A food that is better the next day
Something a robot would be bad at
Something in a giant's pocket
Something that should come with a warning
A job where you must not laugh
A job that a cat could do
Something you can hear but never see
Something everybody does and nobody admits
Something grown-ups should still be allowed
What a cow would do with a phone
What is really at the end of the rainbow
A food that fights back
A creature you never see as a baby
The last thing you want to hear from upstairs
The bravest vegetable
The most boring shape
The funniest animal to see on a bus
The angriest bird
The best thing to find in an old coat
A good place to hide from your family
A smell that should be sold in bottles
Something to use as a pillow in an emergency
An insect that would make a good boss
Something a ladder is afraid of
What starts a family argument
* A bad place for a first date
* The worst thing to find in a hotel bed
* Something to hide behind when you have no clothes on
* A word that sounds rude and is not
* Something you regret at four in the morning
* Something said at every funeral
`)

// Once everybody has had a card of their own, these keep it about the room
// without anybody being picked twice.
const who = cards(`
Who here is last to leave a party?
Who here would talk to a ghost?
Who here would bring home a goose?
Who here would eat it off the floor?
Who here packs the most for two nights?
Who here cries first at a film?
Who here would win an argument with a judge?
Who here would last a night in a haunted house?
Who here would befriend a stranger on a train?
Who here would survive on the moon?
Who here would accidentally join a circus?
Who here has a secret supply of chocolate?
Who here would make the best pirate?
Who here would sleep through an earthquake?
Who here would win a staring contest?
Who here would name a spider?
Who here would get away with a robbery?
Who here would sing before being asked?
Who here would read every sign in the museum?
Who here would talk their way out of a parking ticket?
Who here would eat the last slice and own up?
Who here would bring soup to a stranger?
Who here gets the giggles at the worst moment?
Who here would press the red button?
Who here would take charge on a sinking ship?
Who here would be late for the end of the world?
Who here would let the wasp out politely?
Who here already has a plan for zombies?
Who here would wave at a train?
`)

export const decks = {easyYou, easyAll, midYou, midAll, hardYou, hardAll, who}

// Words that are the same thing on both sides of the ocean, or on both sides of
// a family. These join without asking.
export const twins = `
sofa, couch, settee
tv, telly, television, the box
phone, mobile, cellphone, cell phone, telephone, smartphone, mobile phone
fridge, refrigerator
toilet, loo, bathroom, restroom, washroom, lavatory, wc
wee, pee, piss
biscuit, cookie
sweets, candy, sweeties
tap, faucet
mum, mom, mother, mummy, mommy, mam
dad, father, daddy
grandma, granny, gran, nan, nana, grandmother
grandad, granddad, grandpa, grandfather
wardrobe, closet
trainers, sneakers
jumper, sweater, pullover
knickers, underwear, undies
rubbish, trash, garbage
bin, trash can, garbage can, rubbish bin
petrol, gas, fuel
ketchup, tomato sauce, tomato ketchup, red sauce
mayo, mayonnaise
barbecue, bbq, barbeque
hello, hi, hiya, hey
nothing, none, nowt, nothing at all
barefoot, bare feet, no shoes
football, soccer
plane, aeroplane, airplane
lift, elevator
hoover, vacuum, vacuum cleaner
washing up, dishes, the dishes, doing the dishes, dishwashing, doing the washing up, wash up
laughter, laugh
nap, sleep, asleep, snooze
photo, photograph, picture, pic
bike, bicycle
hippo, hippopotamus
rhino, rhinoceros
croc, crocodile, alligator
tortoise, turtle
cup, mug
yes, yeah, yep
no, nope
fries, french fries
candyfloss, cotton candy
hot chocolate, cocoa
aubergine, eggplant
courgette, zucchini
clean, tidy
umbrella, brolly
money, cash
sprout, brussels sprout, brussel sprout
mac and cheese, macaroni cheese
grey, gray
bunny, rabbit
fire engine, fire truck
ladybird, ladybug
zero, 0
one, 1
two, 2
three, 3
four, 4
five, 5
six, 6
seven, 7
eight, 8
nine, 9
ten, 10
midnight, 12
`

// Words on one line might be the same thing, depending on who you ask. The table
// votes on these. Too short a list drops good answers; too long asks silly questions.
export const cousins = `
chips, fries, crisps, potato
metal, tin foil, foil, tin, aluminium, aluminum, steel, silver, can
fork, spoon, knife, cutlery, silverware
bed, bedroom, duvet, pillow, mattress, blanket
garden, yard, outside, lawn, park
beer, lager, ale, cider, pint
wine, red wine, white wine, prosecco, champagne, fizz, bubbly
gin, vodka, rum, whisky, whiskey, tequila, spirits, shots, cocktail
snail, slug
sea, ocean, beach, seaside, water
stone, rock, pebble
shop, store, supermarket, shopping
pasta, spaghetti, noodles, macaroni, lasagne
coat, jacket, hoodie, cardigan, jumper
shoe, boot, trainer, slipper, sandal, footwear
tired, sleepy, exhausted, sleep, bed, nap
moaning, complaining, grumbling, whining, sighing
coin, money, gold, treasure
wind, breeze, gale, draught
shout, scream, yell, shriek
work, job, office, boss
car, driving, traffic, road
bin, rubbish
poo, dog poo, dog mess, turd, manure
dog, puppy, the dog, hound
cat, kitten, kitty
cow, bull, calf
hen, chicken, cockerel, rooster
rabbit, hare
rat, mouse
goose, duck, swan
wasp, bee, hornet
monkey, chimp, ape, gorilla, orangutan
book, novel, reading, magazine
newspaper, news, magazine, paper
film, movie, cinema, tv
music, song, singing, radio, band
guitar, bass, bass guitar, electric guitar
drums, drummer, percussion, drumming
cup, tea, mug, cuppa, coffee
cake, gateau, birthday cake, sponge, cupcake
bread, toast, loaf, roll, bun
cheese, cheddar, brie
chocolate, sweets, chocolate bar
hat, cap, crown, helmet
glasses, spectacles, sunglasses
charger, cable, phone charger, lead, plug, wires
toothbrush, toothpaste
clothes, laundry, washing, pants, underwear, socks
cooking, chef, kitchen, food, dinner
police, prison, jail, handcuffs
speeding, driving, parking
stealing, theft, robbery, shoplifting, burglary
fire, flames, candle, lighter
torch, flashlight, light, lamp
rain, storm, thunder, lightning
sun, sunny, sunshine, summer, hot, heatwave
snow, ice, frost, cold, winter, freezing
fart, gas, wind, trump
hug, cuddle, kiss
panic, scream, cry
run, run away, escape, leave
clean, washing, cleaning, dusting, hoover, tidy
wash, shower, bath
loud, noisy, noise
swearing, rude word, swear word
crumbs, dust, fluff
insect, bug, beetle, spider, creepy crawly
plaster, band aid, bandage
tie, bow tie, suit
sofa, chair, armchair, cushion
`

// One person can be NAN to one of you and MY WIFE to another.
export const kin = {
  her: 'wife, mum, grandma, sister, daughter, aunt, auntie, aunty, niece, girlfriend, sister in law, mother in law, missus',
  him: 'husband, dad, grandad, brother, son, uncle, nephew, boyfriend, brother in law, father in law, hubby',
  any: 'partner, spouse, parents, kids, children, child, baby, family, cousin, best friend, friend, mate, other half',
}
