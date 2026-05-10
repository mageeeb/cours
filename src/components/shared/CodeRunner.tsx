'use client'
import { useState, useRef, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { FakeTerminal } from './FakeTerminal'

type LogLevel = 'log' | 'error' | 'warn' | 'info'
type Line = { id: number; level: LogLevel; text: string }
let _seq = 0
const nid = () => ++_seq

const JS_LANGS = new Set(['javascript', 'js', 'typescript', 'ts'])
const HTML_LANGS = new Set(['html'])
const JQUERY_LANGS = new Set(['jquery'])

const LOG_COLOR: Record<string, string> = {
  log: '#7fff7f',
  error: '#ff6b6b',
  warn: '#ffd93d',
  info: 'rgba(0,245,255,0.85)',
}

const EDITOR_OPTIONS = {
  minimap: { enabled: false },
  fontSize: 13,
  lineNumbers: 'on' as const,
  scrollBeyondLastLine: false,
  wordWrap: 'on' as const,
  tabSize: 2,
  automaticLayout: true,
  padding: { top: 8, bottom: 8 },
  scrollbar: { vertical: 'auto' as const, horizontal: 'hidden' as const, useShadows: false },
  overviewRulerLanes: 0,
  folding: false,
  glyphMargin: false,
  contextmenu: false,
  renderLineHighlight: 'none' as const,
  selectionHighlight: false,
  occurrencesHighlight: 'off' as const,
}

const EDITOR_OPTIONS_SM = { ...EDITOR_OPTIONS, fontSize: 11 }

// Dynamic import — avoids SSR issues with Monaco web workers
const MonacoEditor = dynamic(() => import('@monaco-editor/react'), {
  ssr: false,
  loading: () => (
    <div style={{ flex: 1, background: '#1e1e1e', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <span style={{ color: 'rgba(255,255,255,0.18)', fontFamily: 'monospace', fontSize: 11, letterSpacing: '0.1em' }}>chargement éditeur···</span>
    </div>
  ),
})

// ── Test framework bridge injected before student tests ───────────────────────

const TEST_BRIDGE = [
  ';(function(){',
  'window.__tr=[];',
  'window.assert=function(ok,msg){',
  '  var p=!!ok;window.__tr.push({ok:p,msg:msg||"test"});',
  '  parent.postMessage({__cr:1,level:p?"log":"error",text:(p?"✅ ":"❌ ")+(msg||"Assertion")},"*");',
  '};',
  'window.expect=function(val){',
  '  var d=typeof val==="function"?val.name||"fn":JSON.stringify(val);',
  '  return{',
  '    toBe:function(e){window.assert(val===e,"expect("+d+").toBe("+JSON.stringify(e)+")")},',
  '    toEqual:function(e){window.assert(JSON.stringify(val)===JSON.stringify(e),"expect("+d+").toEqual("+JSON.stringify(e)+")")},',
  '    toBeTruthy:function(){window.assert(!!val,"expect("+d+").toBeTruthy()")},',
  '    toBeFalsy:function(){window.assert(!val,"expect("+d+").toBeFalsy()")},',
  '    toContain:function(s){window.assert(String(val).includes(s),"expect("+d+").toContain("+JSON.stringify(s)+")")},',
  '    toBeGreaterThan:function(n){window.assert(val>n,"expect("+d+").toBeGreaterThan("+n+")")},',
  '    toBeLessThan:function(n){window.assert(val<n,"expect("+d+").toBeLessThan("+n+")")},',
  '  };',
  '};',
  'window.test=function(name,fn){try{fn()}catch(e){parent.postMessage({__cr:1,level:"error",text:"❌ "+name+": "+e.message},"*")}};',
  'window.describe=function(_,fn){fn()};',
  '})();',
].join('')

const TEST_SUMMARY = [
  ';(function(){',
  'var t=window.__tr||[],p=t.filter(function(r){return r.ok}).length;',
  'parent.postMessage({__cr:1,level:p===t.length?"info":"warn",',
  'text:"\\n── "+p+"/"+t.length+" tests passés"+(p===t.length?" 🎉":" — voir erreurs ci-dessus")},"*");',
  '})();',
].join('')

// ── HTML document builders ───────────────────────────────────────────────────

const CONSOLE_BRIDGE = [
  ';(function(){',
  'var _s=function(l,a){try{parent.postMessage({__cr:1,level:l,text:a.map(function(x){',
  'try{return typeof x==="object"&&x!==null?JSON.stringify(x,null,2):String(x)}catch(e){return String(x)}',
  '}).join(" ")},"*")}catch(e){}};',
  'window.console={log:function(){_s("log",[].slice.call(arguments))},',
  'error:function(){_s("error",[].slice.call(arguments))},',
  'warn:function(){_s("warn",[].slice.call(arguments))},',
  'info:function(){_s("info",[].slice.call(arguments))}};',
  'window.onerror=function(m,s,l){_s("error",[m+(l?" (line "+l+")":"")]);return true};',
  '})();',
].join('')

const JQ_CDN = '<script src="https://code.jquery.com/jquery-3.7.1.min.js"></' + 'script>'

function isFullHtmlDoc(s: string) {
  const t = s.trimStart()
  return /^<!doctype\b/i.test(t) || /^<html\b/i.test(t)
}

function mkDoc(code: string, lang: string): string {
  // Pass HTML documents straight through (handles auto-detected HTML in JS editors)
  if (HTML_LANGS.has(lang) || isFullHtmlDoc(code)) return code
  const escaped = code.replace(/<\/script>/gi, '<\\/script>')
  return [
    '<!DOCTYPE html><html><head><meta charset="utf-8">' + JQ_CDN + '</head>',
    '<body style="margin:0;padding:10px;background:#07070f;color:#c0d8ff;font-family:sans-serif;font-size:13px">',
    '<div id="app"></div>',
    '<script>' + CONSOLE_BRIDGE + '</' + 'script>',
    '<script>try{' + escaped + '}catch(e){parent.postMessage({__cr:1,level:"error",text:e.message},"*")}</' + 'script>',
    '</body></html>',
  ].join('\n')
}

function mkDocJquery(html: string, js: string): string {
  const escaped = js.replace(/<\/script>/gi, '<\\/script>')
  const userScript = '<script>' + CONSOLE_BRIDGE + 'try{$(function(){' + escaped + '})}catch(e){parent.postMessage({__cr:1,level:"error",text:e.message},"*")}</' + 'script>'

  if (isFullHtmlDoc(html)) {
    // Full HTML document — inject jQuery CDN (if absent) + user script into existing doc
    let doc = html
    if (!/jquery/i.test(doc)) {
      doc = doc.includes('</head>')
        ? doc.replace('</head>', JQ_CDN + '\n</head>')
        : doc.replace(/<body\b/i, JQ_CDN + '\n<body')
    }
    return doc.includes('</body>')
      ? doc.replace('</body>', userScript + '\n</body>')
      : doc + userScript
  }

  // Body snippet — wrap in standard template
  return [
    '<!DOCTYPE html><html><head><meta charset="utf-8">' + JQ_CDN,
    '<style>*{box-sizing:border-box}body{margin:0;padding:14px;font-family:sans-serif;font-size:14px;color:#222;background:#fff}</style>',
    '</head><body>',
    html,
    userScript,
    '</body></html>',
  ].join('\n')
}

// ── Monaco language helper ───────────────────────────────────────────────────

function monacoLang(lang: string, isHTML: boolean): string {
  if (lang === 'typescript' || lang === 'ts') return 'typescript'
  if (lang === 'css') return 'css'
  if (lang === 'json') return 'json'
  if (lang === 'bash' || lang === 'shell' || lang === 'sh') return 'shell'
  if (lang === 'python' || lang === 'py') return 'python'
  if (lang === 'sql') return 'sql'
  if (isHTML) return 'html'
  return 'javascript'
}

// ── CodeRunner ───────────────────────────────────────────────────────────────

/**
 * variant:
 *   'inline'  — always open, Monaco IDE, large (for slide side panel)
 *   'compact' — collapsible, small
 *   'default' — collapsible, medium
 */
export function CodeRunner({
  code,
  language,
  filename,
  variant = 'default',
  htmlTemplate = '',
  tests = '',
  solution = '',
}: {
  code: string
  language: string
  filename?: string
  variant?: 'inline' | 'compact' | 'default'
  htmlTemplate?: string
  tests?: string
  solution?: string
}) {
  const inline = variant === 'inline'
  const compact = variant === 'compact'

  const [editor, setEditor] = useState(code)
  const [jqueryHtml, setJqueryHtml] = useState(htmlTemplate)
  const [lines, setLines] = useState<Line[]>([])
  const [open, setOpen] = useState(inline)
  const [busy, setBusy] = useState(false)
  const [monacoH, setMonacoH] = useState(400)
  const [bashTab, setBashTab] = useState<'code' | 'terminal'>('code')
  const [showSolution, setShowSolution] = useState(false)
  const htmlIframeRef = useRef<HTMLIFrameElement>(null)
  const jsIframeRef = useRef<HTMLIFrameElement>(null)
  const termRef = useRef<HTMLDivElement>(null)
  const monacoContainerRef = useRef<HTMLDivElement>(null)

  const lang = (language || 'javascript').toLowerCase()
  const isJQuery = JQUERY_LANGS.has(lang)
  const isHTML = !isJQuery && (HTML_LANGS.has(lang) || /^\s*<!doctype\b/i.test(editor) || /^\s*<html\b/i.test(editor))
  const canRun = isJQuery || JS_LANGS.has(lang) || isHTML

  // Measure the Monaco container and keep Monaco's height in sync
  useEffect(() => {
    const el = monacoContainerRef.current
    if (!el) return
    const measure = () => { const h = el.offsetHeight; if (h > 0) setMonacoH(h) }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Console message receiver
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

  // Live preview — auto-runs on code change (debounced) for HTML/jQuery
  useEffect(() => {
    if (!open || (!isJQuery && !isHTML)) return
    const t = setTimeout(() => {
      if (isJQuery && htmlIframeRef.current) {
        htmlIframeRef.current.srcdoc = mkDocJquery(jqueryHtml, editor)
      } else if (isHTML && htmlIframeRef.current) {
        htmlIframeRef.current.srcdoc = mkDoc(editor, 'html')
      }
    }, 700)
    return () => clearTimeout(t)
  }, [editor, jqueryHtml, isJQuery, isHTML, open])

  function run(e?: React.MouseEvent) {
    e?.stopPropagation()
    setLines([])
    setBusy(true)
    if (isJQuery) {
      if (htmlIframeRef.current) htmlIframeRef.current.srcdoc = mkDocJquery(jqueryHtml, editor)
    } else {
      const iref = isHTML ? htmlIframeRef : jsIframeRef
      if (iref.current) iref.current.srcdoc = mkDoc(editor, lang)
    }
    setTimeout(() => setBusy(false), 600)
  }

  function reset(e?: React.MouseEvent) {
    e?.stopPropagation()
    setEditor(code)
    setJqueryHtml(htmlTemplate)
    setLines([])
    setShowSolution(false)
    if (htmlIframeRef.current) htmlIframeRef.current.srcdoc = ''
    if (jsIframeRef.current) jsIframeRef.current.srcdoc = ''
  }

  function runTests(e?: React.MouseEvent) {
    e?.stopPropagation()
    setLines([{ id: nid(), level: 'info', text: '// ▶ Exécution des tests…' }])
    setBusy(true)
    const escaped = editor.replace(/<\/script>/gi, '<\\/script>')
    const escapedTests = tests.replace(/<\/script>/gi, '<\\/script>')
    const doc = [
      '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>',
      '<script>' + CONSOLE_BRIDGE + TEST_BRIDGE + '</' + 'script>',
      '<script>try{' + escaped + '}catch(e){parent.postMessage({__cr:1,level:"error",text:"Erreur code: "+e.message},"*")}</' + 'script>',
      '<script>try{' + escapedTests + '}catch(e){parent.postMessage({__cr:1,level:"error",text:"Erreur test: "+e.message},"*")}</' + 'script>',
      '<script>' + TEST_SUMMARY + '</' + 'script>',
      '</body></html>',
    ].join('\n')
    if (jsIframeRef.current) jsIframeRef.current.srcdoc = doc
    setTimeout(() => setBusy(false), 800)
  }

  // Heights — inline is larger to dominate the slide layout
  const totalH = isJQuery
    ? (inline ? 600 : compact ? 280 : 400)
    : (inline ? 460 : compact ? 210 : 300)
  const editorOpts = compact ? EDITOR_OPTIONS_SM : EDITOR_OPTIONS
  const BAR_H = 34
  const PANEL_H = totalH - BAR_H

  if (!canRun) {
    if (!inline) return null
    const isBash = lang === 'shell' || lang === 'bash' || lang === 'sh'
    return (
      <div onClick={e => e.stopPropagation()} style={{ border: '1px solid rgba(0,245,255,0.2)', background: '#1e1e1e', overflow: 'hidden', flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, position: 'relative' }}>
        {/* Bar */}
        <div style={{ height: BAR_H, display: 'flex', alignItems: 'center', gap: 0, padding: '0 8px 0 12px', background: '#252526', borderBottom: '1px solid rgba(255,255,255,0.07)', flexShrink: 0 }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'rgba(0,245,255,0.55)', flexShrink: 0, boxShadow: '0 0 6px rgba(0,245,255,0.4)' }} />
          {isBash ? (
            <>
              <button onClick={() => setBashTab('code')} style={{ ...tabStyle(bashTab === 'code'), marginLeft: 10 }}>CODE</button>
              <button onClick={() => setBashTab('terminal')} style={tabStyle(bashTab === 'terminal')}>TERMINAL</button>
              <span style={{ flex: 1 }} />
            </>
          ) : (
            <span style={{ fontSize: 9, letterSpacing: '0.18em', color: 'rgba(255,255,255,0.35)', fontFamily: 'monospace', flex: 1, marginLeft: 8 }}>
              {filename || lang.toUpperCase()}
            </span>
          )}
          {solution && (
            <button onClick={() => setShowSolution(v => !v)} style={{ ...btnStyle(false), color: showSolution ? 'rgba(245,230,66,0.9)' : undefined, borderColor: showSolution ? 'rgba(245,230,66,0.4)' : undefined }}>
              {showSolution ? 'CACHER' : '💡 SOLUTION'}
            </button>
          )}
          <button onClick={reset} style={btnStyle(false)}>RESET</button>
        </div>

        {/* Content */}
        {isBash && bashTab === 'terminal' ? (
          <FakeTerminal />
        ) : (
          <div ref={monacoContainerRef} style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
            <MonacoEditor
              height={monacoH}
              language={monacoLang(lang, false)}
              value={editor}
              onChange={v => setEditor(v || '')}
              theme="vs-dark"
              options={editorOpts}
            />
          </div>
        )}

        {/* Solution overlay */}
        {showSolution && solution && (
          <div style={{ position: 'absolute', inset: 0, top: BAR_H, display: 'flex', flexDirection: 'column', background: '#0d1117', borderTop: '2px solid rgba(245,230,66,0.5)', zIndex: 10 }}>
            <div style={{ height: 28, display: 'flex', alignItems: 'center', padding: '0 12px', background: '#1a1a0a', borderBottom: '1px solid rgba(245,230,66,0.15)', flexShrink: 0 }}>
              <span style={{ fontSize: 9, fontFamily: 'monospace', letterSpacing: '0.15em', color: 'rgba(245,230,66,0.7)' }}>// SOLUTION</span>
            </div>
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <MonacoEditor height={monacoH - 28} language={monacoLang(lang, false)} value={solution} theme="vs-dark" options={{ ...editorOpts, readOnly: true }} />
            </div>
          </div>
        )}
      </div>
    )
  }

  // For jQuery: split left column into HTML (38%) + jQuery (62%)
  const htmlEditorH = Math.round(PANEL_H * 0.38)
  const jqEditorH = PANEL_H - htmlEditorH
  const LABEL_H = 26

  return (
    <div
      onClick={e => e.stopPropagation()}
      style={{ border: '1px solid rgba(0,245,255,0.2)', background: '#1e1e1e', marginTop: inline ? 0 : 14, overflow: 'hidden', position: 'relative' }}
    >
      {/* ── Top bar ── */}
      <div style={{
        height: BAR_H,
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '0 12px',
        borderBottom: open ? '1px solid rgba(255,255,255,0.07)' : 'none',
        background: '#252526',
        flexShrink: 0,
      }}>
        <span style={{ width: 7, height: 7, borderRadius: '50%', background: isJQuery ? '#0af' : 'rgba(0,245,255,0.6)', flexShrink: 0, boxShadow: `0 0 6px ${isJQuery ? '#0af' : 'rgba(0,245,255,0.6)'}` }} />
        <span style={{ fontSize: 9, letterSpacing: '0.18em', color: 'rgba(255,255,255,0.35)', fontFamily: 'monospace', flex: 1 }}>
          {isJQuery ? 'IDE JQUERY INTERACTIF' : inline ? 'ÉDITEUR INTERACTIF' : 'TERMINAL'}
        </span>
        {(isJQuery || isHTML) && open && (
          <span style={{ fontSize: 8, color: 'rgba(0,245,255,0.35)', fontFamily: 'monospace', letterSpacing: '0.1em' }}>● LIVE</span>
        )}
        {open && (
          <>
            {solution && (
              <button onClick={() => setShowSolution(v => !v)} style={{ ...btnStyle(false), color: showSolution ? 'rgba(245,230,66,0.9)' : undefined, borderColor: showSolution ? 'rgba(245,230,66,0.4)' : undefined }}>
                {showSolution ? 'CACHER' : '💡 SOL'}
              </button>
            )}
            {tests && !isJQuery && !isHTML && (
              <button onClick={runTests} disabled={busy} style={{ ...btnStyle(false), color: 'rgba(167,139,250,0.9)', borderColor: 'rgba(167,139,250,0.35)' }}>
                {busy ? '···' : '✓ TESTER'}
              </button>
            )}
            <button onClick={reset} style={btnStyle(false)}>RESET</button>
            <button onClick={run} disabled={busy} style={btnStyle(true, busy)}>
              {busy ? '···' : '▶ RUN'}
            </button>
          </>
        )}
        {!inline && (
          <button onClick={e => { e.stopPropagation(); setOpen(v => !v) }} style={toggleStyle(open)}>
            {open ? '▲' : '▶ ESSAYER'}
          </button>
        )}
      </div>

      {/* ── Panels ── */}
      {open && (
        isJQuery ? (
          /* ── jQuery IDE: [HTML + jQuery stacked] | [Preview] ── */
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', height: PANEL_H }}>

            {/* Left column: stacked editors */}
            <div style={{ display: 'flex', flexDirection: 'column', borderRight: '1px solid rgba(255,255,255,0.07)', overflow: 'hidden' }}>

              {/* HTML editor */}
              <div style={{ height: htmlEditorH, display: 'flex', flexDirection: 'column', borderBottom: '1px solid rgba(255,80,80,0.2)', flexShrink: 0 }}>
                <div style={{ height: LABEL_H, display: 'flex', alignItems: 'center', gap: 8, padding: '0 12px', background: '#2d2020', borderBottom: '1px solid rgba(255,80,80,0.12)', flexShrink: 0 }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#ff7b7b', flexShrink: 0 }} />
                  <span style={{ fontSize: 9, color: 'rgba(255,150,150,0.8)', fontFamily: 'monospace', letterSpacing: '0.12em' }}>HTML</span>
                </div>
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <MonacoEditor
                    height={htmlEditorH - LABEL_H}
                    language="html"
                    value={jqueryHtml}
                    onChange={v => setJqueryHtml(v || '')}
                    theme="vs-dark"
                    options={editorOpts}
                  />
                </div>
              </div>

              {/* jQuery / JS editor */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                <div style={{ height: LABEL_H, display: 'flex', alignItems: 'center', gap: 8, padding: '0 12px', background: '#1e2430', borderBottom: '1px solid rgba(0,180,255,0.12)', flexShrink: 0 }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#0af', flexShrink: 0 }} />
                  <span style={{ fontSize: 9, color: 'rgba(0,175,255,0.8)', fontFamily: 'monospace', letterSpacing: '0.12em' }}>JQUERY</span>
                  <span style={{ fontSize: 8, color: 'rgba(255,255,255,0.2)', fontFamily: 'monospace' }}>$( function() {'{'} … {'}'} )</span>
                </div>
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <MonacoEditor
                    height={jqEditorH - LABEL_H}
                    language="javascript"
                    value={editor}
                    onChange={v => setEditor(v || '')}
                    theme="vs-dark"
                    options={editorOpts}
                  />
                </div>
              </div>
            </div>

            {/* Right column: live preview */}
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ height: LABEL_H, display: 'flex', alignItems: 'center', gap: 6, padding: '0 10px', background: '#252526', borderBottom: '1px solid rgba(255,255,255,0.06)', flexShrink: 0 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#4ec9b0', flexShrink: 0 }} />
                <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.35)', fontFamily: 'monospace', letterSpacing: '0.12em', flex: 1 }}>APERÇU</span>
                <span style={{ fontSize: 8, color: 'rgba(0,245,255,0.35)', fontFamily: 'monospace' }}>● live</span>
                <button
                  onClick={e => { e.stopPropagation(); run() }}
                  title="Actualiser l'aperçu"
                  style={refreshBtnStyle}
                >↺</button>
              </div>
              <iframe
                ref={htmlIframeRef}
                sandbox="allow-scripts"
                style={{ flex: 1, border: 'none', background: '#fff' }}
                title="jquery-preview"
              />
            </div>
          </div>
        ) : (
          /* ── JS / HTML: [Monaco editor] | [Console / Preview] ── */
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', height: PANEL_H }}>

            {/* Left: Monaco editor */}
            <div style={{ display: 'flex', flexDirection: 'column', borderRight: '1px solid rgba(255,255,255,0.07)', overflow: 'hidden' }}>
              <div style={{ height: LABEL_H, display: 'flex', alignItems: 'center', padding: '0 12px', background: '#252526', borderBottom: '1px solid rgba(255,255,255,0.06)', flexShrink: 0 }}>
                <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.3)', fontFamily: 'monospace' }}>
                  {filename || `script.${lang}`}
                </span>
              </div>
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <MonacoEditor
                  height={PANEL_H - LABEL_H}
                  language={monacoLang(lang, isHTML)}
                  value={editor}
                  onChange={v => setEditor(v || '')}
                  theme="vs-dark"
                  options={editorOpts}
                />
              </div>
            </div>

            {/* Right: console or preview */}
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ height: LABEL_H, display: 'flex', alignItems: 'center', gap: 6, padding: '0 10px', background: '#252526', borderBottom: '1px solid rgba(255,255,255,0.06)', flexShrink: 0 }}>
                <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.3)', fontFamily: 'monospace', flex: 1 }}>
                  {isHTML ? 'APERÇU' : 'SORTIE'}
                </span>
                {isHTML && (
                  <button onClick={e => { e.stopPropagation(); run() }} title="Actualiser l'aperçu" style={refreshBtnStyle}>↺</button>
                )}
                {!isHTML && lines.length > 0 && (
                  <button onClick={e => { e.stopPropagation(); setLines([]) }} style={btnStyle(false)}>CLEAR</button>
                )}
              </div>
              {isHTML ? (
                <iframe ref={htmlIframeRef} sandbox="allow-scripts" style={{ flex: 1, border: 'none', background: '#fff' }} title="html-preview" />
              ) : (
                <div ref={termRef} style={{ flex: 1, overflowY: 'auto', padding: '10px 14px', fontFamily: 'monospace', fontSize: compact ? 11 : 13, lineHeight: 1.8, background: '#1e1e1e' }}>
                  {lines.length === 0 && !busy
                    ? <span style={{ color: 'rgba(255,255,255,0.12)' }}>{'// ▶ RUN pour exécuter'}</span>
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
        )
      )}

      {/* Solution overlay for canRun slides */}
      {showSolution && solution && open && (
        <div style={{ position: 'absolute', inset: 0, top: BAR_H, zIndex: 10, display: 'flex', flexDirection: 'column', background: '#0d1117', borderTop: '2px solid rgba(245,230,66,0.5)' }}>
          <div style={{ height: 26, display: 'flex', alignItems: 'center', padding: '0 12px', background: '#1a1a0a', borderBottom: '1px solid rgba(245,230,66,0.15)', flexShrink: 0 }}>
            <span style={{ fontSize: 9, fontFamily: 'monospace', letterSpacing: '0.15em', color: 'rgba(245,230,66,0.7)' }}>// SOLUTION</span>
          </div>
          <MonacoEditor height={PANEL_H - 26} language={monacoLang(lang, isHTML)} value={solution} theme="vs-dark" options={{ ...editorOpts, readOnly: true }} />
        </div>
      )}

      {/* Hidden JS runner iframe */}
      {!isJQuery && !isHTML && (
        <iframe ref={jsIframeRef} sandbox="allow-scripts" style={{ display: 'none', width: 0, height: 0 }} title="js-runner" />
      )}
    </div>
  )
}

// ── Style helpers ────────────────────────────────────────────────────────────

const refreshBtnStyle: React.CSSProperties = {
  fontSize: 14,
  lineHeight: 1,
  padding: '0 5px',
  background: 'none',
  border: '1px solid rgba(255,255,255,0.1)',
  color: 'rgba(255,255,255,0.45)',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: 18,
  transition: 'color 0.15s',
}

function btnStyle(primary: boolean, busy = false) {
  return {
    fontSize: 9,
    fontFamily: 'monospace',
    letterSpacing: '0.1em',
    padding: '3px 9px',
    border: `1px solid ${primary ? 'rgba(0,245,255,0.4)' : 'rgba(255,255,255,0.12)'}`,
    background: primary ? 'rgba(0,245,255,0.08)' : 'transparent',
    color: primary
      ? busy ? 'rgba(0,245,255,0.3)' : 'rgba(0,245,255,0.9)'
      : 'rgba(255,255,255,0.35)',
    cursor: primary && busy ? 'default' : 'pointer',
  } as React.CSSProperties
}

function tabStyle(active: boolean) {
  return {
    fontSize: 9,
    fontFamily: 'monospace',
    letterSpacing: '0.1em',
    padding: '3px 10px',
    border: 'none',
    borderBottom: `2px solid ${active ? 'var(--cyan, rgba(0,245,255,0.9))' : 'transparent'}`,
    background: 'transparent',
    color: active ? 'rgba(0,245,255,0.9)' : 'rgba(255,255,255,0.3)',
    cursor: 'pointer',
    height: '100%',
    transition: 'all 0.15s',
  } as React.CSSProperties
}

function toggleStyle(open: boolean) {
  return {
    fontSize: 9,
    fontFamily: 'monospace',
    letterSpacing: '0.1em',
    padding: '3px 9px',
    border: `1px solid ${open ? 'rgba(0,245,255,0.3)' : 'rgba(0,245,255,0.15)'}`,
    background: 'transparent',
    color: open ? 'rgba(0,245,255,0.7)' : 'rgba(0,245,255,0.4)',
    cursor: 'pointer',
  } as React.CSSProperties
}
