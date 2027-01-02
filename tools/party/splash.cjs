// Draws the picture the TV apps show while they open, and Fire TV's banner.
//   node tools/party/splash.cjs     needs Playwright
const {chromium} = require('playwright'), {readFileSync} = require('node:fs'), {pathToFileURL} = require('node:url')
const pack = __dirname + '/../../priv/static/party/', tv = __dirname + '/../../tv/'
;(async () => {
  const {face} = await import(pathToFileURL(pack + 'faces.js')), {COLORS} = await import(pathToFileURL(pack + 'table.js')), {text} = await import(pathToFileURL(pack + 'kit.js'))
  const font = readFileSync(pack + 'fonts/bagel.woff2').toString('base64')
  const page = `<style>@font-face{font-family:Bagel;src:url(data:font/woff2;base64,${font})}
    body{margin:0;height:100vh;background:#2a1a5e;color:#ffd23c;display:grid;align-content:center;justify-items:center;gap:9vh;text-align:center}
    h1{margin:0;font:400 21vh/1.05 Bagel}div{display:flex;gap:1.6vw}svg{width:10vw;height:10vw}svg:nth-child(even){translate:0 4vh}</style>
    <h1>Biscuits and<br>Accusations</h1><div>${COLORS.map(c => text(face(c, 'win', 100))).join('')}</div>`
  const b = await chromium.launch()
  for (const [w, h, out] of [[1920, 1080, 'art/splash.png'], [320, 180, 'firetv/res/drawable-xhdpi/banner.png']]) {
    const p = await b.newPage({viewport: {width: w, height: h}})
    await p.setContent(page); await p.evaluate(() => document.fonts.ready); await p.screenshot({path: tv + out})
  }
  await b.close()
})()
