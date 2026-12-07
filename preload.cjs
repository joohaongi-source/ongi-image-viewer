const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ongiDesktop', {
  fontFamilies: () => ipcRenderer.invoke('ongi:font-families'),
  viewerReady: () => ipcRenderer.send('ongi:viewer-ready'),
  openDefaultApps: () => ipcRenderer.send('ongi:open-default-apps'),
  setAlwaysOnTop: (enabled) => ipcRenderer.send('ongi:set-always-on-top', enabled),
  localImages: (request) => ipcRenderer.invoke('ongi:local-images', request),
  onImage: (receive) => {
    ipcRenderer.on('ongi:associated-image', (_event, image) => receive(image));
  },
});
