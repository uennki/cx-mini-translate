import React, { useEffect, useState } from 'react'

export default function BubbleApp(): React.ReactElement {
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    return window.electronAPI.onBubbleResult((result) => {
      if (result.error) { setError(result.error); setText('') }
      else { setText(result.text); setError('') }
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
    muted: { color: 'rgba(255,255,255,0.55)', fontStyle: 'italic' },
    err: { color: '#ff6b6b', fontSize: 13 }
  }

  return (
    <div style={s.bubble}>
      {!text && !error && <span style={s.muted}>翻译中…</span>}
      {error && <span style={s.err}>{error}</span>}
      {text === '翻译中…' && <span style={s.muted}>翻译中…</span>}
      {text && text !== '翻译中…' && <span>{text}</span>}
    </div>
  )
}
