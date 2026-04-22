import { app, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { getConfig, setConfig } from './config'
import { translateImage } from './gemini'
import { recognizeTextFromImage, startOcrHelper, stopOcrHelper } from './ocr'
import { translateTextWithEngine } from './translator'
import { IPC } from '../shared/types'
import type { TranslateTextRequest, TranslateImageRequest } from '../shared/types'

let mainWindow: BrowserWindow | null = null
let settingsWindow: BrowserWindow | null = null
let isQuitting = false

export function getMainWindow(): BrowserWindow | null { return mainWindow }

function resetMainWindowState(): void {
  mainWindow?.webContents.send(IPC.PUSH_MAIN_RESULT, {
    text: '',
    sourceText: '',
    loading: false
  })
}

export function showMainWindow(reset = false): void {
  if (!mainWindow) return
  if (reset) resetMainWindowState()
  mainWindow.setAlwaysOnTop(true, 'floating')
  mainWindow.show()
  mainWindow.focus()
  mainWindow.moveTop()
  setTimeout(() => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.setAlwaysOnTop(false)
  }, 250)
}

function loadUrl(win: BrowserWindow, page: string): void {
  if (process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(`${process.env['ELECTRON_RENDERER_URL']}/${page}/index.html`)
  } else {
    win.loadFile(join(__dirname, `../renderer/${page}/index.html`))
  }
}

function createMainWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 680, height: 520, minWidth: 620, minHeight: 460, show: false, titleBarStyle: 'hiddenInset',
    webPreferences: { preload: join(__dirname, '../preload/index.js'), contextIsolation: true, nodeIntegration: false }
  })
  loadUrl(win, 'main-window')
  win.on('close', (e) => {
    if (isQuitting) return
    e.preventDefault()
    win.hide()
  })
  return win
}

function createSettingsWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 700, height: 640, show: false, resizable: false, titleBarStyle: 'hiddenInset',
    webPreferences: { preload: join(__dirname, '../preload/index.js'), contextIsolation: true, nodeIntegration: false }
  })
  loadUrl(win, 'settings')
  win.on('close', (e) => {
    if (isQuitting) return
    e.preventDefault()
    win.hide()
  })
  return win
}

function registerIpcHandlers(): void {
  ipcMain.handle(IPC.TRANSLATE_TEXT, async (_e, req: TranslateTextRequest) => {
    const { apiKey, translationEngine } = getConfig()
    if (translationEngine === 'gemini' && !apiKey) {
      return { text: '', error: 'API Key 未配置，请先前往设置填写 Gemini API Key' }
    }
    return translateTextWithEngine(translationEngine, apiKey, req.text)
  })

  ipcMain.handle(IPC.TRANSLATE_IMAGE, async (_e, req: TranslateImageRequest) => {
    const { apiKey, translationEngine } = getConfig()

    if (translationEngine === 'gemini') {
      if (!apiKey) return { text: '', error: 'API Key 未配置，请先前往设置填写 Gemini API Key' }
      return translateImage(apiKey, req.imagePath)
    }

    try {
      const sourceText = await recognizeTextFromImage(req.imagePath)
      if (!sourceText) return { text: '', sourceText: '', error: '未识别到可翻译文本' }
      const result = await translateTextWithEngine('system', apiKey, sourceText)
      return { ...result, sourceText }
    } catch (error) {
      return { text: '', error: error instanceof Error ? error.message : String(error) }
    }
  })

  ipcMain.handle(IPC.GET_CONFIG, () => getConfig())
  ipcMain.handle(IPC.SET_CONFIG, (_e, config) => setConfig(config))
  ipcMain.on(IPC.OPEN_SETTINGS, () => { settingsWindow?.show(); settingsWindow?.focus() })
  ipcMain.on(IPC.OPEN_MAIN_WINDOW, () => showMainWindow(true))
}

app.whenReady().then(() => {
  app.dock?.hide()
  mainWindow = createMainWindow()
  settingsWindow = createSettingsWindow()
  registerIpcHandlers()
  void startOcrHelper().catch(() => {
    // Fallback OCR will still work even if helper prewarm fails.
  })
  import('./tray').then(({ setupTray }) => setupTray(mainWindow!, settingsWindow!))
  import('./shortcuts').then(({ registerShortcuts }) => registerShortcuts())
})

app.on('before-quit', () => {
  isQuitting = true
  stopOcrHelper()
})

app.on('window-all-closed', () => { /* menu bar app — never quit on window close */ })
