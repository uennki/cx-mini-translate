import { globalShortcut, clipboard } from 'electron'
import { getConfig } from './config'
import { translateText, translateImage } from './gemini'
import { captureScreenshot } from './screenshot'
import { showBubble, getMainWindow } from './index'

export function registerShortcuts(): void {
  // ⌥Space — read clipboard → translate → bubble
  globalShortcut.register('Alt+Space', async () => {
    const text = clipboard.readText().trim()
    if (!text) return
    const { apiKey, targetLanguage } = getConfig()
    if (!apiKey) { showBubble({ text: '', error: 'API Key 未配置' }); return }
    showBubble({ text: '翻译中…' })
    showBubble(await translateText(apiKey, text, targetLanguage))
  })

  // ⌘⇧T — open main window
  globalShortcut.register('CommandOrControl+Shift+T', () => {
    const win = getMainWindow()
    if (win) { win.show(); win.focus() }
  })

  // ⌘⇧S — screenshot OCR → main window result
  globalShortcut.register('CommandOrControl+Shift+S', async () => {
    const imagePath = await captureScreenshot()
    if (!imagePath) return
    const { apiKey, targetLanguage } = getConfig()
    if (!apiKey) { showBubble({ text: '', error: 'API Key 未配置' }); return }
    const win = getMainWindow()
    win?.show(); win?.focus()
    const result = await translateImage(apiKey, imagePath, targetLanguage)
    win?.webContents.send('push-main-result', result)
  })
}

export function unregisterShortcuts(): void {
  globalShortcut.unregisterAll()
}
