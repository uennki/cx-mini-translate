import { describe, it, expect, vi } from 'vitest'

vi.mock('electron', () => ({
  clipboard: { readText: vi.fn().mockReturnValue('  Hello world  ') }
}))

const { getClipboardText } = await import('../src/main/clipboard')

describe('getClipboardText', () => {
  it('returns trimmed clipboard text', () => {
    expect(getClipboardText()).toBe('Hello world')
  })

  it('returns empty string when clipboard is whitespace', async () => {
    const { clipboard } = await import('electron')
    vi.mocked(clipboard.readText).mockReturnValueOnce('   ')
    expect(getClipboardText()).toBe('')
  })
})
