'use client'
import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { RealtimeChannel } from '@supabase/supabase-js'
import type { Course, Slide } from '@/types'
import { X, ChevronLeft, ChevronRight, FileText, Maximize2, Minimize2 } from 'lucide-react'
import { CodeRunner } from '@/components/shared/CodeRunner'

const ANIM_CSS = `
@keyframes slideInRight { from { opacity:0; transform:translateX(80px) scale(0.97); } to { opacity:1; transform:translateX(0) scale(1); } }
@keyframes slideInLeft  { from { opacity:0; transform:translateX(-80px) scale(0.97); } to { opacity:1; transform:translateX(0) scale(1); } }
@keyframes fadeUp   { from { opacity:0; transform:translateY(30px); } to { opacity:1; transform:translateY(0); } }
@keyframes fadeDown { from { opacity:0; transform:translateY(-20px); } to { opacity:1; transform:translateY(0); } }
@keyframes popIn    { from { opacity:0; transform:scale(0.6); } to { opacity:1; transform:scale(1); } }
@keyframes glowPulse { 0%,100% { filter:drop-shadow(0 0 8px currentColor); } 50% { filter:drop-shadow(0 0 32px currentColor) drop-shadow(0 0 64px currentColor); } }
@keyframes scanLine { 0% { top:-2px; } 100% { top:100%; } }
@keyframes progressIn { from { transform:scaleX(0); } to { transform:scaleX(1); } }
@keyframes checkPop { 0% { transform:scale(0) rotate(-90deg); } 70% { transform:scale(1.3) rotate(5deg); } 100% { transform:scale(1) rotate(0deg); } }
@keyframes shimmer { 0% { background-position: -200% center; } 100% { background-position: 200% center; } }
@keyframes typing { from { width:0; } to { width:100%; } }
@keyframes blink { 0%,100% { opacity:1; } 50% { opacity:0; } }
@keyframes celebrate { 0% { transform:translateY(0) scale(1); opacity:1; } 100% { transform:translateY(-80px) scale(0); opacity:0; } }
@keyframes floatUp { 0%{opacity:0;transform:translateY(0) scale(0.3)} 12%{opacity:1;transform:translateY(-20px) scale(1.4)} 80%{opacity:0.9} 100%{opacity:0;transform:translateY(-150px) scale(0.8)} }
@keyframes livePulse { 0%,100%{transform:scale(1);opacity:1} 50%{transform:scale(1.6);opacity:0.6} }
`

