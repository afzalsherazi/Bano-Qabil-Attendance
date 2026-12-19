const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  version: () => ipcRenderer.invoke('version'),
  load: () => ipcRenderer.invoke('load'),
  save: (d) => ipcRenderer.invoke('save', d),
  exportFile: (name, text) => ipcRenderer.invoke('export', name, text),
  importFile: () => ipcRenderer.invoke('import')
});
