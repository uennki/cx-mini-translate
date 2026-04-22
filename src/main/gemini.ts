import { GoogleGenerativeAI } from '@google/generative-ai'
import * as fs from 'fs'
import type { TranslationResult } from '../shared/types'

const MODEL_NAME = 'gemini-2.5-flash-lite'
const IMAGE_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    sourceText: { type: 'string' },
    translatedText: { type: 'string' }
  },
  required: ['sourceText', 'translatedText']
} as const

function formatGeminiError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err)

  if (message.includes('[503 Service Unavailable]')) {
    return 'Gemini 服务当前繁忙，请稍后重试。'
  }

  if (message.includes('[404 Not Found]') && message.includes('no longer available')) {
    return '当前配置的 Gemini 模型已不可用，请升级到新的可用模型。'
  }

  return message
}

function extractJsonObject(rawText: string): string {
  const fencedMatch = rawText.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fencedMatch?.[1]) return fencedMatch[1].trim()
  return rawText.trim()
}

function parseImageTranslationResponse(rawText: string): TranslationResult {
  const jsonText = extractJsonObject(rawText)

  try {
    const parsed = JSON.parse(jsonText) as { sourceText?: unknown; translatedText?: unknown }
    const sourceText = typeof parsed.sourceText === 'string' ? parsed.sourceText.trim() : ''
    const translatedText = typeof parsed.translatedText === 'string' ? parsed.translatedText.trim() : ''

    if (sourceText || translatedText) {
      return { text: translatedText, sourceText }
    }
  } catch {
    // Fall through to plain-text fallback when the model does not return valid JSON.
  }

  return { text: rawText.trim() }
}

export async function translateText(
  apiKey: string,
  text: string,
  sourceLanguage: string,
  targetLanguage: string
): Promise<TranslationResult> {
  try {
    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel({ model: MODEL_NAME })
    const prompt = `Translate the following text from ${sourceLanguage} to ${targetLanguage}. Return only the translated text, no explanation:\n\n${text}`
    const result = await model.generateContent(prompt)
    return { text: result.response.text() }
  } catch (err) {
    return { text: '', error: formatGeminiError(err) }
  }
}

export async function translateImage(
  apiKey: string,
  imagePath: string
): Promise<TranslationResult> {
  try {
    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel({
      model: MODEL_NAME,
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: IMAGE_RESPONSE_SCHEMA
      }
    })
    const base64Image = fs.readFileSync(imagePath).toString('base64')
    const result = await model.generateContent([
      [
        'Extract all readable text from this image.',
        'Detect whether the recognized text is primarily Chinese or English.',
        'If the source text is Chinese, translate it to English.',
        'If the source text is English, translate it to Chinese.',
        'Return JSON only with the fields sourceText and translatedText.',
        'Do not include markdown fences or extra explanation.'
      ].join('\n'),
      { inlineData: { mimeType: 'image/png', data: base64Image } }
    ])
    return parseImageTranslationResponse(result.response.text())
  } catch (err) {
    return { text: '', error: formatGeminiError(err) }
  }
}
