# translateBar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a macOS menu-bar translation app with clipboard (⌥Space), input-box (⌘⇧T), and OCR screenshot (⌘⇧S) modes, powered by Gemini API.

**Architecture:** Electron main process manages windows, global shortcuts, clipboard reads, screenshot capture, and Gemini API calls. Three React renderer windows (main, bubble, settings) communicate via IPC through a preload contextBridge.

**Tech Stack:** Electron 33, React 18, TypeScript, electron-vite, electron-store, @google/generative-ai, vitest

---

## File Map

| File | Purpose |
|------|---------|
| `package.json` | Dependencies and scripts |
| `tsconfig.json` + `tsconfig.node.json` + `tsconfig.web.json` | TypeScript configs |
| `electron.vite.config.ts` | Build config with 3 renderer entry points |
| `src/shared/types.ts` | IPC channel names, shared interfaces |
| `src/preload/index.ts` | contextBridge: exposes electronAPI to all renderers |
| `src/main/index.ts` | App entry: creates windows, registers IPC handlers |
| `src/main/tray.ts` | Menu bar tray icon and context menu |
| `src/main/shortcuts.ts` | Global keyboard shortcuts |
| `src/main/config.ts` | electron-store read/write for apiKey + targetLanguage |
| `src/main/gemini.ts` | Gemini API: translateText + translateImage |
| `src/main/clipboard.ts` | Read clipboard text |
| `src/main/screenshot.ts` | Trigger macOS screencapture and return file path |
| `src/renderer/main-window/index.html` | Main window HTML entry |
| `src/renderer/main-window/main.tsx` | React root for main window |
| `src/renderer/main-window/App.tsx` | Main window: text input + translation result |
| `src/renderer/bubble/index.html` | Bubble window HTML entry |
| `src/renderer/bubble/main.tsx` | React root for bubble window |
| `src/renderer/bubble/App.tsx` | Bubble: floating translation result, auto-dismiss |
| `src/renderer/settings/index.html` | Settings window HTML entry |
| `src/renderer/settings/main.tsx` | React root for settings window |
| `src/renderer/settings/App.tsx` | Settings: API key + target language form |
| `src/renderer/shared/global.d.ts` | Window type augmentation for electronAPI |
| `tests/gemini.test.ts` | Unit tests for Gemini service |
| `tests/config.test.ts` | Unit tests for config store |
| `tests/clipboard.test.ts` | Unit tests for clipboard util |
| `tests/screenshot.test.ts` | Unit tests for screenshot util |

---

## Task 1: Project Scaffold

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsconfig.node.json`
- Create: `tsconfig.web.json`
- Create: `electron.vite.config.ts`

- [ ] **Step 1: Create package.json**

```json
{
  "name": "translate-bar",
  "version": "1.0.0",
  "description": "macOS menu bar translation tool",
  "main": "./out/main/index.js",
  "scripts": {
    "start": "electron-vite preview",
    "dev": "electron-vite dev",
    "build": "electron-vite build",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "@google/generative-ai": "^0.21.0",
    "electron-store": "^10.0.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "electron": "^33.2.1",
    "electron-vite": "^2.3.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "typescript": "^5.5.4",
    "vite": "^5.3.4",
    "vitest": "^2.1.8"
  }
}
```

- [ ] **Step 2: Create tsconfig.json**

```json
{
  "files": [],
  "references": [
    { "path": "./tsconfig.node.json" },
    { "path": "./tsconfig.web.json" }
  ]
}
```

- [ ] **Step 3: Create tsconfig.node.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "CommonJS",
    "moduleResolution": "bundler",
    "strict": true,
    "composite": true,
    "types": ["electron-vite/node"],
    "baseUrl": ".",
    "paths": { "@shared/*": ["src/shared/*"] }
  },
  "include": ["electron.vite.config.*", "src/main/**/*", "src/preload/**/*"]
}
```

