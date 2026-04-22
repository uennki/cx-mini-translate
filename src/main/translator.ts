import type { TranslationEngine, TranslationResult } from '../shared/types'
import { translateText as translateWithGemini } from './gemini'
import { translateWithSystem } from './system-translation'
import { resolveTranslationDirection } from './translation-direction'

export async function translateTextWithEngine(
  engine: TranslationEngine,
  apiKey: string,
  text: string
): Promise<TranslationResult> {
  const { sourceLanguage, targetLanguage } = resolveTranslationDirection(text)

  if (engine === 'system') {
    try {
      const translated = await translateWithSystem(text, sourceLanguage, targetLanguage)
      return { text: translated }
    } catch (error) {
      return { text: '', error: error instanceof Error ? error.message : String(error) }
    }
  }

  return translateWithGemini(apiKey, text, sourceLanguage, targetLanguage)
}
