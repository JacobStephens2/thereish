// The stock of the pet shop. In the last pile the first two wrong answers share the joke, so that it gives
// nothing away. One line is one word:
//   word; how it starts a name; how it ends one (each with a shorter piece after a slash); what its top half gets mistaken for; what its bottom half does
// A half left empty has nothing in it that anybody could recognise, so nobody
// is ever asked to draw it, and the name part it would need is a dash. No days,
// parties or other scenes: a word has to have a top or a bottom. Beginnings
// stop on a consonant and endings start on a vowel, so that any two make a name
// that can be said aloud. A ! marks a word for grown-ups.

// Creatures: a face at the top, something to stand on at the bottom.
const ANIMALS = `
an octopus; Oct; opus; jellyfish, bald man, squid, balloon, ghost; spider, chandelier, mop, spaghetti, hula skirt
a goose; Goos; oose; flamingo, bath tap, walking stick, sock puppet, snake; teapot, bowling shoe, pillow, diver in flippers, gravy boat
a giraffe; Giraff; iraffe; llama, camel, snail, dinosaur, periscope; leopard-skin sofa, table, jigsaw puzzle, stepladder, ironing board
a penguin; Peng; openguin/enguin; nun, waiter, bowling pin, seal, crow; egg, bell, waiter, vase, diver in flippers
a snail; Snail; -; bull, cinnamon bun, alien, deer, old television;
an elephant; Eleph; elephant/ephant; gas mask, vacuum cleaner, woolly mammoth, teapot, anteater; tree trunks, table, sofa, baggy trousers, grand piano
a snake; Snak; -; sock puppet, garden hose, swan, worm, walking stick;
a cow; Cow; acow; Viking, goat, snail, motorbike, dog with a bone; rubber glove, bagpipes, table, piano, jigsaw puzzle
a sheep; Sheep; osheep; cloud, cauliflower, judge, poodle, granny with a perm; popcorn, bath mat, table, cloud, dandelion
a pig; Pig; -; electric socket, bear, bat, wild boar, mouse;
a cat; Cat; acat; owl, fox, devil, masked burglar, castle; cushion, teapot, question mark, sock, skipping rope
a poodle; Pood; oodle; cauliflower, judge, clown wig, cloud, sheep; ballerina, cheerleader, bottle brush, woolly socks, bunch of balloons
a hedgehog; Hedg; -; pineapple, hairbrush, punk, mountain range, artichoke;
a crab; Crab; -; boxer, kitchen tongs, alien, cactus, snail;
a lobster; Lobster/Lobst; -; man in oven gloves, scorpion, boxer, beetle, cactus;
a flamingo; Flaming/Flam; amingo; question mark, umbrella handle, hockey stick, swan, bath tap; garden rake, ballerina, cocktail stick, floor lamp, person doing yoga
an ostrich; Ostrich/Ostr; ostrich; feather duster, periscope, microphone, meerkat, toilet brush; ballerina, haystack, chandelier, runner in a tutu, bush on stilts
a kangaroo; Kangar; angaroo; rabbit, deer, boxer, mouse, donkey; clown in big shoes, handbag, T. rex, skier, mail bag
a rabbit; Rabbit; abbit; old television, pair of scissors, peace sign, donkey, grasshopper; snowball, fluffy slippers, egg, pillow, kangaroo
a squirrel; Squirrel/Squir; -; mouse, cat, bear, hamster, elf;
a seahorse; Seahors/Seah; eahorse; trumpet, dragon, chess piece, question mark, horse; fishing hook, pig's tail, coiled spring, walking stick, snail
an owl; Owl; owl; cat, binoculars, man in glasses, alien, teddy bear; pine cone, vase, garden rake, egg, pineapple
a T. rex; Tyrann; osaurus; crocodile, dragon, sock puppet, angry horse, stapler; kangaroo, roast chicken, weightlifter, person in rain boots, armchair
a dragon; Dragon; -; crocodile, campfire, bat, kettle, sneezing horse;
a unicorn; Unic; -; ice cream cone, narwhal, party hat, swordfish, wizard;
a camel; Camel; amel; mountain range, llama, sofa, bridge, heart; table, pantomime horse, piano, washing line, circus tent
a whale; Whal; -; fountain, submarine, shower, hill, palm tree;
a jellyfish; Jell; ellyfish/elly; umbrella, mushroom, lampshade, shower cap, bald man; spaghetti, mop, shower, hula skirt, curtain
a bumblebee; Bumbl; -; fairy, alien, helicopter, ant, dizzy person;
a butterfly; Butter; -; bow tie, fairy, old television, flower, open book;
a frog; Frog; ofrog; swimming goggles, crocodile, alien, car headlights, hippo; weightlifter, diver in flippers, spring, man on a toilet, T. rex
a chicken; Chick; icken; rubber glove, punk, crown, parrot, angry teacher; fork, feather duster, garden rake, ballerina, pillow on stilts
a hippopotamus; Hippopot/Hipp; opotamus/otamus; frog, suitcase, sofa, cow, open purse; row of barrels, bathtub, piano, table, sofa
a lion; Lion; -; sunflower, sun, king, man with a big beard, hairbrush;
a monkey; Monk; -; teacup, trophy, bearded man, baby, teddy bear;
a reindeer; Reindeer/Rein; -; tree, coat stand, candlestick, hand, old television;
a yeti; Yet; oyeti; hairbrush, mop, polar bear, haystack, man with a big beard; fluffy slippers, rug, bear, mop, haystack
a snowman; Snowm; owman; scarecrow, magician, clown, carrot, gentleman in a top hat; igloo, ice cream, egg, bubble bath, pile of laundry
a robot; Robot; obot; toaster, old television, washing machine, astronaut, fridge; filing cabinet, tank, fridge, forklift, pair of stilts
a ghost; Ghost; oghost; bell, marshmallow, pillowcase, tooth, bride; tablecloth, curtain, wedding dress, puddle, jellyfish
an alien; Alien; -; light bulb, pear, ant, skull, spoon;
a skeleton; Skelet; eleton; panda, light bulb, electric socket, mushroom, pumpkin; deckchair, xylophone, ladder, camera tripod, bundle of twigs
a garden gnome; Gnom; ognome; strawberry, traffic cone, wizard, party hat, old sailor; mushroom, toddler, fisherman, bowling pin, elf
`

