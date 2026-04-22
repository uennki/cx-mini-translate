import { describe, expect, it, vi } from 'vitest'

const mockGeminiTranslate = vi.fn()
const mockSystemTranslate = vi.fn()

vi.mock('../src/main/gemini', () => ({
  translateText: mockGeminiTranslate
}))

vi.mock('../src/main/system-translation', () => ({
  translateWithSystem: mockSystemTranslate
}))

const { translateTextWithEngine } = await import('../src/main/translator')

describe('translateTextWithEngine', () => {
  it('uses gemini when engine is gemini', async () => {
    mockGeminiTranslate.mockResolvedValueOnce({ text: '你好' })

    const result = await translateTextWithEngine('gemini', 'test-key', 'Hello')

    expect(mockGeminiTranslate).toHaveBeenCalledWith('test-key', 'Hello', 'English', 'Chinese')
    expect(result.text).toBe('你好')
  })

  it('uses system translation when engine is system', async () => {
    mockSystemTranslate.mockResolvedValueOnce('你好')

    const result = await translateTextWithEngine('system', '', 'Hello')

    expect(mockSystemTranslate).toHaveBeenCalledWith('Hello', 'English', 'Chinese')
    expect(result.text).toBe('你好')
  })

  it('returns a normalized error when system translation fails', async () => {
    mockSystemTranslate.mockRejectedValueOnce(new Error('system unavailable'))

    const result = await translateTextWithEngine('system', '', 'Hello')

    expect(result.error).toContain('system unavailable')
    expect(result.text).toBe('')
  })
})
