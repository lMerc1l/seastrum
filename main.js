// Seastrum desktop app: wraps the same page as the website in an Electron window.
const { app, BrowserWindow, Menu, protocol, net, session, shell, ipcMain, dialog } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

const WEB = path.join(__dirname, 'web');
let win = null;

// Serve the page from app://seastrum/ so fetch() of the audio files works and saved data has a fixed origin.
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }
]);

if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

function createWindow() {
  win = new BrowserWindow({
    width: 1360, height: 860, minWidth: 1000, minHeight: 640,
    backgroundColor: '#0d3b44', title: 'Seastrum', show: false,
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true }
  });
  win.once('ready-to-show', () => win.show());
  win.on('page-title-updated', e => e.preventDefault());
  // Links (lyrics search, photo credit) open in the normal browser, never inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => {
    if (url.startsWith('app://')) return;
    e.preventDefault();
    if (/^https?:/i.test(url)) shell.openExternal(url);
  });
  // Song export: ask where to save the file, starting in Documents.
  win.webContents.session.on('will-download', (e, item) => {
    item.setSaveDialogOptions({ title: 'Save song file', defaultPath: path.join(app.getPath('documents'), item.getFilename()),
      filters: [{ name: 'Seastrum songs', extensions: ['json'] }] });
  });
  win.loadURL('app://seastrum/index.html');
}

app.whenReady().then(() => {
  protocol.handle('app', req => {
    const rel = decodeURIComponent(new URL(req.url).pathname);
    const file = path.normalize(path.join(WEB, rel));
    if (!file.startsWith(WEB + path.sep)) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
  // The tuner needs the microphone; nothing else is allowed.
  const ok = p => p === 'media' || p === 'audioCapture';
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(ok(perm)));
  session.defaultSession.setPermissionCheckHandler((wc, perm) => ok(perm));

  // F11 full screen, Ctrl+R reload, F12 tools; no visible menu bar.
  Menu.setApplicationMenu(Menu.buildFromTemplate([{
    label: 'App', submenu: [
      { role: 'reload' }, { role: 'togglefullscreen' }, { role: 'toggleDevTools' },
      { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'quit' }
    ]
  }]));
  createWindow();
  win.setMenuBarVisibility(false);
  setupUpdates();
});

app.on('window-all-closed', () => app.quit());

ipcMain.handle('version', () => app.getVersion());

// Auto-update from GitHub Releases: checks on start and every 4 hours, downloads quietly,
// then the page shows a "Restart to update" bar.
function setupUpdates() {
  if (!app.isPackaged) return;
  let autoUpdater;
  try { ({ autoUpdater } = require('electron-updater')); } catch (e) { return; }
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('update-downloaded', info => {
    if (win && !win.isDestroyed()) win.webContents.send('update', { state: 'ready', version: info.version });
  });
  autoUpdater.on('error', () => {});
  const check = () => autoUpdater.checkForUpdates().catch(() => {});
  check();
  setInterval(check, 4 * 3600 * 1000);
  ipcMain.on('install-update', () => autoUpdater.quitAndInstall(true, true));
}