// People, who are the only ones told to stop at the waist.
const PEOPLE = `
a mermaid; Merm; ermaid; rock star, opera singer, hula dancer, shampoo model, wet dog; fish, carrot, sleeping bag, vase, dolphin
a clown; Clown; aclown; tomato, poodle, scarecrow, cauliflower, person with a cold; canoe, duck, circus tent, diver in flippers, hot air balloon
a pirate; Pir; irate; bank robber, tennis player, fortune teller, eye patient, biker; plunger, pogo stick, heron, table leg, man with one shoe
a wizard; Wizard; izard; garden gnome, traffic cone, party hat, old fisherman, witch; bathrobe, curtain, bell, choir singer, circus tent
a witch; Witch; owitch; traffic cone, party hat, broken umbrella, granny, wizard; broom, stripy socks, horse rider, feather duster, chimney sweep
a nun; Nun; anun; penguin, ninja, keyhole, Russian doll, baby in a towel; bell, chess piece, traffic cone, curtain, vampire
a king; King; oking; lion, man in a paper crown, chess piece, Viking, wizard; rug, curtain, bathrobe, polar bear, snail
a knight; Knight; oknight; kettle, bucket, robot, barbecue, mailbox; tin cans, water pipes, robot, lobster, drum kit
an astronaut; Astron; astronaut/onaut; goldfish bowl, washing machine, lollipop, scuba diver, snow globe; marshmallow, snowman, baby elephant, toddler in a snowsuit, stack of cushions
a baby; Bab; ababy; onion, bald man, egg, thumb, tennis ball; parcel, weightlifter, roast chicken, swimmer, cloud
a ballerina; Baller; allerina/erina; candlestick, swan, wishbone, diver, person reaching a shelf; pair of scissors, jellyfish, flamingo, spinning top, cupcake
a chef; Chef; ochef; mushroom, cupcake, cloud, nurse, popcorn; chessboard, golfer, oven, tablecloth, butcher
a plumber; -; umber; ; peach, mechanic, leaking tap, man under a sofa, bent pipe
a scuba diver; Scub; odiver; astronaut, gas mask, elephant, welder, goldfish bowl; duck, frog, mermaid, clown, penguin
a weightlifter; Weight; olifter; curtain rail, crab, man carrying a canoe, clothes rail, waiter; frog, baby, wrestler, table, man on a toilet
a cowboy; Cowb; owboy; flying saucer, scarecrow, bank robber, fried egg, farmer; wishbone, kitchen tongs, wigwam, motorcyclist, horseshoe
a bride; Brid; abride; ghost, curtain, beekeeper, shower, jellyfish; cupcake, bell, lampshade, snowdrift, tent
a beekeeper; Beekeep/Beek; -; bride, lampshade, fencer, astronaut, birdcage;
a dentist; Dentist/Dent; -; bank robber, surgeon, miner, welder, carpenter;
a mime artist; Mim; -; zebra, panda, window cleaner, prisoner, sailor;
a fisherman; Fisherm/Fish; isherman/erman; lamp post, detective, man flying a kite, conductor, cowboy; person in rain boots, bathtub, rowing boat, firefighter, man in a puddle
an orchestra conductor; Maestr; -; wizard, man swatting flies, angry waiter, penguin, knitting granny;
a surfer; -; urfer; ; ironing board, tongue, shark, skateboarder, banana
a skier; -; iskier; ; canoe, clown, crossed swords, grasshopper, railway track
a cyclist; -; icyclist/yclist; ; pair of glasses, owl, two pizzas, circus bear, frog
a boxer; Boxer; -; crab, man in oven gloves, cherries, lobster, kangaroo;
a superhero; Super; uperhero/ero; bat, wrestler, swimmer, ninja, man in a towel; swimmer, curtain, gymnast, ballerina, man without trousers
a ninja; Ninj; -; nun, mailbox, panda, burglar, keyhole;
a vampire; Vamp; ampire; waiter, walrus, bat, badger, magician; coffin, curtain, umbrella, waiter, nun
an Egyptian mummy; Mumm; ummy; roll of toilet paper, hospital patient, burrito, ghost, cauliflower; ball of wool, coiled spring, burrito, hospital patient, stripy socks
a Viking; Viking; iking; cow, snail, motorbike, opera singer, bull; hairy rug, rowing boat, bear, hiker, farmer
an opera singer; Oper; opera; volcano, person yawning, goldfish, Viking, dentist's patient; curtain, bell, hot air balloon, lampshade, mermaid
a rock star; Rockstar/Rock; -; lion, mop, poodle, man in sunglasses, angry teacher;
a tightrope walker; Tight; awalker; scarecrow, canoeist, waiter, jumbo jet, weightlifter; washing line, skier, ruler, stork, surfer
a librarian; Librar; -; owl, granny, teacher, person picking their nose, man with a candle;
a judge; Judg; -; sheep, poodle, carpenter, cauliflower, rock star;
a magician; Magic; -; waiter, rabbit, snowman, penguin, chimney sweep;
a knitting granny; Grann; anny; crab, judge, ball of wool, librarian, lobster; armchair, sledge, cat, rocking horse, ball of wool
a genie; Gen; eenie; strongman, bald man, cloud, wrestler, swimmer; tornado, teapot, gravy boat, chimney, ghost
a scarecrow; Scarecr/Scar; arecrow; coat hanger, cowboy, pumpkin, farmer, tightrope walker; broom, coat stand, haystack, palm tree, lamp post
a zombie; Zomb; ombie; pumpkin, scarecrow, person before coffee, dentist's patient, Egyptian mummy; commuter, toddler, broken deckchair, man with one shoe, ice skater
a sleepwalker; Sleep; osleeper/eeper; zombie, robot, scarecrow, man who lost his glasses, forklift; slippers, ghost, stork, burglar, tightrope walker
a tourist; Tour; ourist; photographer, tomato, lifeguard, explorer, fisherman; Roman soldier, hiker, toddler, gardener, football player
a burglar; Burglar/Burg; -; raccoon, ninja, panda, zebra, window cleaner;
a swimmer; Swimm; -; boiled egg, fly, seal, bald man, crocodile;
a marathon runner; Marathon/Marath; arathon; tomato, melting candle, racehorse, person crying, shower; tap dancer, chicken, ostrich, football player, person late for a bus
a cheerleader; Cheer; eerleader/eader; two sheep, clown, boxer, tree, corkscrew; ballerina, lampshade, tennis player, cupcake, roller skater
a firefighter; Firefight/Fight; irefighter/ighter; miner, knight, beekeeper, lifeguard, astronaut; fisherman, farmer, elephant, man in a puddle, snake charmer
a hula dancer; Hul; ula; mermaid, flower shop, tourist, bride, palm tree; haystack, mop, jellyfish, broom, octopus
a gladiator; Gladiat/Glad; adiator; chicken, broom, toothbrush, knight, parrot; tennis player, tourist, lampshade, curtain fringe, man in a towel
a detective; Detect; etective/ective; old fisherman, golfer, owl, man smelling a flower, tortoise; lamp post, curtain, two children in a coat, bell, bathrobe
a caveman; Cavem; aveman; mop, man with a big beard, chicken leg, weightlifter, lion; leopard, bath mat, hairy monster, man in a towel, baby
!the grim reaper; Reaper; eaper; monk, banana, hockey player, ghost, teenager in a hood; curtain, nun, wizard, bell, ghost
!an undertaker; Undertak/Under; -; magician, chimney sweep, penguin, waiter, snowman;
!a nudist; -; udist; ; beach ball, fig leaf, peach, sausage, sunburn
`

