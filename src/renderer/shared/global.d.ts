import type { AppConfig, TranslationResult } from '../../shared/types'

declare global {
  interface Window {
    electronAPI: {
      translateText: (text: string) => Promise<TranslationResult>
      translateImage: (imagePath: string) => Promise<TranslationResult>
      getConfig: () => Promise<AppConfig>
      setConfig: (config: Partial<AppConfig>) => Promise<void>
      openSettings: () => void
      onMainResult: (callback: (result: TranslationResult) => void) => () => void
    }
  }
}
