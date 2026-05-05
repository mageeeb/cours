'use client'
import { useState, useRef, useEffect } from 'react'

type LogLevel = 'log' | 'error' | 'warn' | 'info'
type Line = { id: number; level: LogLevel; text: string }
let _seq = 0
const nid = () => ++_seq

const JS_LANGS = new Set(['javascript', 'js', 'typescript', 'ts', 'jquery'])
const HTML_LANGS = new Set(['html'])

const LOG_COLOR: Record<string, string> = {
  log: '#7fff7f',
  error: '#ff6b6b',
  warn: '#ffd93d',
  info: 'rgba(0,245,255,0.85)',
}

function mkDoc(code: string, lang: string): string {
  if (HTML_LANGS.has(lang)) return code
  const escaped = code.replace(/<\/script>/gi, '<\\/script>')
  return [
    '<!DOCTYPE html>',
    '<html><head><meta charset="utf-8">',
    '<script src="https://code.jquery.com/jquery-3.7.1.min.js"></' + 'script>',
    '</head>',
    '<body style="margin:0;padding:10px;background:#07070f;color:#c0d8ff;font-family:sans-serif;font-size:13px">',
    '<div id="app"></div>',
    '<script>',
    ';(function(){',
    'var _s=function(l,a){try{parent.postMessage({__cr:1,level:l,text:a.map(function(x){try{return typeof x===\'object\'&&x!==null?JSON.stringify(x,null,2):String(x)}catch(e){return String(x)}}).join(\' \')},"*")}catch(e){}};',
    'window.console={log:function(){_s("log",[].slice.call(arguments))},error:function(){_s("error",[].slice.call(arguments))},warn:function(){_s("warn",[].slice.call(arguments))},info:function(){_s("info",[].slice.call(arguments))}};',
    'window.onerror=function(m,s,l){_s("error",[m+(l?" (line "+l+")":"")]);return true};',
    '})();',
    '</' + 'script>',
    '<script>',
    'try{' + escaped + '}catch(e){parent.postMessage({__cr:1,level:"error",text:e.message},"*")}',
    '</' + 'script>',
    '</body></html>',
  ].join('\n')
}

/**
 * inline  — always open, no toggle, large panel (for code slides)
 * compact — small, toggle to open (for PresentationMode)
 * default — medium, toggle to open (was the old behavior)
 */
