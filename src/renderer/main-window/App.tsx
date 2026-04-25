import React, { useEffect, useState } from 'react'
import type { ThemeMode } from '../../shared/types'

export default function MainApp(): React.ReactElement {
  const [inputText, setInputText] = useState('')
  const [resultText, setResultText] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [hasOcrResult, setHasOcrResult] = useState(false)
  const [themeMode, setThemeMode] = useState<ThemeMode>('light')
  const [isPinned, setIsPinned] = useState(false)

  useEffect(() => {
    const offResult = window.electronAPI.onMainResult((result) => {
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
    const offConfig = window.electronAPI.onConfigChanged((config) => {
      setThemeMode(config.themeMode)
    })
    const offPinState = window.electronAPI.onPinStateChanged((pinned) => {
      setIsPinned(pinned)
    })

    void window.electronAPI.getConfig().then((config) => {
      setThemeMode(config.themeMode)
    })
    void window.electronAPI.getPinState().then(setIsPinned)

    return () => {
      offResult()
      offConfig()
      offPinState()
    }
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

  async function handleTogglePin(): Promise<void> {
    const nextPinned = await window.electronAPI.setPinState(!isPinned)
    setIsPinned(nextPinned)
  }

  const labelText = hasOcrResult ? '识别原文' : '输入文本'
  const inputHint = hasOcrResult ? '截图识别出的原文会显示在这里' : '输入要翻译的文字，按 Command + Enter 快速翻译'
  const isDark = themeMode === 'dark'

  const s: Record<string, React.CSSProperties> = {
    wrap: {
      fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif',
      minHeight: '100vh',
      boxSizing: 'border-box',
      padding: 0,
      background: isDark
        ? 'linear-gradient(180deg, #13161d 0%, #0c0f15 100%)'
        : 'linear-gradient(180deg, #f7f8fb 0%, #f2f3f7 100%)',
      color: isDark ? '#edf1f7' : '#17181a',
      overflow: 'hidden'
    },
    shell: {
      height: '100vh',
      borderRadius: 0,
      padding: '7px 9px 18px',
      background: isDark ? 'rgba(16, 20, 28, 0.94)' : 'rgba(255,255,255,0.92)',
      border: 'none',
      boxShadow: 'none',
      display: 'flex',
      flexDirection: 'column',
      gap: 7,
      boxSizing: 'border-box',
      overflow: 'hidden'
    },
    topbar: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: 12,
      minHeight: 28,
      WebkitAppRegion: 'drag'
    },
    pinButton: {
      minHeight: 24,
      padding: '4px 9px',
      borderRadius: 999,
      border: isPinned
        ? (isDark ? '1px solid #6f8ec7' : '1px solid #9ab6ed')
        : (isDark ? '1px solid #2b3442' : '1px solid #e3e6ec'),
      background: isPinned
        ? (isDark ? '#233453' : '#eaf1ff')
        : (isDark ? '#1d2430' : '#f2f4f7'),
      color: isPinned ? (isDark ? '#dbe7ff' : '#315894') : (isDark ? '#c7d0dd' : '#59606d'),
      fontSize: 10,
      fontWeight: 700,
      cursor: 'pointer',
      WebkitAppRegion: 'no-drag'
    },
    headerMeta: {
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      flexShrink: 0,
      WebkitAppRegion: 'no-drag'
    },
    shortcut: {
      fontSize: 10,
      fontWeight: 600,
      color: isDark ? '#c7d0dd' : '#59606d',
      background: isDark ? '#1d2430' : '#f2f4f7',
      border: isDark ? '1px solid #2b3442' : '1px solid #e3e6ec',
      borderRadius: 999,
      padding: '4px 8px'
    },
    content: {
      flex: '0 0 auto',
      height: 276,
      display: 'grid',
      gridTemplateColumns: '1fr',
      gridTemplateRows: '130px 138px',
      gap: 8,
      overflow: 'hidden'
    },
    panel: {
      minHeight: 0,
      display: 'flex',
      flexDirection: 'column',
      gap: 5,
      padding: 8,
      borderRadius: 10,
      background: isDark ? '#171d27' : '#fcfcfd',
      border: isDark ? '1px solid #27303d' : '1px solid #e8ebf0',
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
      color: isDark ? '#b6bfcc' : '#525866',
      fontWeight: 600
    },
    badge: {
      fontSize: 9,
      color: isDark ? '#b3becf' : '#667085',
      background: isDark ? '#202937' : '#f4f6f8',
      border: isDark ? '1px solid #2e3948' : '1px solid #e6eaf0',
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
      color: isDark ? '#edf1f7' : '#15171a',
      padding: 0,
      overflowY: 'auto'
    },
    output: {
      flex: 1,
      minHeight: 0,
      overflowY: 'auto',
      fontSize: 12,
      lineHeight: 1.55,
      color: isDark ? '#edf1f7' : '#15171a',
      whiteSpace: 'pre-wrap'
    },
    hint: {
      flex: 1,
      display: 'flex',
      alignItems: 'center',
      color: isDark ? '#7f8a9a' : '#9aa1ab',
      fontSize: 12,
      lineHeight: 1.5
    },
    loading: {
      flex: 1,
      display: 'flex',
      alignItems: 'center',
      color: isDark ? '#adb7c5' : '#6d727c',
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
      color: isDark ? '#7f8997' : '#8b8f97',
      lineHeight: 1.4,
      minWidth: 0,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap'
    },
    actions: {
      display: 'flex',
      alignItems: 'center',
      gap: 5,
      WebkitAppRegion: 'no-drag'
    },
    primary: {
      padding: '6px 10px',
      minWidth: 56,
      borderRadius: 8,
      border: 'none',
      background: isDark ? '#e8edf5' : '#111214',
      color: isDark ? '#10141c' : '#ffffff',
      fontSize: 11,
      fontWeight: 600,
      cursor: 'pointer'
    },
    secondary: {
      padding: '6px 9px',
      borderRadius: 8,
      border: isDark ? '1px solid #313c4c' : '1px solid #e1e5ea',
      background: isDark ? '#171d27' : '#ffffff',
      color: isDark ? '#c6d0dd' : '#525866',
      fontSize: 11,
      fontWeight: 600,
      cursor: 'pointer'
    }
  }

  return (
    <div style={s.wrap}>
      <div style={s.shell}>
        <div style={s.topbar}>
          <button
            type="button"
            style={s.pinButton}
            onClick={handleTogglePin}
            aria-pressed={isPinned}
            title={isPinned ? '取消 Pin to Desktop' : 'Pin to Desktop'}
          >
            {isPinned ? 'Pinned to Desktop' : 'Pin to Desktop'}
          </button>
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
          <div style={s.footerMeta}>
            {isPinned ? '已固定：点击窗口外不会隐藏，取消 Pin 后恢复自动隐藏。' : '点击窗口外会自动隐藏。Command + Enter 可直接开始翻译。'}
          </div>
          <div style={s.actions}>
            <button style={s.secondary} onClick={() => window.electronAPI.openSettings()}>设置</button>
            <button style={s.primary} onClick={handleTranslate} disabled={loading}>翻译</button>
          </div>
        </div>
      </div>
    </div>
  )
}
