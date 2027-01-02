// Leave closes an app, and takes a browser back to the door.
import assert from 'node:assert/strict'
import {afterEach, test} from 'node:test'
import {leave} from '../../priv/static/party/leave.js'

const put = (name, value) => Object.defineProperty(globalThis, name, {value, configurable: true, writable: true})
let closed
const screen = (more = {}) => {
  closed = []
  put('location', {hash: '#tv'})
  put('close', () => closed.push('window'))
  for (const [k, v] of Object.entries(more)) put(k, v)
}
afterEach(() => { for (const k of ['location', 'close', 'tizen', 'PartyApp', 'PARTY_SERVER']) delete globalThis[k] })

test('in a browser it goes back to the door', () => {
  screen(); leave()
  assert.equal(location.hash, '')
  assert.deepEqual(closed, [])
})

test('on Steam and LG it closes the window', () => {
  screen({PARTY_SERVER: 'https://thereish.app'}); leave()
  assert.deepEqual(closed, ['window'])
  assert.equal(location.hash, '#tv')
})

test('on Samsung and Fire TV it asks the set to close the app', () => {
  screen({PARTY_SERVER: 'https://thereish.app', tizen: {application: {getCurrentApplication: () => ({exit: () => closed.push('samsung')})}}}); leave()
  assert.deepEqual(closed, ['samsung'])
  delete globalThis.tizen
  screen({PARTY_SERVER: 'https://thereish.app', PartyApp: {exit: () => closed.push('fire')}}); leave()
  assert.deepEqual(closed, ['fire'])
})

test('the door links to Thereish', async () => {
  const app = {querySelector: () => ({})}
  put('location', {hash: ''})
  put('document', {getElementById: () => app})
  put('addEventListener', () => {})
  await import('../../priv/static/party/main.js')
  assert.match(app.innerHTML, /<a href="https:\/\/thereish\.app\/">/)
})
