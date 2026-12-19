// Sets the Seastrum icon and version details on Seastrum.exe with a pure-JavaScript tool,
// so the Windows build also works from Linux or macOS (no Wine needed).
const fs = require('fs'), path = require('path');
exports.default = async function afterPack(ctx) {
  if (ctx.electronPlatformName !== 'win32') return;
  const ResEdit = await import('resedit');
  const PE = await import('pe-library');
  const info = ctx.packager.appInfo;
  const exe = path.join(ctx.appOutDir, info.productFilename + '.exe');
  const file = PE.NtExecutable.from(fs.readFileSync(exe), { ignoreCert: true });
  const res = PE.NtExecutableResource.from(file);
  const ico = ResEdit.Data.IconFile.from(fs.readFileSync(path.join(__dirname, '..', 'build', 'icon.ico')));
  const groups = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
  const groupId = groups.length ? groups[0].id : 1, lang = groups.length ? groups[0].lang : 1033;
  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, groupId, lang, ico.icons.map(i => i.data));
  const vi = ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0];
  const v = info.version.split('.').map(Number);
  vi.setFileVersion(v[0], v[1], v[2], 0, 1033);
  vi.setProductVersion(v[0], v[1], v[2], 0, 1033);
  vi.setStringValues({ lang: 1033, codepage: 1200 }, {
    FileDescription: 'Seastrum', ProductName: 'Seastrum', CompanyName: 'Seastrum',
    InternalName: 'Seastrum', OriginalFilename: 'Seastrum.exe', LegalCopyright: 'Seastrum'
  });
  vi.outputToResourceEntries(res.entries);
  res.outputResource(file);
  fs.writeFileSync(exe, Buffer.from(file.generate()));
  console.log('  • set icon and version on', path.basename(exe));
};