// Objects. One of these is always joined to something with a face or legs.
const THINGS = `
a cactus; Cact; actus; robbery victim, hand, fork, hedgehog, goalkeeper; bucket, cupcake, coffee cup, barrel, upside-down hat
a lighthouse; Light; ohouse; salt shaker, water tower, castle, table lamp, lipstick; stripy sock, candy cane, chimney, traffic cone, chess piece
a castle; Castl; astle; crown, church, chess piece, broken teeth, jigsaw piece; open mouth, front door, prison, bridge, piano
a teapot; Teapot; -; elephant, watering can, bowler hat, snail, genie;
an ice cream; Icecream/Cream; icecream/iscream; cloud, clown wig, poodle, mushroom, whipped cream; carrot, traffic cone, tornado, pencil, party hat
a hot air balloon; Balloon/Ball; alloon; light bulb, onion, jellyfish, bald man, lollipop; picnic basket, cable car, bird's nest, bucket, trapeze artist
a pineapple; Pineapp/Pin; ineapple/apple; palm tree, punk, firework, fountain, carrot; hedgehog, beehive, tortoise, quilt, waffle
a palm tree; Palm; apalm; firework, spider, helicopter, mop, feather duster; elephant's leg, telescope, chimney, drinking straw, desert island
a toilet; Toilet; oilet; gravestone, suitcase, fridge, armchair, laptop; goblet, egg cup, mushroom, vase, bird bath
a bathtub; Bathtub/Bath; athtub; bowl of soup, bald man, cloud, hippo, champagne glass; lion, boat, pig, sofa, baby carriage
a grand piano; Pian; iano; shark, harp, sailing boat, coffin, open suitcase; cow, table, toy car, penguin, zebra
an electric guitar; Guitar; oguitar; giraffe, toothbrush, garden fork, canoe paddle, key; snowman, violin, toilet seat, pear, vacuum cleaner
a bicycle; Bicycl; icycle; deer, bull, shopping cart, crane, television aerial; glasses, two pizzas, binoculars, owl, pair of handcuffs
an umbrella; Umbrell/Umbr; umbrella/ella; mushroom, tent, jellyfish, bat, tortoise; walking stick, crowbar, fishing hook, flamingo, candy cane
a birthday cake; Cak; -; hedgehog, burning house, crown, castle, candlestick;
a burger; Burger; -; tortoise, helmet, bald man, hill, mushroom;
a Christmas tree; Christmas/Tinsel; otree; wizard, church, rocket, starfish, party hat; hula skirt, broom, circus tent, plunger, bear in a skirt
a mushroom; Mushroom/Mush; ushroom; umbrella, bowler hat, burger, tortoise, jellyfish; tooth, candle, elephant's leg, marshmallow, chess piece
a rocket; Rocket; ocket; pencil, church, crayon, shark, party hat; volcano, squid, hair dryer, broom, bonfire
a chandelier; Chandel/Chand; andelier/elier; anchor, fishing hook, bell, curtain rail, spider; octopus, birthday cake, jellyfish, crown, spider
a vacuum cleaner; Vacuum; ovacuum/acuum; golf club, snake, flamingo, walking stick, elephant; snail, lawnmower, pig, toy car, slipper
a toaster; Toaster/Toast; -; graveyard, bed, bread bin, robot, bookshelf;
a lawnmower; -; awnmower/omower; ; crocodile, racing car, vacuum cleaner, toothbrush, sheep
a lamp post; Lamp; -; giraffe, flower, shower, lollipop, old telephone;
a deckchair; Deckchair/Deck; ochair; ship's sail, stripy towel, mousetrap, hammock, pirate flag; pair of scissors, crossed swords, grasshopper, ironing board, camera tripod
an ironing board; -; ironing; ; pair of chopsticks, giraffe, pair of scissors, deckchair, grasshopper
a grandfather clock; Clock; oclock; owl, church, sunflower, washing machine, moon in a hood; coffin, gong, lollipop, garden swing, tongue
a tuba; Tub; -; satellite dish, flower, toilet, megaphone, shower;
a drum kit; Drum; odrum; flying saucers, mushrooms, snail, cafe tables, hat stand; washing machine, barrel, birthday cake, wheel of cheese, clock
a windmill; Windmill/Wind; -; crossed swords, helicopter, flower, crossed swords, kite;
a volcano; Volcan; -; fountain, person sneezing, ice cream, chimney, birthday cake;
a helicopter; Helicopt/Helic; elicopter/opter; ceiling fan, palm tree, dragonfly, windmill, umbrella; sledge, skier, tadpole, fish, goldfish bowl
a submarine; Submarin/Sub; -; whale, shark, bowler hat, scuba diver, shower;
a steam train; Train; otrain; factory, kettle, top hat, volcano, cloud; roller skate, caterpillar, typewriter, limousine, row of pizzas
a pirate ship; Ship; oship; washing line, tent, kite, skull, pillowcase; slice of melon, smile, bathtub, old shoe, bowl
a snow globe; Snowglob/Glob; -; bald man, light bulb, crystal ball, igloo, goldfish bowl;
a jack-in-the-box; Jack; inabox; clown, snake, flower, surprised man, sock puppet; suitcase, birthday present, washing machine, coffee table, coiled spring
a rocking horse; -; ockinghorse/ohorse; ; sledge, smile, banana, rowing boat, rocking chair
a corkscrew; Corkscrew/Cork; orkscrew/oscrew; cheerleader, coat hanger, ballerina, person being arrested, coat hanger; pig's tail, coiled spring, drill, unicorn's horn, telephone wire
a tornado; Tornad; ornado; ice cream, whipped cream, cloud, trumpet, coiled spring; drill, corkscrew, genie, ballerina, scribble
a thundercloud; Thunder/Thund; understorm/ostorm; cauliflower, angry sheep, explosion, brain, bubble bath; electric shock, shower, broken umbrella, jellyfish, fork
a haunted house; Haunt; auntedhouse/aunted; witch, church, castle, broken tooth, bat; garden shed, church, castle, staircase, open mouth
a treasure chest; Treasur/Treas; -; piano, open mouth, bread bin, toaster, oyster;
a moon lander; -; oonlander/olander; ; spider, camera tripod, coffee table, crab, barbecue
a shopping cart; -; opingcart/ocart; ; lawnmower, baby carriage, birdcage, roller skate, crocodile
a unicycle; -; unicycle/icycle; ; plunger, magnifying glass, lollipop, pizza, pogo stick
a bar stool; -; ostool; ; camera tripod, ladder, giraffe, plunger, mushroom
a plunger; -; oplunger/unger; ; bell, wine glass, mushroom, lampshade, elephant's foot
an anchor; Anchor; anchor; coat hanger, key, gymnast, corkscrew, coat hanger; fishing hook, smile, moustache, banana, whale's tail
a trophy; Troph; -; monkey, man with big ears, teacup, flowerpot, sugar bowl;
a fountain; Fountain/Fount; -; palm tree, whale, firework, shower, bunch of flowers;
a birdcage; Birdcag/Cag; -; beekeeper, bell, hot air balloon, lampshade, wedding cake;
!a pint of beer; Pint; -; chef, bubble bath, sheep, ice cream, cloud;
!a bottle of wine; Win; owine; bowling pin, candle, lighthouse, giraffe, chimney; bowling pin, rocket, drum, tin of paint, vase
!a martini; Martin; artini; satellite dish, bird bath, eyeball, funnel, frisbee; bar stool, floor lamp, flamingo, plunger, unicycle
`

