import { GoogleGenerativeAI } from '@google/generative-ai'
import * as fs from 'fs'
import type { TranslationResult } from '../shared/types'

export async function translateText(
  apiKey: string,
  text: string,
  targetLanguage: string
): Promise<TranslationResult> {
  try {
    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' })
    const prompt = `Translate the following text to ${targetLanguage}. Return only the translated text, no explanation:\n\n${text}`
    const result = await model.generateContent(prompt)
    return { text: result.response.text() }
  } catch (err) {
    return { text: '', error: err instanceof Error ? err.message : String(err) }
  }
}

export async function translateImage(
  apiKey: string,
  imagePath: string,
  targetLanguage: string
): Promise<TranslationResult> {
  try {
    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' })
    const base64Image = fs.readFileSync(imagePath).toString('base64')
    const result = await model.generateContent([
      `Extract all text from this image and translate it to ${targetLanguage}. Return only the translated text.`,
      { inlineData: { mimeType: 'image/png', data: base64Image } }
    ])
    return { text: result.response.text() }
  } catch (err) {
    return { text: '', error: err instanceof Error ? err.message : String(err) }
  }
}