- [ ] **Step 4: Create tsconfig.web.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "composite": true,
    "baseUrl": ".",
    "paths": { "@shared/*": ["src/shared/*"] }
  },
  "include": ["src/renderer/**/*", "src/shared/**/*"]
}
```

- [ ] **Step 5: Create electron.vite.config.ts**

```typescript
import { resolve } from 'path'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    resolve: { alias: { '@shared': resolve('src/shared') } }
  },
  preload: {
    plugins: [externalizeDepsPlugin()]
  },
  renderer: {
    resolve: { alias: { '@shared': resolve('src/shared') } },
    plugins: [react()],
    build: {
      rollupOptions: {
        input: {
          main: resolve(__dirname, 'src/renderer/main-window/index.html'),
          bubble: resolve(__dirname, 'src/renderer/bubble/index.html'),
          settings: resolve(__dirname, 'src/renderer/settings/index.html')
        }
      }
    }
  }
})
```

- [ ] **Step 6: Create resources directory and placeholder tray icon**

```bash
mkdir -p resources
# Copy any 22x22 PNG to resources/trayTemplate.png
# macOS uses the "Template" suffix for automatic dark/light mode adaptation
# A minimal approach: copy any PNG and rename it
cp /System/Library/CoreServices/CoreTypes.bundle/Contents/Resources/GenericNetworkIcon.icns /tmp/icon.icns 2>/dev/null || true
# Or just create a blank placeholder — replace with real icon later
python3 -c "
import struct, zlib
def png_chunk(name, data):
    c = zlib.crc32(name + data) & 0xffffffff
    return struct.pack('>I', len(data)) + name + data + struct.pack('>I', c)
sig = b'\x89PNG\r\n\x1a\n'
ihdr = png_chunk(b'IHDR', struct.pack('>IIBBBBB', 16, 16, 8, 2, 0, 0, 0))
raw = b''.join(b'\x00' + b'\x00\x00\x00' * 16 for _ in range(16))
idat = png_chunk(b'IDAT', zlib.compress(raw))
iend = png_chunk(b'IEND', b'')
open('resources/trayTemplate.png', 'wb').write(sig + ihdr + idat + iend)
print('Created resources/trayTemplate.png')
"
```

- [ ] **Step 7: Install dependencies**

```bash
npm install
```

Expected: `node_modules/` created, no errors in terminal.

- [ ] **Step 8: Commit scaffold**

```bash
git add package.json tsconfig*.json electron.vite.config.ts resources/
git commit -m "chore: scaffold electron-vite project with multi-window config"
```

---

## Task 2: Shared Types

**Files:**
- Create: `src/shared/types.ts`

- [ ] **Step 1: Create src/shared/types.ts**

```typescript
export const IPC = {
  TRANSLATE_TEXT: 'translate-text',
  TRANSLATE_IMAGE: 'translate-image',
  GET_CONFIG: 'get-config',
  SET_CONFIG: 'set-config',
  PUSH_BUBBLE_RESULT: 'push-bubble-result',
  PUSH_MAIN_RESULT: 'push-main-result',
  OPEN_SETTINGS: 'open-settings',
  OPEN_MAIN_WINDOW: 'open-main-window',
} as const

export interface AppConfig {
  apiKey: string
  targetLanguage: string
}

export interface TranslateTextRequest {
  text: string
  targetLanguage: string
}

export interface TranslateImageRequest {
  imagePath: string
  targetLanguage: string
}

export interface TranslationResult {
  text: string
  error?: string
}
```

- [ ] **Step 2: Commit**

```bash
git add src/shared/types.ts
git commit -m "feat: add shared IPC channel names and type definitions"
```

---

## Task 3: Preload Script

**Files:**
- Create: `src/preload/index.ts`
- Create: `src/renderer/shared/global.d.ts`

- [ ] **Step 1: Create src/preload/index.ts**

```typescript
import { contextBridge, ipcRenderer } from 'electron'
import type { AppConfig, TranslationResult } from '../shared/types'

contextBridge.exposeInMainWorld('electronAPI', {
  translateText: (text: string, targetLanguage: string): Promise<TranslationResult> =>
    ipcRenderer.invoke('translate-text', { text, targetLanguage }),

  translateImage: (imagePath: string, targetLanguage: string): Promise<TranslationResult> =>
    ipcRenderer.invoke('translate-image', { imagePath, targetLanguage }),

  getConfig: (): Promise<AppConfig> =>
    ipcRenderer.invoke('get-config'),

  setConfig: (config: Partial<AppConfig>): Promise<void> =>
    ipcRenderer.invoke('set-config', config),

  openSettings: (): void =>
    ipcRenderer.send('open-settings'),

  onBubbleResult: (callback: (result: TranslationResult) => void): (() => void) => {
    const handler = (_: Electron.IpcRendererEvent, result: TranslationResult): void =>
      callback(result)
    ipcRenderer.on('push-bubble-result', handler)
    return () => ipcRenderer.removeListener('push-bubble-result', handler)
  },

  onMainResult: (callback: (result: TranslationResult) => void): (() => void) => {
    const handler = (_: Electron.IpcRendererEvent, result: TranslationResult): void =>
      callback(result)
    ipcRenderer.on('push-main-result', handler)
    return () => ipcRenderer.removeListener('push-main-result', handler)
  }
})
```

- [ ] **Step 2: Create src/renderer/shared/global.d.ts**

```typescript
import type { AppConfig, TranslationResult } from '../../shared/types'

