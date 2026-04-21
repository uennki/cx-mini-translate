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
