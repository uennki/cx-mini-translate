import React, { useEffect, useState } from 'react'
import type { TranslationEngine } from '../../shared/types'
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

export default function SettingsApp(): React.ReactElement {
  const [apiKey, setApiKey] = useState('')
  const [translationEngine, setTranslationEngine] = useState<TranslationEngine>('gemini')
  const [saved, setSaved] = useState(false)
  const [activeTab, setActiveTab] = useState<'general' | 'shortcuts'>('general')

  useEffect(() => {
    window.electronAPI.getConfig().then((c) => {
      setApiKey(c.apiKey)
      setTranslationEngine(c.translationEngine)
    })
  }, [])

  async function handleSave(): Promise<void> {
    await window.electronAPI.setConfig({ apiKey, translationEngine })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const s: Record<string, React.CSSProperties> = {
    wrap: {
      fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif',
      minHeight: '100vh',
      boxSizing: 'border-box',
      padding: 0,
      background: 'linear-gradient(180deg, #f7f8fb 0%, #f2f3f7 100%)',
      color: '#15171a',
      overflow: 'hidden'
    },
    shell: {
      minHeight: '100vh',
      borderRadius: 0,
      background: 'rgba(255,255,255,0.94)',
      border: 'none',
      boxShadow: 'none',
      padding: '10px 12px 12px',
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      gap: 10,
      overflow: 'hidden'
    },
    saveStatus: {
      fontSize: 11,
      color: saved ? '#0a7b34' : '#8b8f97',
      background: saved ? '#edf9f0' : '#f4f6f8',
      border: `1px solid ${saved ? '#ccefd6' : '#e6eaf0'}`,
      borderRadius: 999,
      padding: '5px 9px',
      whiteSpace: 'nowrap'
    },
    topbar: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10
    },
    tabs: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 4,
      padding: 3,
      borderRadius: 999,
      background: '#f4f6f8',
      border: '1px solid #e6eaf0',
      width: 'fit-content'
    },
    tab: {
      padding: '7px 12px',
      borderRadius: 999,
      border: 'none',
      background: 'transparent',
      color: '#68707c',
      fontSize: 12,
      fontWeight: 600,
      cursor: 'pointer'
    },
    tabActive: {
      background: '#ffffff',
      color: '#111214',
      boxShadow: '0 1px 3px rgba(15, 23, 42, 0.08)'
    },
    body: {
      flex: 1,
      minHeight: 0,
      display: 'flex',
      flexDirection: 'column',
      gap: 10,
      overflow: 'auto'
    },
    card: {
      borderRadius: 14,
      background: '#fcfcfd',
      border: '1px solid #e8ebf0',
      padding: 14
    },
    sectionHeader: {
      display: 'flex',
      flexDirection: 'column',
      gap: 4,
      marginBottom: 12
    },
    sectionTitle: {
      fontSize: 14,
      fontWeight: 700,
      color: '#111214'
    },
    sectionText: {
      fontSize: 12,
      lineHeight: 1.55,
      color: '#6d727c'
    },
    engineList: {
      display: 'grid',
      gap: 10
    },
    engineCard: {
      width: '100%',
      textAlign: 'left',
      borderRadius: 14,
      border: '1px solid #e6eaf0',
      background: '#ffffff',
      padding: 12,
      cursor: 'pointer'
    },
    engineActive: {
      borderColor: '#cfdafc',
      background: '#f7f9ff',
      boxShadow: '0 0 0 3px rgba(74, 120, 255, 0.08)'
    },
    engineTop: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      marginBottom: 5
    },
    engineName: {
      fontSize: 14,
      fontWeight: 700,
      color: '#111214'
    },
    engineBadge: {
      fontSize: 10,
      fontWeight: 700,
      color: '#4d6498',
      background: '#eef3ff',
      border: '1px solid #dde8ff',
      borderRadius: 999,
      padding: '3px 7px'
    },
    engineSummary: {
      fontSize: 12,
      lineHeight: 1.5,
      color: '#2f3440',
      marginBottom: 4
    },
    engineDetail: {
      fontSize: 11,
      lineHeight: 1.6,
      color: '#7a808b'
    },
    fieldGrid: {
      display: 'grid',
      gap: 14
    },
    field: {
      display: 'flex',
      flexDirection: 'column',
      gap: 6
    },
    label: {
      fontSize: 12,
      fontWeight: 600,
      color: '#525866'
    },
    input: {
      width: '100%',
      boxSizing: 'border-box',
      borderRadius: 10,
      border: '1px solid #e1e5ea',
      background: '#ffffff',
      padding: '10px 11px',
      fontSize: 13,
      color: '#111214',
      outline: 'none'
    },
    helper: {
      fontSize: 11,
      lineHeight: 1.6,
      color: '#7a808b'
    },
    footer: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12
    },
    footerHint: {
      fontSize: 11,
      lineHeight: 1.6,
      color: '#8b8f97',
      maxWidth: 380
    },
    saveButton: {
      padding: '8px 14px',
      borderRadius: 10,
      border: 'none',
      background: '#111214',
      color: '#ffffff',
      fontSize: 12,
      fontWeight: 600,
      cursor: 'pointer'
    },
    shortcutList: {
      display: 'grid',
      gap: 10
    },
    shortcutCard: {
      borderRadius: 14,
      background: '#ffffff',
      border: '1px solid #e6eaf0',
      padding: 12
    },
    shortcutTop: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      marginBottom: 5
    },
    shortcutTitle: {
      fontSize: 13,
      fontWeight: 700,
      color: '#111214'
    },
    shortcutKey: {
      fontSize: 11,
      fontWeight: 700,
      color: '#4d6498',
      background: '#eef3ff',
      border: '1px solid #dde8ff',
      borderRadius: 999,
      padding: '3px 7px'
    },
    shortcutDesc: {
      fontSize: 12,
      lineHeight: 1.6,
      color: '#5b616d'
    },
    shortcutHint: {
      fontSize: 11,
      lineHeight: 1.6,
      color: '#7a808b'
    }
  }

  return (
    <div style={s.wrap}>
      <div style={s.shell}>
        <div style={s.topbar}>
          <div style={s.saveStatus}>{saved ? '设置已保存' : '未保存更改'}</div>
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
                <div style={s.footerHint}>如果截图翻译没有响应，先确认应用正在运行，并且系统截图权限已经授权。</div>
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
                <div style={s.shortcutHint}>如果某个快捷键没有生效，先退出所有旧的开发实例，再重新运行 `npm run dev`。</div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