declare global {
  interface Window {
    electronAPI: {
      translateText: (text: string, targetLanguage: string) => Promise<TranslationResult>
      translateImage: (imagePath: string, targetLanguage: string) => Promise<TranslationResult>
      getConfig: () => Promise<AppConfig>
      setConfig: (config: Partial<AppConfig>) => Promise<void>
      openSettings: () => void
      onBubbleResult: (callback: (result: TranslationResult) => void) => () => void
      onMainResult: (callback: (result: TranslationResult) => void) => () => void
    }
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add src/preload/index.ts src/renderer/shared/global.d.ts
git commit -m "feat: add preload contextBridge and renderer type declarations"
```

---

## Task 4: Config Store

**Files:**
- Create: `src/main/config.ts`
- Create: `tests/config.test.ts`

- [ ] **Step 1: Write failing test — tests/config.test.ts**

```typescript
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
```

- [ ] **Step 2: Run test — verify it fails**

```bash
npx vitest run tests/config.test.ts
```

Expected: FAIL — `Cannot find module '../src/main/config'`

- [ ] **Step 3: Create src/main/config.ts**

```typescript
import Store from 'electron-store'
import type { AppConfig } from '../shared/types'

const store = new Store<AppConfig>({
  defaults: {
    apiKey: '',
    targetLanguage: 'Chinese'
  }
})

export function getConfig(): AppConfig {
  return {
    apiKey: store.get('apiKey'),
    targetLanguage: store.get('targetLanguage')
  }
}

export function setConfig(config: Partial<AppConfig>): void {
  if (config.apiKey !== undefined) store.set('apiKey', config.apiKey)
  if (config.targetLanguage !== undefined) store.set('targetLanguage', config.targetLanguage)
}
```

- [ ] **Step 4: Run test — verify it passes**

```bash
npx vitest run tests/config.test.ts
```

Expected: PASS — 3 tests pass

- [ ] **Step 5: Commit**

```bash
git add src/main/config.ts tests/config.test.ts
git commit -m "feat: add config store with electron-store"
```

---

## Task 5: Gemini Service

**Files:**
- Create: `src/main/gemini.ts`
- Create: `tests/gemini.test.ts`

- [ ] **Step 1: Write failing tests — tests/gemini.test.ts**

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest'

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
  beforeEach(() => mockGenerateContent.mockReset())

  it('returns translated text on success', async () => {
    mockGenerateContent.mockResolvedValue({ response: { text: () => 'こんにちは' } })
    const result = await translateText('test-key', 'Hello', 'Japanese')
    expect(result.text).toBe('こんにちは')
    expect(result.error).toBeUndefined()
  })

  it('includes target language in prompt', async () => {
    mockGenerateContent.mockResolvedValue({ response: { text: () => 'Bonjour' } })
    await translateText('test-key', 'Hello', 'French')
    const [prompt] = mockGenerateContent.mock.calls[0] as [string]
    expect(prompt).toContain('French')
  })

  it('returns error on API failure', async () => {
    mockGenerateContent.mockRejectedValue(new Error('API quota exceeded'))
    const result = await translateText('test-key', 'Hello', 'Chinese')
    expect(result.error).toContain('API quota exceeded')
    expect(result.text).toBe('')
  })
})

describe('translateImage', () => {
  beforeEach(() => mockGenerateContent.mockReset())

  it('returns translated text from image', async () => {
    mockGenerateContent.mockResolvedValue({ response: { text: () => '你好世界' } })
    const result = await translateImage('test-key', '/tmp/shot.png', 'Chinese')
    expect(result.text).toBe('你好世界')
  })

  it('returns error on API failure', async () => {
    mockGenerateContent.mockRejectedValue(new Error('Image too large'))
    const result = await translateImage('test-key', '/tmp/shot.png', 'Chinese')
    expect(result.error).toContain('Image too large')
  })
})
```

- [ ] **Step 2: Run test — verify it fails**

```bash
npx vitest run tests/gemini.test.ts
```

Expected: FAIL — `Cannot find module '../src/main/gemini'`

- [ ] **Step 3: Create src/main/gemini.ts**

```typescript
import { GoogleGenerativeAI } from '@google/generative-ai'
import * as fs from 'fs'
import type { TranslationResult } from '../shared/types'

export async function translateText(
  apiKey: string,
  text: string,
  targetLanguage: string
): Promise<TranslationResult> {
  try {
    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' })
    const prompt = `Translate the following text to ${targetLanguage}. Return only the translated text, no explanation:\n\n${text}`
    const result = await model.generateContent(prompt)
    return { text: result.response.text() }
  } catch (err) {
    return { text: '', error: err instanceof Error ? err.message : String(err) }
  }
}

export async function translateImage(
  apiKey: string,
  imagePath: string,
  targetLanguage: string
): Promise<TranslationResult> {
  try {
    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' })
    const base64Image = fs.readFileSync(imagePath).toString('base64')
    const result = await model.generateContent([
      `Extract all text from this image and translate it to ${targetLanguage}. Return only the translated text.`,
      { inlineData: { mimeType: 'image/png', data: base64Image } }
    ])
    return { text: result.response.text() }
  } catch (err) {
    return { text: '', error: err instanceof Error ? err.message : String(err) }
  }
}
```

- [ ] **Step 4: Run test — verify it passes**

```bash
npx vitest run tests/gemini.test.ts
```

Expected: PASS — 5 tests pass

- [ ] **Step 5: Commit**

```bash
git add src/main/gemini.ts tests/gemini.test.ts
git commit -m "feat: add Gemini API service for text and image translation"
```

---

## Task 6: Clipboard and Screenshot Utilities

**Files:**
- Create: `src/main/clipboard.ts`
- Create: `src/main/screenshot.ts`
- Create: `tests/clipboard.test.ts`
- Create: `tests/screenshot.test.ts`

- [ ] **Step 1: Write failing clipboard test — tests/clipboard.test.ts**

```typescript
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
```

- [ ] **Step 2: Run test — verify it fails**

```bash
npx vitest run tests/clipboard.test.ts
```

Expected: FAIL — `Cannot find module '../src/main/clipboard'`

- [ ] **Step 3: Create src/main/clipboard.ts**

```typescript
import { clipboard } from 'electron'

export function getClipboardText(): string {
  return clipboard.readText().trim()
}
```

- [ ] **Step 4: Run clipboard test — verify it passes**

```bash
npx vitest run tests/clipboard.test.ts
```

Expected: PASS — 2 tests pass

- [ ] **Step 5: Write failing screenshot test — tests/screenshot.test.ts**

```typescript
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
```

- [ ] **Step 6: Run test — verify it fails**

```bash
npx vitest run tests/screenshot.test.ts
```

Expected: FAIL — `Cannot find module '../src/main/screenshot'`

- [ ] **Step 7: Create src/main/screenshot.ts**

```typescript
import { execFile } from 'child_process'
import { existsSync } from 'fs'
import * as os from 'os'
import * as path from 'path'

// Uses execFile (not exec) to avoid shell injection — args are passed as array, not shell string
export function captureScreenshot(): Promise<string | null> {
  return new Promise((resolve) => {
    const outputPath = path.join(os.tmpdir(), `translatebar-screenshot-${Date.now()}.png`)
    execFile('screencapture', ['-i', outputPath], (error) => {
      if (error) { resolve(null); return }
      resolve(existsSync(outputPath) ? outputPath : null)
    })
  })
}
```

- [ ] **Step 8: Run screenshot test — verify it passes**

```bash
npx vitest run tests/screenshot.test.ts
```

Expected: PASS — 3 tests pass

- [ ] **Step 9: Run all tests**

```bash
npx vitest run
```

Expected: All 10 tests pass

- [ ] **Step 10: Commit**

```bash
git add src/main/clipboard.ts src/main/screenshot.ts tests/clipboard.test.ts tests/screenshot.test.ts
git commit -m "feat: add clipboard reader and screenshot capture utilities"
```

---

## Task 7: Main Process — Window Management + IPC Handlers

**Files:**
- Create: `src/main/index.ts`

- [ ] **Step 1: Create src/main/index.ts**

```typescript
import { app, BrowserWindow, ipcMain, screen } from 'electron'
import { join } from 'path'
import { getConfig, setConfig } from './config'
import { translateText, translateImage } from './gemini'
import { IPC } from '../shared/types'
import type { TranslateTextRequest, TranslateImageRequest } from '../shared/types'

let mainWindow: BrowserWindow | null = null
let bubbleWindow: BrowserWindow | null = null
let settingsWindow: BrowserWindow | null = null

export function getMainWindow(): BrowserWindow | null { return mainWindow }
export function getBubbleWindow(): BrowserWindow | null { return bubbleWindow }

function rendererUrl(page: string): string {
  const base = process.env['ELECTRON_RENDERER_URL']
  return base ? `${base}/${page}/index.html` : join(__dirname, `../renderer/${page}/index.html`)
}

function createMainWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 600, height: 400, show: false, titleBarStyle: 'hiddenInset',
    webPreferences: { preload: join(__dirname, '../preload/index.js'), contextIsolation: true, nodeIntegration: false }
  })
  if (process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(rendererUrl('main-window'))
  } else {
    win.loadFile(join(__dirname, '../renderer/main-window/index.html'))
  }
  win.on('close', (e) => { e.preventDefault(); win.hide() })
  return win
}

function createBubbleWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 360, height: 180, show: false, frame: false,
    transparent: true, alwaysOnTop: true, resizable: false, skipTaskbar: true,
    webPreferences: { preload: join(__dirname, '../preload/index.js'), contextIsolation: true, nodeIntegration: false }
  })
  if (process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(rendererUrl('bubble'))
  } else {
    win.loadFile(join(__dirname, '../renderer/bubble/index.html'))
  }
  return win
}

function createSettingsWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 460, height: 300, show: false, resizable: false, titleBarStyle: 'hiddenInset',
    webPreferences: { preload: join(__dirname, '../preload/index.js'), contextIsolation: true, nodeIntegration: false }
  })
  if (process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(rendererUrl('settings'))
  } else {
    win.loadFile(join(__dirname, '../renderer/settings/index.html'))
  }
  win.on('close', (e) => { e.preventDefault(); win.hide() })
  return win
}

function registerIpcHandlers(): void {
  ipcMain.handle(IPC.TRANSLATE_TEXT, async (_e, req: TranslateTextRequest) => {
    const { apiKey, targetLanguage } = getConfig()
    if (!apiKey) return { text: '', error: 'API Key 未配置，请先前往设置填写 Gemini API Key' }
    return translateText(apiKey, req.text, req.targetLanguage || targetLanguage)
  })

  ipcMain.handle(IPC.TRANSLATE_IMAGE, async (_e, req: TranslateImageRequest) => {
    const { apiKey, targetLanguage } = getConfig()
    if (!apiKey) return { text: '', error: 'API Key 未配置，请先前往设置填写 Gemini API Key' }
    return translateImage(apiKey, req.imagePath, req.targetLanguage || targetLanguage)
  })

  ipcMain.handle(IPC.GET_CONFIG, () => getConfig())
  ipcMain.handle(IPC.SET_CONFIG, (_e, config) => setConfig(config))

  ipcMain.on(IPC.OPEN_SETTINGS, () => {
    settingsWindow?.show()
    settingsWindow?.focus()
  })

  ipcMain.on(IPC.OPEN_MAIN_WINDOW, () => {
    mainWindow?.show()
    mainWindow?.focus()
  })
}

export function showBubble(result: { text: string; error?: string }): void {
  if (!bubbleWindow) return
  const cursor = screen.getCursorScreenPoint()
  const { workArea } = screen.getDisplayNearestPoint(cursor)
  const bw = 360
  let x = cursor.x + 12
  if (x + bw > workArea.x + workArea.width) x = cursor.x - bw - 12
  bubbleWindow.setPosition(x, cursor.y + 12)
  bubbleWindow.show()
  bubbleWindow.webContents.send(IPC.PUSH_BUBBLE_RESULT, result)
}

app.whenReady().then(() => {
  app.dock?.hide()
  mainWindow = createMainWindow()
  bubbleWindow = createBubbleWindow()
  settingsWindow = createSettingsWindow()
  registerIpcHandlers()
  import('./tray').then(({ setupTray }) => setupTray(mainWindow!, settingsWindow!))
  import('./shortcuts').then(({ registerShortcuts }) => registerShortcuts())
})

app.on('window-all-closed', () => { /* menu bar app — never quit on window close */ })
```

- [ ] **Step 2: Commit**

```bash
git add src/main/index.ts
git commit -m "feat: add main process with window management and IPC handlers"
```

---

## Task 8: Tray and Global Shortcuts

**Files:**
- Create: `src/main/tray.ts`
- Create: `src/main/shortcuts.ts`

- [ ] **Step 1: Create src/main/tray.ts**

```typescript
import { Tray, Menu, nativeImage, BrowserWindow } from 'electron'
import { join } from 'path'

let tray: Tray | null = null

export function setupTray(mainWindow: BrowserWindow, settingsWindow: BrowserWindow): void {
  const iconPath = join(__dirname, '../../resources/trayTemplate.png')
  const icon = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 })
  tray = new Tray(icon)
  tray.setToolTip('translateBar')

  tray.setContextMenu(Menu.buildFromTemplate([
    {
      label: '打开翻译窗口',
      accelerator: 'CmdOrCtrl+Shift+T',
      click: () => { mainWindow.show(); mainWindow.focus() }
    },
    {
      label: '设置',
      click: () => { settingsWindow.show(); settingsWindow.focus() }
    },
    { type: 'separator' },
    {
      label: '退出 translateBar',
      click: () => { tray?.destroy(); process.exit(0) }
    }
  ]))

  tray.on('click', () => { mainWindow.show(); mainWindow.focus() })
}
```

- [ ] **Step 2: Create src/main/shortcuts.ts**

```typescript
import { globalShortcut, clipboard } from 'electron'
import { getConfig } from './config'
import { translateText, translateImage } from './gemini'
import { captureScreenshot } from './screenshot'
import { showBubble, getMainWindow } from './index'

export function registerShortcuts(): void {
  // ⌥Space — read clipboard → translate → bubble
  globalShortcut.register('Alt+Space', async () => {
    const text = clipboard.readText().trim()
    if (!text) return
    const { apiKey, targetLanguage } = getConfig()
    if (!apiKey) { showBubble({ text: '', error: 'API Key 未配置' }); return }
    showBubble({ text: '翻译中…' })
    showBubble(await translateText(apiKey, text, targetLanguage))
  })

  // ⌘⇧T — open main window
  globalShortcut.register('CommandOrControl+Shift+T', () => {
    const win = getMainWindow()
    if (win) { win.show(); win.focus() }
  })

  // ⌘⇧S — screenshot OCR → main window result
  globalShortcut.register('CommandOrControl+Shift+S', async () => {
    const imagePath = await captureScreenshot()
    if (!imagePath) return
    const { apiKey, targetLanguage } = getConfig()
    if (!apiKey) { showBubble({ text: '', error: 'API Key 未配置' }); return }
    const win = getMainWindow()
    win?.show(); win?.focus()
    const result = await translateImage(apiKey, imagePath, targetLanguage)
    win?.webContents.send('push-main-result', result)
  })
}

export function unregisterShortcuts(): void {
  globalShortcut.unregisterAll()
}
```

- [ ] **Step 3: Commit**

```bash
git add src/main/tray.ts src/main/shortcuts.ts
git commit -m "feat: add system tray and global keyboard shortcuts"
```

---

## Task 9: Settings Renderer

**Files:**
- Create: `src/renderer/settings/index.html`
- Create: `src/renderer/settings/main.tsx`
- Create: `src/renderer/settings/App.tsx`

- [ ] **Step 1: Create src/renderer/settings/index.html**

```html
<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>translateBar 设置</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="./main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 2: Create src/renderer/settings/main.tsx**

```tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><App /></React.StrictMode>
)
```

- [ ] **Step 3: Create src/renderer/settings/App.tsx**

```tsx
import React, { useEffect, useState } from 'react'

const LANGUAGES = ['Chinese', 'English', 'Japanese', 'Korean', 'French', 'German', 'Spanish']

export default function SettingsApp(): React.ReactElement {
  const [apiKey, setApiKey] = useState('')
  const [targetLanguage, setTargetLanguage] = useState('Chinese')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    window.electronAPI.getConfig().then((c) => {
      setApiKey(c.apiKey)
      setTargetLanguage(c.targetLanguage)
    })
  }, [])

  async function handleSave(): Promise<void> {
    await window.electronAPI.setConfig({ apiKey, targetLanguage })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const s: Record<string, React.CSSProperties> = {
    wrap: { fontFamily: '-apple-system, sans-serif', padding: 24, background: '#f5f5f7', minHeight: '100vh', boxSizing: 'border-box' },
    title: { fontSize: 18, fontWeight: 600, marginBottom: 20, color: '#1d1d1f' },
    label: { fontSize: 13, color: '#6e6e73', marginBottom: 6, display: 'block' },
    input: { width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #d2d2d7', fontSize: 14, outline: 'none', boxSizing: 'border-box', marginBottom: 16 },
    select: { width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #d2d2d7', fontSize: 14, marginBottom: 24, background: 'white', boxSizing: 'border-box' },
    btn: { padding: '8px 20px', background: '#007aff', color: 'white', border: 'none', borderRadius: 8, fontSize: 14, cursor: 'pointer' },
    ok: { marginLeft: 12, color: '#34c759', fontSize: 13 }
  }

  return (
    <div style={s.wrap}>
      <div style={s.title}>translateBar 设置</div>
      <label style={s.label}>Gemini API Key</label>
      <input style={s.input} type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="AIza..." />
      <label style={s.label}>默认目标语言</label>
      <select style={s.select} value={targetLanguage} onChange={(e) => setTargetLanguage(e.target.value)}>
        {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
      </select>
      <button style={s.btn} onClick={handleSave}>保存</button>
      {saved && <span style={s.ok}>已保存 ✓</span>}
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add src/renderer/settings/
git commit -m "feat: add settings renderer with API key and language config"
```

---

## Task 10: Main Window Renderer

**Files:**
- Create: `src/renderer/main-window/index.html`
- Create: `src/renderer/main-window/main.tsx`
- Create: `src/renderer/main-window/App.tsx`

- [ ] **Step 1: Create src/renderer/main-window/index.html**

```html
<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>translateBar</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="./main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 2: Create src/renderer/main-window/main.tsx**

```tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><App /></React.StrictMode>
)
```

- [ ] **Step 3: Create src/renderer/main-window/App.tsx**

```tsx
import React, { useEffect, useState } from 'react'

export default function MainApp(): React.ReactElement {
  const [inputText, setInputText] = useState('')
  const [resultText, setResultText] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    return window.electronAPI.onMainResult((result) => {
      setLoading(false)
      if (result.error) { setError(result.error); setResultText('') }
      else { setResultText(result.text); setError('') }
    })
  }, [])

  async function handleTranslate(): Promise<void> {
    if (!inputText.trim()) return
    setLoading(true); setError(''); setResultText('')
    const result = await window.electronAPI.translateText(inputText, '')
    setLoading(false)
    if (result.error) setError(result.error)
    else setResultText(result.text)
  }

  const s: Record<string, React.CSSProperties> = {
    wrap: { fontFamily: '-apple-system, sans-serif', display: 'flex', flexDirection: 'column', height: '100vh', background: '#f5f5f7', padding: 16, boxSizing: 'border-box', gap: 10 },
    ta: { flex: 1, padding: '10px 12px', borderRadius: 10, border: '1px solid #d2d2d7', fontSize: 15, resize: 'none', outline: 'none', fontFamily: 'inherit', background: 'white' },
    result: { flex: 1, padding: '10px 12px', borderRadius: 10, background: 'white', border: '1px solid #d2d2d7', fontSize: 15, color: '#1d1d1f', whiteSpace: 'pre-wrap', overflowY: 'auto' },
    error: { flex: 1, padding: '10px 12px', borderRadius: 10, background: '#fff2f2', border: '1px solid #ffb3b3', fontSize: 14, color: '#d70015' },
    hint: { flex: 1, padding: '10px 12px', color: '#aeaeb2', fontSize: 14 },
    row: { display: 'flex', gap: 8 },
    btn: { padding: '7px 18px', background: '#007aff', color: 'white', border: 'none', borderRadius: 8, fontSize: 14, cursor: 'pointer' },
    settingsBtn: { padding: '7px 14px', background: 'transparent', color: '#6e6e73', border: '1px solid #d2d2d7', borderRadius: 8, fontSize: 13, cursor: 'pointer' },
    loading: { flex: 1, padding: '10px 12px', color: '#6e6e73', fontSize: 14, fontStyle: 'italic' }
  }

  return (
    <div style={s.wrap}>
      <textarea
        style={s.ta}
        placeholder="输入要翻译的文字… (⌘Enter 翻译)"
        value={inputText}
        onChange={(e) => setInputText(e.target.value)}
        onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') handleTranslate() }}
      />
      {loading && <div style={s.loading}>翻译中…</div>}
      {!loading && error && <div style={s.error}>{error}</div>}
      {!loading && !error && resultText && <div style={s.result}>{resultText}</div>}
      {!loading && !error && !resultText && <div style={s.hint}>翻译结果将显示在这里</div>}
      <div style={s.row}>
        <button style={s.btn} onClick={handleTranslate} disabled={loading}>翻译</button>
        <button style={s.settingsBtn} onClick={() => window.electronAPI.openSettings()}>设置</button>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add src/renderer/main-window/
git commit -m "feat: add main window renderer with text input and translation display"
```

---

## Task 11: Bubble Window Renderer

**Files:**
- Create: `src/renderer/bubble/index.html`
- Create: `src/renderer/bubble/main.tsx`
- Create: `src/renderer/bubble/App.tsx`

- [ ] **Step 1: Create src/renderer/bubble/index.html**

```html
<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>bubble</title>
    <style>body { margin: 0; background: transparent; overflow: hidden; }</style>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="./main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 2: Create src/renderer/bubble/main.tsx**

```tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><App /></React.StrictMode>
)
```

- [ ] **Step 3: Create src/renderer/bubble/App.tsx**

```tsx
import React, { useEffect, useState } from 'react'

export default function BubbleApp(): React.ReactElement {
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    return window.electronAPI.onBubbleResult((result) => {
      if (result.error) { setError(result.error); setText('') }
      else { setText(result.text); setError('') }
      // Auto-hide after 4 seconds once a final result arrives (not while loading)
      if (result.text !== '翻译中…') {
        setTimeout(() => { setText(''); setError('') }, 4000)
      }
    })
  }, [])

  const s: Record<string, React.CSSProperties> = {
    bubble: {
      background: 'rgba(30,30,30,0.92)', backdropFilter: 'blur(12px)',
      borderRadius: 14, padding: '12px 16px', maxWidth: 340, minWidth: 120,
      boxShadow: '0 8px 24px rgba(0,0,0,0.35)', color: 'white',
      fontFamily: '-apple-system, sans-serif', fontSize: 15, lineHeight: 1.5, margin: 8
    },
    loading: { color: 'rgba(255,255,255,0.55)', fontStyle: 'italic' },
    error: { color: '#ff6b6b', fontSize: 13 }
  }

  return (
    <div style={s.bubble}>
      {!text && !error && <span style={s.loading}>翻译中…</span>}
      {error && <span style={s.error}>{error}</span>}
      {text && text !== '翻译中…' && <span>{text}</span>}
      {text === '翻译中…' && <span style={s.loading}>翻译中…</span>}
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add src/renderer/bubble/
git commit -m "feat: add bubble window renderer for clipboard translation results"
```

---

## Task 12: First Run Verification

- [ ] **Step 1: Run all tests**

```bash
npx vitest run
```

Expected: All 10 tests pass

- [ ] **Step 2: TypeScript type check**

```bash
npx tsc --noEmit
```

Expected: No type errors (fix any that appear before continuing)

- [ ] **Step 3: Start dev mode**

```bash
npm run dev
```

Expected: Electron starts, tray icon appears in macOS menu bar, no console errors

- [ ] **Step 4: Configure API key via settings**
  - Click tray icon → 设置
  - Enter your Gemini API key → 保存 → "已保存 ✓" appears

- [ ] **Step 5: Test input-box translation**
  - Press `⌘⇧T` → main window opens
  - Type "Hello, how are you?" → press `⌘Enter`
  - Chinese translation appears in result area

- [ ] **Step 6: Test clipboard translation**
  - Select text in any app → `⌘C` → press `⌥Space`
  - Dark bubble appears near cursor with Chinese translation

- [ ] **Step 7: Test OCR screenshot translation**
  - Press `⌘⇧S` → macOS screenshot selector appears (approve Screen Recording if prompted)
  - Select area with visible text → main window shows translated result

- [ ] **Step 8: Final commit**

```bash
git add .
git commit -m "feat: complete translateBar MVP — three-mode translation app"
```

---

## Notes

- **Screen Recording permission:** macOS prompts on first `⌘⇧S` use. Approve in System Settings → Privacy & Security → Screen Recording.
- **Config file location:** `~/Library/Application Support/translate-bar/config.json`
- **Tray icon:** Replace `resources/trayTemplate.png` with a proper 22×22 monochrome PNG for native macOS look. The `Template` suffix enables automatic dark/light mode inversion.
- **`⌥Space` conflict:** If another app uses `Alt+Space`, change the shortcut in `src/main/shortcuts.ts`.
