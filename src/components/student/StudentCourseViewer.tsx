'use client'
import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Course, Slide, Enrollment } from '@/types'
import { ChevronLeft, ChevronRight, CheckCircle2, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { CodeRunner } from '@/components/shared/CodeRunner'

export function StudentCourseViewer({ course, slides, enrollment, studentId, viewedSlideIds }: {
  course: Course; slides: Slide[]; enrollment: Enrollment; studentId: string; viewedSlideIds: string[]
}) {
  const [current, setCurrent] = useState(enrollment.last_slide_index || 0)
  const [viewed, setViewed] = useState(new Set(viewedSlideIds))
  const supabase = createClient()
  const scrollRef = useRef<HTMLDivElement>(null)

  const slide = slides[current]
  const progress = slides.length > 0 ? Math.round((viewed.size / slides.length) * 100) : 0

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }, [current])

  useEffect(() => {
    if (!slide) return
    async function markViewed() {
      if (viewed.has(slide.id)) return
      await supabase.from('slide_views').upsert({ student_id: studentId, slide_id: slide.id })
      const newViewed = new Set([...viewed, slide.id])
      setViewed(newViewed)
      const newProgress = Math.round((newViewed.size / slides.length) * 100)
      const completed = newViewed.size === slides.length
      await supabase.from('enrollments').update({
        progress: newProgress, last_slide_index: current, completed
      }).eq('id', enrollment.id)
    }
    markViewed()
  }, [slide?.id])

  useEffect(() => {
    function handler(e: KeyboardEvent) {
      const target = e.target as HTMLElement
      if (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT' || target.isContentEditable) return
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); setCurrent(c => Math.min(c + 1, slides.length - 1)) }
      if (e.key === 'ArrowLeft') { e.preventDefault(); setCurrent(c => Math.max(c - 1, 0)) }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [slides.length])

  if (!slide) return null

  const hasSide = slide.type === 'code' ? !!slide.content?.code : !!slide.content?.sideCode

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <div className="w-56 border-r flex flex-col flex-shrink-0" style={{ borderColor: 'var(--border)', background: 'var(--bg2)' }}>
        <div className="px-4 py-3 border-b" style={{ borderColor: 'var(--border)' }}>
          <Link href="/student" className="flex items-center gap-1.5 text-xs mb-3" style={{ color: 'var(--muted)' }}>
            <ArrowLeft size={11} /> Mes cours
          </Link>
          <div className="font-bold text-xs leading-tight">{course.title}</div>
          <div className="mt-2">
            <div className="flex justify-between items-center mb-1">
              <span className="mono text-xs" style={{ color: 'var(--muted)', fontSize: 9 }}>PROGRESSION</span>
              <span className="mono text-xs" style={{ color: 'var(--cyan)' }}>{progress}%</span>
            </div>
            <div className="h-1" style={{ background: 'rgba(255,255,255,0.05)' }}>
              <div className="h-full transition-all" style={{ width: `${progress}%`, background: 'var(--cyan)' }} />
            </div>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          {slides.map((s, i) => (
            <button key={s.id} onClick={() => setCurrent(i)}
              className="flex items-center gap-2 w-full px-4 py-2.5 text-left border-l-2 transition-all"
              style={i === current ? { borderColor: 'var(--cyan)', background: 'rgba(0,245,255,0.05)', color: 'var(--cyan)' } : { borderColor: 'transparent', color: 'var(--muted)' }}>
              <div className="flex-1 min-w-0">
                <div className="text-xs truncate">{s.title}</div>
                <div className="mono" style={{ fontSize: 9, color: 'var(--muted)' }}>{String(i + 1).padStart(2, '0')}</div>
              </div>
              {viewed.has(s.id) && <CheckCircle2 size={12} style={{ color: 'var(--cyan)', flexShrink: 0 }} />}
            </button>
          ))}
        </div>
      </div>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div
          ref={scrollRef}
          className="flex-1 grid-bg"
          style={hasSide
            ? { minHeight: 0, overflow: 'hidden', padding: '16px 20px', display: 'flex', flexDirection: 'column' }
            : { minHeight: 0, overflowY: 'auto', padding: '40px 40px 64px' }
          }
        >
          <StudentSlideRenderer slide={slide} />
        </div>

        {/* Nav */}
        <div className="flex items-center justify-between px-8 py-4 border-t flex-shrink-0" style={{ borderColor: 'var(--border)', background: 'var(--bg2)' }}>
          <button onClick={() => setCurrent(c => Math.max(c - 1, 0))} disabled={current === 0}
            className="btn-ghost rounded-none px-4 py-2 flex items-center gap-2 text-xs disabled:opacity-20">
            <ChevronLeft size={12} /> Précédent
          </button>
          <div className="mono text-xs" style={{ color: 'var(--muted)' }}>
            {current + 1} / {slides.length}
          </div>
          <button onClick={() => setCurrent(c => Math.min(c + 1, slides.length - 1))} disabled={current === slides.length - 1}
            className="btn-ghost rounded-none px-4 py-2 flex items-center gap-2 text-xs disabled:opacity-20"
            style={{ borderColor: 'var(--cyan)', color: 'var(--cyan)' }}>
            Suivant <ChevronRight size={12} />
          </button>
        </div>
      </div>
    </div>
  )
}

