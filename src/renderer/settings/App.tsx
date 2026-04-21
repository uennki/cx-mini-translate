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
