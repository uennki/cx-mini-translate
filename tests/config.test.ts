import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockExistsSync = vi.fn()
const mockReadFileSync = vi.fn()
const mockWriteFileSync = vi.fn()
const mockMkdirSync = vi.fn()

vi.mock('electron', () => ({
  app: {
    getPath: vi.fn().mockReturnValue('/tmp/translatebar-test')
  }
}))

vi.mock('fs', () => ({
  existsSync: mockExistsSync,
  readFileSync: mockReadFileSync,
  writeFileSync: mockWriteFileSync,
  mkdirSync: mockMkdirSync
}))

const { getConfig, setConfig } = await import('../src/main/config')

describe('config', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    delete process.env.GEMINI_API_KEY
    delete process.env.VITE_GEMINI_API_KEY
  })

  it('getConfig returns default values', () => {
    mockExistsSync.mockReturnValue(false)
    const config = getConfig()
    expect(config.apiKey).toBe('')
    expect(config.translationEngine).toBe('gemini')
    expect(config.themeMode).toBe('light')
  })

  it('getConfig falls back to env api key when file config is empty', () => {
    process.env.GEMINI_API_KEY = 'env-test-key'
    mockExistsSync.mockReturnValue(true)
    mockReadFileSync.mockReturnValue(JSON.stringify({ apiKey: '', translationEngine: 'gemini' }))

    expect(getConfig().apiKey).toBe('env-test-key')
  })

  it('setConfig updates apiKey', () => {
    mockExistsSync.mockReturnValue(false)
    setConfig({ apiKey: 'test-key-123' })

    expect(mockMkdirSync).toHaveBeenCalled()
    expect(mockWriteFileSync).toHaveBeenCalledWith(
      '/tmp/translatebar-test/config.json',
      JSON.stringify({ apiKey: 'test-key-123', translationEngine: 'gemini', themeMode: 'light' }, null, 2)
    )
  })

  it('setConfig updates translationEngine', () => {
    mockExistsSync.mockReturnValue(true)
    mockReadFileSync.mockReturnValue(JSON.stringify({ apiKey: 'stored-key', translationEngine: 'gemini' }))

    setConfig({ translationEngine: 'system' })

    expect(mockWriteFileSync).toHaveBeenCalledWith(
      '/tmp/translatebar-test/config.json',
      JSON.stringify({ apiKey: 'stored-key', translationEngine: 'system', themeMode: 'light' }, null, 2)
    )
  })

  it('reads dark theme from stored config', () => {
    mockExistsSync.mockReturnValue(true)
    mockReadFileSync.mockReturnValue(JSON.stringify({ apiKey: 'stored-key', translationEngine: 'gemini', themeMode: 'dark' }))

    expect(getConfig().themeMode).toBe('dark')
  })
})