export function PresentationMode({ course, slides, onClose }: {
  course: Course; slides: Slide[]; onClose: () => void
}) {
  const [current, setCurrent] = useState(0)
  const [direction, setDirection] = useState<'next' | 'prev'>('next')
  const [revealCount, setRevealCount] = useState(0)
  const [checkedSteps, setCheckedSteps] = useState<Set<number>>(new Set())
  const [notesOpen, setNotesOpen] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showHint, setShowHint] = useState(true)
  const [animKey, setAnimKey] = useState(0)
  const [showNav, setShowNav] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const [supabase] = useState(() => createClient())
  const channelRef = useRef<RealtimeChannel | null>(null)
  const reactionSeq = useRef(0)
  const [floatingReactions, setFloatingReactions] = useState<{ id: number; emoji: string; x: number }[]>([])
  const [connectedStudents, setConnectedStudents] = useState(0)

  const slide = slides[current]
  const hasSide = !!slide && (slide.type === 'code' ? !!slide.content?.code : !!slide.content?.sideCode)
  const totalPoints = slide?.type === 'concept' ? (slide.content.points?.length ?? 0) : 0
  const allRevealed = totalPoints === 0 || revealCount >= totalPoints
  const allStepsDone = slide?.type === 'exercise' && (slide.content.steps?.length ?? 0) > 0
    && checkedSteps.size === (slide.content.steps?.length ?? 0)

  useEffect(() => { setRevealCount(0); setCheckedSteps(new Set()) }, [current])
  useEffect(() => { const t = setTimeout(() => setShowHint(false), 4000); return () => clearTimeout(t) }, [])

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  useEffect(() => {
    const ch = supabase.channel(`course-live:${course.id}`)
    channelRef.current = ch
    ch
      .on('presence', { event: 'sync' }, () => {
        const state = ch.presenceState<{ role: string }>()
        const count = Object.values(state).flat().filter(p => p.role === 'student').length
        setConnectedStudents(count)
      })
      .on('broadcast', { event: 'reaction' }, ({ payload }) => {
        const id = ++reactionSeq.current
        const x = 8 + Math.random() * 76
        setFloatingReactions(prev => [...prev, { id, emoji: payload.emoji as string, x }])
        setTimeout(() => setFloatingReactions(prev => prev.filter(r => r.id !== id)), 2800)
      })
      .subscribe(async status => {
        if (status === 'SUBSCRIBED') await ch.track({ role: 'presenter' })
      })
    return () => { ch.unsubscribe(); channelRef.current = null }
  }, [course.id])

  function broadcast(index: number) {
    channelRef.current?.send({ type: 'broadcast', event: 'slide_change', payload: { index } })
  }

  function goNext() {
    if (slide?.type === 'concept' && !allRevealed) {
      setRevealCount(r => r + 1); return
    }
    if (current < slides.length - 1) {
      const next = current + 1
      setDirection('next'); setAnimKey(k => k + 1); setCurrent(next); broadcast(next)
    }
  }

  function goPrev() {
    if (slide?.type === 'concept' && revealCount > 0) {
      setRevealCount(r => r - 1); return
    }
    if (current > 0) {
      const next = current - 1
      setDirection('prev'); setAnimKey(k => k + 1); setCurrent(next); broadcast(next)
    }
  }

  function jumpTo(i: number) {
    setDirection(i > current ? 'next' : 'prev')
    setAnimKey(k => k + 1)
    setCurrent(i)
    broadcast(i)
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) containerRef.current?.requestFullscreen()
    else document.exitFullscreen()
  }

  useEffect(() => {
    function handler(e: KeyboardEvent) {
      const target = e.target as HTMLElement
      if (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT' || target.isContentEditable) return
      if (['ArrowRight', ' '].includes(e.key)) { e.preventDefault(); goNext() }
      if (e.key === 'ArrowLeft') { e.preventDefault(); goPrev() }
      if (e.key === 'Escape') { if (!document.fullscreenElement) onClose() }
      if (e.key === 'n' || e.key === 'N') setNotesOpen(v => !v)
      if (e.key === 'f' || e.key === 'F') toggleFullscreen()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  })

  if (!slide) return null

  const progress = ((current) / Math.max(slides.length - 1, 1)) * 100

  return (
    <div ref={containerRef} className="fixed inset-0 z-50 flex flex-col" style={{ background: '#07070f', fontFamily: 'inherit' }}>
      <style>{ANIM_CSS}</style>

      {/* Animated scan line */}
      <div style={{ position: 'absolute', left: 0, right: 0, height: 2, background: 'linear-gradient(90deg, transparent, rgba(245,230,66,0.15), transparent)', animation: 'scanLine 8s linear infinite', pointerEvents: 'none', zIndex: 1 }} />

      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-3 flex-shrink-0" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(7,7,16,0.9)', backdropFilter: 'blur(10px)', position: 'relative', zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="mono text-xs" style={{ color: 'rgba(255,255,255,0.25)', letterSpacing: '0.1em' }}>// {course.title}</div>
          <div className="mono text-xs" style={{ color: 'rgba(245,230,66,0.5)' }}>{current + 1} / {slides.length}</div>
          <div className="mono text-xs" style={{ display: 'flex', alignItems: 'center', gap: 6, color: connectedStudents > 0 ? 'rgba(0,245,255,0.6)' : 'rgba(255,255,255,0.15)' }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: connectedStudents > 0 ? 'rgba(0,245,255,0.8)' : 'rgba(255,255,255,0.2)', display: 'inline-block', animation: connectedStudents > 0 ? 'livePulse 2s ease infinite' : 'none' }} />
            {connectedStudents > 0 ? `${connectedStudents} en direct` : 'aucun étudiant'}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <PillBtn active={notesOpen} onClick={() => setNotesOpen(v => !v)} color="var(--magenta)"><FileText size={12} /></PillBtn>
          <PillBtn onClick={toggleFullscreen}>{isFullscreen ? <Minimize2 size={12} /> : <Maximize2 size={12} />}</PillBtn>
          <PillBtn onClick={onClose} color="var(--magenta)"><X size={12} /></PillBtn>
        </div>
      </div>

      {/* Progress bar */}
      <div style={{ height: 3, background: 'rgba(255,255,255,0.06)', position: 'relative', flexShrink: 0, zIndex: 10 }}>
        <div style={{ height: '100%', width: `${progress}%`, background: 'linear-gradient(90deg, var(--magenta), var(--yellow))', transition: 'width 0.5s cubic-bezier(0.4,0,0.2,1)', boxShadow: '0 0 12px var(--yellow)' }} />
        {/* Point reveal progress for concept */}
        {slide.type === 'concept' && totalPoints > 0 && (
          <div style={{ position: 'absolute', right: 0, top: 0, height: '100%', width: `${(revealCount / totalPoints) * 100}%`, background: 'rgba(245,230,66,0.3)', transition: 'width 0.3s ease' }} />
        )}
      </div>

      {/* Main content */}
      <div className="flex-1 overflow-hidden" style={{ position: 'relative' }} onClick={goNext} onMouseEnter={() => setShowNav(true)} onMouseLeave={() => setShowNav(false)}>
        <div key={`${animKey}`} style={{ position: 'absolute', inset: 0, overflowY: hasSide ? 'hidden' : 'auto', overflowX: 'hidden', animation: `${direction === 'next' ? 'slideInRight' : 'slideInLeft'} 0.45s cubic-bezier(0.22,1,0.36,1) both`, display: 'flex', flexDirection: 'column', alignItems: hasSide ? 'stretch' : 'center', padding: hasSide ? '16px 20px' : '3vw 6vw' }}>
          {!hasSide && <div style={{ flex: '1 1 0' }} />}
          <SlideRenderer slide={slide} revealCount={revealCount} checkedSteps={checkedSteps} setCheckedSteps={setCheckedSteps} />
          {!hasSide && <div style={{ flex: '1 1 0' }} />}
        </div>

        {/* Side nav arrows */}
        <NavArrow side="left" visible={showNav} onClick={(e) => { e.stopPropagation(); goPrev() }} disabled={current === 0 && (slide.type !== 'concept' || revealCount === 0)} />
        <NavArrow side="right" visible={showNav} onClick={(e) => { e.stopPropagation(); goNext() }} disabled={current === slides.length - 1 && allRevealed} />

        {/* Keyboard hint */}
        {showHint && (
          <div style={{ position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)', animation: 'fadeUp 0.5s ease both', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', padding: '6px 16px', borderRadius: 0, backdropFilter: 'blur(4px)' }}>
            <span className="mono text-xs" style={{ color: 'rgba(255,255,255,0.35)', fontSize: 10 }}>ESPACE / → pour avancer · N pour les notes · F pour plein écran</span>
          </div>
        )}

        {/* Concept reveal hint */}
        {slide.type === 'concept' && totalPoints > 0 && !allRevealed && (
          <div style={{ position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)', animation: 'fadeUp 0.5s ease both', background: 'rgba(245,230,66,0.1)', border: '1px solid rgba(245,230,66,0.3)', padding: '6px 20px' }}>
            <span className="mono" style={{ color: 'var(--yellow)', fontSize: 11, letterSpacing: '0.15em' }}>
              ESPACE pour révéler · {revealCount}/{totalPoints}
            </span>
          </div>
        )}

        {/* Exercise celebrate */}
        {allStepsDone && <Celebrate />}

        {/* Floating reactions from students */}
        {floatingReactions.map(r => (
          <div key={r.id} style={{ position: 'absolute', bottom: 72, left: `${r.x}%`, fontSize: 34, lineHeight: 1, pointerEvents: 'none', animation: 'floatUp 2.8s ease-out both', zIndex: 20 }}>
            {r.emoji}
          </div>
        ))}
      </div>

      {/* Slide dots */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 6, padding: '10px 0', background: 'rgba(7,7,16,0.9)', flexShrink: 0, borderTop: '1px solid rgba(255,255,255,0.04)', zIndex: 10, position: 'relative', flexWrap: 'wrap', maxWidth: '100%', overflow: 'hidden' }}>
        {slides.map((s, i) => (
          <button key={i} onClick={(e) => { e.stopPropagation(); jumpTo(i) }}
            title={s.title}
            style={{
              width: i === current ? 20 : 6, height: 6, border: 'none', cursor: 'pointer', transition: 'all 0.3s ease',
              background: i === current ? slideColor(s.type) : 'rgba(255,255,255,0.15)',
              boxShadow: i === current ? `0 0 8px ${slideColor(s.type)}` : 'none',
              flexShrink: 0,
            }} />
        ))}
      </div>

      {/* Speaker notes */}
      {notesOpen && slide.speaker_notes && (
        <div style={{ borderTop: '1px solid rgba(255,45,155,0.2)', padding: '16px 48px', flexShrink: 0, background: 'rgba(7,7,16,0.97)', animation: 'fadeDown 0.3s ease both', zIndex: 10 }}>
          <div className="mono text-xs mb-2" style={{ color: 'var(--magenta)', letterSpacing: '0.1em' }}>// NOTES FORMATEUR</div>
          <p className="text-sm leading-relaxed" style={{ color: '#7070a0' }}>{slide.speaker_notes}</p>
        </div>
      )}
    </div>
  )
}

