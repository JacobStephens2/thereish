// Puts the pack's own name and icon on the Windows program. The builder's tool
// for this runs only on Windows, and this one runs anywhere.
const {readFile, writeFile} = require('node:fs/promises')
const path = require('node:path')

module.exports = async ({electronPlatformName, appOutDir, packager}) => {
  if (electronPlatformName !== 'win32') return
  const {NtExecutable, NtExecutableResource, Resource, Data} = await import('resedit')
  const {productName, version, author} = packager.appInfo.info?.metadata ?? require('./package.json')
  const file = path.join(appOutDir, productName + '.exe'), en = {lang: 1033, codepage: 1200}
  const exe = NtExecutable.from(await readFile(file)), res = NtExecutableResource.from(exe)

  const [info] = Resource.VersionInfo.fromEntries(res.entries)
  const [a, b, c] = version.split('.').map(Number), company = author?.name ?? author
  info.setFileVersion(a, b, c, 0, en.lang); info.setProductVersion(a, b, c, 0, en.lang)
  info.setStringValues(en, {ProductName: productName, FileDescription: productName, CompanyName: company, LegalCopyright: company, InternalName: productName, OriginalFilename: productName + '.exe'})
  info.outputToResourceEntries(res.entries)

  const icon = await readFile(path.join(__dirname, 'icon-256.png'))
  const [group] = Resource.IconGroupEntry.fromEntries(res.entries)
  Resource.IconGroupEntry.replaceIconsForResource(res.entries, group.id, group.lang, [Data.RawIconItem.from(icon, 256, 256, 32)])

  res.outputResource(exe)
  await writeFile(file, Buffer.from(exe.generate()))
}
