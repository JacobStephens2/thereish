// The pack as a program for Steam. The games are in the box, so it opens at
// once and a new version of the website never changes what was bought; only the
// meeting of phones and TV goes through thereish.app.
const {app, BrowserWindow, Menu, net, protocol, session, shell} = require('electron')
const path = require('node:path')
const {pathToFileURL} = require('node:url')

const SERVER = process.env.PARTY_SERVER || 'https://thereish.app'
const ROOT = app.isPackaged ? path.join(process.resourcesPath, 'party') : path.join(__dirname, '../priv/static/party')

// Modules, storage and sound need a real origin, which file:// is not.
protocol.registerSchemesAsPrivileged([{scheme: 'party', privileges: {standard: true, secure: true, supportFetchAPI: true, stream: true}}])

const only = app.requestSingleInstanceLock()
if (!only) app.quit()

let win
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus() } })

app.whenReady().then(() => {
  protocol.handle('party', request => {
    const file = path.normalize(path.join(ROOT, decodeURIComponent(new URL(request.url).pathname)))
    if (!file.startsWith(ROOT + path.sep)) return new Response('', {status: 404})
    return net.fetch(pathToFileURL(file).toString())
  })
  Menu.setApplicationMenu(null)
  // Otherwise Chromium fetches a dictionary from Google when it starts.
  session.defaultSession.setSpellCheckerLanguages([])
  win = new BrowserWindow({
    fullscreen: !process.env.PARTY_WINDOW, width: 1280, height: 720, minWidth: 960, minHeight: 540, backgroundColor: '#2a1a5e', title: 'Biscuits and Accusations', autoHideMenuBar: true,
    webPreferences: {sandbox: true, contextIsolation: true, nodeIntegration: false, preload: path.join(__dirname, 'preload.cjs'), additionalArguments: ['--party-server=' + SERVER], autoplayPolicy: 'no-user-gesture-required'},
  })
  // The game never leaves its own pages. A link out goes to the real browser.
  win.webContents.setWindowOpenHandler(({url}) => { if (url.startsWith('https://')) shell.openExternal(url); return {action: 'deny'} })
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('party://')) e.preventDefault() })
  win.webContents.session.setPermissionRequestHandler((_, what, ok) => ok(what === 'fullscreen'))
  win.webContents.on('before-input-event', (e, k) => {
    if (k.type !== 'keyDown') return
    if (k.key === 'F11' || (k.alt && k.key === 'Enter')) win.setFullScreen(!win.isFullScreen())
  })
  win.loadURL('party://pack/index.html#tv')
})
app.on('window-all-closed', () => app.quit())