function PillBtn({ onClick, children, active, color }: { onClick: () => void; children: React.ReactNode; active?: boolean; color?: string }) {
  return (
    <button onClick={onClick} style={{ display: 'flex', alignItems: 'center', padding: '6px 10px', border: `1px solid ${active ? (color || 'rgba(255,255,255,0.3)') : 'rgba(255,255,255,0.1)'}`, background: active ? 'rgba(255,255,255,0.08)' : 'transparent', color: active ? (color || '#fff') : 'rgba(255,255,255,0.35)', cursor: 'pointer', transition: 'all 0.2s' }}>
      {children}
    </button>
  )
}

function NavArrow({ side, onClick, disabled, visible }: { side: 'left' | 'right'; onClick: (e: React.MouseEvent) => void; disabled: boolean; visible: boolean }) {
  const show = visible && !disabled
  return (
    <button onClick={onClick} disabled={disabled} style={{
      position: 'absolute', top: '50%', [side]: 0, transform: 'translateY(-50%)',
      width: 48, height: 80,
      border: 'none',
      background: `linear-gradient(${side === 'left' ? '90deg' : '270deg'}, rgba(0,0,0,0.55), transparent)`,
      color: 'rgba(255,255,255,0.85)',
      cursor: disabled ? 'default' : 'pointer',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      transition: 'opacity 0.25s ease',
      opacity: show ? 1 : 0,
      pointerEvents: show ? 'auto' : 'none',
      zIndex: 5,
    }}>
      {side === 'left' ? <ChevronLeft size={22} /> : <ChevronRight size={22} />}
    </button>
  )
}

