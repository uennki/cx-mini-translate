import { contextBridge, ipcRenderer } from 'electron'
import type { AppConfig, TranslationResult } from '../shared/types'

contextBridge.exposeInMainWorld('electronAPI', {
  translateText: (text: string, targetLanguage: string): Promise<TranslationResult> =>
    ipcRenderer.invoke('translate-text', { text, targetLanguage }),

  translateImage: (imagePath: string, targetLanguage: string): Promise<TranslationResult> =>
    ipcRenderer.invoke('translate-image', { imagePath, targetLanguage }),

  getConfig: (): Promise<AppConfig> =>
    ipcRenderer.invoke('get-config'),

  setConfig: (config: Partial<AppConfig>): Promise<void> =>
    ipcRenderer.invoke('set-config', config),

  openSettings: (): void =>
    ipcRenderer.send('open-settings'),

  onBubbleResult: (callback: (result: TranslationResult) => void): (() => void) => {
    const handler = (_: Electron.IpcRendererEvent, result: TranslationResult): void =>
      callback(result)
    ipcRenderer.on('push-bubble-result', handler)
    return () => ipcRenderer.removeListener('push-bubble-result', handler)
  },

  onMainResult: (callback: (result: TranslationResult) => void): (() => void) => {
    const handler = (_: Electron.IpcRendererEvent, result: TranslationResult): void =>
      callback(result)
    ipcRenderer.on('push-main-result', handler)
    return () => ipcRenderer.removeListener('push-main-result', handler)
  }
})
