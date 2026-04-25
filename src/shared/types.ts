export const IPC = {
  TRANSLATE_TEXT: 'translate-text',
  TRANSLATE_IMAGE: 'translate-image',
  GET_CONFIG: 'get-config',
  SET_CONFIG: 'set-config',
  PUSH_MAIN_RESULT: 'push-main-result',
  PUSH_CONFIG: 'push-config',
  PUSH_PIN_STATE: 'push-pin-state',
  OPEN_SETTINGS: 'open-settings',
  OPEN_MAIN_WINDOW: 'open-main-window',
  GET_PIN_STATE: 'get-pin-state',
  SET_PIN_STATE: 'set-pin-state',
} as const

export type TranslationEngine = 'gemini' | 'system'
export type ThemeMode = 'light' | 'dark'

export interface AppConfig {
  apiKey: string
  translationEngine: TranslationEngine
  themeMode: ThemeMode
}

export interface TranslateTextRequest {
  text: string
  targetLanguage: string
}

export interface TranslateImageRequest {
  imagePath: string
  targetLanguage: string
}

export interface TranslationResult {
  text: string
  sourceText?: string
  error?: string
  loading?: boolean
}
