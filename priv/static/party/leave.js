// Where Leave goes. An app closes; a page in a browser cannot close itself, so
// there it goes back to the door.
export function leave() {
  if (globalThis.tizen) return tizen.application.getCurrentApplication().exit()
  if (globalThis.PartyApp) return PartyApp.exit() // Fire TV, see tv/firetv
  // Steam and LG. Only the apps are told where the server is.
  if (globalThis.PARTY_SERVER) return globalThis.close()
  location.hash = '' // main.js hears this and starts clean
}
