import React, { useEffect, useState } from 'react'

export default function MainApp(): React.ReactElement {
  const [inputText, setInputText] = useState('')
  const [resultText, setResultText] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [hasOcrResult, setHasOcrResult] = useState(false)

  useEffect(() => {
    return window.electronAPI.onMainResult((result) => {
      setLoading(Boolean(result.loading))
      if (result.sourceText !== undefined) {
        setInputText(result.sourceText)
        setHasOcrResult(result.sourceText.trim().length > 0)
      }
      if (result.error) {
        setError(result.error)
        setResultText('')
      } else {
        setResultText(result.text || '')
        setError('')
      }
    })
  }, [])

  async function handleTranslate(): Promise<void> {
    if (!inputText.trim()) return
    setLoading(true)
    setError('')
    setResultText('')
    setHasOcrResult(false)
    const result = await window.electronAPI.translateText(inputText)
    setLoading(false)
    if (result.error) setError(result.error)
    else setResultText(result.text)
  }

  const labelText = hasOcrResult ? '识别原文' : '输入文本'
  const inputHint = hasOcrResult ? '截图识别出的原文会显示在这里' : '输入要翻译的文字，按 Command + Enter 快速翻译'

  const s: Record<string, React.CSSProperties> = {
    wrap: {
      fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif',
      minHeight: '100vh',
      boxSizing: 'border-box',
      padding: 0,
      background: 'linear-gradient(180deg, #f7f8fb 0%, #f2f3f7 100%)',
      color: '#17181a',
      overflow: 'hidden'
    },
    shell: {
      height: '100vh',
      borderRadius: 0,
      padding: '8px 10px 10px',
      background: 'rgba(255,255,255,0.92)',
      border: 'none',
      boxShadow: 'none',
      display: 'flex',
      flexDirection: 'column',
      gap: 8,
      boxSizing: 'border-box',
      overflow: 'hidden'
    },
    topbar: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: 12
    },
    headerMeta: {
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      flexShrink: 0
    },
    shortcut: {
      fontSize: 10,
      fontWeight: 600,
      color: '#59606d',
      background: '#f2f4f7',
      border: '1px solid #e3e6ec',
      borderRadius: 999,
      padding: '4px 8px'
    },
    content: {
      flex: 1,
      minHeight: 0,
      display: 'grid',
      gridTemplateColumns: '1fr',
      gridTemplateRows: 'minmax(0, 0.9fr) minmax(0, 0.95fr)',
      gap: 8,
      overflow: 'hidden'
    },
    panel: {
      minHeight: 0,
      display: 'flex',
      flexDirection: 'column',
      gap: 5,
      padding: 9,
      borderRadius: 12,
      background: '#fcfcfd',
      border: '1px solid #e8ebf0',
      boxSizing: 'border-box',
      overflow: 'hidden'
    },
    panelHead: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12
    },
    label: {
      fontSize: 11,
      color: '#525866',
      fontWeight: 600
    },
    badge: {
      fontSize: 9,
      color: '#667085',
      background: '#f4f6f8',
      border: '1px solid #e6eaf0',
      borderRadius: 999,
      padding: '2px 6px'
    },
    ta: {
      flex: 1,
      minHeight: 0,
      width: '100%',
      resize: 'none',
      border: 'none',
      outline: 'none',
      background: 'transparent',
      fontFamily: 'inherit',
      fontSize: 12,
      lineHeight: 1.5,
      color: '#15171a',
      padding: 0,
      overflowY: 'auto'
    },
    output: {
      flex: 1,
      minHeight: 0,
      overflowY: 'auto',
      fontSize: 12,
      lineHeight: 1.55,
      color: '#15171a',
      whiteSpace: 'pre-wrap'
    },
    hint: {
      flex: 1,
      display: 'flex',
      alignItems: 'center',
      color: '#9aa1ab',
      fontSize: 12,
      lineHeight: 1.5
    },
    loading: {
      flex: 1,
      display: 'flex',
      alignItems: 'center',
      color: '#6d727c',
      fontSize: 12
    },
    error: {
      flex: 1,
      minHeight: 0,
      overflowY: 'auto',
      fontSize: 12,
      lineHeight: 1.5,
      color: '#c0342b',
      whiteSpace: 'pre-wrap'
    },
    footer: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 6
    },
    footerMeta: {
      fontSize: 10,
      color: '#8b8f97',
      lineHeight: 1.4,
      minWidth: 0
    },
    actions: {
      display: 'flex',
      alignItems: 'center',
      gap: 5
    },
    primary: {
      padding: '6px 10px',
      minWidth: 56,
      borderRadius: 8,
      border: 'none',
      background: '#111214',
      color: '#ffffff',
      fontSize: 11,
      fontWeight: 600,
      cursor: 'pointer'
    },
    secondary: {
      padding: '6px 9px',
      borderRadius: 8,
      border: '1px solid #e1e5ea',
      background: '#ffffff',
      color: '#525866',
      fontSize: 11,
      fontWeight: 600,
      cursor: 'pointer'
    }
  }

  return (
    <div style={s.wrap}>
      <div style={s.shell}>
        <div style={s.topbar}>
          <div style={s.headerMeta}>
            <div style={s.shortcut}>⌥ A 打开</div>
            <div style={s.shortcut}>⌥ S 截图</div>
          </div>
        </div>

        <div style={s.content}>
          <div style={s.panel}>
            <div style={s.panelHead}>
              <div style={s.label}>{labelText}</div>
              <div style={s.badge}>{hasOcrResult ? 'OCR' : 'Text'}</div>
            </div>
            <textarea
              style={s.ta}
              placeholder={inputHint}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') handleTranslate()
              }}
            />
          </div>

          <div style={s.panel}>
            <div style={s.panelHead}>
              <div style={s.label}>翻译结果</div>
              <div style={s.badge}>Output</div>
            </div>
            {loading && <div style={s.loading}>正在翻译，请稍候…</div>}
            {!loading && error && <div style={s.error}>{error}</div>}
            {!loading && !error && resultText && <div style={s.output}>{resultText}</div>}
            {!loading && !error && !resultText && <div style={s.hint}>翻译完成后，结果会显示在这里。</div>}
          </div>
        </div>

        <div style={s.footer}>
          <div style={s.footerMeta}>Command + Enter 可直接开始翻译。打开窗口时会自动清空上一次结果。</div>
          <div style={s.actions}>
            <button style={s.secondary} onClick={() => window.electronAPI.openSettings()}>设置</button>
            <button style={s.primary} onClick={handleTranslate} disabled={loading}>翻译</button>
          </div>
        </div>
      </div>
    </div>
  )
}
