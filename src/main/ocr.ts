import { execFile, spawn, type ChildProcessWithoutNullStreams } from 'child_process'
import * as fs from 'fs'
import * as os from 'os'
import * as path from 'path'

const OCR_SCRIPT_PATH = path.join(os.tmpdir(), 'translatebar-vision-ocr.swift')
const SWIFT_OCR_SCRIPT = `
import Foundation
import Vision
import ImageIO

struct OCRRequest: Codable {
  let id: String
  let imagePath: String
}

struct OCRResponse: Codable {
  let id: String
  let text: String?
  let error: String?
}

func recognizeText(from imagePath: String) throws -> String {
  let imageURL = URL(fileURLWithPath: imagePath)

  guard let imageSource = CGImageSourceCreateWithURL(imageURL as CFURL, nil),
        let cgImage = CGImageSourceCreateImageAtIndex(imageSource, 0, nil) else {
    throw NSError(domain: "OCR", code: 1, userInfo: [NSLocalizedDescriptionKey: "Unable to read image"])
  }

  let request = VNRecognizeTextRequest()
  request.recognitionLevel = .accurate
  request.usesLanguageCorrection = true
  request.recognitionLanguages = ["zh-Hans", "en-US"]
  request.minimumTextHeight = 0.01

  let handler = VNImageRequestHandler(cgImage: cgImage, options: [:])
  try handler.perform([request])

  let lines = (request.results ?? []).compactMap { observation in
    observation.topCandidates(1).first?.string
  }
  return lines.joined(separator: "\\n")
}

func printResponse(_ response: OCRResponse) {
  let encoder = JSONEncoder()
  guard let data = try? encoder.encode(response),
        let text = String(data: data, encoding: .utf8) else {
    return
  }
  print(text)
  fflush(stdout)
}

if CommandLine.arguments.count >= 3, CommandLine.arguments[1] == "--once" {
  do {
    print(try recognizeText(from: CommandLine.arguments[2]))
  } catch {
    FileHandle.standardError.write(Data("\\(error.localizedDescription)\\n".utf8))
    exit(1)
  }
  exit(0)
}

let decoder = JSONDecoder()

while let line = readLine() {
  if line.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
    continue
  }

  guard let data = line.data(using: .utf8),
        let request = try? decoder.decode(OCRRequest.self, from: data) else {
    continue
  }

  do {
    let text = try recognizeText(from: request.imagePath)
    printResponse(OCRResponse(id: request.id, text: text, error: nil))
  } catch {
    printResponse(OCRResponse(id: request.id, text: nil, error: error.localizedDescription))
  }
}
`.trim()

type PendingRequest = {
  resolve: (text: string) => void
  reject: (error: Error) => void
}

let helperPending = new Map<string, PendingRequest>()
let helperState: {
  process: ChildProcessWithoutNullStreams | null
  ready: Promise<void> | null
  stdoutBuffer: string
  seq: number
} = {
  process: null,
  ready: null,
  stdoutBuffer: '',
  seq: 0
}

function ensureOcrScript(): string {
  if (!fs.existsSync(OCR_SCRIPT_PATH) || fs.readFileSync(OCR_SCRIPT_PATH, 'utf8') !== SWIFT_OCR_SCRIPT) {
    fs.writeFileSync(OCR_SCRIPT_PATH, `${SWIFT_OCR_SCRIPT}\n`)
  }
  return OCR_SCRIPT_PATH
}

function resetHelper(error?: Error): void {
  helperState.process = null
  helperState.ready = null
  helperState.stdoutBuffer = ''

  if (!error && helperPending.size === 0) return

  const nextError = error ?? new Error('OCR helper exited unexpectedly')
  for (const pending of helperPending.values()) pending.reject(nextError)
  helperPending.clear()
}

function handleHelperStdout(chunk: string): void {
  helperState.stdoutBuffer += chunk

  while (true) {
    const newlineIndex = helperState.stdoutBuffer.indexOf('\n')
    if (newlineIndex === -1) break

    const line = helperState.stdoutBuffer.slice(0, newlineIndex).trim()
    helperState.stdoutBuffer = helperState.stdoutBuffer.slice(newlineIndex + 1)
    if (!line) continue

    try {
      const message = JSON.parse(line) as { id?: unknown; text?: unknown; error?: unknown }
      const id = typeof message.id === 'string' ? message.id : ''
      const pending = helperPending.get(id)
      if (!pending) continue
      helperPending.delete(id)

      if (typeof message.error === 'string' && message.error) {
        pending.reject(new Error(message.error))
      } else {
        pending.resolve(typeof message.text === 'string' ? message.text.trim() : '')
      }
    } catch {
      // Ignore malformed helper output and keep waiting for valid JSON lines.
    }
  }
}

async function runSingleOcr(imagePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const scriptPath = ensureOcrScript()
    execFile('swift', [scriptPath, '--once', imagePath], (error, stdout, stderr) => {
      if (error) {
        reject(new Error((stderr || error.message).trim() || 'OCR failed'))
        return
      }
      resolve(stdout.trim())
    })
  })
}

export async function startOcrHelper(): Promise<void> {
  if (helperState.process) return
  if (helperState.ready) return helperState.ready

  helperState.ready = new Promise((resolve, reject) => {
    const scriptPath = ensureOcrScript()
    const child = spawn('swift', [scriptPath], {
      stdio: ['pipe', 'pipe', 'pipe']
    })

    helperState.process = child
    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    child.stdout.on('data', (chunk: string) => handleHelperStdout(chunk))

    let stderrBuffer = ''
    child.stderr.on('data', (chunk: string) => {
      stderrBuffer += chunk
    })

    child.once('spawn', () => resolve())
    child.once('error', (error) => {
      resetHelper(error)
      reject(error)
    })
    child.once('exit', () => {
      const nextError = stderrBuffer.trim() ? new Error(stderrBuffer.trim()) : undefined
      resetHelper(nextError)
    })
  })

  return helperState.ready
}

export function stopOcrHelper(): void {
  helperState.process?.kill()
  resetHelper()
}

export async function recognizeTextFromImage(imagePath: string): Promise<string> {
  try {
    await startOcrHelper()
    const child = helperState.process
    if (!child) throw new Error('OCR helper is unavailable')

    return await new Promise((resolve, reject) => {
      const id = `ocr-${Date.now()}-${helperState.seq++}`
      helperPending.set(id, { resolve, reject })
      child.stdin.write(`${JSON.stringify({ id, imagePath })}\n`, (error) => {
        if (!error) return
        helperPending.delete(id)
        reject(error)
      })
    })
  } catch {
    return runSingleOcr(imagePath)
  }
}
