import type { AppConfig, TranslationResult } from '../../shared/types'

declare global {
  interface Window {
    electronAPI: {
      translateText: (text: string, targetLanguage: string) => Promise<TranslationResult>
      translateImage: (imagePath: string, targetLanguage: string) => Promise<TranslationResult>
      getConfig: () => Promise<AppConfig>
      setConfig: (config: Partial<AppConfig>) => Promise<void>
      openSettings: () => void
      onBubbleResult: (callback: (result: TranslationResult) => void) => () => void
      onMainResult: (callback: (result: TranslationResult) => void) => () => void
    }
  }
}
