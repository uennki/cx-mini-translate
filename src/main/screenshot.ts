import { execFile } from 'child_process'
import { existsSync } from 'fs'
import * as os from 'os'
import * as path from 'path'

// Uses execFile (not exec) — args passed as array, not shell string, preventing injection
export function captureScreenshot(): Promise<string | null> {
  return new Promise((resolve) => {
    const outputPath = path.join(os.tmpdir(), `translatebar-screenshot-${Date.now()}.png`)
    execFile('screencapture', ['-i', outputPath], (error) => {
      if (error) { resolve(null); return }
      resolve(existsSync(outputPath) ? outputPath : null)
    })
  })
}
