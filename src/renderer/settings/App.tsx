import React, { useEffect, useRef, useState } from 'react'
import type { ThemeMode, TranslationEngine } from '../../shared/types'

const ENGINES: Array<{
  id: TranslationEngine
  name: string
  badge: string
  summary: string
  detail: string
}> = [
  {
    id: 'gemini',
    name: 'Gemini',
    badge: '云端',
    summary: '更稳，适合长文本和复杂句子。',
    detail: '需要 Gemini API Key。输入翻译和截图翻译都会走同一套云端链路。'
  },
  {
    id: 'system',
    name: '系统翻译',
    badge: '原生',
    summary: '更轻更快，适合高频短文本。',
    detail: '首次使用可能需要系统准备语言包。若没有返回结果，可稍后再试。'
  }
] as const

const SHORTCUTS = [
  { key: '⌥ A', title: '打开主窗口', description: '唤起主窗口，直接输入文本进行翻译。' },
  { key: '⌥ S', title: '截图 OCR 翻译', description: '框选屏幕区域后，自动识别原文并翻译到主窗口。' }
] as const

const THEMES: Array<{
  id: ThemeMode
  name: string
  badge: string
  summary: string
}> = [
  {
    id: 'light',
    name: '浅色',
    badge: '默认',
    summary: '更接近当前这套界面风格，适合日间使用。'
  },
  {
    id: 'dark',
    name: '深色',
    badge: '夜间',
    summary: '降低眩光，对深色桌面和夜间环境更友好。'
  }
] as const

