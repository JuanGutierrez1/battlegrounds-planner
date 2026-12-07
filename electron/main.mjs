// Overlay de escritorio con dos ventanas:
// - el panel: chico, movible, con la taberna y las comps sugeridas;
// - las marcas: transparente, del tamaño de la pantalla y sin recibir clicks, que dibuja aros
//   sobre los esbirros de la tienda del juego.
import { app, BrowserWindow, ipcMain, screen } from 'electron'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { watchForeground } from './foreground.mjs'
import { enableLogConfig, watchPowerLog } from './logwatcher.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const DEV_URL = process.env.VITE_DEV_URL
const BOUNDS_FILE = join(app.getPath('userData'), 'overlay-bounds.json')
const MARKERS_FILE = join(app.getPath('userData'), 'marker-config.json')

/**
 * Dónde están los esbirros de la tienda, en píxeles reales de pantalla. Medido en 1920x1080:
 * la fila está centrada y cada lugar está a una distancia fija del siguiente.
 */
const DEFAULT_MARKERS = { centerX: 960, y: 405, spacing: 139, width: 128, height: 164 }

const readJson = (file, fallback) => {
  try {
    return { ...fallback, ...JSON.parse(readFileSync(file, 'utf8')) }
  } catch {
    return fallback
  }
}

function panelBounds() {
  const { workArea } = screen.getPrimaryDisplay()
  // Primera vez: arriba a la derecha de la pantalla principal.
  return readJson(BOUNDS_FILE, { width: 340, height: 620, x: workArea.x + workArea.width - 360, y: workArea.y + 80 })
}

function load(win, view) {
  if (DEV_URL) win.loadURL(`${DEV_URL}/overlay.html${view ? `?view=${view}` : ''}`)
  else win.loadFile(join(here, '..', 'dist', 'overlay.html'), view ? { query: { view } } : undefined)
}

const webPreferences = { preload: join(here, 'preload.cjs'), contextIsolation: true }

function createPanel() {
  const win = new BrowserWindow({
    ...panelBounds(),
    minWidth: 260,
    minHeight: 200,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    title: 'BG Planner Overlay',
    webPreferences,
  })
  // Nivel alto para quedar por encima del juego en pantalla completa sin bordes.
  win.setAlwaysOnTop(true, 'screen-saver')

  const saveBounds = () => writeFileSync(BOUNDS_FILE, JSON.stringify(win.getBounds()))
  win.on('moved', saveBounds)
  win.on('resized', saveBounds)
  load(win)
  return win
}

function createMarkers() {
  const { bounds } = screen.getPrimaryDisplay()
  const win = new BrowserWindow({
    ...bounds,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    focusable: false,
    skipTaskbar: true,
    hasShadow: false,
    alwaysOnTop: true,
    title: 'BG Planner Marcas',
    webPreferences,
  })
  win.setAlwaysOnTop(true, 'screen-saver')
  // Los clicks pasan de largo hacia el juego.
  win.setIgnoreMouseEvents(true)
  load(win, 'markers')
  return win
}

app.whenReady().then(() => {
  const panel = createPanel()
  const markers = createMarkers()
  const windows = [panel, markers]
  const broadcast = (channel, payload) => {
    for (const w of windows) if (!w.isDestroyed()) w.webContents.send(channel, payload)
  }

  let markerSettings = { config: readJson(MARKERS_FILE, DEFAULT_MARKERS), calibrating: false }

  const watcher = watchPowerLog((event) => broadcast('bg-update', event))

  // Las marcas solo se ven con Hearthstone (o el propio overlay) al frente. Al calibrar, siempre.
  let gameInFront = true
  const updateMarkersVisibility = () => {
    if (markers.isDestroyed()) return
    if (gameInFront || markerSettings.calibrating) markers.showInactive()
    else markers.hide()
  }
  const foreground = watchForeground((name) => {
    gameInFront = /^(hearthstone|electron)$/i.test(name)
    updateMarkersVisibility()
  })

  ipcMain.on('overlay-ready', (event) => {
    watcher.resend()
    event.sender.send('marker-settings', markerSettings)
  })
  ipcMain.on('overlay-close', () => app.quit())
  ipcMain.handle('enable-log-config', () => enableLogConfig())
  ipcMain.on('set-marker-settings', (_event, next) => {
    const config = next.reset ? DEFAULT_MARKERS : { ...markerSettings.config, ...next.config }
    markerSettings = { config, calibrating: next.calibrating ?? markerSettings.calibrating }
    writeFileSync(MARKERS_FILE, JSON.stringify(config))
    broadcast('marker-settings', markerSettings)
    updateMarkersVisibility()
  })

  // Si se cierra el panel, se cierra todo (la ventana de marcas no tiene controles).
  panel.on('closed', () => app.quit())
  app.on('window-all-closed', () => app.quit())
  app.on('will-quit', () => {
    watcher.stop()
    foreground.stop()
  })
})
