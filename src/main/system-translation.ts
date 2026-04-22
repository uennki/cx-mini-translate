import { execFile } from 'child_process'
import * as fs from 'fs'
import * as os from 'os'
import * as path from 'path'

const HELPER_SOURCE_PATH = path.join(os.tmpdir(), 'translatebar-system-translation.swift')
const HELPER_BINARY_PATH = path.join(os.tmpdir(), 'translatebar-system-translation')

const SWIFT_TRANSLATION_HELPER = `
import SwiftUI
import AppKit
import Translation

struct Payload: Decodable {
  let text: String
  let sourceLanguage: String
  let targetLanguage: String
}

@main
struct TranslationHelperApp: App {
  var body: some Scene {
    WindowGroup {
      TranslatorView()
        .frame(width: 1, height: 1)
    }
    .windowResizability(.contentSize)
  }
}

struct TranslatorView: View {
  @State private var configuration: TranslationSession.Configuration?
  @State private var payload: Payload?

  var body: some View {
    Color.clear
      .onAppear {
        NSApplication.shared.setActivationPolicy(.accessory)
        do {
          let data = FileHandle.standardInput.readDataToEndOfFile()
          payload = try JSONDecoder().decode(Payload.self, from: data)
          if let payload {
            configuration = TranslationSession.Configuration(
              source: Locale.Language(identifier: payload.sourceLanguage),
              target: Locale.Language(identifier: payload.targetLanguage)
            )
          }
        } catch {
          fputs("INPUT_ERROR: \\(error.localizedDescription)\\n", stderr)
          NSApplication.shared.terminate(nil)
        }
      }
      .translationTask(configuration) { session in
        guard let payload else { return }
        do {
          let response = try await session.translate(payload.text)
          print(response.targetText)
        } catch {
          fputs("TRANSLATION_ERROR: \\(error.localizedDescription)\\n", stderr)
        }
        NSApplication.shared.terminate(nil)
      }
  }
}
`.trim()

function ensureHelperSource(): void {
  if (!fs.existsSync(HELPER_SOURCE_PATH) || fs.readFileSync(HELPER_SOURCE_PATH, 'utf8') !== SWIFT_TRANSLATION_HELPER) {
    fs.writeFileSync(HELPER_SOURCE_PATH, `${SWIFT_TRANSLATION_HELPER}\n`)
  }
}

function compileHelperIfNeeded(): Promise<void> {
  ensureHelperSource()

  const shouldCompile =
    !fs.existsSync(HELPER_BINARY_PATH) ||
    fs.statSync(HELPER_BINARY_PATH).mtimeMs < fs.statSync(HELPER_SOURCE_PATH).mtimeMs

  if (!shouldCompile) return Promise.resolve()

  return new Promise((resolve, reject) => {
    execFile(
      'swiftc',
      ['-parse-as-library', HELPER_SOURCE_PATH, '-o', HELPER_BINARY_PATH],
      (error, _stdout, stderr) => {
        if (error) {
          reject(new Error((stderr || error.message).trim() || '系统翻译组件编译失败'))
          return
        }
        resolve()
      }
    )
  })
}

function formatSystemTranslationError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  if (message.includes('timed out')) {
    return '系统翻译暂时没有返回结果，可能正在准备语言包，请稍后再试。'
  }
  if (message.includes('TRANSLATION_ERROR:')) {
    return '系统翻译当前不可用，请先确认系统已下载对应语言包。'
  }
  return message
}

export async function translateWithSystem(
  text: string,
  sourceLanguage: string,
  targetLanguage: string
): Promise<string> {
  await compileHelperIfNeeded()

  const payload = JSON.stringify({
    text,
    sourceLanguage: toSystemLanguage(sourceLanguage),
    targetLanguage: toSystemLanguage(targetLanguage)
  })

  return new Promise((resolve, reject) => {
    execFile(
      HELPER_BINARY_PATH,
      [],
      { timeout: 15000, maxBuffer: 1024 * 1024 },
      (error, stdout, stderr) => {
        if (error) {
          reject(new Error(formatSystemTranslationError(stderr || error.message)))
          return
        }
        const output = stdout.trim()
        if (!output) {
          reject(new Error(formatSystemTranslationError(stderr || '系统翻译未返回内容')))
          return
        }
        resolve(output)
      }
    ).stdin?.end(payload)
  })
}

function toSystemLanguage(language: string): string {
  switch (language) {
    case 'Chinese':
      return 'zh-Hans'
    case 'English':
      return 'en'
    case 'Japanese':
      return 'ja'
    case 'Korean':
      return 'ko'
    case 'French':
      return 'fr'
    case 'German':
      return 'de'
    case 'Spanish':
      return 'es'
    default:
      return 'zh-Hans'
  }
}