// Somebody, or some animal, having a bad day in exactly one half.
const ODD = `
a cat in a cone; Conecat/Con; -; dog in a cone, sunflower, satellite dish, megaphone, lion, lampshade;
someone stuck in a sweater; Sweater/Sweat; -; someone under a blanket, tortoise, ghost, bank robber, octopus, pile of laundry;
someone sneezing; Sneez; -; someone shouting at a referee, someone who bit a lemon, volcano, trombone player, opera singer, shower, person who saw a mouse;
someone with toothache; Tooth; -; someone with a mouth full of cake, someone on the phone, hamster, boxer, balloon, rabbit, roast pig;
someone with a bad haircut; Haircut/Hair; -; someone in a wig, someone who has been electrocuted, hedgehog, mop, burnt toast, poodle, sheep;
someone brushing their teeth; Brush; -; someone playing the flute, someone eating corn on the cob, opera singer, person eating ice cream, mad dog, flute player, vampire;
a dog in goggles; Goggledog/Goggl; -; seal in goggles, pilot, frog, scuba diver, fly, welder;
a hamster with full cheeks; Hamster/Hamst; -; squirrel with full cheeks, trumpet player, person with toothache, balloon, pumpkin, squirrel;
someone in hair curlers; Curler; -; someone with snails in their hair, sheep, hedgehog, beehive, judge, pineapple;
someone hit by a custard pie; Custard/Cust; -; someone shaving, someone in a mud mask, snowman, melting candle, ghost, clown, person shaving;
someone with a bird on their head; Birdhat/Bird; -; someone in a feathered hat, statue, pirate, scarecrow, tree, king;
a dog shaking itself dry; Soggydog/Sogg; -; hedgehog in a hurry, wet lion, mop, hedgehog, firework, lion, lawn sprinkler;
a giraffe in a long scarf; Scarf; -; llama in a long scarf, snake in a jumper, snowman, snake, stripy sock, lamp post, mermaid;
a bald lion; Baldlion/Bald; -; sad bear, cat after a bath, cat, baby, hamster, bear, boiled egg;
a bear with its head in a jar; Jarbear/Jar; -; astronaut bear, dog in a goldfish bowl, astronaut, goldfish bowl, scuba diver, beekeeper, robot;
someone blowing bubble gum; Bubblegum/Bubbl; -; someone blowing up a balloon, frog, trumpet player, balloon, person with toothache, goldfish;
someone stung on the nose; Bigsting/Sting; -; someone with a clown nose, someone with a cold, clown, reindeer, boxer, tomato, elephant;
someone eating spaghetti; Spaghett/Spag; -; someone with a long beard, walrus, octopus, man with a big beard, knitting granny, flute player;
a goat in sunglasses; Coolgoat/Goat; -; donkey in sunglasses, rock star, fly, detective, welder, donkey;
a horse with a fringe; Fringehors/Fring; -; sheepdog, pony who wants to see the manager, pop star, broom, curtain, pony tail;
!an owl with a hangover; Hangowl/Hang; -; owl on the night shift, panda, sleepy cat, commuter, burst cushion, person with flu;
someone stepping on a toy brick; -; obrick; ; someone dancing barefoot, someone on hot sand, person on hot sand, tap dancer, flamingo, football player, ballerina
someone in odd socks; -; oddsocks/osocks; ; someone with one shoe, clown, Christmas stockings, stripy snake, witch, football player
a pig in rain boots; -; oboots; ; elephant in rain boots, farmer, firefighter, fisherman, elephant, cowboy
a cow on roller skates; -; oskates; ; goat on roller skates, table on wheels, steam train, shopping cart, dog on a skateboard, piano
an elephant in a tutu; -; utu; ; hippo in a tutu, cupcake, ballerina, mushroom, hippo, lampshade
someone with their trousers down; -; otrousers/ousers; ; someone on a toilet, someone with very short legs, man on a toilet, accordion, penguin, stack of cushions, person in a sack race
someone with a foot in a bucket; -; obucket; ; someone with one big boot, pirate, potted plant, plumber, ice skater, person treading grapes
two children in one long coat; -; olongcoat/ocoat; ; very tall spy, pantomime horse, spider, curtain, caterpillar, detective
someone slipping on a banana; -; obanana/anana; ; someone kicking a football, someone on an icy path, football player, skier, break dancer, ice skater, person on hot sand
someone in a sack race; -; osackrace/osack; ; someone in a sleeping bag, kangaroo, potato, mermaid, caterpillar, pillow
a duck on stilts; -; ostilts; ; flamingo on stilts, camera tripod, flamingo, stepladder, giraffe, water tower
someone on a pogo stick; -; opogo; ; someone on a unicycle, pirate, drill, plunger, coiled spring, unicorn's horn
someone with a leg in a cast; -; oplastercast/ocast; ; someone with one thick sock, snowman, Egyptian mummy, elephant, marshmallow, pirate
a centipede in slippers; -; oslippers/ippers; ; caterpillar in socks, six people in a queue, shoe shop, caterpillar, row of buses, zipper, piano
someone in flippers; -; oflippers/ippers; ; someone in very big shoes, frog, duck, garden fork, seal, clown
a goat on skis; -; oskis; ; donkey on skis, grasshopper on skis, railway track, canoe, hiker, grasshopper, folding table
a king in his pyjamas; -; opyjamas/amas; ; prisoner, grandad in his pyjamas, deckchair, clown, two candles, zebra
a penguin on ice skates; -; iceskates/iskates; ; waiter on ice skates, duck on ice skates, waiter, tightrope walker, pair of knives, rocking horse, sledge
a horse in high heels; -; oheels; ; flamingo in high heels, coffee table in high heels, flamingo, coffee table, ballerina, goat, pair of scissors
an octopus in trousers; -; opants; ; spider in trousers, washing line, four penguins, row of trees, circus tent, chandelier
someone in a paddling pool; -; opaddle; ; someone in a bathtub, someone in a rubber ring, birthday cake, hula dancer, duck, bathtub, doughnut
!someone sitting on a photocopier; -; ocopier; ; someone on a washing machine, someone on a toilet, man on a toilet, peach, washing machine, piano player, mechanic
!someone who lost their swimming trunks; -; otrunks; ; someone with a very small towel, peach, fig leaf, beach ball, sausage, sunburn
`

