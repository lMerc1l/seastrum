// Tells the page it runs in the desktop app, and passes version and update events through.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('seastrum', {
  desktop: true,
  version: () => ipcRenderer.invoke('version'),
  onUpdate: cb => ipcRenderer.on('update', (e, info) => cb(info)),
  installUpdate: () => ipcRenderer.send('install-update')
});
