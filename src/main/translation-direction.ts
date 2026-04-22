export interface TranslationDirection {
  sourceLanguage: 'Chinese' | 'English'
  targetLanguage: 'Chinese' | 'English'
}

const CHINESE_CHAR_RE = /[\u3400-\u9fff\uf900-\ufaff]/
const ENGLISH_CHAR_RE = /[A-Za-z]/

export function resolveTranslationDirection(text: string): TranslationDirection {
  const hasChinese = CHINESE_CHAR_RE.test(text)
  const hasEnglish = ENGLISH_CHAR_RE.test(text)

  if (hasChinese) {
    return {
      sourceLanguage: 'Chinese',
      targetLanguage: 'English'
    }
  }

  if (hasEnglish) {
    return {
      sourceLanguage: 'English',
      targetLanguage: 'Chinese'
    }
  }

  return {
    sourceLanguage: 'English',
    targetLanguage: 'Chinese'
  }
}
