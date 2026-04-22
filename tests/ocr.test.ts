import { EventEmitter } from 'events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mockExecFile = vi.fn()
const mockSpawn = vi.fn()
const mockExistsSync = vi.fn()
const mockReadFileSync = vi.fn()
const mockWriteFileSync = vi.fn()

vi.mock('child_process', () => ({
  execFile: mockExecFile,
  spawn: mockSpawn
}))

vi.mock('fs', () => ({
  existsSync: mockExistsSync,
  readFileSync: mockReadFileSync,
  writeFileSync: mockWriteFileSync
}))

const ocrModule = await import('../src/main/ocr')
const { recognizeTextFromImage, startOcrHelper, stopOcrHelper } = ocrModule

function createMockChild() {
  const child = new EventEmitter() as EventEmitter & {
    stdout: EventEmitter & { setEncoding: ReturnType<typeof vi.fn> }
    stderr: EventEmitter & { setEncoding: ReturnType<typeof vi.fn> }
    stdin: { write: ReturnType<typeof vi.fn> }
    kill: ReturnType<typeof vi.fn>
  }

  child.stdout = Object.assign(new EventEmitter(), { setEncoding: vi.fn() })
  child.stderr = Object.assign(new EventEmitter(), { setEncoding: vi.fn() })
  child.stdin = {
    write: vi.fn((_chunk: string, callback?: (error?: Error | null) => void) => callback?.(null))
  }
  child.kill = vi.fn(() => child.emit('exit', 0))
  return child
}

describe('ocr helper', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    stopOcrHelper()
    mockExistsSync.mockReturnValue(false)
    mockReadFileSync.mockReturnValue('')
  })

  afterEach(() => {
    stopOcrHelper()
  })

  it('starts helper once and resolves OCR requests from helper output', async () => {
    const child = createMockChild()
    mockSpawn.mockReturnValue(child)

    const startPromise = startOcrHelper()
    child.emit('spawn')
    await startPromise

    const pending = recognizeTextFromImage('/tmp/shot.png')
    await Promise.resolve()
    const request = child.stdin.write.mock.calls[0]?.[0] as string
    const parsedRequest = JSON.parse(request.trim()) as { id: string; imagePath: string }

    child.stdout.emit('data', `${JSON.stringify({ id: parsedRequest.id, text: '第一行\n第二行', error: null })}\n`)

    await expect(pending).resolves.toBe('第一行\n第二行')
    expect(mockWriteFileSync).toHaveBeenCalled()
    expect(mockWriteFileSync.mock.calls[0]?.[1]).toContain('request.recognitionLevel = .accurate')
    expect(mockWriteFileSync.mock.calls[0]?.[1]).toContain('request.recognitionLanguages = ["zh-Hans", "en-US"]')
    expect(mockWriteFileSync.mock.calls[0]?.[1]).toContain('return lines.joined(separator: "\\n")')
    expect(mockSpawn).toHaveBeenCalledTimes(1)
  })

  it('falls back to single-run OCR when helper startup fails', async () => {
    mockSpawn.mockImplementation(() => {
      const child = createMockChild()
      queueMicrotask(() => child.emit('error', new Error('helper failed')))
      return child
    })
    mockExecFile.mockImplementation((_cmd, _args, callback) => {
      ;(callback as (err: null, stdout: string, stderr: string) => void)(null, 'Hello\nWorld\n', '')
      return {} as ReturnType<typeof mockExecFile>
    })

    await expect(recognizeTextFromImage('/tmp/shot.png')).resolves.toBe('Hello\nWorld')
    expect(mockExecFile).toHaveBeenCalledWith(
      'swift',
      expect.arrayContaining(['--once', '/tmp/shot.png']),
      expect.any(Function)
    )
  })
})
