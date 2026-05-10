'use client'
import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { RealtimeChannel } from '@supabase/supabase-js'
import type { Course, Slide, Enrollment } from '@/types'
import { ChevronLeft, ChevronRight, CheckCircle2, ArrowLeft, Trophy, Zap } from 'lucide-react'
import Link from 'next/link'
import { CodeRunner } from '@/components/shared/CodeRunner'
import { Certificate } from './Certificate'
import { Leaderboard } from './Leaderboard'
import { XP_PER_SLIDE } from '@/lib/gamification'
import { SLIDE_TYPE_COLORS, SLIDE_TYPE_LABELS } from '@/lib/utils'

const REACTIONS = ['👍', '❓', '🔥', '😮', '💡']

export function StudentCourseViewer({ course, slides, enrollment, studentId, viewedSlideIds }: {
  course: Course; slides: Slide[]; enrollment: Enrollment; studentId: string; viewedSlideIds: string[]
}) {
  const [current, setCurrent] = useState(enrollment.last_slide_index || 0)
  const [viewed, setViewed] = useState(new Set(viewedSlideIds))
  const [followMode, setFollowMode] = useState(false)
  const [reactionFlash, setReactionFlash] = useState<string | null>(null)
  const [xpToastVisible, setXpToastVisible] = useState(false)
  const [showCertificate, setShowCertificate] = useState(false)
  const [showLeaderboard, setShowLeaderboard] = useState(false)
  const [studentName, setStudentName] = useState('')
  const [jumpMode, setJumpMode] = useState(false)
  const [jumpInput, setJumpInput] = useState('')
  const initialViewedCount = viewedSlideIds.length
  const supabase = createClient()
  const scrollRef = useRef<HTMLDivElement>(null)
  const channelRef = useRef<RealtimeChannel | null>(null)
  const followModeRef = useRef(false)

  useEffect(() => { followModeRef.current = followMode }, [followMode])

  useEffect(() => {
    supabase.from('profiles').select('full_name').eq('id', studentId).single()
      .then(({ data }) => setStudentName(data?.full_name ?? ''))
  }, [studentId])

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
      // +XP toast
      setXpToastVisible(true)
      setTimeout(() => setXpToastVisible(false), 2200)
      // Certificate on first completion
      if (!enrollment.completed && completed) setShowCertificate(true)
    }
    markViewed()
  }, [slide?.id])

  useEffect(() => {
    const ch = supabase.channel(`course-live:${course.id}`)
    channelRef.current = ch
    ch
      .on('broadcast', { event: 'slide_change' }, ({ payload }) => {
        if (!followModeRef.current) return
        const idx = payload.index
        if (typeof idx === 'number' && idx >= 0 && idx < slides.length) setCurrent(idx)
      })
      .subscribe(async status => {
        if (status === 'SUBSCRIBED') await ch.track({ role: 'student' })
      })
    return () => { ch.unsubscribe(); channelRef.current = null }
  }, [course.id, slides.length])

  function sendReaction(emoji: string) {
    channelRef.current?.send({ type: 'broadcast', event: 'reaction', payload: { emoji } })
    setReactionFlash(emoji)
    setTimeout(() => setReactionFlash(null), 800)
  }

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
  const sessionXP = (viewed.size - initialViewedCount) * XP_PER_SLIDE
  const typeColor = SLIDE_TYPE_COLORS[slide.type] || 'var(--cyan)'

  return (
    <div className="flex h-screen overflow-hidden grid-bg">
      <style>{`
        @keyframes xpFloat {
          0%   { opacity: 0; transform: translateY(0) scale(0.8); }
          15%  { opacity: 1; transform: translateY(-8px) scale(1.05); }
          70%  { opacity: 1; transform: translateY(-24px) scale(1); }
          100% { opacity: 0; transform: translateY(-48px) scale(0.9); }
        }
      `}</style>

      {/* ── Sidebar ── */}
      <div className="w-56 border-r flex flex-col flex-shrink-0" style={{ borderColor: 'var(--border)', background: 'var(--bg2)' }}>
        {/* Course accent bar */}
        <div style={{ height: 3, background: course.cover_color || 'var(--cyan)', flexShrink: 0 }} />

        {/* Header */}
        <div className="px-4 pt-3 pb-3 border-b" style={{ borderColor: 'var(--border)' }}>
          <Link href="/student" className="flex items-center gap-1.5 text-xs mb-3 transition-opacity hover:opacity-70" style={{ color: 'var(--muted)' }}>
            <ArrowLeft size={10} /> Mes cours
          </Link>
          <div className="font-bold text-xs leading-snug mb-3" style={{ color: 'var(--text)' }}>{course.title}</div>

          {/* Progress */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
              <span className="mono" style={{ fontSize: 8, letterSpacing: '0.15em', color: 'var(--muted)' }}>PROGRESSION</span>
              <span className="mono" style={{ fontSize: 9, color: 'var(--cyan)', fontWeight: 700 }}>{progress}%</span>
            </div>
            <div style={{ height: 3, background: 'rgba(255,255,255,0.06)', position: 'relative', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${progress}%`, background: `linear-gradient(90deg, var(--cyan), rgba(0,245,255,0.5))`, transition: 'width 0.6s ease', boxShadow: progress > 0 ? '0 0 6px var(--cyan)' : 'none' }} />
            </div>
            <div className="mono" style={{ fontSize: 8, color: 'rgba(255,255,255,0.2)', marginTop: 3 }}>
              {viewed.size} / {slides.length} slides vues
            </div>
          </div>
        </div>

        {/* Slide list */}
        <div className="flex-1 overflow-y-auto py-1">
          {slides.map((s, i) => {
            const isActive = i === current
            const isDone = viewed.has(s.id)
            const color = SLIDE_TYPE_COLORS[s.type] || 'var(--muted)'
            return (
              <button key={s.id} onClick={() => setCurrent(i)}
                className="flex items-center gap-2.5 w-full px-3 py-2.5 text-left transition-all"
                style={isActive
                  ? { background: `${color}12`, borderRight: `2px solid ${color}` }
                  : { borderRight: '2px solid transparent' }}
                onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'rgba(255,255,255,0.025)' }}
                onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent' }}>
                {/* Type dot */}
                <div style={{ width: 6, height: 6, borderRadius: '50%', flexShrink: 0, background: isDone ? color : 'rgba(255,255,255,0.12)', boxShadow: isDone && isActive ? `0 0 6px ${color}` : 'none', transition: 'all 0.2s' }} />
                <div className="flex-1 min-w-0">
                  <div style={{ fontSize: 11, fontWeight: isActive ? 600 : 400, color: isActive ? color : 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.3 }}>
                    {s.title}
                  </div>
                  <div style={{ fontSize: 8, fontFamily: 'monospace', color: 'rgba(255,255,255,0.2)', marginTop: 1, letterSpacing: '0.05em' }}>
                    {String(i + 1).padStart(2, '0')} · {SLIDE_TYPE_LABELS[s.type]}
                  </div>
                </div>
                {isDone && !isActive && <CheckCircle2 size={10} style={{ color, flexShrink: 0, opacity: 0.7 }} />}
              </button>
            )
          })}
        </div>
      </div>

      {/* ── Main ── */}
      <div className="flex-1 flex flex-col overflow-hidden" style={{ position: 'relative' }}>

        {/* Live follow banner */}
        {followMode && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 20px', background: 'rgba(0,245,255,0.07)', borderBottom: '1px solid rgba(0,245,255,0.2)', flexShrink: 0, zIndex: 5 }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--cyan)', display: 'inline-block', boxShadow: '0 0 8px var(--cyan)', animation: 'pulse 1.5s ease infinite', flexShrink: 0 }} />
            <span className="mono" style={{ fontSize: 10, color: 'var(--cyan)', letterSpacing: '0.12em', flex: 1 }}>EN DIRECT AVEC LE FORMATEUR</span>
            <span className="mono" style={{ fontSize: 9, color: 'rgba(0,245,255,0.4)' }}>navigation désactivée</span>
          </div>
        )}

        {/* Slide content */}
        <div
          ref={scrollRef}
          className="flex-1"
          style={hasSide
            ? { minHeight: 0, overflow: 'hidden', padding: '16px 20px', display: 'flex', flexDirection: 'column' }
            : { minHeight: 0, overflowY: 'auto', padding: '40px 48px 80px' }
          }
        >
          <StudentSlideRenderer slide={slide} />
        </div>

        {/* Reaction bar */}
        <div style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', display: 'flex', flexDirection: 'column', gap: 5, zIndex: 20 }}>
          {REACTIONS.map(emoji => (
            <button key={emoji} onClick={() => sendReaction(emoji)} title={emoji}
              style={{
                width: 38, height: 38, fontSize: 18,
                background: reactionFlash === emoji ? 'rgba(0,245,255,0.15)' : 'rgba(10,10,20,0.8)',
                border: `1px solid ${reactionFlash === emoji ? 'rgba(0,245,255,0.5)' : 'rgba(255,255,255,0.08)'}`,
                borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                backdropFilter: 'blur(10px)', transition: 'all 0.15s',
                transform: reactionFlash === emoji ? 'scale(1.25)' : 'scale(1)',
              }}>
              {emoji}
            </button>
          ))}
        </div>

        {/* XP toast */}
        {xpToastVisible && (
          <div style={{ position: 'absolute', right: 60, bottom: 70, zIndex: 30, pointerEvents: 'none', animation: 'xpFloat 2.2s ease-out both' }}>
            <div className="mono" style={{ fontSize: 12, fontWeight: 700, color: 'var(--yellow)', background: 'rgba(245,230,66,0.1)', border: '1px solid rgba(245,230,66,0.3)', padding: '3px 10px', letterSpacing: '0.1em' }}>
              +{XP_PER_SLIDE} XP
            </div>
          </div>
        )}

        {/* ── Nav bar ── */}
        <div className="flex-shrink-0 border-t" style={{ borderColor: 'var(--border)', background: 'var(--bg2)' }}>
          {/* Progress bar */}
          <div style={{ height: 2, background: 'rgba(255,255,255,0.04)' }}>
            <div style={{ height: '100%', width: `${progress}%`, background: `linear-gradient(90deg, ${typeColor}, rgba(0,245,255,0.4))`, transition: 'width 0.5s ease' }} />
          </div>

          <div className="flex items-center justify-between px-6 py-3">
            {/* Prev */}
            <button onClick={() => setCurrent(c => Math.max(c - 1, 0))} disabled={current === 0 || followMode}
              className="btn-ghost rounded-none px-4 py-2 flex items-center gap-2 text-xs disabled:opacity-20">
              <ChevronLeft size={12} /> Préc.
            </button>

            {/* Center controls */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>

              {/* Session XP */}
              {sessionXP > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '3px 8px', background: 'rgba(245,230,66,0.06)', border: '1px solid rgba(245,230,66,0.2)' }}>
                  <Zap size={9} style={{ color: 'var(--yellow)' }} />
                  <span className="mono" style={{ fontSize: 9, color: 'var(--yellow)', letterSpacing: '0.05em' }}>+{sessionXP} XP</span>
                </div>
              )}

              {/* Slide counter / jump */}
              {jumpMode ? (
                <input
                  autoFocus
                  type="number" min={1} max={slides.length}
                  value={jumpInput}
                  onChange={e => setJumpInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      const n = parseInt(jumpInput) - 1
                      if (n >= 0 && n < slides.length) setCurrent(n)
                      setJumpMode(false); setJumpInput('')
                    }
                    if (e.key === 'Escape') { setJumpMode(false); setJumpInput('') }
                  }}
                  onBlur={() => { setJumpMode(false); setJumpInput('') }}
                  className="input-neon mono text-xs text-center rounded-none"
                  style={{ width: 64, padding: '2px 6px' }}
                  placeholder={`1–${slides.length}`}
                />
              ) : (
                <button
                  onClick={() => { setJumpMode(true); setJumpInput(String(current + 1)) }}
                  className="mono text-xs transition-opacity hover:opacity-100"
                  style={{ color: 'var(--muted)', opacity: 0.7 }}>
                  {current + 1} <span style={{ opacity: 0.4 }}>/ {slides.length}</span>
                </button>
              )}

              {/* Leaderboard */}
              <button onClick={() => setShowLeaderboard(true)}
                className="mono text-xs px-2.5 py-1 border transition-all flex items-center gap-1.5"
                style={{ borderColor: 'rgba(245,230,66,0.25)', color: 'rgba(245,230,66,0.6)', background: 'rgba(245,230,66,0.03)' }}>
                <Trophy size={10} /> Classement
              </button>

              {/* Follow mode */}
              <button onClick={() => setFollowMode(v => !v)}
                className="mono text-xs px-2.5 py-1 border transition-all"
                style={followMode
                  ? { borderColor: 'var(--cyan)', color: 'var(--cyan)', background: 'rgba(0,245,255,0.08)' }
                  : { borderColor: 'var(--border)', color: 'var(--muted)', background: 'transparent' }}>
                {followMode ? '🔴 Direct' : '📡 Suivre'}
              </button>
            </div>

            {/* Next */}
            <button onClick={() => setCurrent(c => Math.min(c + 1, slides.length - 1))} disabled={current === slides.length - 1 || followMode}
              className="btn-ghost rounded-none px-4 py-2 flex items-center gap-2 text-xs disabled:opacity-20"
              style={{ color: 'var(--cyan)' }}>
              Suiv. <ChevronRight size={12} />
            </button>
          </div>

          {/* Keyboard hint */}
          <div style={{ textAlign: 'center', paddingBottom: 4 }}>
            <span className="mono" style={{ fontSize: 8, color: 'rgba(255,255,255,0.12)', letterSpacing: '0.12em' }}>← → ou ESPACE pour naviguer · cliquer le compteur pour sauter</span>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showCertificate && (
        <Certificate studentName={studentName || 'Étudiant'} courseName={course.title} onClose={() => setShowCertificate(false)} />
      )}
      {showLeaderboard && (
        <Leaderboard courseId={course.id} currentStudentId={studentId} onClose={() => setShowLeaderboard(false)} />
      )}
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
            tests={c.tests}
            solution={c.solution}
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
