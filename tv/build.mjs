// Makes the TV apps. A packaged TV app is opened from disk, where browsers
// refuse to load modules, so here (and only here) the pack becomes one script.
//   out/samsung  open in Tizen Studio, sign with your certificate -> .wgt
//   out/*.ipk    LG, ready to install on a set in developer mode
//   out/firetv   the page inside the Fire TV app; firetv/ makes the .apk
// Needs Chromium 105 or later: Samsung 2024 and newer, LG webOS 24 and newer.
import {build} from 'esbuild'
import {cp, mkdir, readFile, rm, writeFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'

const from = new URL('../priv/static/party/', import.meta.url).pathname
const here = new URL('.', import.meta.url).pathname
const {version} = JSON.parse(await readFile(new URL('../desktop/package.json', import.meta.url)))
await rm(here + 'out', {recursive: true, force: true})

async function app(dir) {
  const out = `${here}out/${dir}/`
  await mkdir(out, {recursive: true})
  await build({entryPoints: [from + 'main.js'], bundle: true, format: 'iife', target: 'chrome105', minify: true, legalComments: 'eof', outfile: out + 'party.js',
    banner: {js: `globalThis.PARTY_SERVER=${JSON.stringify(process.env.PARTY_SERVER || 'https://thereish.app')};if(!location.hash)location.hash='tv';`}})
  await build({entryPoints: [from + 'party.css', from + 'games/games.css'], bundle: true, target: 'chrome105', minify: true, outdir: out, entryNames: '[name]', assetNames: 'fonts/[name]', loader: {'.woff2': 'file', '.svg': 'file', '.png': 'file'}})
  const page = (await readFile(from + 'index.html', 'utf8')).replace('games/games.css', 'games.css').replace('<script type="module" src="main.js"></script>', '<script src="party.js"></script>').replace(/<meta name="claude:search"[^>]*>\n/, '')
  await writeFile(out + 'index.html', page)
  for (const f of ['icon.png', 'largeIcon.png', 'splash.png']) await cp(`${here}art/${f}`, out + f)
  return out
}

await app('firetv')

const samsung = await app('samsung')
await writeFile(samsung + 'config.xml', `<?xml version="1.0" encoding="UTF-8"?>
<widget xmlns="http://www.w3.org/ns/widgets" xmlns:tizen="http://tizen.org/ns/widgets" id="https://thereish.app/party" version="${version}" viewmodes="maximized">
  <tizen:application id="ThrshParty.Pack" package="ThrshParty" required_version="8.0"/>
  <content src="index.html"/>
  <icon src="icon.png"/>
  <name>Biscuits and Accusations</name>
  <access origin="https://thereish.app" subdomains="false"/>
  <feature name="http://tizen.org/feature/screen.size.normal.1080.1920"/>
  <tizen:privilege name="http://tizen.org/privilege/internet"/>
  <tizen:privilege name="http://tizen.org/privilege/tv.inputdevice"/>
  <tizen:profile name="tv-samsung"/>
  <tizen:setting screen-orientation="landscape" context-menu="disable" background-support="disable" encryption="disable" install-location="auto" hwkey-event="enable"/>
</widget>
`)

const lg = await app('lg')
await writeFile(lg + 'appinfo.json', JSON.stringify({
  id: 'app.thereish.party', version, vendor: 'Biscuits and Accusations', type: 'web', main: 'index.html', title: 'Biscuits and Accusations',
  icon: 'icon.png', largeIcon: 'largeIcon.png', splashBackground: 'splash.png', bgColor: '#2a1a5e', resolution: '1920x1080', disableBackHistoryAPI: true, requiredACG: [],
}, null, 2))
execFileSync(here + 'node_modules/.bin/ares-package', ['--no-minify', lg, '-o', here + 'out'], {stdio: 'inherit'})
