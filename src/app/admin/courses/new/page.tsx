'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2, Wand2, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

const COLORS = ['#F5E642','#FF2D9B','#00F5FF','#a78bfa','#fb923c','#34d399']
const LEVELS = ['Débutant', 'Intermédiaire', 'Avancé']

export default function NewCoursePage() {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [subject, setSubject] = useState('')
  const [level, setLevel] = useState('Débutant')
  const [duration, setDuration] = useState(60)
  const [color, setColor] = useState('#F5E642')
  const [tags, setTags] = useState('')
  const [loading, setLoading] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  async function generateWithAI() {
    if (!title && !subject) { toast.error('Entre un titre ou sujet d\'abord'); return }
    setAiLoading(true)
    try {
      const res = await fetch('/api/ai/generate-course-meta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, subject })
      })
      const data = await res.json()
      if (data.description) setDescription(data.description)
      if (data.tags) setTags(data.tags.join(', '))
      if (data.level) setLevel(data.level)
      if (data.duration) setDuration(data.duration)
      toast.success('Métadonnées générées par l\'IA ✨')
    } catch {
      toast.error('Erreur IA')
    } finally {
      setAiLoading(false)
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) { toast.error('Le titre est requis'); return }
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    const { data, error } = await supabase.from('courses').insert({
      title, description, subject, level,
      duration_minutes: duration,
      cover_color: color,
      tags: tags.split(',').map(t => t.trim()).filter(Boolean),
      author_id: user!.id,
      status: 'draft',
    }).select().single()

    if (error) { toast.error(error.message); setLoading(false); return }

    // Create default title slide
    await supabase.from('slides').insert({
      course_id: data.id,
      position: 0,
      type: 'title',
      title: title,
      content: {
        overline: subject || 'Cours',
        subtitle: description || '',
        meta: [
          { label: 'Niveau', value: level },
          { label: 'Durée', value: `${duration} min` },
        ]
      },
      speaker_notes: 'Slide d\'introduction. Présenter le plan du cours.'
    })

    toast.success('Cours créé ! Ajoute tes slides maintenant.')
    router.push(`/admin/courses/${data.id}`)
  }

  return (
    <div className="p-8 max-w-2xl">
      <div className="flex items-center gap-3 mb-8">
        <Link href="/admin/courses" className="btn-ghost rounded-none p-2"><ArrowLeft size={14} /></Link>
        <div>
          <div className="mono text-xs tracking-widest mb-1" style={{ color: 'var(--muted)' }}>// nouveau cours</div>
          <h1 className="text-2xl font-extrabold">Créer un cours</h1>
        </div>
      </div>

      <form onSubmit={handleCreate} className="flex flex-col gap-5">
        {/* Title */}
        <div className="flex flex-col gap-2">
          <label className="mono text-xs tracking-wider" style={{ color: 'var(--muted)' }}>TITRE DU COURS *</label>
          <input className="input-neon rounded-none px-4 py-3 text-base font-bold w-full"
            placeholder="ex: JavaScript — DOM Manipulation"
            value={title} onChange={e => setTitle(e.target.value)} required />
        </div>

        {/* Subject */}
        <div className="flex flex-col gap-2">
          <label className="mono text-xs tracking-wider" style={{ color: 'var(--muted)' }}>MATIÈRE / MODULE</label>
          <input className="input-neon rounded-none px-4 py-3 text-sm w-full"
            placeholder="ex: JavaScript, CSS Avancé, React..."
            value={subject} onChange={e => setSubject(e.target.value)} />
        </div>

        {/* AI Button */}
        <button type="button" onClick={generateWithAI} disabled={aiLoading}
          className="flex items-center gap-3 px-5 py-3 border transition-all"
          style={{ borderColor: 'rgba(245,230,66,0.3)', background: 'rgba(245,230,66,0.05)', color: 'var(--yellow)' }}>
          {aiLoading ? <Loader2 size={14} className="animate-spin" /> : <Wand2 size={14} />}
          <span className="mono text-xs tracking-wider">
            {aiLoading ? 'GÉNÉRATION EN COURS...' : 'GÉNÉRER AVEC CLAUDE ✨'}
          </span>
        </button>

        {/* Description */}
        <div className="flex flex-col gap-2">
          <label className="mono text-xs tracking-wider" style={{ color: 'var(--muted)' }}>DESCRIPTION</label>
          <textarea className="input-neon rounded-none px-4 py-3 text-sm w-full resize-none"
            rows={3} placeholder="Objectifs pédagogiques, ce que les étudiants vont apprendre..."
            value={description} onChange={e => setDescription(e.target.value)} />
        </div>

        {/* Level & Duration */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-2">
            <label className="mono text-xs tracking-wider" style={{ color: 'var(--muted)' }}>NIVEAU</label>
            <select className="input-neon rounded-none px-4 py-3 text-sm w-full"
              value={level} onChange={e => setLevel(e.target.value)}>
              {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label className="mono text-xs tracking-wider" style={{ color: 'var(--muted)' }}>DURÉE (min)</label>
            <input type="number" className="input-neon rounded-none px-4 py-3 text-sm w-full"
              value={duration} onChange={e => setDuration(Number(e.target.value))} min={15} max={480} />
          </div>
        </div>

        {/* Tags */}
        <div className="flex flex-col gap-2">
          <label className="mono text-xs tracking-wider" style={{ color: 'var(--muted)' }}>TAGS (séparés par virgule)</label>
          <input className="input-neon rounded-none px-4 py-3 text-sm w-full"
            placeholder="javascript, dom, events, frontend"
            value={tags} onChange={e => setTags(e.target.value)} />
        </div>

        {/* Color */}
        <div className="flex flex-col gap-2">
          <label className="mono text-xs tracking-wider" style={{ color: 'var(--muted)' }}>COULEUR DE COUVERTURE</label>
          <div className="flex gap-3">
            {COLORS.map(c => (
              <button type="button" key={c} onClick={() => setColor(c)}
                className="w-8 h-8 flex-shrink-0 transition-all"
                style={{
                  background: c,
                  boxShadow: color === c ? `0 0 12px ${c}` : 'none',
                  transform: color === c ? 'scale(1.15)' : 'scale(1)',
                  outline: color === c ? `2px solid ${c}` : 'none',
                  outlineOffset: 2,
                }} />
            ))}
          </div>
        </div>

        {/* Submit */}
        <div className="flex gap-3 mt-2 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
          <button type="submit" disabled={loading}
            className="btn-primary rounded-none px-6 py-3 flex items-center gap-2">
            {loading && <Loader2 size={14} className="animate-spin" />}
            {loading ? 'CRÉATION...' : 'CRÉER LE COURS →'}
          </button>
          <Link href="/admin/courses" className="btn-ghost rounded-none px-5 py-3">Annuler</Link>
        </div>
      </form>
    </div>
  )
}
