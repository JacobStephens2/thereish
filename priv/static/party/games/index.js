// The pack, in the order it sits on the shelf, and the games that did not make
// it. A page that sets `partySpares` before loading offers those as well.
import pin from './pin.js'
import regret from './regret.js'
import octopus from './octopus.js'
import knock from './knock.js'
import ladder from './ladder.js'
import forgery from './forgery.js'
import oath from './oath.js'

const five = [octopus, regret, forgery, knock, pin]
export const spares = [oath, ladder]
export const games = globalThis.partySpares ? [...five, ...spares] : five
