'use client'
import type { Slide } from '@/types'

export function AdminSlidePreview({ slide }: { slide: Slide }) {
  const c = slide.content

  return (
    <div className="grid-bg" style={{ minHeight: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '3vw 6vw' }}>
      <div style={{ position: 'absolute', top: 12, left: 16 }}>
        <span className="mono" style={{ fontSize: 9, letterSpacing: '0.2em', color: 'rgba(255,255,255,0.15)' }}>APERÇU ÉTUDIANT</span>
      </div>

      {slide.type === 'title' && (
        <div className="max-w-3xl w-full">
          {c.overline && <div className="mono text-xs tracking-widest mb-5" style={{ color: 'var(--magenta)' }}>// {c.overline}</div>}
          <h1 className="font-extrabold tracking-tight mb-8" style={{ fontSize: 'clamp(2rem,4vw,3.5rem)', lineHeight: 0.95, color: 'var(--cyan)' }}>{slide.title}</h1>
          {c.subtitle && <p className="text-lg leading-relaxed mb-8" style={{ color: 'var(--muted)' }}>{c.subtitle}</p>}
          {c.meta && (
            <div className="flex gap-8">
              {c.meta.map((m, i) => (
                <div key={i}>
                  <div className="mono text-xs mb-1" style={{ color: 'var(--muted)' }}>{m.label}</div>
                  <div className="font-bold">{m.value}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {slide.type === 'concept' && (
        <div className="max-w-3xl w-full">
          <div className="mono text-xs tracking-widest mb-3" style={{ color: 'var(--yellow)' }}>// Concept</div>
          <h2 className="text-3xl font-extrabold mb-6" style={{ color: 'var(--yellow)' }}>{slide.title}</h2>
          {c.body && <p className="text-base leading-loose mb-8" style={{ color: '#c0c0d8' }}>{c.body}</p>}
          {c.points && (
            <div className="flex flex-col gap-3">
              {c.points.map((p, i) => (
                <div key={i} className="flex gap-4 p-4 border" style={{ borderColor: 'var(--border)', background: 'var(--glass)' }}>
                  <span className="text-xl">{p.icon}</span>
                  <div>
                    <div className="font-bold mb-1">{p.title}</div>
                    <div className="text-sm" style={{ color: 'var(--muted)' }}>{p.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {slide.type === 'code' && (
        <div className="w-full max-w-4xl">
          <div className="mono text-xs tracking-widest mb-2" style={{ color: 'var(--cyan)' }}>// CODE</div>
          <h2 className="text-2xl font-extrabold mb-5" style={{ color: 'var(--cyan)' }}>{slide.title}</h2>
          {c.code && (
            <div style={{ border: '1px solid rgba(0,245,255,0.15)', background: 'rgba(0,10,20,0.8)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderBottom: '1px solid rgba(0,245,255,0.08)', background: 'rgba(0,245,255,0.03)' }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#ff5f57' }} />
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#febc2e' }} />
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#28c840' }} />
                <span className="mono" style={{ fontSize: 11, color: 'rgba(0,245,255,0.4)', marginLeft: 8 }}>{c.filename || 'code'}</span>
              </div>
              <pre style={{ padding: '20px 24px', fontSize: '0.875rem', lineHeight: 1.8, color: '#b0d4ff', overflowX: 'auto', margin: 0, fontFamily: 'monospace' }}>{c.code}</pre>
            </div>
          )}
          {c.note && <p className="mt-4 text-sm border-l-2 pl-3" style={{ borderColor: 'var(--cyan)', color: 'rgba(0,245,255,0.7)' }}>💡 {c.note}</p>}
        </div>
      )}

      {slide.type === 'exercise' && (
        <div className="max-w-2xl w-full">
          <div className="mono text-xs tracking-widest mb-3" style={{ color: 'var(--magenta)' }}>// Exercice</div>
          <h2 className="text-2xl font-extrabold mb-4" style={{ color: 'var(--magenta)' }}>{slide.title}</h2>
          <div className="flex gap-3 mb-6">
            {c.level && <span className="mono text-xs px-3 py-1 border" style={{ borderColor: 'var(--magenta)', color: 'var(--magenta)' }}>{c.level}</span>}
            {c.duration && <span className="mono text-xs self-center" style={{ color: 'var(--muted)' }}>⏱ {c.duration}</span>}
          </div>
          {c.steps && (
            <div className="flex flex-col gap-2">
              {c.steps.map((step, i) => (
                <div key={i} className="flex items-center gap-4 p-3 border" style={{ borderColor: 'rgba(255,45,155,0.15)', background: 'rgba(255,45,155,0.03)' }}>
                  <div className="w-6 h-6 border flex items-center justify-center flex-shrink-0" style={{ borderColor: 'rgba(255,45,155,0.35)' }}>
                    <span style={{ fontSize: 10, color: 'rgba(255,45,155,0.5)' }}>{i + 1}</span>
                  </div>
                  <span className="text-sm">{step}</span>
                </div>
              ))}
            </div>
          )}
          {c.tip && <p className="mt-5 text-sm border-l-2 pl-3" style={{ borderColor: 'var(--magenta)', color: '#a080a0' }}>💡 {c.tip}</p>}
        </div>
      )}

      {slide.type === 'resource' && (
        <div className="max-w-3xl w-full">
          <div className="mono text-xs tracking-widest mb-3" style={{ color: 'var(--muted)' }}>// Ressources</div>
          <h2 className="text-2xl font-extrabold mb-6">{slide.title}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {c.resources?.map((r, i) => (
              <div key={i} className="flex flex-col p-4 border" style={{ borderColor: 'var(--border)', background: 'var(--glass)' }}>
                <span className="mono text-xs mb-2" style={{ color: 'var(--muted)' }}>{r.type}</span>
                <span className="font-bold mb-1">{r.title}</span>
                <span className="text-xs mb-3" style={{ color: 'var(--muted)' }}>{r.desc}</span>
                <span className="mono text-xs" style={{ color: 'var(--yellow)' }}>{r.url.replace('https://', '')} →</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {slide.type === 'quote' && (
        <div className="max-w-2xl w-full flex flex-col py-12">
          <div className="text-6xl mb-6" style={{ color: 'var(--yellow)', opacity: 0.2 }}>"</div>
          <p className="text-2xl leading-relaxed italic mb-6" style={{ color: 'var(--text)' }}>{c.quote}</p>
          {c.author && <p className="mono text-sm" style={{ color: 'var(--muted)' }}>— {c.author}</p>}
        </div>
      )}

      {slide.speaker_notes && (
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '10px 20px', background: 'rgba(245,230,66,0.05)', borderTop: '1px solid rgba(245,230,66,0.12)' }}>
          <span className="mono" style={{ fontSize: 10, color: 'rgba(245,230,66,0.5)', letterSpacing: '0.1em' }}>NOTE · </span>
          <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>{slide.speaker_notes}</span>
        </div>
      )}
    </div>
  )
}
