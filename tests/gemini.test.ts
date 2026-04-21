import { describe, it, expect, vi } from 'vitest'

const mockGenerateContent = vi.fn()

vi.mock('@google/generative-ai', () => ({
  GoogleGenerativeAI: vi.fn().mockImplementation(() => ({
    getGenerativeModel: vi.fn().mockReturnValue({
      generateContent: mockGenerateContent
    })
  }))
}))

vi.mock('fs', () => ({
  readFileSync: vi.fn().mockReturnValue(Buffer.from('fake-image-data'))
}))

const { translateText, translateImage } = await import('../src/main/gemini')

describe('translateText', () => {
  it('returns translated text on success', async () => {
    mockGenerateContent.mockResolvedValueOnce({ response: { text: () => 'こんにちは' } })
    const result = await translateText('test-key', 'Hello', 'Japanese')
    expect(result.text).toBe('こんにちは')
    expect(result.error).toBeUndefined()
  })

  it('includes target language in prompt', async () => {
    mockGenerateContent.mockResolvedValueOnce({ response: { text: () => 'Bonjour' } })
    await translateText('test-key', 'Hello', 'French')
    const lastCall = mockGenerateContent.mock.calls.at(-1) as [string]
    expect(lastCall[0]).toContain('French')
  })

  it('returns error on API failure', async () => {
    mockGenerateContent.mockRejectedValueOnce(new Error('API quota exceeded'))
    const result = await translateText('test-key', 'Hello', 'Chinese')
    expect(result.error).toContain('API quota exceeded')
    expect(result.text).toBe('')
  })
})

describe('translateImage', () => {
  it('returns translated text from image', async () => {
    mockGenerateContent.mockResolvedValueOnce({ response: { text: () => '你好世界' } })
    const result = await translateImage('test-key', '/tmp/shot.png', 'Chinese')
    expect(result.text).toBe('你好世界')
  })

  it('returns error on API failure', async () => {
    mockGenerateContent.mockRejectedValueOnce(new Error('Image too large'))
    const result = await translateImage('test-key', '/tmp/shot.png', 'Chinese')
    expect(result.error).toContain('Image too large')
  })
})
