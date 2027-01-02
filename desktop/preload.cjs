// Tells the page where the phones meet the TV. Nothing else crosses over.
const {contextBridge} = require('electron')
const arg = process.argv.find(a => a.startsWith('--party-server='))
contextBridge.exposeInMainWorld('PARTY_SERVER', arg.slice('--party-server='.length))