function StudentSlideRenderer({ slide }: { slide: Slide }) {
  const [checked, setChecked] = useState<Set<number>>(new Set())
  const c = slide.content

  const toggle = (i: number) => setChecked(prev => {
    const s = new Set(prev); s.has(i) ? s.delete(i) : s.add(i); return s
  })

  // Determine side code panel source
  const sideCode = slide.type === 'code' ? (c.code || '') : (c.sideCode || '')
  const sideLang = slide.type === 'code' ? (c.language || 'javascript') : (c.sideLanguage || 'javascript')
  const hasSide = !!sideCode

  // Build main slide content (code slides exclude the runner — it goes on the side)
  let main: React.ReactNode

  if (slide.type === 'title') {
    main = (
      <div className="max-w-3xl">
        {c.overline && <div className="mono text-xs tracking-widest mb-5" style={{ color: 'var(--magenta)' }}>// {c.overline}</div>}
        <h1 className="font-extrabold tracking-tight mb-8" style={{ fontSize: 'clamp(2.5rem,5vw,4.5rem)', lineHeight: 0.95, color: 'var(--cyan)' }}>{slide.title}</h1>
        {c.subtitle && <p className="text-lg leading-relaxed mb-8" style={{ color: 'var(--muted)' }}>{c.subtitle}</p>}
        {c.meta && <div className="flex gap-8">{c.meta.map((m, i) => (
          <div key={i}><div className="mono text-xs mb-1" style={{ color: 'var(--muted)' }}>{m.label}</div><div className="font-bold">{m.value}</div></div>
        ))}</div>}
      </div>
    )
  } else if (slide.type === 'concept') {
    main = (
      <div className="max-w-3xl">
        <div className="mono text-xs tracking-widest mb-3" style={{ color: 'var(--yellow)' }}>// Concept</div>
        <h2 className="text-3xl font-extrabold mb-6" style={{ color: 'var(--yellow)' }}>{slide.title}</h2>
        {c.body && <p className="text-base leading-loose mb-8" style={{ color: '#c0c0d8' }}>{c.body}</p>}
        {c.points && <div className="flex flex-col gap-3">{c.points.map((p, i) => (
          <div key={i} className="flex gap-4 p-4 border" style={{ borderColor: 'var(--border)', background: 'var(--glass)' }}>
            <span className="text-xl">{p.icon}</span>
            <div><div className="font-bold mb-1">{p.title}</div><div className="text-sm" style={{ color: 'var(--muted)' }}>{p.desc}</div></div>
          </div>
        ))}</div>}
      </div>
    )
  } else if (slide.type === 'code') {
    main = (
      <div style={{ width: '100%' }}>
        <div className="mono text-xs tracking-widest mb-2" style={{ color: 'var(--cyan)' }}>// CODE</div>
        <h2 className="text-2xl font-extrabold mb-5" style={{ color: 'var(--cyan)' }}>{slide.title}</h2>
        {/* Code block shown only when there's no side Monaco panel */}
        {!hasSide && c.code && (
          <div style={{ border: '1px solid rgba(0,245,255,0.15)', background: 'rgba(0,10,20,0.8)', marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderBottom: '1px solid rgba(0,245,255,0.08)', background: 'rgba(0,245,255,0.03)' }}>
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#ff5f57' }} />
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#febc2e' }} />
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#28c840' }} />
              <span className="mono" style={{ fontSize: 11, color: 'rgba(0,245,255,0.4)', marginLeft: 8 }}>{c.filename || 'code'}</span>
            </div>
            <pre style={{ padding: '20px 24px', fontSize: '0.875rem', lineHeight: 1.8, color: '#b0d4ff', overflowX: 'auto', margin: 0, fontFamily: 'monospace' }}>
              <CodeHighlight code={c.code} language={c.language || 'javascript'} />
            </pre>
          </div>
        )}
        {c.note && <p className="mb-4 text-sm border-l-2 pl-3" style={{ borderColor: 'var(--cyan)', color: 'rgba(0,245,255,0.7)' }}>💡 {c.note}</p>}
        {!hasSide && !c.code && <p className="text-sm" style={{ color: 'var(--muted)' }}>Aucun code disponible.</p>}
      </div>
    )
  } else if (slide.type === 'exercise') {
    main = (
      <div className="max-w-2xl">
        <div className="mono text-xs tracking-widest mb-3" style={{ color: 'var(--magenta)' }}>// Exercice</div>
        <h2 className="text-2xl font-extrabold mb-4" style={{ color: 'var(--magenta)' }}>{slide.title}</h2>
        <div className="flex gap-3 mb-6">
          {c.level && <span className="mono text-xs px-3 py-1 border" style={{ borderColor: 'var(--magenta)', color: 'var(--magenta)' }}>{c.level}</span>}
          {c.duration && <span className="mono text-xs self-center" style={{ color: 'var(--muted)' }}>⏱ {c.duration}</span>}
        </div>
        {c.steps && <div className="flex flex-col gap-2">{c.steps.map((step, i) => (
          <button key={i} onClick={() => toggle(i)}
            className="flex items-center gap-4 p-3 border text-left transition-all"
            style={checked.has(i) ? { borderColor: 'rgba(245,230,66,0.3)', background: 'rgba(245,230,66,0.05)' } : { borderColor: 'rgba(255,45,155,0.15)', background: 'rgba(255,45,155,0.03)' }}>
            <div className="w-6 h-6 border flex items-center justify-center flex-shrink-0 transition-all"
              style={checked.has(i) ? { borderColor: 'var(--yellow)', background: 'var(--yellow)' } : { borderColor: 'rgba(255,45,155,0.4)' }}>
              {checked.has(i) && <span style={{ fontSize: 10, color: '#0a0a0f', fontWeight: 'bold' }}>✓</span>}
            </div>
            <span className="text-sm" style={{ textDecoration: checked.has(i) ? 'line-through' : 'none', color: checked.has(i) ? 'var(--muted)' : 'var(--text)' }}>{step}</span>
          </button>
        ))}</div>}
        {c.tip && <p className="mt-5 text-sm border-l-2 pl-3" style={{ borderColor: 'var(--magenta)', color: '#a080a0' }} dangerouslySetInnerHTML={{ __html: `💡 ${c.tip}` }} />}
      </div>
    )
  } else if (slide.type === 'resource') {
    main = (
      <div className="max-w-3xl">
        <div className="mono text-xs tracking-widest mb-3" style={{ color: 'var(--muted)' }}>// Ressources</div>
        <h2 className="text-2xl font-extrabold mb-6">{slide.title}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {c.resources?.map((r, i) => (
            <a key={i} href={r.url} target="_blank" rel="noopener"
              className="flex flex-col p-4 border transition-all"
              style={{ borderColor: 'var(--border)', background: 'var(--glass)' }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--yellow)')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}>
              <span className="mono text-xs mb-2" style={{ color: 'var(--muted)' }}>{r.type}</span>
              <span className="font-bold mb-1">{r.title}</span>
              <span className="text-xs mb-3" style={{ color: 'var(--muted)' }}>{r.desc}</span>
              <span className="mono text-xs" style={{ color: 'var(--yellow)' }}>{r.url.replace('https://', '')} →</span>
            </a>
          ))}
        </div>
      </div>
    )
  } else if (slide.type === 'quote') {
    main = (
      <div className="max-w-2xl flex flex-col justify-center py-12">
        <div className="text-6xl mb-6" style={{ color: 'var(--yellow)', opacity: 0.2 }}>"</div>
        <p className="text-2xl leading-relaxed italic mb-6" style={{ color: 'var(--text)' }}>{c.quote}</p>
        {c.author && <p className="mono text-sm" style={{ color: 'var(--muted)' }}>— {c.author}</p>}
      </div>
    )
  } else {
    main = <div style={{ color: 'var(--muted)' }}>Type: {slide.type}</div>
  }

  if (hasSide) {
    return (
      <div style={{ display: 'flex', gap: 16, flex: 1, minHeight: 0, alignItems: 'stretch' }}>
        {/* Slide content — compact on the left, scrollable if needed */}
        <div style={{ flex: '1 1 0', minWidth: 0, maxWidth: '36%', overflowY: 'auto' }}>{main}</div>
        {/* IDE — fills remaining height exactly via flex chain */}
        <div style={{ flex: '0 0 62%', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <CodeRunner
            code={sideCode}
            language={sideLang}
            filename={slide.type === 'code' ? c.filename : undefined}
            htmlTemplate={c.sideHtml}
            variant="inline"
          />
        </div>
      </div>
    )
  }

  return <>{main}</>
}

function CodeHighlight({ code, language }: { code: string; language: string }) {
  const isJs = ['javascript', 'js', 'typescript', 'ts', 'jquery'].includes(language.toLowerCase())
  if (!isJs) return <>{code}</>

  const comments = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g
  const strings = /(["'`])((?:\\.|\$\{[^}]*\}|(?!\1)[^\\])*)\1/g
  const keywords = /\b(const|let|var|function|return|if|else|for|while|class|import|export|from|async|await|new|this|typeof|instanceof|null|undefined|true|false|=>)\b/g
  const numbers = /\b(\d+\.?\d*)\b/g

  let result = code
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  result = result
    .replace(comments, '<span style="color:#5a6a8a">$1</span>')
    .replace(strings, '<span style="color:#98d982">$1$2$1</span>')
    .replace(keywords, '<span style="color:#c79dff">$1</span>')
    .replace(numbers, '<span style="color:#f9914a">$1</span>')

  return <span dangerouslySetInnerHTML={{ __html: result }} />
}
