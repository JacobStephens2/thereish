// Every game's stylesheet is on the page at once, so a loose rule in one
// changes the others.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {games as five, spares} from '../../priv/static/party/games/index.js'

const games = [...five, ...spares]

const read = id => readFileSync(new URL(`../../priv/static/party/games/${id}.css`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

// Splits on commas that are not inside brackets.
const parts = s => s.split(/,(?![^(]*\))/).map(x => x.trim())

export function selectors(css) {
  const out = [], stack = []
  let from = 0
  for (let i = 0; i < css.length; i++) {
    if (css[i] === ';' ) from = i + 1
    if (css[i] === '{') { const head = css.slice(from, i).trim(); if (!head.startsWith('@') && !stack.some(h => /^@(keyframes|font-face)/.test(h))) out.push(...parts(head)); stack.push(head); from = i + 1 }
    if (css[i] === '}') { stack.pop(); from = i + 1 }
  }
  return out
}

for (const {id} of games) {
  test(`${id}: every rule is about ${id}`, () => {
    assert.deepEqual(selectors(read(id)).filter(s => !s.includes(`.g-${id}`)), [])
  })
}

test('no two games animate under one name', () => {
  const owner = {}
  for (const {id} of games) for (const [, name] of read(id).matchAll(/@keyframes\s+([\w-]+)/g)) {
    assert.ok(!owner[name] || owner[name] === id, `${name} is in ${owner[name]} and ${id}`)
    owner[name] = id
  }
})
