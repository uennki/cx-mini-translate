export interface TranslationDirection {
  sourceLanguage: 'Chinese' | 'English'
  targetLanguage: 'Chinese' | 'English'
}

const CHINESE_CHAR_RE = /[\u3400-\u9fff\uf900-\ufaff]/g
const ENGLISH_WORD_RE = /[A-Za-z]+(?:'[A-Za-z]+)*/g

function countMatches(text: string, regex: RegExp): number {
  return text.match(regex)?.length ?? 0
}

export function resolveTranslationDirection(text: string): TranslationDirection {
  const chineseCount = countMatches(text, CHINESE_CHAR_RE)
  const englishWordCount = countMatches(text, ENGLISH_WORD_RE)

  // OCR text often mixes Chinese sentences with English product names.
  // Comparing Chinese characters against English words is more stable than
  // counting raw English letters, which heavily overweights long names.
  if (chineseCount > englishWordCount) {
    return {
      sourceLanguage: 'Chinese',
      targetLanguage: 'English'
    }
  }

  if (englishWordCount > chineseCount) {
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