function Celebrate() {
  const emojis = ['✨', '🎉', '⭐', '💫', '🌟']
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {emojis.map((e, i) => (
        <span key={i} style={{ position: 'absolute', fontSize: 32, animation: `celebrate 1s ease ${i * 0.1}s both`, left: `${20 + i * 15}%`, top: '40%' }}>{e}</span>
      ))}
    </div>
  )
}

const ICON_MAP: Record<string, string> = {
  'arrow-right': '➡️', 'check': '✅', 'x': '❌', 'star': '⭐', 'zap': '⚡',
  'code': '💻', 'code-2': '💻', 'terminal': '🖥️', 'globe': '🌐', 'link': '🔗',
  'book': '📖', 'book-open': '📖', 'file': '📄', 'folder': '📁', 'database': '🗄️',
  'settings': '⚙️', 'tool': '🔧', 'wrench': '🔧', 'search': '🔍', 'eye': '👁️',
  'lock': '🔒', 'unlock': '🔓', 'shield': '🛡️', 'alert': '⚠️', 'info': 'ℹ️',
  'lightbulb': '💡', 'flame': '🔥', 'rocket': '🚀', 'target': '🎯', 'trophy': '🏆',
  'clock': '⏱️', 'calendar': '📅', 'user': '👤', 'users': '👥', 'heart': '❤️',
  'thumbs-up': '👍', 'smile': '😊', 'cpu': '🧠', 'layers': '📚', 'package': '📦',
  'box': '📦', 'grid': '🔲', 'list': '📋', 'mouse-pointer': '🖱️', 'layout': '🗂️',
  'monitor': '🖥️', 'smartphone': '📱', 'wifi': '📶', 'cloud': '☁️', 'download': '⬇️',
  'upload': '⬆️', 'refresh': '🔄', 'play': '▶️', 'pause': '⏸️', 'stop': '⏹️',
}

