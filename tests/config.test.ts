import { describe, it, expect, vi } from 'vitest'

vi.mock('electron-store', () => {
  const data: Record<string, unknown> = { apiKey: '', targetLanguage: 'Chinese' }
  return {
    default: vi.fn().mockImplementation(() => ({
      get: vi.fn((key: string) => data[key]),
      set: vi.fn((key: string, value: unknown) => { data[key] = value }),
    }))
  }
})

const { getConfig, setConfig } = await import('../src/main/config')

describe('config', () => {
  it('getConfig returns default values', () => {
    const config = getConfig()
    expect(config.apiKey).toBe('')
    expect(config.targetLanguage).toBe('Chinese')
  })

  it('setConfig updates apiKey', () => {
    setConfig({ apiKey: 'test-key-123' })
    expect(getConfig().apiKey).toBe('test-key-123')
  })

  it('setConfig updates targetLanguage', () => {
    setConfig({ targetLanguage: 'Japanese' })
    expect(getConfig().targetLanguage).toBe('Japanese')
  })
})