export function CodeRunner({
  code,
  language,
  filename,
  variant = 'default',
}: {
  code: string
  language: string
  filename?: string
  /** 'inline' = always open on slide · 'compact' = collapsible small · 'default' = collapsible medium */
  variant?: 'inline' | 'compact' | 'default'
}) {
  const inline = variant === 'inline'
  const compact = variant === 'compact'

  const [editor, setEditor] = useState(code)
  const [lines, setLines] = useState<Line[]>([])
  const [open, setOpen] = useState(inline)
  const [busy, setBusy] = useState(false)
  const jsIframeRef = useRef<HTMLIFrameElement>(null)
  const htmlIframeRef = useRef<HTMLIFrameElement>(null)
  const termRef = useRef<HTMLDivElement>(null)
  const lang = (language || 'javascript').toLowerCase()
  const isHTML = HTML_LANGS.has(lang)
  const canRun = JS_LANGS.has(lang) || isHTML

  useEffect(() => {
    const h = (e: MessageEvent) => {
      if (!e.data?.__cr) return
      if (e.data.level === 'clear') { setLines([]); return }
      setLines(p => [...p, { id: nid(), level: e.data.level as LogLevel, text: e.data.text }])
    }
    window.addEventListener('message', h)
    return () => window.removeEventListener('message', h)
  }, [])

  useEffect(() => {
    if (termRef.current) termRef.current.scrollTop = termRef.current.scrollHeight
  }, [lines])

  function run(e?: React.MouseEvent) {
    e?.stopPropagation()
    setLines([])
    setBusy(true)
    const iref = isHTML ? htmlIframeRef : jsIframeRef
    if (iref.current) iref.current.srcdoc = mkDoc(editor, lang)
    setTimeout(() => setBusy(false), 700)
  }

  function reset(e?: React.MouseEvent) {
    e?.stopPropagation()
    setEditor(code)
    setLines([])
    const iref = isHTML ? htmlIframeRef : jsIframeRef
    if (iref.current) iref.current.srcdoc = ''
  }

  if (!canRun) return null

  const panelH = inline ? 320 : compact ? 170 : 230
  const fontSize = compact ? 11 : 13

  return (
    <div
      onClick={e => e.stopPropagation()}
      style={{ border: '1px solid rgba(0,245,255,0.18)', background: '#03030b', marginTop: inline ? 0 : 14 }}
    >
      {/* ── Bar ── */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: inline ? '8px 14px' : '6px 12px',
        borderBottom: open ? '1px solid rgba(0,245,255,0.08)' : 'none',
        background: 'rgba(0,245,255,0.025)',
      }}>
        <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'rgba(0,245,255,0.55)', display: 'block', flexShrink: 0, boxShadow: '0 0 6px rgba(0,245,255,0.55)' }} />
        <span className="mono" style={{ fontSize: 9, letterSpacing: '0.2em', color: 'rgba(0,245,255,0.5)', flex: 1 }}>
          {inline ? 'ÉDITEUR INTERACTIF' : 'TERMINAL'}
        </span>
        {open && (
          <>
            <button onClick={reset} style={btnStyle(false)}>RESET</button>
            <button onClick={run} disabled={busy} style={btnStyle(true, busy)}>
              {busy ? '···' : '▶ RUN'}
            </button>
          </>
        )}
        {/* no toggle for inline variant */}
        {!inline && (
          <button
            onClick={e => { e.stopPropagation(); setOpen(v => !v) }}
            style={toggleStyle(open)}
          >
            {open ? '▲' : '▶ ESSAYER'}
          </button>
        )}
      </div>

      {/* ── Panels ── */}
      {open && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', height: panelH }}>

          {/* Left — editor */}
          <div style={{ display: 'flex', flexDirection: 'column', borderRight: '1px solid rgba(0,245,255,0.07)' }}>
            <div style={{ padding: '4px 12px', borderBottom: '1px solid rgba(0,245,255,0.05)' }}>
              <span className="mono" style={{ fontSize: 9, color: 'rgba(255,255,255,0.22)' }}>
                {filename || `script.${lang}`}
              </span>
            </div>
            <textarea
              value={editor}
              onChange={e => setEditor(e.target.value)}
              spellCheck={false}
              onClick={e => e.stopPropagation()}
              style={{
                flex: 1,
                padding: '10px 14px',
                background: 'transparent',
                color: '#8ec5ff',
                fontFamily: 'monospace',
                fontSize,
                lineHeight: 1.75,
                border: 'none',
                outline: 'none',
                resize: 'none',
                tabSize: 2,
              }}
              onKeyDown={e => {
                e.stopPropagation()
                if (e.key === 'Tab') {
                  e.preventDefault()
                  const el = e.currentTarget
                  const s = el.selectionStart
                  const en = el.selectionEnd
                  const val = el.value
                  setEditor(val.slice(0, s) + '  ' + val.slice(en))
                  requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = s + 2 })
                }
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run() }
              }}
            />
            <div style={{ padding: '3px 12px', borderTop: '1px solid rgba(0,245,255,0.04)' }}>
              <span className="mono" style={{ fontSize: 8, color: 'rgba(255,255,255,0.12)' }}>
                Ctrl+↵ exécuter · Tab indenter
              </span>
            </div>
          </div>

          {/* Right — output / preview */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '4px 12px', borderBottom: '1px solid rgba(0,245,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span className="mono" style={{ fontSize: 9, color: 'rgba(255,255,255,0.22)' }}>
                {isHTML ? 'APERÇU' : 'SORTIE'}
              </span>
              {!isHTML && lines.length > 0 && (
                <button onClick={e => { e.stopPropagation(); setLines([]) }} style={btnStyle(false)}>
                  CLEAR
                </button>
              )}
            </div>
            {isHTML ? (
              <iframe ref={htmlIframeRef} sandbox="allow-scripts" style={{ flex: 1, border: 'none', background: '#fff' }} title="html-preview" />
            ) : (
              <div ref={termRef} style={{ flex: 1, overflowY: 'auto', padding: '10px 14px', fontFamily: 'monospace', fontSize, lineHeight: 1.8 }}>
                {lines.length === 0 && !busy
                  ? <span style={{ color: 'rgba(255,255,255,0.12)' }}>{'// ▶ RUN pour exécuter le code'}</span>
                  : lines.map(l => (
                    <div key={l.id} style={{ display: 'flex', gap: 8 }}>
                      <span style={{ color: 'rgba(255,255,255,0.2)', flexShrink: 0 }}>›</span>
                      <span style={{ color: LOG_COLOR[l.level] || LOG_COLOR.log, wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>{l.text}</span>
                    </div>
                  ))
                }
                {busy && <span style={{ color: 'rgba(0,245,255,0.4)' }}>{'// exécution···'}</span>}
              </div>
            )}
          </div>
        </div>
      )}

      {!isHTML && (
        <iframe ref={jsIframeRef} sandbox="allow-scripts" style={{ display: 'none', width: 0, height: 0 }} title="js-runner" />
      )}
    </div>
  )
}

function btnStyle(primary: boolean, busy = false) {
  return {
    fontSize: 9,
    fontFamily: 'monospace',
    letterSpacing: '0.1em',
    padding: '3px 9px',
    border: `1px solid ${primary ? 'rgba(0,245,255,0.35)' : 'rgba(255,255,255,0.1)'}`,
    background: primary ? 'rgba(0,245,255,0.07)' : 'transparent',
    color: primary
      ? busy ? 'rgba(0,245,255,0.3)' : 'rgba(0,245,255,0.9)'
      : 'rgba(255,255,255,0.3)',
    cursor: primary && busy ? 'default' : 'pointer',
  } as React.CSSProperties
}

function toggleStyle(open: boolean) {
  return {
    fontSize: 9,
    fontFamily: 'monospace',
    letterSpacing: '0.1em',
    padding: '3px 9px',
    border: `1px solid ${open ? 'rgba(0,245,255,0.25)' : 'rgba(0,245,255,0.15)'}`,
    background: 'transparent',
    color: open ? 'rgba(0,245,255,0.65)' : 'rgba(0,245,255,0.35)',
    cursor: 'pointer',
  } as React.CSSProperties
}
