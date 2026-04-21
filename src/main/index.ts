import { app, BrowserWindow, ipcMain, screen } from 'electron'
import { join } from 'path'
import { getConfig, setConfig } from './config'
import { translateText, translateImage } from './gemini'
import { IPC } from '../shared/types'
import type { TranslateTextRequest, TranslateImageRequest } from '../shared/types'

let mainWindow: BrowserWindow | null = null
let bubbleWindow: BrowserWindow | null = null
let settingsWindow: BrowserWindow | null = null

export function getMainWindow(): BrowserWindow | null { return mainWindow }

function loadUrl(win: BrowserWindow, page: string): void {
  if (process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(`${process.env['ELECTRON_RENDERER_URL']}/${page}/index.html`)
  } else {
    win.loadFile(join(__dirname, `../renderer/${page}/index.html`))
  }
}

function createMainWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 600, height: 400, show: false, titleBarStyle: 'hiddenInset',
    webPreferences: { preload: join(__dirname, '../preload/index.js'), contextIsolation: true, nodeIntegration: false }
  })
  loadUrl(win, 'main-window')
  win.on('close', (e) => { e.preventDefault(); win.hide() })
  return win
}

function createBubbleWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 360, height: 180, show: false, frame: false,
    transparent: true, alwaysOnTop: true, resizable: false, skipTaskbar: true,
    webPreferences: { preload: join(__dirname, '../preload/index.js'), contextIsolation: true, nodeIntegration: false }
  })
  loadUrl(win, 'bubble')
  return win
}

function createSettingsWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 460, height: 300, show: false, resizable: false, titleBarStyle: 'hiddenInset',
    webPreferences: { preload: join(__dirname, '../preload/index.js'), contextIsolation: true, nodeIntegration: false }
  })
  loadUrl(win, 'settings')
  win.on('close', (e) => { e.preventDefault(); win.hide() })
  return win
}

function registerIpcHandlers(): void {
  ipcMain.handle(IPC.TRANSLATE_TEXT, async (_e, req: TranslateTextRequest) => {
    const { apiKey, targetLanguage } = getConfig()
    if (!apiKey) return { text: '', error: 'API Key 未配置，请先前往设置填写 Gemini API Key' }
    return translateText(apiKey, req.text, req.targetLanguage || targetLanguage)
  })

  ipcMain.handle(IPC.TRANSLATE_IMAGE, async (_e, req: TranslateImageRequest) => {
    const { apiKey, targetLanguage } = getConfig()
    if (!apiKey) return { text: '', error: 'API Key 未配置，请先前往设置填写 Gemini API Key' }
    return translateImage(apiKey, req.imagePath, req.targetLanguage || targetLanguage)
  })

  ipcMain.handle(IPC.GET_CONFIG, () => getConfig())
  ipcMain.handle(IPC.SET_CONFIG, (_e, config) => setConfig(config))
  ipcMain.on(IPC.OPEN_SETTINGS, () => { settingsWindow?.show(); settingsWindow?.focus() })
  ipcMain.on(IPC.OPEN_MAIN_WINDOW, () => { mainWindow?.show(); mainWindow?.focus() })
}

export function showBubble(result: { text: string; error?: string }): void {
  if (!bubbleWindow) return
  const cursor = screen.getCursorScreenPoint()
  const { workArea } = screen.getDisplayNearestPoint(cursor)
  const bw = 360
  let x = cursor.x + 12
  if (x + bw > workArea.x + workArea.width) x = cursor.x - bw - 12
  bubbleWindow.setPosition(x, cursor.y + 12)
  bubbleWindow.show()
  bubbleWindow.webContents.send(IPC.PUSH_BUBBLE_RESULT, result)
}

app.whenReady().then(() => {
  app.dock?.hide()
  mainWindow = createMainWindow()
  bubbleWindow = createBubbleWindow()
  settingsWindow = createSettingsWindow()
  registerIpcHandlers()
  import('./tray').then(({ setupTray }) => setupTray(mainWindow!, settingsWindow!))
  import('./shortcuts').then(({ registerShortcuts }) => registerShortcuts())
})

app.on('window-all-closed', () => { /* menu bar app — never quit on window close */ })
