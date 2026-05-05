'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Course } from '@/types'
import { toast } from 'sonner'
import { Loader2, Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'

const COLORS = ['#F5E642','#FF2D9B','#00F5FF','#a78bfa','#fb923c','#34d399']

export function CourseSettings({ course, onChange }: { course: Course; onChange: (c: Course) => void }) {
  const [local, setLocal] = useState(course)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const supabase = createClient()
  const router = useRouter()

  async function save() {
    setSaving(true)
    const { data, error } = await supabase.from('courses').update({
      title: local.title,
      description: local.description,
      subject: local.subject,
      level: local.level,
      duration_minutes: local.duration_minutes,
      cover_color: local.cover_color,
      tags: local.tags,
    }).eq('id', local.id).select().single()
    if (error) toast.error(error.message)
    else { onChange(data); toast.success('Cours mis à jour ✅') }
    setSaving(false)
  }

  async function deleteCourse() {
    if (!confirm('Supprimer ce cours et toutes ses slides ? Cette action est irréversible.')) return
    setDeleting(true)
    await supabase.from('courses').delete().eq('id', local.id)
    toast.success('Cours supprimé')
    router.push('/admin/courses')
  }

  return (
    <div className="flex flex-col flex-1 overflow-y-auto p-4 gap-4">
      <div className="mono text-xs tracking-widest mb-1" style={{ color: 'var(--muted)' }}>// paramètres du cours</div>

      <div>
        <label className="mono text-xs block mb-1.5" style={{ color: 'var(--muted)' }}>TITRE</label>
        <input className="input-neon rounded-none px-3 py-2 text-sm w-full"
          value={local.title} onChange={e => setLocal({ ...local, title: e.target.value })} />
      </div>
      <div>
        <label className="mono text-xs block mb-1.5" style={{ color: 'var(--muted)' }}>MATIÈRE</label>
        <input className="input-neon rounded-none px-3 py-2 text-sm w-full"
          value={local.subject || ''} onChange={e => setLocal({ ...local, subject: e.target.value })} />
      </div>
      <div>
        <label className="mono text-xs block mb-1.5" style={{ color: 'var(--muted)' }}>DESCRIPTION</label>
        <textarea className="input-neon rounded-none px-3 py-2 text-sm w-full resize-none" rows={3}
          value={local.description || ''} onChange={e => setLocal({ ...local, description: e.target.value })} />
      </div>
      <div>
        <label className="mono text-xs block mb-1.5" style={{ color: 'var(--muted)' }}>NIVEAU</label>
        <select className="input-neon rounded-none px-3 py-2 text-sm w-full"
          value={local.level || ''} onChange={e => setLocal({ ...local, level: e.target.value })}>
          {['Débutant', 'Intermédiaire', 'Avancé'].map(l => <option key={l}>{l}</option>)}
        </select>
      </div>
      <div>
        <label className="mono text-xs block mb-1.5" style={{ color: 'var(--muted)' }}>DURÉE (min)</label>
        <input type="number" className="input-neon rounded-none px-3 py-2 text-sm w-full"
          value={local.duration_minutes || 60} onChange={e => setLocal({ ...local, duration_minutes: Number(e.target.value) })} />
      </div>
      <div>
        <label className="mono text-xs block mb-1.5" style={{ color: 'var(--muted)' }}>COULEUR</label>
        <div className="flex gap-2">
          {COLORS.map(c => (
            <button key={c} type="button" onClick={() => setLocal({ ...local, cover_color: c })}
              className="w-6 h-6 flex-shrink-0"
              style={{ background: c, boxShadow: local.cover_color === c ? `0 0 8px ${c}` : 'none',
                outline: local.cover_color === c ? `2px solid ${c}` : 'none', outlineOffset: 2 }} />
          ))}
        </div>
      </div>

      <button onClick={save} disabled={saving}
        className="btn-primary rounded-none py-2.5 flex items-center justify-center gap-2 text-xs mt-auto">
        {saving ? <Loader2 size={12} className="animate-spin" /> : null}
        {saving ? 'SAUVEGARDE...' : 'SAUVEGARDER'}
      </button>

      <button onClick={deleteCourse} disabled={deleting}
        className="btn-danger rounded-none py-2 flex items-center justify-center gap-2 text-xs">
        <Trash2 size={11} /> SUPPRIMER LE COURS
      </button>
    </div>
  )
}
