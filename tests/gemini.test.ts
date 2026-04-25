import { beforeEach, describe, it, expect, vi } from 'vitest'

const mockGenerateContent = vi.fn()
const mockGetGenerativeModel = vi.fn().mockReturnValue({
  generateContent: mockGenerateContent
})

vi.mock('@google/generative-ai', () => ({
  GoogleGenerativeAI: vi.fn().mockImplementation(() => ({
    getGenerativeModel: mockGetGenerativeModel
  }))
}))

vi.mock('fs', () => ({
  readFileSync: vi.fn().mockReturnValue(Buffer.from('fake-image-data'))
}))

const { translateText, translateImage } = await import('../src/main/gemini')

beforeEach(() => {
  vi.clearAllMocks()
})

describe('translateText', () => {
  it('returns translated text on success', async () => {
    mockGenerateContent.mockResolvedValueOnce({ response: { text: () => 'こんにちは' } })
    const result = await translateText('test-key', 'Hello', 'English', 'Japanese')
    expect(result.text).toBe('こんにちは')
    expect(result.error).toBeUndefined()
  })

  it('includes source and target languages in prompt', async () => {
    mockGenerateContent.mockResolvedValueOnce({ response: { text: () => 'Bonjour' } })
    await translateText('test-key', 'Hello', 'English', 'French')
    const lastCall = mockGenerateContent.mock.calls.at(-1) as [string]
    expect(lastCall[0]).toContain('Source language: English')
    expect(lastCall[0]).toContain('Target language: French')
  })

  it('explicitly constrains chinese input to english output', async () => {
    mockGenerateContent.mockResolvedValueOnce({ response: { text: () => 'Redesign this settings page.' } })

    await translateText('test-key', '重新设计下这个设置页面', 'Chinese', 'English')

    const lastCall = mockGenerateContent.mock.calls.at(-1) as [string]
    expect(lastCall[0]).toContain('Source language: Simplified Chinese')
    expect(lastCall[0]).toContain('Target language: English')
    expect(lastCall[0]).toContain('The output must be English only')
  })

  it('returns error on API failure', async () => {
    mockGenerateContent.mockRejectedValueOnce(new Error('API quota exceeded'))
    const result = await translateText('test-key', 'Hello', 'English', 'Chinese')
    expect(result.error).toContain('API quota exceeded')
    expect(result.text).toBe('')
  })
})

describe('translateImage', () => {
  it('requests structured json output for OCR results', async () => {
    mockGenerateContent.mockResolvedValueOnce({
      response: {
        text: () => '{"sourceText":"Hello world"}'
      }
    }).mockResolvedValueOnce({
      response: {
        text: () => '你好，世界'
      }
    })

    await translateImage('test-key', '/tmp/shot.png')

    expect(mockGetGenerativeModel).toHaveBeenCalledWith(
      expect.objectContaining({
        generationConfig: expect.objectContaining({
          responseMimeType: 'application/json'
        })
      })
    )
  })

  it('returns source text and translated text from image', async () => {
    mockGenerateContent.mockResolvedValueOnce({
      response: {
        text: () => '{"sourceText":"Hello world"}'
      }
    }).mockResolvedValueOnce({
      response: {
        text: () => '你好，世界'
      }
    })
    const result = await translateImage('test-key', '/tmp/shot.png')
    expect(result.sourceText).toBe('Hello world')
    expect(result.text).toBe('你好，世界')
  })

  it('uses local language detection after image OCR', async () => {
    mockGenerateContent.mockResolvedValueOnce({
      response: {
        text: () => '{"sourceText":"重新设计下这个设置页面"}'
      }
    }).mockResolvedValueOnce({
      response: {
        text: () => 'Redesign this settings page.'
      }
    })

    await translateImage('test-key', '/tmp/shot.png')

    const translateCall = mockGenerateContent.mock.calls.at(-1) as [string]
    expect(translateCall[0]).toContain('Source language: Simplified Chinese')
    expect(translateCall[0]).toContain('Target language: English')
  })

  it('falls back to plain OCR text when json is missing', async () => {
    mockGenerateContent.mockResolvedValueOnce({ response: { text: () => '你好世界' } })
      .mockResolvedValueOnce({ response: { text: () => 'Hello world' } })
    const result = await translateImage('test-key', '/tmp/shot.png')
    expect(result.sourceText).toBe('你好世界')
    expect(result.text).toBe('Hello world')
  })

  it('returns error on API failure', async () => {
    mockGenerateContent.mockRejectedValueOnce(new Error('Image too large'))
    const result = await translateImage('test-key', '/tmp/shot.png')
    expect(result.error).toContain('Image too large')
  })
})
