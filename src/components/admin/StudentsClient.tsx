'use client'
import { useState } from 'react'
import type { AppUser } from '@/types'
import { toast } from 'sonner'
import { Plus, Loader2, Trash2, Mail, Send, ChevronDown, ChevronUp, X, CheckCircle2 } from 'lucide-react'

interface EnrollmentRow {
  student_id: string
  course_id: string
  progress: number
  completed: boolean
  courses: { id: string; title: string; cover_color: string | null } | null
}

interface CourseOption {
  id: string
  title: string
  cover_color: string | null
  status: string
}

export function StudentsClient({ students: initial, enrollments: initialEnrollments, courses }: {
  students: AppUser[]
  enrollments: EnrollmentRow[]
  courses: CourseOption[]
}) {
  const [students, setStudents] = useState(initial)
  const [enrollments, setEnrollments] = useState(initialEnrollments)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ email: '', full_name: '' })
  const [loading, setLoading] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [addingTo, setAddingTo] = useState<string | null>(null) // student_id being enrolled
  const [selectedCourse, setSelectedCourse] = useState('')
  const [enrollLoading, setEnrollLoading] = useState(false)

  const enrollmentsByStudent = enrollments.reduce<Record<string, EnrollmentRow[]>>((acc, e) => {
    if (!acc[e.student_id]) acc[e.student_id] = []
    acc[e.student_id].push(e)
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

  async function enrollStudent(studentId: string) {
    if (!selectedCourse) return
    setEnrollLoading(true)
    const res = await fetch('/api/enrollments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ student_id: studentId, course_id: selectedCourse })
    })
    const data = await res.json()
    if (data.error) { toast.error(data.error); setEnrollLoading(false); return }
    const course = courses.find(c => c.id === selectedCourse)
    setEnrollments(prev => [...prev, {
      student_id: studentId,
      course_id: selectedCourse,
      progress: 0,
      completed: false,
      courses: course ? { id: course.id, title: course.title, cover_color: course.cover_color } : null,
    }])
    setAddingTo(null)
    setSelectedCourse('')
    setEnrollLoading(false)
    toast.success(`Inscrit dans "${course?.title}"`)
  }

  async function unenrollStudent(studentId: string, courseId: string, courseTitle: string) {
    if (!confirm(`Retirer cet étudiant de "${courseTitle}" ?`)) return
    const res = await fetch('/api/enrollments', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ student_id: studentId, course_id: courseId })
    })
    const data = await res.json()
    if (data.error) { toast.error(data.error); return }
    setEnrollments(prev => prev.filter(e => !(e.student_id === studentId && e.course_id === courseId)))
    toast.success('Inscription retirée')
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
        {students.map(student => {
          const studentEnrollments = enrollmentsByStudent[student.id] ?? []
          const isExpanded = expandedId === student.id
          const enrolledCourseIds = new Set(studentEnrollments.map(e => e.course_id))
          const availableCourses = courses.filter(c => !enrolledCourseIds.has(c.id))

          return (
            <div key={student.id} className="card-neon overflow-hidden">
              {/* Student row */}
              <div className="px-5 py-4 flex items-center gap-4">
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
                <div className="mono text-xs" style={{ color: 'var(--muted)' }}>
                  {studentEnrollments.length} cours
                </div>
                <div className="mono text-xs" style={{ color: 'var(--muted)' }}>
                  {new Date(student.created_at).toLocaleDateString('fr-FR')}
                </div>
                <button
                  onClick={() => setExpandedId(isExpanded ? null : student.id)}
                  className="p-2 transition-colors"
                  style={{ color: isExpanded ? 'var(--cyan)' : 'var(--muted)' }}>
                  {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
                <button onClick={() => deleteStudent(student.id, student.full_name)}
                  className="p-2 transition-opacity opacity-40 hover:opacity-100"
                  style={{ color: 'var(--magenta)' }}>
                  <Trash2 size={13} />
                </button>
              </div>

              {/* Expanded detail */}
              {isExpanded && (
                <div style={{ borderTop: '1px solid var(--border)', padding: '16px 20px', background: 'rgba(0,0,0,0.2)' }}>
                  <div className="mono text-xs mb-4" style={{ color: 'var(--muted)', letterSpacing: '0.15em' }}>// INSCRIPTIONS</div>

                  {studentEnrollments.length === 0 ? (
                    <p className="text-xs mb-4" style={{ color: 'var(--muted)' }}>Aucune inscription.</p>
                  ) : (
                    <div className="flex flex-col gap-2 mb-4">
                      {studentEnrollments.map(e => {
                        const c = e.courses
                        if (!c) return null
                        return (
                          <div key={e.course_id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
                            <div style={{ width: 3, height: 32, flexShrink: 0, background: c.cover_color || 'var(--cyan)', opacity: 0.7 }} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.title}</div>
                              <div style={{ height: 3, background: 'rgba(255,255,255,0.07)', width: '100%', maxWidth: 200, position: 'relative' }}>
                                <div style={{ height: '100%', width: `${e.progress}%`, background: e.completed ? 'var(--yellow)' : 'var(--cyan)', transition: 'width 0.4s' }} />
                              </div>
                            </div>
                            <span className="mono" style={{ fontSize: 11, color: e.completed ? 'var(--yellow)' : 'var(--cyan)', minWidth: 36, textAlign: 'right' }}>
                              {e.completed ? <CheckCircle2 size={14} style={{ display: 'inline' }} /> : `${e.progress}%`}
                            </span>
                            <button
                              onClick={() => unenrollStudent(student.id, e.course_id, c.title)}
                              className="p-1 opacity-30 hover:opacity-100 transition-opacity"
                              style={{ color: 'var(--magenta)' }}
                              title="Retirer du cours">
                              <X size={12} />
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {/* Add to course */}
                  {addingTo === student.id ? (
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <select
                        value={selectedCourse}
                        onChange={e => setSelectedCourse(e.target.value)}
                        className="input-neon rounded-none px-3 py-2 text-xs flex-1"
                        style={{ background: 'var(--bg)', color: 'var(--text)' }}>
                        <option value="">— choisir un cours —</option>
                        {availableCourses.map(c => (
                          <option key={c.id} value={c.id}>{c.title}</option>
                        ))}
                      </select>
                      <button
                        onClick={() => enrollStudent(student.id)}
                        disabled={!selectedCourse || enrollLoading}
                        className="btn-primary rounded-none px-4 py-2 text-xs flex items-center gap-1.5 disabled:opacity-40">
                        {enrollLoading ? <Loader2 size={11} className="animate-spin" /> : <Plus size={11} />}
                        Inscrire
                      </button>
                      <button onClick={() => { setAddingTo(null); setSelectedCourse('') }}
                        className="btn-ghost rounded-none px-3 py-2 text-xs">Annuler</button>
                    </div>
                  ) : (
                    availableCourses.length > 0 && (
                      <button
                        onClick={() => { setAddingTo(student.id); setSelectedCourse('') }}
                        className="btn-ghost rounded-none px-4 py-2 text-xs flex items-center gap-2"
                        style={{ borderColor: 'rgba(0,245,255,0.2)', color: 'var(--cyan)' }}>
                        <Plus size={11} /> Inscrire dans un cours
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          )
        })}

        {!students.length && (
          <div className="card-neon p-12 text-center" style={{ color: 'var(--muted)' }}>
            <p>Aucun étudiant. Crée leur compte ci-dessus.</p>
          </div>
        )}
      </div>
    </div>
  )
}
