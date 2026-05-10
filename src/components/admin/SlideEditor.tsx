'use client'
import { useState, useEffect, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Slide, SlideContent } from '@/types'
import { toast } from 'sonner'
import { Loader2, Plus, Trash2 } from 'lucide-react'

export function SlideEditor({ slide, onChange }: {
  slide: Slide
  onChange: (s: Slide) => void
}) {
  const [local, setLocal] = useState(slide)
  const [saving, setSaving] = useState(false)
  const supabase = createClient()

  useEffect(() => { setLocal(slide) }, [slide.id])

  const save = useCallback(async (updated: Slide) => {
    setSaving(true)
    const { error } = await supabase.from('slides').update({
      title: updated.title,
      content: updated.content,
      speaker_notes: updated.speaker_notes,
    }).eq('id', updated.id)
    if (!error) onChange(updated)
    else toast.error('Erreur sauvegarde')
    setSaving(false)
  }, [])

  function update(field: keyof Slide, value: unknown) {
    const updated = { ...local, [field]: value }
    setLocal(updated)
    clearTimeout((window as unknown as Record<string, ReturnType<typeof setTimeout>>)._saveTimer)
    ;(window as unknown as Record<string, ReturnType<typeof setTimeout>>)._saveTimer = setTimeout(() => save(updated), 800)
  }

  function updateContent(key: keyof SlideContent, value: unknown) {
    update('content', { ...local.content, [key]: value })
  }

  return (
    <div className="flex flex-col h-full">
      {/* Saving indicator */}
      <div className="px-6 py-2 flex items-center justify-between border-b flex-shrink-0" style={{ borderColor: 'var(--border)' }}>
        <div className="mono text-xs" style={{ color: 'var(--muted)' }}>// éditeur de slide · {local.type}</div>
        {saving && <div className="flex items-center gap-1.5 mono text-xs" style={{ color: 'var(--muted)' }}>
          <Loader2 size={10} className="animate-spin" /> sauvegarde...
        </div>}
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {/* Title (all types) */}
        <div className="mb-5">
          <label className="mono text-xs tracking-wider block mb-2" style={{ color: 'var(--muted)' }}>TITRE DE LA SLIDE</label>
          <input className="input-neon rounded-none px-4 py-3 text-base font-bold w-full"
            value={local.title} onChange={e => update('title', e.target.value)} />
        </div>

        {/* Type-specific fields */}
        {local.type === 'title' && <TitleFields content={local.content} onChange={updateContent} />}
        {local.type === 'concept' && <ConceptFields content={local.content} onChange={updateContent} />}
        {local.type === 'code' && <CodeFields content={local.content} onChange={updateContent} />}
        {local.type === 'exercise' && <ExerciseFields content={local.content} onChange={updateContent} />}
        {local.type === 'resource' && <ResourceFields content={local.content} onChange={updateContent} />}
        {local.type === 'quote' && <QuoteFields content={local.content} onChange={updateContent} />}

        {/* Side interactive code panel — not for 'code' slides (they use their own code field) */}
        {local.type !== 'code' && (
          <SideCodeSection content={local.content} onChange={updateContent} />
        )}

        {/* Speaker notes */}
        <div className="mt-6 pt-5 border-t" style={{ borderColor: 'var(--border)' }}>
          <label className="mono text-xs tracking-wider block mb-2" style={{ color: 'var(--magenta)' }}>// NOTES FORMATEUR (privé)</label>
          <textarea className="input-neon rounded-none px-4 py-3 text-sm w-full resize-none"
            rows={3} placeholder="Notes pour toi uniquement — ne s'affiche pas aux étudiants"
            value={local.speaker_notes || ''} onChange={e => update('speaker_notes', e.target.value)} />
        </div>
      </div>
    </div>
  )
}

