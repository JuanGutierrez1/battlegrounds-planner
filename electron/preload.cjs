// Puente seguro entre el proceso principal y las ventanas del overlay (window.bgOverlay).
const { contextBridge, ipcRenderer } = require('electron')

const subscribe = (channel, callback) => {
  const listener = (_event, payload) => callback(payload)
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.removeListener(channel, listener)
}

contextBridge.exposeInMainWorld('bgOverlay', {
  onUpdate: (callback) => subscribe('bg-update', callback),
  onMarkerSettings: (callback) => subscribe('marker-settings', callback),
  /** Avisa que la ventana está lista: el proceso principal reenvía el último estado. */
  ready: () => ipcRenderer.send('overlay-ready'),
  setMarkerSettings: (settings) => ipcRenderer.send('set-marker-settings', settings),
  enableLogConfig: () => ipcRenderer.invoke('enable-log-config'),
  close: () => ipcRenderer.send('overlay-close'),
})
