const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  printSilent: (options) => ipcRenderer.invoke('print-silent', options),
  getPrinters: () => ipcRenderer.invoke('get-printers'),
  saveFile: (defaultName, content, type) => ipcRenderer.invoke('save-file', { defaultName, content, type }),
  getAppVersion: () => ipcRenderer.invoke('get-app-version')
});
