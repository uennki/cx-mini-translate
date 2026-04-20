export const IPC = {
  TRANSLATE_TEXT: 'translate-text',
  TRANSLATE_IMAGE: 'translate-image',
  GET_CONFIG: 'get-config',
  SET_CONFIG: 'set-config',
  PUSH_BUBBLE_RESULT: 'push-bubble-result',
  PUSH_MAIN_RESULT: 'push-main-result',
  OPEN_SETTINGS: 'open-settings',
  OPEN_MAIN_WINDOW: 'open-main-window',
} as const

export interface AppConfig {
  apiKey: string
  targetLanguage: string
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
  error?: string
}