const split = s => s.split(',').map(x => x.trim()).filter(Boolean)
const read = (text, kind) => text.trim().split('\n').map(row => {
  const [word, start, end, top, bottom] = row.split(';').map(x => x.trim())
  return {word: word.replace('!', ''), start, end, top: split(top), bottom: split(bottom || ''), kind, ...(word[0] === '!' && {adult: true})}
})
export const words = [...read(ANIMALS, 'animal'), ...read(PEOPLE, 'person'), ...read(THINGS, 'thing'), ...read(ODD, 'odd')]

// A top and a bottom of the same word are two different drawings, so each half
// has its own pile: top_animal, bottom_animal and so on.
export const decks = Object.fromEntries(['animal', 'person', 'thing', 'odd'].flatMap(kind => ['top', 'bottom'].map(half => [half + '_' + kind,
  words.filter(w => w.kind === kind && w[half].length).map(w => ({word: w.word, kind, part: half === 'top' ? w.start : w.end, alike: w[half], ...(w.adult && {adult: true})}))])))

// "a goose" is "goose" on a button.
export const bare = word => word.replace(/^(an?|the) /, '')

// Goose and octopus make a Goosopus, and a lobster and a mermaid, which share
// their middle letters, a Lobstermaid. A long word has a shorter piece after a
// slash, for when the whole name would be too much to say or to fit on a phone.
// The first name that is short, sayable and clean wins; failing that, the shortest gets a hyphen.
const RUDE = /fag|porn|cum|cock|coon|dick|crap|anal|anus|jap|twat|shit|tit(?!ut)|sex/i
const LUMPY = /[bcdfghjklmnpqrstvwxz]{4}|([a-z]{3,})\1|(.)\2\2/i
export const LONGEST = 13
const sayable = n => n.length <= LONGEST && n.match(/[aeiouy]+/gi).length <= 5 && !RUDE.test(n) && !LUMPY.test(n)
export function blend(top, bottom) {
  const names = top.part.split('/').flatMap(a => bottom.part.split('/').map(b => [a, b])).map(([a, b]) => {
    const same = [4, 3, 2].find(n => a.toLowerCase().endsWith(b.slice(0, n))) || 0
    return [a + b.slice(same), a + '-' + b]
  })
  return (names.find(([n]) => sayable(n)) || [names.at(-1)[1]])[0]
}
