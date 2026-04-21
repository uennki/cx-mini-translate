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
