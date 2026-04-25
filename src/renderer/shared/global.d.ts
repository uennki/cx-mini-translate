import type { AppConfig, TranslationResult } from '../../shared/types'

declare global {
  interface Window {
    electronAPI: {
      translateText: (text: string) => Promise<TranslationResult>
      translateImage: (imagePath: string) => Promise<TranslationResult>
      getConfig: () => Promise<AppConfig>
      setConfig: (config: Partial<AppConfig>) => Promise<void>
      getPinState: () => Promise<boolean>
      setPinState: (pinned: boolean) => Promise<boolean>
      openSettings: () => void
      onMainResult: (callback: (result: TranslationResult) => void) => () => void
      onConfigChanged: (callback: (config: AppConfig) => void) => () => void
      onPinStateChanged: (callback: (pinned: boolean) => void) => () => void
    }
  }
}
