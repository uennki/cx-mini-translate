import { globalShortcut } from 'electron'
import { getConfig } from './config'
import { captureScreenshot } from './screenshot'
import { recognizeTextFromImage } from './ocr'
import { showMainWindow, getMainWindow } from './index'
import { translateTextWithEngine } from './translator'
import { IPC } from '../shared/types'

function registerOrWarn(accelerator: string, handler: () => void): void {
  const registered = globalShortcut.register(accelerator, handler)
  if (!registered) {
    console.warn(`[translateBar] Failed to register shortcut: ${accelerator}`)
  }
}

export function registerShortcuts(): void {
  // ⌥A — open main window
  registerOrWarn('Alt+A', () => {
    showMainWindow(true)
  })

  // ⌥S — screenshot OCR → main window result
  registerOrWarn('Alt+S', async () => {
    const imagePath = await captureScreenshot()
    if (!imagePath) return
    showMainWindow(true)
    const win = getMainWindow()
    win?.webContents.send(IPC.PUSH_MAIN_RESULT, { text: '', sourceText: '', loading: true })

    let sourceText = ''
    try {
      sourceText = await recognizeTextFromImage(imagePath)
    } catch (error) {
      win?.webContents.send(IPC.PUSH_MAIN_RESULT, {
        text: '',
        error: error instanceof Error ? error.message : String(error),
        loading: false
      })
      return
    }

    win?.webContents.send(IPC.PUSH_MAIN_RESULT, {
      text: '',
      sourceText,
      loading: true
    })

    const { apiKey, translationEngine } = getConfig()
    if (translationEngine === 'gemini' && !apiKey) {
      win?.webContents.send(IPC.PUSH_MAIN_RESULT, {
        text: '',
        sourceText,
        error: 'API Key 未配置，请先前往设置填写 Gemini API Key',
        loading: false
      })
      return
    }

    if (!sourceText) {
      win?.webContents.send(IPC.PUSH_MAIN_RESULT, {
        text: '',
        sourceText: '',
        error: '未识别到可翻译文本',
        loading: false
      })
      return
    }

    const result = await translateTextWithEngine(translationEngine, apiKey, sourceText)
    win?.webContents.send(IPC.PUSH_MAIN_RESULT, {
      ...result,
      sourceText,
      loading: false
    })
  })
}

export function unregisterShortcuts(): void {
  globalShortcut.unregisterAll()
}