export default function SettingsApp(): React.ReactElement {
  const [apiKey, setApiKey] = useState('')
  const [translationEngine, setTranslationEngine] = useState<TranslationEngine>('gemini')
  const [themeMode, setThemeMode] = useState<ThemeMode>('light')
  const [activeTab, setActiveTab] = useState<'general' | 'shortcuts'>('general')
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const saveMessageTimerRef = useRef<number | null>(null)

  function showSaveMessage(message: { type: 'success' | 'error'; text: string }): void {
    if (saveMessageTimerRef.current) {
      window.clearTimeout(saveMessageTimerRef.current)
    }
    setSaveMessage(message)
    saveMessageTimerRef.current = window.setTimeout(() => {
      setSaveMessage(null)
      saveMessageTimerRef.current = null
    }, 1500)
  }

  useEffect(() => {
    window.electronAPI.getConfig().then((c) => {
      setApiKey(c.apiKey)
      setTranslationEngine(c.translationEngine)
      setThemeMode(c.themeMode)
    })

    const offConfig = window.electronAPI.onConfigChanged((config) => {
      setApiKey(config.apiKey)
      setTranslationEngine(config.translationEngine)
      setThemeMode(config.themeMode)
    })

    return () => {
      if (saveMessageTimerRef.current) {
        window.clearTimeout(saveMessageTimerRef.current)
      }
      offConfig()
    }
  }, [])

  async function handleSave(): Promise<void> {
    try {
      await window.electronAPI.setConfig({ apiKey, translationEngine, themeMode })
      showSaveMessage({ type: 'success', text: '保存成功' })
    } catch (error) {
      showSaveMessage({
        type: 'error',
        text: error instanceof Error ? error.message : '保存失败，请稍后重试'
      })
    }
  }

  const isDark = themeMode === 'dark'

  const s: Record<string, React.CSSProperties> = {
    wrap: {
      position: 'relative',
      fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif',
      height: '100vh',
      boxSizing: 'border-box',
      padding: 0,
      background: isDark
        ? 'linear-gradient(180deg, #13161d 0%, #0c0f15 100%)'
        : 'linear-gradient(180deg, #f7f8fb 0%, #f2f3f7 100%)',
      color: isDark ? '#edf1f7' : '#15171a',
      overflow: 'hidden'
    },
    shell: {
      height: '100%',
      borderRadius: 0,
      background: isDark ? 'rgba(16, 20, 28, 0.96)' : 'rgba(255,255,255,0.94)',
      border: 'none',
      boxShadow: 'none',
      padding: '20px 12px 12px',
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      gap: 12,
      overflow: 'hidden'
    },
    topbar: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: 10,
      minHeight: 44,
      paddingLeft: 72,
      paddingRight: 8,
      paddingTop: 6,
      boxSizing: 'border-box'
    },
    tabs: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 4,
      padding: 3,
      borderRadius: 999,
      background: isDark ? '#1d2430' : '#f4f6f8',
      border: isDark ? '1px solid #2b3442' : '1px solid #e6eaf0',
      width: 'fit-content'
    },
    tab: {
      padding: '7px 12px',
      borderRadius: 999,
      border: 'none',
      background: 'transparent',
      color: isDark ? '#b4becd' : '#68707c',
      fontSize: 12,
      fontWeight: 600,
      cursor: 'pointer'
    },
    tabActive: {
      background: isDark ? '#2a3341' : '#ffffff',
      color: isDark ? '#f4f7fb' : '#111214',
      boxShadow: isDark ? '0 1px 3px rgba(0, 0, 0, 0.28)' : '0 1px 3px rgba(15, 23, 42, 0.08)'
    },
    body: {
      flex: 1,
      minHeight: 0,
      display: 'flex',
      flexDirection: 'column',
      gap: 10,
      overflowY: 'auto',
      overflowX: 'hidden',
      paddingBottom: 8
    },
    card: {
      borderRadius: 14,
      background: isDark ? '#171d27' : '#fcfcfd',
      border: isDark ? '1px solid #27303d' : '1px solid #e8ebf0',
      padding: 12
    },
    sectionHeader: {
      display: 'flex',
      flexDirection: 'column',
      gap: 4,
      marginBottom: 10
    },
    sectionTitle: {
      fontSize: 14,
      fontWeight: 700,
      color: isDark ? '#edf1f7' : '#111214'
    },
    sectionText: {
      fontSize: 12,
      lineHeight: 1.55,
      color: isDark ? '#98a4b4' : '#6d727c'
    },
    engineList: {
      display: 'grid',
      gap: 8
    },
    engineCard: {
      width: '100%',
      textAlign: 'left',
      borderRadius: 14,
      border: isDark ? '1px solid #2c3645' : '1px solid #e6eaf0',
      background: isDark ? '#1b2330' : '#ffffff',
      padding: 10,
      cursor: 'pointer'
    },
    engineActive: {
      borderColor: isDark ? '#5d77b2' : '#cfdafc',
      background: isDark ? '#222c3b' : '#f7f9ff',
      boxShadow: isDark ? '0 0 0 3px rgba(102, 142, 214, 0.12)' : '0 0 0 3px rgba(74, 120, 255, 0.08)'
    },
    engineTop: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      marginBottom: 4
    },
    engineName: {
      fontSize: 14,
      fontWeight: 700,
      color: isDark ? '#edf1f7' : '#111214'
    },
    engineBadge: {
      fontSize: 10,
      fontWeight: 700,
      color: isDark ? '#c1d2ff' : '#4d6498',
      background: isDark ? '#233149' : '#eef3ff',
      border: isDark ? '1px solid #344766' : '1px solid #dde8ff',
      borderRadius: 999,
      padding: '3px 7px'
    },
    engineSummary: {
      fontSize: 12,
      lineHeight: 1.5,
      color: isDark ? '#d7dee8' : '#2f3440',
      marginBottom: 3
    },
    engineDetail: {
      fontSize: 11,
      lineHeight: 1.6,
      color: isDark ? '#92a0b2' : '#7a808b'
    },
    fieldGrid: {
      display: 'grid',
      gap: 10
    },
    field: {
      display: 'flex',
      flexDirection: 'column',
      gap: 6
    },
    label: {
      fontSize: 12,
      fontWeight: 600,
      color: isDark ? '#c2ccd9' : '#525866'
    },
    input: {
      width: '100%',
      boxSizing: 'border-box',
      borderRadius: 10,
      border: isDark ? '1px solid #313c4c' : '1px solid #e1e5ea',
      background: isDark ? '#111723' : '#ffffff',
      padding: '10px 11px',
      fontSize: 13,
      color: isDark ? '#edf1f7' : '#111214',
      outline: 'none'
    },
    helper: {
      fontSize: 11,
      lineHeight: 1.6,
      color: isDark ? '#92a0b2' : '#7a808b'
    },
    footer: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: 12,
      marginTop: 'auto',
      paddingTop: 2
    },
    toast: {
      position: 'absolute',
      left: '50%',
      bottom: 28,
      transform: 'translateX(-50%)',
      display: 'inline-flex',
      alignItems: 'center',
      gap: 8,
      minWidth: 124,
      maxWidth: 'calc(100% - 48px)',
      padding: '10px 14px',
      borderRadius: 12,
      border: '1px solid rgba(255,255,255,0.72)',
      boxShadow: isDark ? '0 18px 38px rgba(0, 0, 0, 0.36)' : '0 18px 38px rgba(15, 23, 42, 0.14)',
      backdropFilter: 'blur(14px)',
      WebkitBackdropFilter: 'blur(14px)',
      fontSize: 13,
      fontWeight: 700,
      lineHeight: 1,
      pointerEvents: 'none',
      transition: 'opacity 180ms ease, transform 180ms ease'
    },
    toastSuccess: {
      background: 'rgba(235, 248, 240, 0.92)',
      color: '#1d6b3a'
    },
    toastError: {
      background: 'rgba(253, 238, 241, 0.94)',
      color: '#b3344a'
    },
    toastDot: {
      width: 8,
      height: 8,
      borderRadius: '50%',
      flexShrink: 0,
      background: 'currentColor',
      boxShadow: '0 0 0 4px rgba(255,255,255,0.28)'
    },
    saveButton: {
      padding: '8px 14px',
      borderRadius: 10,
      border: 'none',
      background: isDark ? '#e8edf5' : '#111214',
      color: isDark ? '#10141c' : '#ffffff',
      fontSize: 12,
      fontWeight: 600,
      cursor: 'pointer'
    },
    shortcutList: {
      display: 'grid',
      gap: 8
    },
    shortcutCard: {
      borderRadius: 14,
      background: isDark ? '#1b2330' : '#ffffff',
      border: isDark ? '1px solid #2c3645' : '1px solid #e6eaf0',
      padding: 10
    },
    shortcutTop: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      marginBottom: 4
    },
    shortcutTitle: {
      fontSize: 13,
      fontWeight: 700,
      color: isDark ? '#edf1f7' : '#111214'
    },
    shortcutKey: {
      fontSize: 11,
      fontWeight: 700,
      color: isDark ? '#c1d2ff' : '#4d6498',
      background: isDark ? '#233149' : '#eef3ff',
      border: isDark ? '1px solid #344766' : '1px solid #dde8ff',
      borderRadius: 999,
      padding: '3px 7px'
    },
    shortcutDesc: {
      fontSize: 12,
      lineHeight: 1.6,
      color: isDark ? '#aeb9c7' : '#5b616d'
    }
  }

  return (
    <div style={s.wrap}>
      <div style={s.shell}>
        <div style={s.topbar}>
          <div style={s.tabs}>
            <button
              style={{ ...s.tab, ...(activeTab === 'general' ? s.tabActive : {}) }}
              onClick={() => setActiveTab('general')}
            >
              常规
            </button>
            <button
              style={{ ...s.tab, ...(activeTab === 'shortcuts' ? s.tabActive : {}) }}
              onClick={() => setActiveTab('shortcuts')}
            >
              快捷键
            </button>
          </div>
        </div>

        <div style={s.body}>
          {activeTab === 'general' && (
            <>
              <div style={s.card}>
                <div style={s.sectionHeader}>
                  <div style={s.sectionTitle}>主题配色</div>
                  <div style={s.sectionText}>只提供浅色和深色两套固定主题，默认是浅色。保存后主窗口和设置页都会立即切换。</div>
                </div>
                <div style={s.engineList}>
                  {THEMES.map((theme) => (
                    <button
                      key={theme.id}
                      type="button"
                      style={{ ...s.engineCard, ...(themeMode === theme.id ? s.engineActive : {}) }}
                      onClick={() => setThemeMode(theme.id)}
                    >
                      <div style={s.engineTop}>
                        <div style={s.engineName}>{theme.name}</div>
                        <div style={s.engineBadge}>{theme.badge}</div>
                      </div>
                      <div style={s.engineSummary}>{theme.summary}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div style={s.card}>
                <div style={s.sectionHeader}>
                  <div style={s.sectionTitle}>翻译引擎</div>
                  <div style={s.sectionText}>如果你更在意速度，优先试系统翻译。如果你更在意稳定和复杂句子的质量，保留 Gemini。</div>
                </div>
                <div style={s.engineList}>
                  {ENGINES.map((engine) => (
                    <button
                      key={engine.id}
                      type="button"
                      style={{ ...s.engineCard, ...(translationEngine === engine.id ? s.engineActive : {}) }}
                      onClick={() => setTranslationEngine(engine.id)}
                    >
                      <div style={s.engineTop}>
                        <div style={s.engineName}>{engine.name}</div>
                        <div style={s.engineBadge}>{engine.badge}</div>
                      </div>
                      <div style={s.engineSummary}>{engine.summary}</div>
                      <div style={s.engineDetail}>{engine.detail}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div style={s.card}>
                <div style={s.sectionHeader}>
                  <div style={s.sectionTitle}>基础配置</div>
                  <div style={s.sectionText}>当前所有输入翻译和截图翻译都会使用这里保存的默认配置。翻译方向固定为中翻英和英翻中。</div>
                </div>
                <div style={s.fieldGrid}>
                  <div style={s.field}>
                    <label style={s.label}>Gemini API Key</label>
                    <input
                      style={{ ...s.input, opacity: translationEngine === 'system' ? 0.55 : 1 }}
                      type="password"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="AIza..."
                    />
                    <div style={s.helper}>
                      {translationEngine === 'gemini'
                        ? '当前已选择 Gemini，翻译会使用这里配置的 API Key。'
                        : '当前已选择系统翻译，这个 Key 会保留，但暂时不会被调用。'}
                    </div>
                  </div>
                </div>
              </div>

              <div style={s.footer}>
                <button style={s.saveButton} onClick={handleSave}>保存设置</button>
              </div>
            </>
          )}

          {activeTab === 'shortcuts' && (
            <>
              <div style={s.card}>
                <div style={s.sectionHeader}>
                  <div style={s.sectionTitle}>快捷键</div>
                  <div style={s.sectionText}>整套交互只保留两个入口，避免与其他应用的高频快捷键冲突。</div>
                </div>
                <div style={s.shortcutList}>
                  {SHORTCUTS.map((shortcut) => (
                    <div key={shortcut.key} style={s.shortcutCard}>
                      <div style={s.shortcutTop}>
                        <div style={s.shortcutTitle}>{shortcut.title}</div>
                        <div style={s.shortcutKey}>{shortcut.key}</div>
                      </div>
                      <div style={s.shortcutDesc}>{shortcut.description}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={s.card}>
                <div style={s.sectionHeader}>
                  <div style={s.sectionTitle}>使用说明</div>
                  <div style={s.sectionText}>主窗口会在每次打开时自动清空上一次内容。截图翻译会先识别原文，再把翻译结果填回主窗口。</div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      {saveMessage && (
        <div
          aria-live="polite"
          role="status"
          style={{
            ...s.toast,
            ...(saveMessage.type === 'error' ? s.toastError : s.toastSuccess)
          }}
        >
          <span style={s.toastDot} />
          <span>{saveMessage.text}</span>
        </div>
      )}
    </div>
  )
}
