import { beforeEach, describe, expect, it, vi } from 'vitest'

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
  beforeEach(() => {
    vi.clearAllMocks()
  })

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

  it('detects mixed OCR text by dominant language instead of any single character', async () => {
    mockGeminiTranslate.mockResolvedValueOnce({ text: 'programmers can still make money' })

    await translateTextWithEngine('gemini', 'test-key', '讲个在 X 上可能会被骂的')

    expect(mockGeminiTranslate).toHaveBeenCalledWith(
      'test-key',
      '讲个在 X 上可能会被骂的',
      'Chinese',
      'English'
    )
  })

  it('keeps english-first mixed text translating into chinese', async () => {
    mockGeminiTranslate.mockResolvedValueOnce({ text: '你好 world' })

    await translateTextWithEngine('gemini', 'test-key', 'Hello from OpenAI team, 下周见')

    expect(mockGeminiTranslate).toHaveBeenCalledWith(
      'test-key',
      'Hello from OpenAI team, 下周见',
      'English',
      'Chinese'
    )
  })

  it('treats chinese sentences with embedded product names as chinese-first', async () => {
    mockGeminiTranslate.mockResolvedValueOnce({ text: 'Computer Use is already in place...' })

    await translateTextWithEngine(
      'gemini',
      'test-key',
      'Computer Use 已经做好了，但是 Codex 作为 Computer Use Harness 还没做好。现在CUH 已经在代替CUA 了，接下来 Computer Use Harness 应该是一个很火热的领域。'
    )

    expect(mockGeminiTranslate).toHaveBeenCalledWith(
      'test-key',
      'Computer Use 已经做好了，但是 Codex 作为 Computer Use Harness 还没做好。现在CUH 已经在代替CUA 了，接下来 Computer Use Harness 应该是一个很火热的领域。',
      'Chinese',
      'English'
    )
  })
})
