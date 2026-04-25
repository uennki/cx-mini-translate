import { app } from 'electron'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs'
import { dirname, join } from 'path'
import type { AppConfig } from '../shared/types'

function getEnvFileApiKey(): string {
  for (const fileName of ['.env.local', '.env']) {
    const filePath = join(process.cwd(), fileName)
    if (!existsSync(filePath)) continue

    const line = readFileSync(filePath, 'utf8')
      .split(/\r?\n/)
      .find((entry) => entry.startsWith('GEMINI_API_KEY=') || entry.startsWith('VITE_GEMINI_API_KEY='))

    if (line) return line.split('=').slice(1).join('=').trim()
  }

  return ''
}

function getEnvApiKey(): string {
  return process.env['GEMINI_API_KEY'] || process.env['VITE_GEMINI_API_KEY'] || getEnvFileApiKey()
}

const DEFAULT_CONFIG: AppConfig = {
  apiKey: '',
  translationEngine: 'gemini',
  themeMode: 'light'
}

function getConfigPath(): string {
  return join(app.getPath('userData'), 'config.json')
}

function readStoredConfig(): AppConfig {
  const configPath = getConfigPath()
  if (!existsSync(configPath)) return { ...DEFAULT_CONFIG }

  try {
    const raw = JSON.parse(readFileSync(configPath, 'utf8')) as Partial<AppConfig>
    return {
      apiKey: typeof raw.apiKey === 'string' ? raw.apiKey : DEFAULT_CONFIG.apiKey,
      translationEngine: raw.translationEngine === 'system' ? 'system' : DEFAULT_CONFIG.translationEngine,
      themeMode: raw.themeMode === 'dark' ? 'dark' : DEFAULT_CONFIG.themeMode
    }
  } catch {
    return { ...DEFAULT_CONFIG }
  }
}

export function getConfig(): AppConfig {
  const storedConfig = readStoredConfig()
  return {
    apiKey: storedConfig.apiKey || getEnvApiKey(),
    translationEngine: storedConfig.translationEngine,
    themeMode: storedConfig.themeMode
  }
}

export function setConfig(config: Partial<AppConfig>): void {
  const nextConfig = { ...readStoredConfig(), ...config }
  const configPath = getConfigPath()
  mkdirSync(dirname(configPath), { recursive: true })
  writeFileSync(configPath, JSON.stringify(nextConfig, null, 2))
}
