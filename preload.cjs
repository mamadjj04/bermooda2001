const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('bermoodaLocal', Object.freeze({
  status: () => ipcRenderer.invoke('bermooda:local-status'),
  chat: (payload) => ipcRenderer.invoke('bermooda:local-chat', payload),
  generateImage: (payload) => ipcRenderer.invoke('bermooda:local-image', payload)
}));