function resolveIcon(icon: string): string {
  if (!icon) return '💡'
  // Already an emoji (unicode char > 127)
  if ([...icon].some(c => c.codePointAt(0)! > 127)) return icon
  // Lucide name mapping
  return ICON_MAP[icon.toLowerCase()] || ICON_MAP[icon.toLowerCase().replace(/_/g, '-')] || '💡'
}

function slideColor(type: string) {
  const colors: Record<string, string> = { title: '#F5E642', concept: '#F5E642', code: '#00F5FF', exercise: '#FF2D9B', resource: '#a78bfa', quote: '#fb923c' }
  return colors[type] || '#F5E642'
}

function anim(delay = 0, name = 'fadeUp') {
  return { animation: `${name} 0.5s cubic-bezier(0.22,1,0.36,1) ${delay}ms both` }
}

function SlideRenderer({ slide, revealCount, checkedSteps, setCheckedSteps }: {
  slide: Slide
  revealCount: number
  checkedSteps: Set<number>
  setCheckedSteps: (s: Set<number>) => void
}) {
  const c = slide.content

  // Determine side code panel source
  const sideCode = slide.type === 'code' ? (c.code || '') : (c.sideCode || '')
  const sideLang = slide.type === 'code' ? (c.language || 'javascript') : (c.sideLanguage || 'javascript')
  const hasSide = !!sideCode

  // Build main slide content (code slides exclude the runner — it goes on the side)
  let main: React.ReactNode

  if (slide.type === 'title') {
    main = (
      <div style={{ maxWidth: hasSide ? '100%' : 900, width: '100%', overflow: 'hidden' }}>
        {c.overline && (
          <div className="mono" style={{ fontSize: 'clamp(10px,1.2vw,14px)', letterSpacing: '0.3em', color: 'var(--magenta)', marginBottom: '2vw', ...anim(0, 'fadeDown') }}>
            // {c.overline}
          </div>
        )}
        <h1 style={{ fontSize: 'clamp(2.2rem,5.5vw,5.5rem)', fontWeight: 900, lineHeight: 1.05, letterSpacing: '-0.02em', marginBottom: '3vw', wordBreak: 'break-word', overflowWrap: 'break-word', ...anim(100) }}>
          {slide.title.split(' ').map((word, i) => (
            <span key={i} style={{ display: 'inline-block', marginRight: '0.25em', color: i % 2 === 0 ? 'var(--yellow)' : '#fff', animation: `fadeUp 0.6s cubic-bezier(0.22,1,0.36,1) ${150 + i * 60}ms both` }}>{word}</span>
          ))}
        </h1>
        {c.subtitle && <p style={{ fontSize: 'clamp(1rem,2.5vw,1.5rem)', color: 'rgba(255,255,255,0.5)', maxWidth: 600, lineHeight: 1.5, ...anim(400) }}>{c.subtitle}</p>}
        {c.meta && (
          <div style={{ display: 'flex', gap: '3vw', marginTop: '4vw' }}>
            {c.meta.map((m, i) => (
              <div key={i} style={{ ...anim(500 + i * 100) }}>
                <div className="mono" style={{ fontSize: 10, letterSpacing: '0.2em', color: 'rgba(255,255,255,0.3)', marginBottom: 6 }}>{m.label.toUpperCase()}</div>
                <div style={{ fontWeight: 700, fontSize: 'clamp(0.9rem,1.5vw,1.1rem)', color: 'var(--yellow)' }}>{m.value}</div>
              </div>
            ))}
          </div>
        )}
        {!hasSide && <div style={{ position: 'absolute', right: 0, top: '20%', width: 3, height: '60%', background: 'linear-gradient(180deg, transparent, var(--yellow), transparent)', opacity: 0.3 }} />}
      </div>
    )
  } else if (slide.type === 'concept') {
    main = (
      <div style={{ maxWidth: hasSide ? '100%' : 1000, width: '100%' }}>
        <div className="mono" style={{ fontSize: 11, letterSpacing: '0.3em', color: 'var(--yellow)', marginBottom: '1.5vw', opacity: 0.6, ...anim(0, 'fadeDown') }}>// CONCEPT</div>
        <h2 style={{ fontSize: 'clamp(1.6rem,3.5vw,3rem)', fontWeight: 900, color: '#fff', marginBottom: '2.5vw', lineHeight: 1.15, wordBreak: 'break-word', ...anim(80) }}>
          <span style={{ color: 'var(--yellow)' }}>{slide.title}</span>
        </h2>
        {c.body && <p style={{ fontSize: 'clamp(1rem,2vw,1.3rem)', color: 'rgba(192,192,216,0.9)', maxWidth: 700, lineHeight: 1.7, marginBottom: '3vw', ...anim(160) }}>{c.body}</p>}
        {c.points && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1vw', maxWidth: hasSide ? '100%' : 900 }}>
            {c.points.map((p, i) => (
              <div key={i} style={{
                display: 'flex', gap: 16, padding: '1.2vw 1.5vw',
                border: `1px solid ${i < revealCount ? 'rgba(245,230,66,0.25)' : 'rgba(255,255,255,0.05)'}`,
                background: i < revealCount ? 'rgba(245,230,66,0.04)' : 'rgba(255,255,255,0.02)',
                transition: 'all 0.4s cubic-bezier(0.22,1,0.36,1)',
                opacity: i < revealCount ? 1 : 0.35,
                transform: i < revealCount ? 'translateX(0)' : 'translateX(-6px)',
                filter: i < revealCount ? 'none' : 'blur(1px)',
              }}>
                <span style={{ fontSize: 'clamp(1.2rem,2.5vw,1.8rem)', flexShrink: 0, filter: i < revealCount ? 'none' : 'grayscale(1)' }}>{resolveIcon(p.icon)}</span>
                <div>
                  <div style={{ fontWeight: 700, marginBottom: 4, fontSize: 'clamp(0.85rem,1.5vw,1rem)', color: i < revealCount ? '#fff' : 'rgba(255,255,255,0.3)' }}>{p.title}</div>
                  <div style={{ fontSize: 'clamp(0.75rem,1.2vw,0.875rem)', color: i < revealCount ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.15)', lineHeight: 1.5 }}>{p.desc}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  } else if (slide.type === 'code') {
    main = (
      <div style={{ width: '100%' }}>
        <div className="mono" style={{ fontSize: 11, letterSpacing: '0.3em', color: 'var(--cyan)', marginBottom: '1.2vw', opacity: 0.6, ...anim(0, 'fadeDown') }}>// CODE</div>
        <h2 style={{ fontSize: 'clamp(1.4rem,3vw,2.5rem)', fontWeight: 900, color: 'var(--cyan)', marginBottom: '1.5vw', wordBreak: 'break-word', ...anim(80) }}>{slide.title}</h2>
        <div style={{ border: '1px solid rgba(0,245,255,0.15)', background: 'rgba(0,10,20,0.8)', ...anim(160) }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderBottom: '1px solid rgba(0,245,255,0.08)', background: 'rgba(0,245,255,0.03)' }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#ff5f57' }} />
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#febc2e' }} />
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#28c840' }} />
            <span className="mono" style={{ fontSize: 11, color: 'rgba(0,245,255,0.4)', marginLeft: 8 }}>{c.filename || 'code'}</span>
          </div>
          <pre style={{ padding: 'clamp(12px,1.5vw,24px)', fontSize: 'clamp(0.7rem,1.3vw,0.9rem)', lineHeight: 1.8, color: '#b0d4ff', overflowX: 'auto', margin: 0, fontFamily: 'monospace' }}>
            <CodeHighlight code={c.code || ''} language={c.language || 'javascript'} />
          </pre>
        </div>
        {c.note && (
          <p style={{ marginTop: '1vw', fontSize: 'clamp(0.75rem,1.3vw,0.95rem)', borderLeft: '2px solid var(--cyan)', paddingLeft: 14, color: 'rgba(0,245,255,0.6)', ...anim(320) }}>
            💡 {c.note}
          </p>
        )}
      </div>
    )
  } else if (slide.type === 'exercise') {
    const steps = c.steps || []
    main = (
      <div style={{ maxWidth: hasSide ? '100%' : 800, width: '100%' }}>
        <div className="mono" style={{ fontSize: 11, letterSpacing: '0.3em', color: 'var(--magenta)', marginBottom: '1.5vw', opacity: 0.6, ...anim(0, 'fadeDown') }}>// EXERCICE</div>
        <h2 style={{ fontSize: 'clamp(1.4rem,3vw,2.5rem)', fontWeight: 900, color: 'var(--magenta)', marginBottom: '1vw', wordBreak: 'break-word', ...anim(80) }}>{slide.title}</h2>
        <div style={{ display: 'flex', gap: 12, marginBottom: '2.5vw', ...anim(160) }}>
          {c.level && <span className="mono" style={{ fontSize: 11, padding: '4px 12px', border: '1px solid rgba(255,45,155,0.3)', color: 'var(--magenta)' }}>{c.level}</span>}
          {c.duration && <span className="mono" style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)' }}>⏱ {c.duration}</span>}
          {steps.length > 0 && (
            <span className="mono" style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', marginLeft: 'auto' }}>{checkedSteps.size}/{steps.length} complétés</span>
          )}
        </div>
        {steps.length > 0 && (
          <div style={{ height: 2, background: 'rgba(255,255,255,0.08)', marginBottom: '2vw', ...anim(200) }}>
            <div style={{ height: '100%', width: `${(checkedSteps.size / steps.length) * 100}%`, background: 'var(--magenta)', transition: 'width 0.4s ease', boxShadow: '0 0 8px var(--magenta)' }} />
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {steps.map((step, i) => {
            const done = checkedSteps.has(i)
            return (
              <button key={i} onClick={(e) => { e.stopPropagation(); const s = new Set(checkedSteps); done ? s.delete(i) : s.add(i); setCheckedSteps(s) }}
                style={{ display: 'flex', alignItems: 'center', gap: 16, padding: 'clamp(10px,1.5vw,18px) clamp(12px,2vw,24px)', border: `1px solid ${done ? 'rgba(255,45,155,0.35)' : 'rgba(255,255,255,0.08)'}`, background: done ? 'rgba(255,45,155,0.08)' : 'rgba(255,255,255,0.02)', cursor: 'pointer', textAlign: 'left', transition: 'all 0.3s ease', ...anim(240 + i * 80) }}>
                <div style={{ width: 28, height: 28, border: `2px solid ${done ? 'var(--magenta)' : 'rgba(255,255,255,0.2)'}`, background: done ? 'var(--magenta)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.3s ease' }}>
                  {done && <span style={{ color: '#fff', fontWeight: 900, fontSize: 14, animation: 'checkPop 0.3s cubic-bezier(0.22,1,0.36,1)' }}>✓</span>}
                </div>
                <span style={{ fontSize: 'clamp(0.85rem,1.5vw,1rem)', color: done ? 'rgba(255,255,255,0.4)' : '#fff', textDecoration: done ? 'line-through' : 'none', transition: 'all 0.3s' }}>{step}</span>
              </button>
            )
          })}
        </div>
        {c.tip && <p style={{ marginTop: '2vw', fontSize: 'clamp(0.8rem,1.4vw,0.95rem)', borderLeft: '2px solid var(--magenta)', paddingLeft: 16, color: 'rgba(255,45,155,0.7)', ...anim(400 + steps.length * 80) }}>💡 {c.tip}</p>}
      </div>
    )
  } else if (slide.type === 'quote') {
    main = (
      <div style={{ maxWidth: 800, width: '100%', textAlign: 'center' }}>
        <div style={{ fontSize: 'clamp(5rem,12vw,10rem)', lineHeight: 0.7, color: 'var(--yellow)', opacity: 0.15, fontFamily: 'Georgia, serif', ...anim(0, 'popIn') }}>"</div>
        <p style={{ fontSize: 'clamp(1.3rem,3.5vw,2.5rem)', fontWeight: 600, fontStyle: 'italic', lineHeight: 1.5, color: '#fff', marginBottom: '3vw', ...anim(150) }}>{c.quote}</p>
        {c.author && <p className="mono" style={{ fontSize: 'clamp(0.8rem,1.5vw,1rem)', color: 'rgba(245,230,66,0.5)', letterSpacing: '0.15em', ...anim(300) }}>— {c.author}</p>}
      </div>
    )
  } else if (slide.type === 'resource') {
    main = (
      <div style={{ maxWidth: hasSide ? '100%' : 1000, width: '100%' }}>
        <div className="mono" style={{ fontSize: 11, letterSpacing: '0.3em', color: 'rgba(167,139,250,1)', marginBottom: '1.5vw', opacity: 0.7, ...anim(0, 'fadeDown') }}>// RESSOURCES</div>
        <h2 style={{ fontSize: 'clamp(1.4rem,3vw,2.5rem)', fontWeight: 900, marginBottom: '2.5vw', color: '#fff', wordBreak: 'break-word', ...anim(80) }}>{slide.title}</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5vw' }}>
          {c.resources?.map((r, i) => (
            <a key={i} href={r.url} target="_blank" rel="noopener" onClick={e => e.stopPropagation()}
              style={{ display: 'flex', flexDirection: 'column', padding: 'clamp(16px,2vw,24px)', border: '1px solid rgba(167,139,250,0.15)', background: 'rgba(167,139,250,0.04)', textDecoration: 'none', transition: 'all 0.3s ease', ...anim(160 + i * 80) }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(167,139,250,0.4)'; (e.currentTarget as HTMLElement).style.background = 'rgba(167,139,250,0.08)' }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(167,139,250,0.15)'; (e.currentTarget as HTMLElement).style.background = 'rgba(167,139,250,0.04)' }}>
              <span className="mono" style={{ fontSize: 10, color: 'rgba(167,139,250,0.5)', marginBottom: 8, letterSpacing: '0.1em' }}>{r.type?.toUpperCase()}</span>
              <span style={{ fontWeight: 700, color: '#fff', marginBottom: 6, fontSize: 'clamp(0.9rem,1.5vw,1.05rem)' }}>{r.title}</span>
              <span style={{ fontSize: 'clamp(0.75rem,1.2vw,0.875rem)', color: 'rgba(255,255,255,0.4)', lineHeight: 1.5 }}>{r.desc}</span>
            </a>
          ))}
        </div>
      </div>
    )
  } else {
    main = <div style={{ color: 'rgba(255,255,255,0.3)' }}>Type inconnu : {slide.type}</div>
  }

  if (hasSide) {
    return (
      <div style={{ display: 'flex', gap: '1.5vw', flex: 1, minHeight: 0, alignItems: 'stretch' }}>
        <div style={{ flex: 1, minWidth: 0, overflowY: 'auto' }}>{main}</div>
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', minHeight: 0, ...anim(200) }}>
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
  const isJs = ['javascript', 'js', 'typescript', 'ts'].includes(language.toLowerCase())
  if (!isJs) return <>{code}</>

  const keywords = /\b(const|let|var|function|return|if|else|for|while|class|import|export|from|async|await|new|this|typeof|instanceof|null|undefined|true|false|=>)\b/g
  const strings = /(["'`])((?:\\.|\$\{[^}]*\}|(?!\1)[^\\])*)\1/g
  const comments = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g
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