function SelectField({ value, onChange, options }: {
  value: string
  onChange: (v: string) => void
  options: string[]
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="input-neon rounded-none px-3 py-2 text-sm w-full"
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', textAlign: 'left', fontFamily: 'monospace' }}>
        <span style={{ color: 'var(--cyan)' }}>{value}</span>
        <span style={{ fontSize: 9, color: 'rgba(0,245,255,0.4)', marginLeft: 8 }}>{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 2px)', left: 0, right: 0, zIndex: 200,
          background: '#06060f',
          border: '1px solid rgba(0,245,255,0.2)',
          boxShadow: '0 12px 40px rgba(0,0,0,0.85)',
        }}>
          {options.map(opt => (
            <button
              key={opt}
              type="button"
              onClick={() => { onChange(opt); setOpen(false) }}
              style={{
                display: 'block', width: '100%', textAlign: 'left',
                padding: '8px 14px', fontSize: '0.8125rem', fontFamily: 'monospace',
                background: opt === value ? 'rgba(0,245,255,0.07)' : 'transparent',
                color: opt === value ? 'var(--cyan)' : 'rgba(255,255,255,0.6)',
                border: 'none', cursor: 'pointer',
                borderLeft: `2px solid ${opt === value ? 'var(--cyan)' : 'transparent'}`,
                transition: 'background 0.12s',
              }}
              onMouseEnter={e => { if (opt !== value) (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)' }}
              onMouseLeave={e => { if (opt !== value) (e.currentTarget as HTMLElement).style.background = 'transparent' }}>
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <label className="mono text-xs tracking-wider block mb-2" style={{ color: 'var(--muted)' }}>{label}</label>
      {children}
    </div>
  )
}

function TitleFields({ content, onChange }: { content: SlideContent; onChange: (k: keyof SlideContent, v: unknown) => void }) {
  return (
    <>
      <Field label="SURTITRE (overline)">
        <input className="input-neon rounded-none px-4 py-2.5 text-sm w-full"
          placeholder="ex: Module 3 · JavaScript"
          value={content.overline || ''} onChange={e => onChange('overline', e.target.value)} />
      </Field>
      <Field label="SOUS-TITRE">
        <textarea className="input-neon rounded-none px-4 py-2.5 text-sm w-full resize-none" rows={2}
          placeholder="Description ou objectifs du cours"
          value={content.subtitle || ''} onChange={e => onChange('subtitle', e.target.value)} />
      </Field>
      <Field label="MÉTA-INFOS (label : valeur)">
        {(content.meta || []).map((m, i) => (
          <div key={i} className="flex gap-2 mb-2">
            <input className="input-neon rounded-none px-3 py-2 text-sm flex-1"
              placeholder="Label" value={m.label}
              onChange={e => { const meta = [...(content.meta || [])]; meta[i] = { ...m, label: e.target.value }; onChange('meta', meta) }} />
            <input className="input-neon rounded-none px-3 py-2 text-sm flex-1"
              placeholder="Valeur" value={m.value}
              onChange={e => { const meta = [...(content.meta || [])]; meta[i] = { ...m, value: e.target.value }; onChange('meta', meta) }} />
            <button onClick={() => onChange('meta', (content.meta || []).filter((_, j) => j !== i))}
              className="p-2" style={{ color: 'var(--magenta)' }}><Trash2 size={12} /></button>
          </div>
        ))}
        <button onClick={() => onChange('meta', [...(content.meta || []), { label: '', value: '' }])}
          className="btn-ghost rounded-none px-3 py-1.5 text-xs flex items-center gap-1">
          <Plus size={10} /> Ajouter
        </button>
      </Field>
    </>
  )
}

function ConceptFields({ content, onChange }: { content: SlideContent; onChange: (k: keyof SlideContent, v: unknown) => void }) {
  return (
    <>
      <Field label="CORPS DU TEXTE">
        <textarea className="input-neon rounded-none px-4 py-3 text-sm w-full resize-none" rows={4}
          placeholder="Explication principale du concept..."
          value={content.body || ''} onChange={e => onChange('body', e.target.value)} />
      </Field>
      <Field label="POINTS CLÉS">
        {(content.points || []).map((p, i) => (
          <div key={i} className="mb-3 p-3 border" style={{ borderColor: 'var(--border)' }}>
            <div className="flex gap-2 mb-2">
              <input className="input-neon rounded-none px-2 py-1.5 text-sm w-12 text-center"
                placeholder="💡" value={p.icon}
                onChange={e => { const pts = [...(content.points || [])]; pts[i] = { ...p, icon: e.target.value }; onChange('points', pts) }} />
              <input className="input-neon rounded-none px-3 py-1.5 text-sm flex-1"
                placeholder="Titre du point" value={p.title}
                onChange={e => { const pts = [...(content.points || [])]; pts[i] = { ...p, title: e.target.value }; onChange('points', pts) }} />
              <button onClick={() => onChange('points', (content.points || []).filter((_, j) => j !== i))}
                className="p-1" style={{ color: 'var(--magenta)' }}><Trash2 size={12} /></button>
            </div>
            <input className="input-neon rounded-none px-3 py-1.5 text-sm w-full"
              placeholder="Description" value={p.desc}
              onChange={e => { const pts = [...(content.points || [])]; pts[i] = { ...p, desc: e.target.value }; onChange('points', pts) }} />
          </div>
        ))}
        <button onClick={() => onChange('points', [...(content.points || []), { icon: '💡', title: '', desc: '' }])}
          className="btn-ghost rounded-none px-3 py-1.5 text-xs flex items-center gap-1">
          <Plus size={10} /> Ajouter un point
        </button>
      </Field>
    </>
  )
}

function CodeFields({ content, onChange }: { content: SlideContent; onChange: (k: keyof SlideContent, v: unknown) => void }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-3 mb-4">
        <Field label="NOM DU FICHIER">
          <input className="input-neon rounded-none px-3 py-2 text-sm w-full"
            placeholder="example.js" value={content.filename || ''}
            onChange={e => onChange('filename', e.target.value)} />
        </Field>
        <Field label="LANGAGE">
          <SelectField
            value={content.language || 'javascript'}
            onChange={v => onChange('language', v)}
            options={['javascript', 'typescript', 'html', 'css', 'python', 'bash', 'json', 'sql']}
          />
        </Field>
      </div>
      <Field label="CODE">
        <textarea className="input-neon rounded-none px-4 py-3 text-sm w-full resize-none font-mono" rows={12}
          placeholder="// Ton code ici..."
          value={content.code || ''} onChange={e => onChange('code', e.target.value)} />
      </Field>
      <Field label="NOTE / AVERTISSEMENT">
        <input className="input-neon rounded-none px-3 py-2 text-sm w-full"
          placeholder="💡 Info importante sur ce code..."
          value={content.note || ''} onChange={e => onChange('note', e.target.value)} />
      </Field>
      <Field label="SOLUTION (révélée sur demande)">
        <textarea className="input-neon rounded-none px-4 py-3 text-sm w-full resize-none font-mono" rows={6}
          placeholder="// Code solution — visible uniquement si l'étudiant clique « Voir la solution »"
          value={content.solution || ''} onChange={e => onChange('solution', e.target.value)} />
      </Field>
      <Field label="TESTS AUTO-CORRECTION (JS/TS uniquement)">
        <textarea className="input-neon rounded-none px-4 py-3 text-sm w-full resize-none font-mono" rows={6}
          placeholder={"// Assertions exécutées contre le code de l'étudiant\nassert(typeof add === 'function', 'add doit exister')\nassert(add(1, 2) === 3, 'add(1,2) doit retourner 3')\n// ou avec expect :\n// expect(add(1,2)).toBe(3)"}
          value={content.tests || ''} onChange={e => onChange('tests', e.target.value)} />
      </Field>
    </>
  )
}

function ExerciseFields({ content, onChange }: { content: SlideContent; onChange: (k: keyof SlideContent, v: unknown) => void }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-3 mb-4">
        <Field label="NIVEAU">
          <SelectField
            value={content.level || 'Intermédiaire'}
            onChange={v => onChange('level', v)}
            options={['Débutant', 'Intermédiaire', 'Avancé']}
          />
        </Field>
        <Field label="DURÉE">
          <input className="input-neon rounded-none px-3 py-2 text-sm w-full"
            placeholder="20 min" value={content.duration || ''}
            onChange={e => onChange('duration', e.target.value)} />
        </Field>
      </div>
      <Field label="ÉTAPES">
        {(content.steps || []).map((step, i) => (
          <div key={i} className="flex gap-2 mb-2">
            <div className="w-6 h-8 flex items-center justify-center mono text-xs flex-shrink-0" style={{ color: 'var(--muted)' }}>{i + 1}</div>
            <input className="input-neon rounded-none px-3 py-2 text-sm flex-1"
              value={step} onChange={e => { const s = [...(content.steps || [])]; s[i] = e.target.value; onChange('steps', s) }} />
            <button onClick={() => onChange('steps', (content.steps || []).filter((_, j) => j !== i))}
              className="p-1" style={{ color: 'var(--magenta)' }}><Trash2 size={12} /></button>
          </div>
        ))}
        <button onClick={() => onChange('steps', [...(content.steps || []), ''])}
          className="btn-ghost rounded-none px-3 py-1.5 text-xs flex items-center gap-1">
          <Plus size={10} /> Ajouter étape
        </button>
      </Field>
      <Field label="CONSEIL (tip)">
        <input className="input-neon rounded-none px-3 py-2 text-sm w-full"
          placeholder="💡 Conseil pratique pour les étudiants..."
          value={content.tip || ''} onChange={e => onChange('tip', e.target.value)} />
      </Field>
    </>
  )
}

function ResourceFields({ content, onChange }: { content: SlideContent; onChange: (k: keyof SlideContent, v: unknown) => void }) {
  return (
    <Field label="RESSOURCES">
      {(content.resources || []).map((r, i) => (
        <div key={i} className="mb-3 p-3 border" style={{ borderColor: 'var(--border)' }}>
          <div className="flex gap-2 mb-2">
            <input className="input-neon rounded-none px-2 py-1.5 text-xs w-20"
              placeholder="Type" value={r.type}
              onChange={e => { const rs = [...(content.resources || [])]; rs[i] = { ...r, type: e.target.value }; onChange('resources', rs) }} />
            <input className="input-neon rounded-none px-3 py-1.5 text-sm flex-1"
              placeholder="Titre" value={r.title}
              onChange={e => { const rs = [...(content.resources || [])]; rs[i] = { ...r, title: e.target.value }; onChange('resources', rs) }} />
            <button onClick={() => onChange('resources', (content.resources || []).filter((_, j) => j !== i))}
              className="p-1" style={{ color: 'var(--magenta)' }}><Trash2 size={12} /></button>
          </div>
          <input className="input-neon rounded-none px-3 py-1.5 text-sm w-full mb-2"
            placeholder="Description" value={r.desc}
            onChange={e => { const rs = [...(content.resources || [])]; rs[i] = { ...r, desc: e.target.value }; onChange('resources', rs) }} />
          <input className="input-neon rounded-none px-3 py-1.5 text-sm w-full"
            placeholder="https://..." value={r.url}
            onChange={e => { const rs = [...(content.resources || [])]; rs[i] = { ...r, url: e.target.value }; onChange('resources', rs) }} />
        </div>
      ))}
      <button onClick={() => onChange('resources', [...(content.resources || []), { type: 'Doc', title: '', desc: '', url: '' }])}
        className="btn-ghost rounded-none px-3 py-1.5 text-xs flex items-center gap-1">
        <Plus size={10} /> Ajouter ressource
      </button>
    </Field>
  )
}

function QuoteFields({ content, onChange }: { content: SlideContent; onChange: (k: keyof SlideContent, v: unknown) => void }) {
  return (
    <>
      <Field label="CITATION">
        <textarea className="input-neon rounded-none px-4 py-3 text-sm w-full resize-none" rows={4}
          placeholder="La citation..." value={content.quote || ''}
          onChange={e => onChange('quote', e.target.value)} />
      </Field>
      <Field label="AUTEUR">
        <input className="input-neon rounded-none px-3 py-2 text-sm w-full"
          placeholder="— Nom de l'auteur" value={content.author || ''}
          onChange={e => onChange('author', e.target.value)} />
      </Field>
    </>
  )
}

function SideCodeSection({ content, onChange }: { content: SlideContent; onChange: (k: keyof SlideContent, v: unknown) => void }) {
  const hasCode = !!content.sideCode
  const LANGS = ['jquery', 'javascript', 'typescript', 'html', 'css', 'python', 'bash', 'json', 'sql']
  const lang = content.sideLanguage || 'jquery'
  const isJQuery = lang === 'jquery'

  return (
    <div className="mt-6 pt-5 border-t" style={{ borderColor: 'var(--border)' }}>
      <div className="flex items-center justify-between mb-3">
        <label className="mono text-xs tracking-wider" style={{ color: 'var(--cyan)' }}>// CODE INTERACTIF LATÉRAL (optionnel)</label>
        {hasCode && (
          <button onClick={() => { onChange('sideCode', ''); onChange('sideLanguage', ''); onChange('sideHtml', '') }}
            className="mono text-xs" style={{ color: 'var(--magenta)', background: 'none', border: 'none', cursor: 'pointer' }}>
            Supprimer
          </button>
        )}
      </div>
      {!hasCode ? (
        <button
          onClick={() => onChange('sideCode', '// code jQuery ici\n$("#btn").click(function() {\n  $("#app").text("Bonjour !")\n})')}
          className="btn-ghost rounded-none px-3 py-2 text-xs flex items-center gap-1 w-full justify-center"
          style={{ borderStyle: 'dashed', borderColor: 'rgba(0,245,255,0.2)', color: 'rgba(0,245,255,0.45)' }}>
          <Plus size={10} /> Ajouter un éditeur de code interactif sur le côté
        </button>
      ) : (
        <>
          <Field label="LANGAGE">
            <SelectField
              value={lang}
              onChange={v => onChange('sideLanguage', v)}
              options={LANGS}
            />
          </Field>

          {isJQuery && (
            <Field label="HTML DE BASE (structure de la page)">
              <textarea className="input-neon rounded-none px-4 py-3 text-sm w-full resize-none font-mono" rows={5}
                placeholder={'<div id="app">\n  <button id="btn">Cliquez !</button>\n  <p id="result"></p>\n</div>'}
                value={content.sideHtml || ''} onChange={e => onChange('sideHtml', e.target.value)} />
            </Field>
          )}

          <Field label={isJQuery ? 'CODE JQUERY' : 'CODE EXEMPLE'}>
            <textarea className="input-neon rounded-none px-4 py-3 text-sm w-full resize-none font-mono" rows={8}
              placeholder={isJQuery ? '// S\'exécute dans $(function(){ ... })\n$("#btn").click(function() {\n  ...\n})' : '// Votre code exemple ici...'}
              value={content.sideCode || ''} onChange={e => onChange('sideCode', e.target.value)} />
          </Field>
          <Field label="SOLUTION (optionnelle)">
            <textarea className="input-neon rounded-none px-4 py-3 text-sm w-full resize-none font-mono" rows={5}
              placeholder="// Code solution — visible sur demande"
              value={content.solution || ''} onChange={e => onChange('solution', e.target.value)} />
          </Field>
          {!isJQuery && (
            <Field label="TESTS AUTO-CORRECTION">
              <textarea className="input-neon rounded-none px-4 py-3 text-sm w-full resize-none font-mono" rows={5}
                placeholder={"assert(typeof fn === 'function', 'fn doit exister')\nexpect(fn(2)).toBe(4)"}
                value={content.tests || ''} onChange={e => onChange('tests', e.target.value)} />
            </Field>
          )}
        </>
      )}
    </div>
  )
}
