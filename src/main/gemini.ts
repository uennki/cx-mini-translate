import { GoogleGenerativeAI } from '@google/generative-ai'
import * as fs from 'fs'
import type { TranslationResult } from '../shared/types'
import { resolveTranslationDirection } from './translation-direction'

const MODEL_NAME = 'gemini-2.5-flash-lite'
const IMAGE_OCR_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    sourceText: { type: 'string' }
  },
  required: ['sourceText']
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

function parseImageOcrResponse(rawText: string): string {
  const jsonText = extractJsonObject(rawText)

  try {
    const parsed = JSON.parse(jsonText) as { sourceText?: unknown }
    const sourceText = typeof parsed.sourceText === 'string' ? parsed.sourceText.trim() : ''
    if (sourceText) return sourceText
  } catch {
    // Fall through to plain-text fallback when the model does not return valid JSON.
  }

  return rawText.trim()
}

function languageName(language: string): string {
  return language === 'Chinese' ? 'Simplified Chinese' : language
}

function targetLanguageRule(targetLanguage: string): string {
  if (targetLanguage === 'Chinese') {
    return 'The output must be Simplified Chinese only. Do not output English unless it is an original proper noun or technical term that should remain unchanged.'
  }

  if (targetLanguage === 'English') {
    return 'The output must be English only. Do not output Chinese unless it is an original proper noun that should remain unchanged.'
  }

  return `The output must be ${targetLanguage} only.`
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
    const prompt = [
      'You are a strict Chinese-English translation engine.',
      `Source language: ${languageName(sourceLanguage)}.`,
      `Target language: ${languageName(targetLanguage)}.`,
      targetLanguageRule(targetLanguage),
      'Return only the translated text. Do not explain, paraphrase in the source language, or add markdown.',
      '',
      text
    ].join('\n')
    const result = await model.generateContent(prompt)
    return { text: result.response.text().trim() }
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
        responseSchema: IMAGE_OCR_RESPONSE_SCHEMA
      }
    })
    const base64Image = fs.readFileSync(imagePath).toString('base64')
    const result = await model.generateContent([
      [
        'Extract all readable text from this image.',
        'Return JSON only with the field sourceText.',
        'Do not include markdown fences or extra explanation.'
      ].join('\n'),
      { inlineData: { mimeType: 'image/png', data: base64Image } }
    ])
    const sourceText = parseImageOcrResponse(result.response.text())
    if (!sourceText) return { text: '', sourceText: '', error: '未识别到可翻译文本' }

    const { sourceLanguage, targetLanguage } = resolveTranslationDirection(sourceText)
    const translated = await translateText(apiKey, sourceText, sourceLanguage, targetLanguage)
    return { ...translated, sourceText }
  } catch (err) {
    return { text: '', error: formatGeminiError(err) }
  }
}
