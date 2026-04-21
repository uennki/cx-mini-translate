import { describe, it, expect, vi, afterEach } from 'vitest'

vi.mock('child_process', () => ({ execFile: vi.fn() }))
vi.mock('fs', () => ({ existsSync: vi.fn() }))

const { captureScreenshot } = await import('../src/main/screenshot')

describe('captureScreenshot', () => {
  afterEach(() => vi.clearAllMocks())

  it('resolves with file path when screenshot succeeds', async () => {
    const { execFile } = await import('child_process')
    const { existsSync } = await import('fs')
    vi.mocked(execFile).mockImplementation((_cmd, _args, callback) => {
      (callback as (err: null) => void)(null)
      return {} as ReturnType<typeof execFile>
    })
    vi.mocked(existsSync).mockReturnValue(true)

    const result = await captureScreenshot()
    expect(result).toMatch(/translatebar-screenshot-\d+\.png$/)
  })

  it('resolves with null when user cancels (file not created)', async () => {
    const { execFile } = await import('child_process')
    const { existsSync } = await import('fs')
    vi.mocked(execFile).mockImplementation((_cmd, _args, callback) => {
      (callback as (err: null) => void)(null)
      return {} as ReturnType<typeof execFile>
    })
    vi.mocked(existsSync).mockReturnValue(false)

    expect(await captureScreenshot()).toBeNull()
  })

  it('resolves with null when execFile errors', async () => {
    const { execFile } = await import('child_process')
    vi.mocked(execFile).mockImplementation((_cmd, _args, callback) => {
      (callback as (err: Error) => void)(new Error('spawn error'))
      return {} as ReturnType<typeof execFile>
    })

    expect(await captureScreenshot()).toBeNull()
  })
})
