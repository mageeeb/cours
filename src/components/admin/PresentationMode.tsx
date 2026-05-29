'use client'
import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { RealtimeChannel } from '@supabase/supabase-js'
import type { Course, Slide } from '@/types'
import { X, ChevronLeft, ChevronRight, FileText, Maximize2, Minimize2, Pencil, Eraser, Square, Circle, Minus, Undo2, Trash2, Highlighter, Type } from 'lucide-react'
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
@keyframes termOpen { from { opacity:0; transform:translateY(12px) scale(0.98); } to { opacity:1; transform:translateY(0) scale(1); } }
@keyframes cursorBlink { 0%,100%{opacity:1} 50%{opacity:0} }
@keyframes boardIn { from { opacity:0; transform:translateY(-50%) translateX(-12px); } to { opacity:1; transform:translateY(-50%) translateX(0); } }
.draw-tb::-webkit-scrollbar { width: 3px; } .draw-tb::-webkit-scrollbar-track { background: transparent; } .draw-tb::-webkit-scrollbar-thumb { background: rgba(0,245,255,0.18); border-radius: 2px; }
/* === Slide transitions === */
@keyframes txPushInR  { from{transform:translateX(100%)}  to{transform:translateX(0)} }
@keyframes txPushInL  { from{transform:translateX(-100%)} to{transform:translateX(0)} }
@keyframes txPushOutL { from{transform:translateX(0)} to{transform:translateX(-100%)} }
@keyframes txPushOutR { from{transform:translateX(0)} to{transform:translateX(100%)}  }
@keyframes txFadeIn   { from{opacity:0} to{opacity:1} }
@keyframes txFadeOut  { from{opacity:1} to{opacity:0} }
@keyframes txZoomIn   { from{opacity:0;transform:scale(1.09)} to{opacity:1;transform:scale(1)} }
@keyframes txZoomOut  { from{opacity:1;transform:scale(1)}    to{opacity:0;transform:scale(0.91)} }
@keyframes txWipeR    { from{clip-path:inset(0 100% 0 0)} to{clip-path:inset(0 0% 0 0)} }
@keyframes txWipeL    { from{clip-path:inset(0 0 0 100%)} to{clip-path:inset(0 0 0 0%)} }
@keyframes txFlipInR  { from{opacity:0;transform:perspective(1400px) rotateY(-90deg)} to{opacity:1;transform:perspective(1400px) rotateY(0)} }
@keyframes txFlipInL  { from{opacity:0;transform:perspective(1400px) rotateY(90deg)}  to{opacity:1;transform:perspective(1400px) rotateY(0)} }
@keyframes txFlipOutL { from{opacity:1;transform:perspective(1400px) rotateY(0)} to{opacity:0;transform:perspective(1400px) rotateY(90deg)} }
@keyframes txFlipOutR { from{opacity:1;transform:perspective(1400px) rotateY(0)} to{opacity:0;transform:perspective(1400px) rotateY(-90deg)} }
@keyframes txBlurIn   { from{opacity:0;filter:blur(20px) brightness(1.5)} to{opacity:1;filter:blur(0) brightness(1)} }
@keyframes txBlurOut  { from{opacity:1;filter:blur(0) brightness(1)} to{opacity:0;filter:blur(20px) brightness(0.5)} }
@keyframes txRiseIn   { from{opacity:0;transform:translateY(70px) scale(0.96)} to{opacity:1;transform:translateY(0) scale(1)} }
@keyframes txFallOut  { from{opacity:1;transform:translateY(0)} to{opacity:0;transform:translateY(-55px)} }
@keyframes txCoverR   { from{transform:translateX(101%)} to{transform:translateX(0)} }
@keyframes txCoverL   { from{transform:translateX(-101%)} to{transform:translateX(0)} }
@keyframes txRotIn    { from{opacity:0;transform:perspective(1200px) rotateX(28deg) scale(0.92)} to{opacity:1;transform:perspective(1200px) rotateX(0) scale(1)} }
@keyframes txRotOut   { from{opacity:1;transform:perspective(1200px) rotateX(0) scale(1)} to{opacity:0;transform:perspective(1200px) rotateX(-28deg) scale(0.92)} }
@keyframes txRevealR  { from{transform:translateX(100%) skewX(-8deg)} to{transform:translateX(0) skewX(0deg)} }
@keyframes txRevealL  { from{transform:translateX(-100%) skewX(8deg)} to{transform:translateX(0) skewX(0deg)} }
@keyframes txShutOut  { from{transform:scaleX(1)} to{transform:scaleX(0)} }
`

const TX_EASE = 'cubic-bezier(0.22,1,0.36,1)'

type TxType = 'push'|'fade'|'zoom'|'wipe'|'flip'|'dissolve'|'rise'|'cover'|'rotate'|'reveal'

const TX: Record<TxType, {
  dur: number
  inTop: boolean
  inAnim(d: 'next'|'prev'): string
  outAnim(d: 'next'|'prev'): string
}> = {
  push:    { dur: 480, inTop: false, inAnim: d => d==='next'?'txPushInR':'txPushInL',   outAnim: d => d==='next'?'txPushOutL':'txPushOutR' },
  fade:    { dur: 380, inTop: true,  inAnim: ()  => 'txFadeIn',                          outAnim: ()  => 'txFadeOut' },
  zoom:    { dur: 450, inTop: true,  inAnim: ()  => 'txZoomIn',                          outAnim: ()  => 'txZoomOut' },
  wipe:    { dur: 520, inTop: true,  inAnim: d => d==='next'?'txWipeR':'txWipeL',        outAnim: ()  => '' },
  flip:    { dur: 560, inTop: false, inAnim: d => d==='next'?'txFlipInR':'txFlipInL',   outAnim: d => d==='next'?'txFlipOutL':'txFlipOutR' },
  dissolve:{ dur: 450, inTop: true,  inAnim: ()  => 'txBlurIn',                          outAnim: ()  => 'txBlurOut' },
  rise:    { dur: 500, inTop: true,  inAnim: ()  => 'txRiseIn',                          outAnim: ()  => 'txFallOut' },
  cover:   { dur: 460, inTop: true,  inAnim: d => d==='next'?'txCoverR':'txCoverL',     outAnim: ()  => '' },
  rotate:  { dur: 520, inTop: true,  inAnim: ()  => 'txRotIn',                           outAnim: ()  => 'txRotOut' },
  reveal:  { dur: 500, inTop: false, inAnim: d => d==='next'?'txRevealR':'txRevealL',   outAnim: ()  => 'txShutOut' },
}

const TX_LIST = Object.keys(TX) as TxType[]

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
  const [showNav, setShowNav] = useState(false)
  const [outgoing, setOutgoing] = useState<{ slide: Slide; revealCount: number; checkedSteps: Set<number> } | null>(null)
  const [txType, setTxType] = useState<TxType>('push')
  const txTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastTxRef = useRef<TxType>('push')
  const containerRef = useRef<HTMLDivElement>(null)
  const [supabase] = useState(() => createClient())
  const channelRef = useRef<RealtimeChannel | null>(null)
  const reactionSeq = useRef(0)
  const [floatingReactions, setFloatingReactions] = useState<{ id: number; emoji: string; x: number }[]>([])
  const [connectedStudents, setConnectedStudents] = useState(0)
  const [termOpen, setTermOpen] = useState(false)
  const [termQuery, setTermQuery] = useState('')
  const termInputRef = useRef<HTMLInputElement>(null)
  const [drawMode, setDrawMode] = useState(false)

  const slide = slides[current]
  const totalPoints = slide?.type === 'concept' ? (slide.content.points?.length ?? 0) : 0
  const allRevealed = totalPoints === 0 || revealCount >= totalPoints
  const allStepsDone = slide?.type === 'exercise' && (slide.content.steps?.length ?? 0) > 0
    && checkedSteps.size === (slide.content.steps?.length ?? 0)

  useEffect(() => { setRevealCount(0); setCheckedSteps(new Set()) }, [current])
  useEffect(() => () => { if (txTimerRef.current) clearTimeout(txTimerRef.current) }, [])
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

  function pickTx(): TxType {
    const opts = TX_LIST.filter(t => t !== lastTxRef.current)
    const chosen = opts[Math.floor(Math.random() * opts.length)]
    lastTxRef.current = chosen
    return chosen
  }

  function triggerTransition(newIndex: number, dir: 'next' | 'prev') {
    if (txTimerRef.current) clearTimeout(txTimerRef.current)
    const type = pickTx()
    setOutgoing({ slide: slides[current], revealCount, checkedSteps })
    setTxType(type)
    setDirection(dir)
    setCurrent(newIndex)
    broadcast(newIndex)
    txTimerRef.current = setTimeout(() => setOutgoing(null), TX[type].dur + 80)
  }

  function goNext() {
    if (slide?.type === 'concept' && !allRevealed) { setRevealCount(r => r + 1); return }
    if (current < slides.length - 1) triggerTransition(current + 1, 'next')
  }

  function goPrev() {
    if (slide?.type === 'concept' && revealCount > 0) { setRevealCount(r => r - 1); return }
    if (current > 0) triggerTransition(current - 1, 'prev')
  }

  function jumpTo(i: number) {
    if (i === current) return
    triggerTransition(i, i > current ? 'next' : 'prev')
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) containerRef.current?.requestFullscreen()
    else document.exitFullscreen()
  }

  function openTerm() {
    setTermQuery('')
    setTermOpen(true)
    setTimeout(() => termInputRef.current?.focus(), 30)
  }

  function closeTerm() {
    setTermOpen(false)
    setTermQuery('')
  }

  function termMatches(query: string): { index: number; slide: Slide }[] {
    const q = query.trim()
    if (!q) return slides.map((s, i) => ({ index: i, slide: s }))
    const num = parseInt(q)
    if (!isNaN(num) && q.match(/^\d+$/)) {
      const idx = num - 1
      if (idx >= 0 && idx < slides.length) return [{ index: idx, slide: slides[idx] }]
      return []
    }
    const lower = q.toLowerCase()
    return slides
      .map((s, i) => ({ index: i, slide: s }))
      .filter(({ slide: s }) => s.title.toLowerCase().includes(lower))
  }

  function termConfirm(index: number) {
    closeTerm()
    jumpTo(index)
  }

  useEffect(() => {
    function handler(e: KeyboardEvent) {
      const target = e.target as HTMLElement
      if (target.tagName === 'TEXTAREA' || target.isContentEditable) return
      if (target.tagName === 'INPUT' && target !== termInputRef.current) return

      if (termOpen) {
        if (e.key === 'Escape') { e.preventDefault(); closeTerm() }
        return
      }

      if (['ArrowRight', ' '].includes(e.key)) { e.preventDefault(); goNext() }
      if (e.key === 'ArrowLeft') { e.preventDefault(); goPrev() }
      if (e.key === 'Escape') { if (!document.fullscreenElement) onClose() }
      if (e.key === 'n' || e.key === 'N') setNotesOpen(v => !v)
      if (e.key === 'f' || e.key === 'F') toggleFullscreen()
      if (e.key === 'g' || e.key === 'G' || e.key === ':') { e.preventDefault(); openTerm() }
      if (e.key === 'd' || e.key === 'D') { e.preventDefault(); setDrawMode(v => !v) }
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
          <PillBtn active={drawMode} onClick={() => setDrawMode(v => !v)} color="var(--cyan)"><Pencil size={12} /></PillBtn>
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
      <div className="flex-1 overflow-hidden" style={{ position: 'relative', outline: drawMode ? '2px solid rgba(0,245,255,0.25)' : 'none', outlineOffset: '-2px' }} onClick={drawMode ? undefined : goNext} onMouseEnter={() => setShowNav(true)} onMouseLeave={() => setShowNav(false)}>
        {/* Outgoing slide layer */}
        {outgoing && (() => {
          const cfg = TX[txType]
          const oa = cfg.outAnim(direction)
          return (
            <SlideContainer
              slide={outgoing.slide}
              revealCount={outgoing.revealCount}
              checkedSteps={outgoing.checkedSteps}
              setCheckedSteps={() => {}}
              extraStyle={{
                animation: oa ? `${oa} ${cfg.dur}ms ${TX_EASE} both` : undefined,
                zIndex: cfg.inTop ? 1 : 3,
              }}
            />
          )
        })()}
        {/* Incoming slide layer */}
        {(() => {
          const cfg = TX[txType]
          return (
            <SlideContainer
              key={current}
              slide={slide}
              revealCount={revealCount}
              checkedSteps={checkedSteps}
              setCheckedSteps={setCheckedSteps}
              extraStyle={{
                animation: outgoing ? `${cfg.inAnim(direction)} ${cfg.dur}ms ${TX_EASE} both` : undefined,
                zIndex: outgoing ? (cfg.inTop ? 3 : 1) : 1,
              }}
            />
          )
        })()}

        {/* PixelBaobab branding watermark */}
        <div style={{ position: 'absolute', bottom: 16, right: 20, display: 'flex', alignItems: 'center', gap: 8, opacity: 0.45, pointerEvents: 'none', zIndex: 4 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 1 }}>
            <span style={{ fontSize: 9, letterSpacing: '0.18em', color: 'rgba(255,255,255,0.5)', fontFamily: 'monospace', textTransform: 'uppercase' }}>Réalisé par</span>
            <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.05em', background: 'linear-gradient(90deg, #f97316, #166534)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>PixelBaobab</span>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-pixelbaobab.png" alt="PixelBaobab" style={{ height: 32, width: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 0 4px rgba(249,115,22,0.3))' }} />
        </div>

        {/* Side nav arrows */}
        <NavArrow side="left" visible={showNav} onClick={(e) => { e.stopPropagation(); goPrev() }} disabled={current === 0 && (slide.type !== 'concept' || revealCount === 0)} />
        <NavArrow side="right" visible={showNav} onClick={(e) => { e.stopPropagation(); goNext() }} disabled={current === slides.length - 1 && allRevealed} />

        {/* Keyboard hint */}
        {showHint && (
          <div style={{ position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)', animation: 'fadeUp 0.5s ease both', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', padding: '6px 16px', borderRadius: 0, backdropFilter: 'blur(4px)' }}>
            <span className="mono text-xs" style={{ color: 'rgba(255,255,255,0.35)', fontSize: 10 }}>ESPACE / → pour avancer · N pour les notes · F pour plein écran · G pour aller à un slide</span>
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

        {/* Drawing board overlay */}
        {drawMode && <DrawingBoard onClose={() => setDrawMode(false)} />}

        {/* Slide jump terminal */}
        {termOpen && (
          <SlideTerminal
            slides={slides}
            query={termQuery}
            currentIndex={current}
            inputRef={termInputRef}
            onQueryChange={setTermQuery}
            onConfirm={termConfirm}
            onClose={closeTerm}
            matches={termMatches(termQuery)}
          />
        )}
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

// ─── Drawing board ────────────────────────────────────────────────────────────

type DrawTool = 'pen' | 'highlight' | 'line' | 'arrow' | 'rect' | 'ellipse' | 'eraser' | 'text' | 'stamp'

const PALETTE = ['#F5E642', '#00F5FF', '#FF2D9B', '#4ade80', '#fb923c', '#a78bfa', '#ffffff', '#ff4444']
const SIZES   = [2, 4, 8]

const TOOL_LABEL: Record<DrawTool, string> = {
  pen: 'Stylo', highlight: 'Surlignage', line: 'Ligne', arrow: 'Flèche',
  rect: 'Rectangle', ellipse: 'Ellipse', eraser: 'Gomme', text: 'Texte', stamp: 'Tampon',
}

const STICKERS: { label: string; items: string[] }[] = [
  { label: 'BONHOMMES', items: ['🧍','🙋','🤷','💁','🧑‍💻','👨‍🏫','👩‍🎓','🏃'] },
  { label: 'EXPRESSIONS', items: ['🤔','💡','😮','😎','🥳','😀','😅','🤩'] },
  { label: 'SYMBOLES', items: ['✅','❌','⭐','🔥','🎯','❓','❗','💯'] },
  { label: 'RÉACTIONS', items: ['👍','👎','🎉','⚡','🚀','💪','👏','🏆'] },
]

function DrawingBoard({ onClose }: { onClose: () => void }) {
  const canvasRef  = useRef<HTMLCanvasElement>(null)
  const snapRef    = useRef<ImageData | null>(null)
  const histRef    = useRef<ImageData[]>([])
  const isDown     = useRef(false)
  const orig       = useRef({ x: 0, y: 0 })

  const [tool,        setTool]        = useState<DrawTool>('pen')
  const [color,       setColor]       = useState('#F5E642')
  const [size,        setSize]        = useState(3)
  const [activeStamp, setActiveStamp] = useState('🙋')
  const [textInput, setTextInput] = useState<{ cx: number; cy: number; sx: number; sy: number } | null>(null)

  useEffect(() => {
    const c = canvasRef.current!
    c.width  = c.offsetWidth
    c.height = c.offsetHeight
  }, [])

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo() }
      if (e.key === 'Escape') {
        e.stopImmediatePropagation()
        if (textInput) { setTextInput(null) } else { onClose() }
      }
    }
    window.addEventListener('keydown', h, true) // capture phase → fires before PresentationMode handler
    return () => window.removeEventListener('keydown', h, true)
  }, [onClose, textInput]) // eslint-disable-line react-hooks/exhaustive-deps

  function pt(e: { clientX: number; clientY: number }) {
    const c = canvasRef.current!
    const r = c.getBoundingClientRect()
    const s = c.width / r.width
    return { x: (e.clientX - r.left) * s, y: (e.clientY - r.top) * s }
  }

  function ctx()  { return canvasRef.current!.getContext('2d')! }
  function snap() { const c = canvasRef.current!; return ctx().getImageData(0, 0, c.width, c.height) }

  function applyCtx(c: CanvasRenderingContext2D, t: DrawTool, col: string, sz: number) {
    c.globalCompositeOperation = t === 'eraser' ? 'destination-out' : 'source-over'
    c.globalAlpha  = t === 'highlight' ? 0.38 : 1
    c.strokeStyle  = col
    c.fillStyle    = col
    c.lineWidth    = t === 'eraser' ? sz * 6 : t === 'highlight' ? sz * 5 : sz
    c.lineCap      = 'round'
    c.lineJoin     = 'round'
  }

  function resetCtx(c: CanvasRenderingContext2D) {
    c.globalCompositeOperation = 'source-over'
    c.globalAlpha = 1
  }

  const isFree = (t: DrawTool) => t === 'pen' || t === 'highlight' || t === 'eraser'

  function drawArrow(c: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
    const a  = Math.atan2(y2 - y1, x2 - x1)
    const hw = 14 + size * 2.5
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke()
    c.beginPath()
    c.moveTo(x2, y2)
    c.lineTo(x2 - hw * Math.cos(a - 0.45), y2 - hw * Math.sin(a - 0.45))
    c.moveTo(x2, y2)
    c.lineTo(x2 - hw * Math.cos(a + 0.45), y2 - hw * Math.sin(a + 0.45))
    c.stroke()
  }

  function drawShape(c: CanvasRenderingContext2D, t: DrawTool, x1: number, y1: number, x2: number, y2: number) {
    applyCtx(c, t, color, size)
    if (t === 'line') {
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke()
    } else if (t === 'arrow') {
      drawArrow(c, x1, y1, x2, y2)
    } else if (t === 'rect') {
      c.beginPath(); c.strokeRect(x1, y1, x2 - x1, y2 - y1)
    } else if (t === 'ellipse') {
      const rx = Math.abs(x2 - x1) / 2, ry = Math.abs(y2 - y1) / 2
      c.beginPath()
      c.ellipse((x1 + x2) / 2, (y1 + y2) / 2, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2)
      c.stroke()
    }
    resetCtx(c)
  }

  function startDraw(p: { x: number; y: number }) {
    const saved = snap()
    histRef.current.push(saved)
    if (histRef.current.length > 40) histRef.current.shift()
    snapRef.current = saved
    orig.current = p
    if (isFree(tool)) {
      applyCtx(ctx(), tool, color, size)
      ctx().beginPath()
      ctx().moveTo(p.x, p.y)
    }
  }

  function moveDraw(p: { x: number; y: number }) {
    if (!isDown.current) return
    const c = ctx()
    if (!isFree(tool)) {
      c.putImageData(snapRef.current!, 0, 0)
      drawShape(c, tool, orig.current.x, orig.current.y, p.x, p.y)
    } else {
      applyCtx(c, tool, color, size)
      c.lineTo(p.x, p.y)
      c.stroke()
      c.beginPath()
      c.moveTo(p.x, p.y)
      resetCtx(c)
    }
  }

  function endDraw(p: { x: number; y: number }) {
    if (!isDown.current) return
    isDown.current = false
    if (!isFree(tool)) {
      const c = ctx()
      c.putImageData(snapRef.current!, 0, 0)
      drawShape(c, tool, orig.current.x, orig.current.y, p.x, p.y)
    } else {
      resetCtx(ctx())
    }
  }

  function undo() {
    if (!histRef.current.length) return
    ctx().putImageData(histRef.current.pop()!, 0, 0)
  }

  function clear() {
    const c = canvasRef.current!
    histRef.current.push(snap())
    ctx().clearRect(0, 0, c.width, c.height)
  }

  function placeStamp(cx: number, cy: number) {
    const c = ctx()
    histRef.current.push(snap())
    if (histRef.current.length > 40) histRef.current.shift()
    const sz = 20 + size * 8
    c.globalCompositeOperation = 'source-over'
    c.globalAlpha = 1
    c.font = `${sz}px sans-serif`
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    c.fillText(activeStamp, cx, cy)
    c.textBaseline = 'alphabetic'
    c.textAlign = 'left'
  }

  function commitText(value: string) {
    setTextInput(null)
    if (!value.trim() || !textInput) return
    const c = ctx()
    histRef.current.push(snap())
    const fontSize = 14 + size * 4
    c.globalCompositeOperation = 'source-over'
    c.globalAlpha = 1
    c.fillStyle = color
    c.font = `bold ${fontSize}px monospace`
    c.fillText(value.trim(), textInput.cx, textInput.cy + fontSize * 0.85)
  }

  const D = (handler: () => void) => (e: React.MouseEvent) => { e.stopPropagation(); handler() }

  return (
    <>
      {/* Transparent drawing canvas */}
      <canvas
        ref={canvasRef}
        onMouseDown={e => {
          if (e.button) return
          e.stopPropagation()
          if (tool === 'text') {
            const r = canvasRef.current!.getBoundingClientRect()
            const scale = canvasRef.current!.width / r.width
            setTextInput({ cx: (e.clientX - r.left) * scale, cy: (e.clientY - r.top) * scale, sx: e.clientX - r.left, sy: e.clientY - r.top })
            return
          }
          if (tool === 'stamp') { placeStamp(pt(e).x, pt(e).y); return }
          isDown.current = true; startDraw(pt(e))
        }}
        onMouseMove={e => { e.stopPropagation(); moveDraw(pt(e)) }}
        onMouseUp={e    => { e.stopPropagation(); endDraw(pt(e)) }}
        onMouseLeave={e => { endDraw(pt(e)) }}
        onClick={e => e.stopPropagation()}
        onTouchStart={e => {
          e.preventDefault()
          if (tool === 'text') {
            const touch = e.touches[0]
            const r = canvasRef.current!.getBoundingClientRect()
            const scale = canvasRef.current!.width / r.width
            setTextInput({ cx: (touch.clientX - r.left) * scale, cy: (touch.clientY - r.top) * scale, sx: touch.clientX - r.left, sy: touch.clientY - r.top })
            return
          }
          if (tool === 'stamp') { placeStamp(pt(e.touches[0]).x, pt(e.touches[0]).y); return }
          isDown.current = true; startDraw(pt(e.touches[0]))
        }}
        onTouchMove={e  => { e.preventDefault(); moveDraw(pt(e.touches[0])) }}
        onTouchEnd={e   => { e.preventDefault(); const t = e.changedTouches[0]; endDraw(t ? pt(t) : orig.current) }}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: 15, touchAction: 'none', cursor: tool === 'eraser' ? 'cell' : tool === 'text' ? 'text' : tool === 'stamp' ? 'copy' : 'crosshair' }}
      />

      {/* Text input overlay */}
      {textInput && (
        <div
          onClick={e => e.stopPropagation()}
          style={{ position: 'absolute', left: textInput.sx, top: textInput.sy, zIndex: 17, pointerEvents: 'auto' }}
        >
          <input
            autoFocus
            placeholder="Votre texte…"
            style={{
              background: 'rgba(7,7,16,0.75)',
              border: `1px solid ${color}`,
              outline: 'none',
              color,
              fontFamily: 'monospace',
              fontSize: `${14 + size * 4}px`,
              fontWeight: 700,
              padding: '2px 8px',
              minWidth: 140,
              caretColor: color,
              backdropFilter: 'blur(6px)',
              boxShadow: `0 0 12px ${color}44`,
            }}
            onKeyDown={e => {
              e.stopPropagation()
              if (e.key === 'Enter') commitText(e.currentTarget.value)
              if (e.key === 'Escape') setTextInput(null)
            }}
          />
          <div className="mono" style={{ fontSize: 9, color: 'rgba(255,255,255,0.3)', marginTop: 3, letterSpacing: '0.08em' }}>
            Entrée confirmer · Échap annuler
          </div>
        </div>
      )}

      {/* Floating toolbar — left side */}
      <div className="draw-tb" onClick={e => e.stopPropagation()} style={{
        position: 'absolute', left: 12, top: '50%',
        transform: 'translateY(-50%)',
        zIndex: 16,
        display: 'flex', flexDirection: 'column', gap: 3,
        background: 'rgba(5,5,14,0.97)',
        border: '1px solid rgba(0,245,255,0.22)',
        backdropFilter: 'blur(20px)',
        padding: '10px 8px',
        boxShadow: '0 0 0 1px rgba(0,0,0,0.5), 0 0 32px rgba(0,245,255,0.06), 0 12px 48px rgba(0,0,0,0.7)',
        animation: 'boardIn 0.28s cubic-bezier(0.22,1,0.36,1) both',
        minWidth: 44,
        maxHeight: 'calc(100vh - 120px)',
        overflowY: 'auto',
        overflowX: 'hidden',
      }}>
        {/* Tools */}
        <div className="mono" style={{ fontSize: 7, letterSpacing: '0.2em', color: 'rgba(0,245,255,0.35)', marginBottom: 2 }}>OUTILS</div>
        {([
          { t: 'pen'      as DrawTool, icon: <Pencil size={13} />, },
          { t: 'highlight'as DrawTool, icon: <Highlighter size={13} />, },
          { t: 'line'     as DrawTool, icon: <Minus size={13} />, },
          { t: 'arrow'    as DrawTool, icon: <span style={{ fontSize: 14, lineHeight: 1 }}>→</span>, },
          { t: 'rect'     as DrawTool, icon: <Square size={13} />, },
          { t: 'ellipse'  as DrawTool, icon: <Circle size={13} />, },
          { t: 'eraser'   as DrawTool, icon: <Eraser size={13} />, },
          { t: 'text'     as DrawTool, icon: <Type size={13} />, },
        ]).map(({ t, icon }) => (
          <button key={t} title={TOOL_LABEL[t]} onClick={D(() => setTool(t))} style={{
            width: 36, height: 32,
            border: tool === t ? '1px solid rgba(0,245,255,0.5)' : '1px solid rgba(255,255,255,0.08)',
            background: tool === t ? 'rgba(0,245,255,0.12)' : 'rgba(255,255,255,0.02)',
            color: tool === t ? 'var(--cyan)' : 'rgba(255,255,255,0.5)',
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'all 0.15s',
            boxShadow: tool === t ? '0 0 8px rgba(0,245,255,0.2)' : 'none',
          }}>
            {icon}
          </button>
        ))}

        {/* Separator */}
        <div style={{ height: 1, background: 'rgba(255,255,255,0.06)', margin: '4px 0' }} />

        {/* Colors */}
        <div className="mono" style={{ fontSize: 7, letterSpacing: '0.2em', color: 'rgba(0,245,255,0.35)', marginBottom: 2 }}>COULEUR</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3 }}>
          {PALETTE.map(c => (
            <button key={c} title={c} onClick={D(() => setColor(c))} style={{
              width: 16, height: 16, padding: 0, cursor: 'pointer',
              background: c,
              border: color === c ? '2px solid #fff' : '1px solid rgba(255,255,255,0.12)',
              boxShadow: color === c ? `0 0 8px ${c}88` : 'none',
              transition: 'all 0.15s',
            }} />
          ))}
        </div>

        {/* Separator */}
        <div style={{ height: 1, background: 'rgba(255,255,255,0.06)', margin: '4px 0' }} />

        {/* Stroke size */}
        <div className="mono" style={{ fontSize: 7, letterSpacing: '0.2em', color: 'rgba(0,245,255,0.35)', marginBottom: 2 }}>TAILLE</div>
        {SIZES.map(s => (
          <button key={s} title={`${s}px`} onClick={D(() => setSize(s))} style={{
            width: 36, height: 22, cursor: 'pointer',
            border: size === s ? '1px solid rgba(0,245,255,0.4)' : '1px solid rgba(255,255,255,0.08)',
            background: size === s ? 'rgba(0,245,255,0.08)' : 'transparent',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'all 0.15s',
          }}>
            <div style={{ height: s, width: '65%', background: color, borderRadius: s, transition: 'background 0.15s' }} />
          </button>
        ))}

        {/* Separator */}
        <div style={{ height: 1, background: 'rgba(255,255,255,0.06)', margin: '4px 0' }} />

        {/* Actions */}
        <button title="Annuler (Ctrl+Z)" onClick={D(undo)} style={actionBtnStyle}>
          <Undo2 size={13} />
        </button>
        <button title="Effacer tout" onClick={D(clear)} style={actionBtnStyle}>
          <Trash2 size={13} />
        </button>

        {/* Separator */}
        <div style={{ height: 1, background: 'rgba(255,255,255,0.06)', margin: '4px 0' }} />

        {/* Stickers */}
        {STICKERS.map(group => (
          <div key={group.label}>
            <div className="mono" style={{ fontSize: 7, letterSpacing: '0.2em', color: 'rgba(0,245,255,0.35)', marginBottom: 2, marginTop: 2 }}>{group.label}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 2 }}>
              {group.items.map(emoji => {
                const isActive = tool === 'stamp' && activeStamp === emoji
                return (
                  <button
                    key={emoji}
                    title={emoji}
                    onClick={D(() => { setTool('stamp'); setActiveStamp(emoji) })}
                    style={{
                      width: 22, height: 22, fontSize: 14, lineHeight: 1,
                      border: isActive ? '1px solid rgba(0,245,255,0.6)' : '1px solid rgba(255,255,255,0.06)',
                      background: isActive ? 'rgba(0,245,255,0.1)' : 'rgba(255,255,255,0.02)',
                      cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      transition: 'all 0.12s',
                      boxShadow: isActive ? '0 0 6px rgba(0,245,255,0.25)' : 'none',
                      padding: 0,
                    }}
                  >
                    {emoji}
                  </button>
                )
              })}
            </div>
          </div>
        ))}

        {/* Separator */}
        <div style={{ height: 1, background: 'rgba(255,255,255,0.06)', margin: '4px 0' }} />

        {/* Close */}
        <button title="Fermer le tableau (D)" onClick={D(onClose)} style={{ ...actionBtnStyle, color: 'rgba(255,45,155,0.7)', borderColor: 'rgba(255,45,155,0.2)' }}>
          <X size={13} />
        </button>
      </div>
    </>
  )
}

const actionBtnStyle: React.CSSProperties = {
  width: 36, height: 30, border: '1px solid rgba(255,255,255,0.08)',
  background: 'rgba(255,255,255,0.02)', color: 'rgba(255,255,255,0.45)',
  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
  transition: 'all 0.15s',
}

function SlideContainer({ slide, revealCount, checkedSteps, setCheckedSteps, extraStyle }: {
  slide: Slide
  revealCount: number
  checkedSteps: Set<number>
  setCheckedSteps: (s: Set<number>) => void
  extraStyle?: React.CSSProperties
}) {
  const hasSide = slide.type === 'code' ? !!slide.content?.code : !!slide.content?.sideCode
  return (
    <div style={{
      position: 'absolute', inset: 0,
      overflowY: hasSide ? 'hidden' : 'auto', overflowX: 'hidden',
      display: 'flex', flexDirection: 'column',
      alignItems: hasSide ? 'stretch' : 'center',
      padding: hasSide ? '16px 20px' : '3vw 6vw',
      ...extraStyle,
    }}>
      {!hasSide && <div style={{ flex: '1 1 0' }} />}
      <SlideRenderer slide={slide} revealCount={revealCount} checkedSteps={checkedSteps} setCheckedSteps={setCheckedSteps} />
      {!hasSide && <div style={{ flex: '1 1 0' }} />}
    </div>
  )
}

function SlideTerminal({ slides, query, currentIndex, inputRef, onQueryChange, onConfirm, onClose, matches }: {
  slides: Slide[]
  query: string
  currentIndex: number
  inputRef: React.RefObject<HTMLInputElement | null>
  onQueryChange: (v: string) => void
  onConfirm: (index: number) => void
  onClose: () => void
  matches: { index: number; slide: Slide }[]
}) {
  const [selected, setSelected] = useState(0)

  useEffect(() => { setSelected(0) }, [query])

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelected(s => Math.min(s + 1, matches.length - 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setSelected(s => Math.max(s - 1, 0)) }
    if (e.key === 'Enter') {
      e.preventDefault()
      const target = matches[selected]
      if (target) onConfirm(target.index)
    }
    if (e.key === 'Escape') { e.preventDefault(); onClose() }
  }

  const isNum = query.trim().match(/^\d+$/)
  const preview = matches[selected]

  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)' }}
      onClick={onClose}>
      <div style={{ width: 'min(560px, 92vw)', animation: 'termOpen 0.2s cubic-bezier(0.22,1,0.36,1) both' }}
        onClick={e => e.stopPropagation()}>

        {/* Terminal window chrome */}
        <div style={{ background: '#0d0d1a', border: '1px solid rgba(0,245,255,0.2)', boxShadow: '0 0 40px rgba(0,245,255,0.08), 0 24px 48px rgba(0,0,0,0.6)' }}>
          {/* Title bar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', borderBottom: '1px solid rgba(0,245,255,0.08)', background: 'rgba(0,245,255,0.03)' }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#ff5f57' }} />
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#febc2e' }} />
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#28c840' }} />
            <span className="mono" style={{ fontSize: 10, color: 'rgba(0,245,255,0.35)', marginLeft: 8, letterSpacing: '0.15em' }}>goto — slide {currentIndex + 1}/{slides.length}</span>
          </div>

          {/* Input line */}
          <div style={{ display: 'flex', alignItems: 'center', padding: '12px 16px', gap: 10 }}>
            <span className="mono" style={{ color: 'var(--cyan)', fontSize: 14, flexShrink: 0 }}>{'>'}_</span>
            <input
              ref={inputRef}
              value={query}
              onChange={e => onQueryChange(e.target.value)}
              onKeyDown={handleKey}
              placeholder={`numéro (1–${slides.length}) ou titre...`}
              style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: '#e0e8ff', fontFamily: 'monospace', fontSize: 15, caretColor: 'var(--cyan)' }}
            />
            {query && (
              <span className="mono" style={{ fontSize: 10, color: 'rgba(255,255,255,0.2)', flexShrink: 0 }}>
                {matches.length} résultat{matches.length !== 1 ? 's' : ''}
              </span>
            )}
          </div>

          {/* Results list */}
          {matches.length > 0 && (
            <div style={{ maxHeight: 240, overflowY: 'auto', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
              {matches.slice(0, 8).map(({ index, slide }, i) => {
                const isCurrent = index === currentIndex
                const isSelected = i === selected
                return (
                  <button key={index}
                    onMouseEnter={() => setSelected(i)}
                    onClick={() => onConfirm(index)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 12, width: '100%', padding: '9px 16px',
                      background: isSelected ? 'rgba(0,245,255,0.07)' : 'transparent',
                      border: 'none', borderLeft: `2px solid ${isSelected ? 'var(--cyan)' : 'transparent'}`,
                      cursor: 'pointer', textAlign: 'left', transition: 'background 0.1s',
                    }}>
                    <span className="mono" style={{ fontSize: 11, color: isSelected ? 'var(--cyan)' : 'rgba(255,255,255,0.25)', minWidth: 28, flexShrink: 0 }}>
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span style={{ flex: 1, fontSize: 13, color: isSelected ? '#fff' : 'rgba(255,255,255,0.55)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {slide.title}
                    </span>
                    <span style={{ fontSize: 10, padding: '2px 7px', border: `1px solid ${slideColor(slide.type)}33`, color: slideColor(slide.type), fontFamily: 'monospace', flexShrink: 0, opacity: 0.7 }}>
                      {slide.type}
                    </span>
                    {isCurrent && (
                      <span style={{ fontSize: 9, color: 'var(--yellow)', fontFamily: 'monospace', flexShrink: 0 }}>◀ ici</span>
                    )}
                  </button>
                )
              })}
            </div>
          )}

          {/* No match */}
          {query && matches.length === 0 && (
            <div style={{ padding: '14px 16px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
              <span className="mono" style={{ fontSize: 12, color: 'rgba(255,45,155,0.6)' }}>
                {isNum ? `slide ${query} introuvable — max ${slides.length}` : 'aucun titre correspondant'}
              </span>
            </div>
          )}

          {/* Footer shortcuts */}
          <div style={{ display: 'flex', gap: 20, padding: '8px 16px', borderTop: '1px solid rgba(255,255,255,0.04)', background: 'rgba(0,0,0,0.2)' }}>
            {[['↑↓', 'naviguer'], ['↵', 'aller'], ['Échap', 'fermer']].map(([key, label]) => (
              <span key={key} className="mono" style={{ fontSize: 9, color: 'rgba(255,255,255,0.2)', letterSpacing: '0.05em' }}>
                <span style={{ color: 'rgba(255,255,255,0.4)' }}>{key}</span> {label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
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
