'use client'
import { useState } from 'react'
import type { AppUser } from '@/types'
import { toast } from 'sonner'
import { Plus, Loader2, Trash2, Mail, BookOpen, Send } from 'lucide-react'

export function StudentsClient({ students: initial, enrollments }: {
  students: AppUser[]
  enrollments: { student_id: string; courses: { title: string } | null }[]
}) {
  const [students, setStudents] = useState(initial)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ email: '', full_name: '' })
  const [loading, setLoading] = useState(false)

  const enrollmentsByStudent = enrollments.reduce<Record<string, string[]>>((acc, e) => {
    if (!acc[e.student_id]) acc[e.student_id] = []
    if (e.courses?.title) acc[e.student_id].push(e.courses.title)
    return acc
  }, {})

  async function inviteStudent(e: React.FormEvent) {
    e.preventDefault()
    if (!form.email || !form.full_name) { toast.error('Email et nom requis'); return }
    setLoading(true)
    const res = await fetch('/api/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    })
    const data = await res.json()
    if (data.error) { toast.error(data.error); setLoading(false); return }
    toast.success(`Invitation envoyée à ${form.email} 📧`)
    setForm({ email: '', full_name: '' })
    setShowForm(false)
    window.location.reload()
  }

  async function deleteStudent(userId: string, name: string) {
    if (!confirm(`Supprimer le compte de ${name} ? Cette action est irréversible.`)) return
    const res = await fetch('/api/students', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId })
    })
    const data = await res.json()
    if (data.error) { toast.error(data.error); return }
    setStudents(prev => prev.filter(s => s.id !== userId))
    toast.success('Compte supprimé')
  }

  return (
    <div className="p-8">
      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="mono text-xs tracking-widest mb-2" style={{ color: 'var(--muted)' }}>// gestion des étudiants</div>
          <h1 className="text-3xl font-extrabold tracking-tight">Mes étudiants</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>{students.length} compte{students.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => setShowForm(!showForm)}
          className="btn-primary rounded-none px-5 py-3 flex items-center gap-2">
          <Plus size={14} /> Inviter un étudiant
        </button>
      </div>

      {/* Invite form */}
      {showForm && (
        <div className="card-neon p-6 mb-6 max-w-md">
          <div className="mono text-xs tracking-widest mb-1" style={{ color: 'var(--yellow)' }}>// inviter un étudiant</div>
          <p className="text-xs mb-5" style={{ color: 'var(--muted)' }}>
            L&apos;étudiant recevra un mail avec un lien pour activer son compte et choisir son mot de passe.
          </p>
          <form onSubmit={inviteStudent} className="flex flex-col gap-4">
            <div>
              <label className="mono text-xs block mb-1.5" style={{ color: 'var(--muted)' }}>NOM COMPLET</label>
              <input
                className="input-neon rounded-none px-3 py-2.5 text-sm w-full"
                placeholder="Prénom Nom"
                value={form.full_name}
                onChange={e => setForm({ ...form, full_name: e.target.value })}
                autoFocus
              />
            </div>
            <div>
              <label className="mono text-xs block mb-1.5" style={{ color: 'var(--muted)' }}>EMAIL</label>
              <input
                type="email"
                className="input-neon rounded-none px-3 py-2.5 text-sm w-full"
                placeholder="etudiant@email.com"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={loading}
                className="btn-primary rounded-none px-5 py-2.5 flex items-center gap-2 text-xs">
                {loading ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
                {loading ? 'ENVOI...' : 'ENVOYER L\'INVITATION'}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-ghost rounded-none px-4 py-2.5 text-xs">Annuler</button>
            </div>
          </form>
        </div>
      )}

      {/* Students list */}
      <div className="flex flex-col gap-2">
        {students.map(student => (
          <div key={student.id} className="card-neon px-5 py-4 flex items-center gap-4">
            <div className="w-10 h-10 flex items-center justify-center font-bold flex-shrink-0"
              style={{ background: 'rgba(255,45,155,0.12)', color: 'var(--magenta)', border: '1px solid rgba(255,45,155,0.2)' }}>
              {student.full_name?.[0]?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-semibold">{student.full_name}</div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Mail size={10} style={{ color: 'var(--muted)' }} />
                <span className="text-xs" style={{ color: 'var(--muted)' }}>{student.email}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <BookOpen size={12} style={{ color: 'var(--muted)' }} />
              <span className="mono text-xs" style={{ color: 'var(--muted)' }}>
                {(enrollmentsByStudent[student.id] || []).length} cours
              </span>
            </div>
            <div className="mono text-xs" style={{ color: 'var(--muted)' }}>
              {new Date(student.created_at).toLocaleDateString('fr-FR')}
            </div>
            <button onClick={() => deleteStudent(student.id, student.full_name)}
              className="p-2 transition-opacity opacity-40 hover:opacity-100"
              style={{ color: 'var(--magenta)' }}>
              <Trash2 size={13} />
            </button>
          </div>
        ))}
        {!students.length && (
          <div className="card-neon p-12 text-center" style={{ color: 'var(--muted)' }}>
            <p>Aucun étudiant. Crée leur compte ci-dessus.</p>
          </div>
        )}
      </div>
    </div>
  )
}
