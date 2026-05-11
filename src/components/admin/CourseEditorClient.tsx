'use client'
import { useState, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import type { Course, Slide, AppUser, Enrollment } from '@/types'
import { SlideList } from './SlideList'
import { SlideEditor } from './SlideEditor'
import { CourseSettings } from './CourseSettings'
import { AiAssistant } from './AiAssistant'
import { PresentationMode } from './PresentationMode'
import { AdminSlidePreview } from './AdminSlidePreview'
import {
  Settings, Layout, Bot, Play, Loader2,
  ChevronLeft, Globe, FileText, Upload,
  Users, BarChart2, Eye, EyeOff, CheckCircle2,
  Plus, X, TrendingUp, ExternalLink
} from 'lucide-react'
import Link from 'next/link'

type Tab = 'slides' | 'settings' | 'students' | 'analytics'

export function CourseEditorClient({
  course: initialCourse,
  initialSlides,
  students,
  enrollments: initialEnrollments,
}: {
  course: Course
  initialSlides: Slide[]
  students: Pick<AppUser, 'id' | 'full_name' | 'email'>[]
  enrollments: Enrollment[]
}) {
  const [course, setCourse] = useState(initialCourse)
  const [slides, setSlides] = useState(initialSlides)
  const [selectedSlide, setSelectedSlide] = useState<Slide | null>(initialSlides[0] || null)
  const [enrollments, setEnrollments] = useState(initialEnrollments)
  const [tab, setTab] = useState<Tab>('slides')
  const [aiOpen, setAiOpen] = useState(false)
  const [presentationMode, setPresentationMode] = useState(false)
  const [previewMode, setPreviewMode] = useState(false)
  const [saving, setSaving] = useState(false)
  const [importLoading, setImportLoading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const supabase = createClient()

  const updateSlideInList = useCallback((updated: Slide) => {
    setSlides(prev => prev.map(s => s.id === updated.id ? updated : s))
    setSelectedSlide(updated)
  }, [])

  const replaceSlideFromAI = useCallback(async (updated: Slide) => {
    setSlides(prev => prev.map(s => s.id === updated.id ? updated : s))
    setSelectedSlide(updated)
    await supabase.from('slides').update({
      type: updated.type, title: updated.title,
      content: updated.content, speaker_notes: updated.speaker_notes,
    }).eq('id', updated.id)
    toast.success('Slide remplacée ✨')
  }, [supabase])

  async function addSlide(type: Slide['type']) {
    const position = slides.length
    const { data, error } = await supabase.from('slides').insert({
      course_id: course.id, position, type,
      title: type === 'title' ? 'Nouvelle slide titre' : type === 'code' ? 'Exemple de code' : type === 'exercise' ? 'Exercice pratique' : type === 'resource' ? 'Ressources' : 'Nouveau concept',
      content: getDefaultContent(type),
      speaker_notes: '',
    }).select().single()
    if (error) { toast.error('Erreur ajout slide'); return }
    setSlides(prev => [...prev, data])
    setSelectedSlide(data)
    toast.success('Slide ajoutée')
  }

  async function deleteSlide(slideId: string) {
    await supabase.from('slides').delete().eq('id', slideId)
    const newSlides = slides.filter(s => s.id !== slideId)
    setSlides(newSlides)
    setSelectedSlide(newSlides[0] || null)
    toast.success('Slide supprimée')
  }

  async function reorderSlides(newSlides: Slide[]) {
    const reordered = newSlides.map((s, i) => ({ ...s, position: i }))
    setSlides(reordered)
    await Promise.all(reordered.map(s => supabase.from('slides').update({ position: s.position }).eq('id', s.id)))
  }

  async function publishToggle() {
    const newStatus = course.status === 'published' ? 'draft' : 'published'
    setSaving(true)
    const { error } = await supabase.from('courses').update({ status: newStatus }).eq('id', course.id)
    if (!error) {
      setCourse({ ...course, status: newStatus })
      toast.success(newStatus === 'published' ? 'Cours publié ✅' : 'Cours repassé en brouillon')
    }
    setSaving(false)
  }

  async function addSlideFromAI(slide: Partial<Slide>) {
    const { data, error } = await supabase.from('slides').insert({
      course_id: course.id, position: slides.length,
      type: slide.type || 'concept', title: slide.title || 'Slide IA',
      content: slide.content || {}, speaker_notes: slide.speaker_notes || '',
    }).select().single()
    if (!error) {
      setSlides(prev => [...prev, data])
      setSelectedSlide(data)
      toast.success('Slide générée par l\'IA ✨')
    }
  }

  async function handlePptxImport(file: File) {
    setImportLoading(true)
    const formData = new FormData()
    formData.append('file', file)
    formData.append('courseContext', JSON.stringify({ title: course.title, subject: course.subject, level: course.level }))
    try {
      const res = await fetch('/api/ai/import-pptx', { method: 'POST', body: formData })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Erreur import'); return }
      for (const slide of data.slides as Partial<Slide>[]) await addSlideFromAI(slide)
      toast.success(`${data.slides.length} slides importées depuis le PPTX ✨`)
    } catch {
      toast.error('Erreur lors de l\'import PPTX')
    } finally {
      setImportLoading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  if (presentationMode) {
    return <PresentationMode course={course} slides={slides} onClose={() => setPresentationMode(false)} />
  }

  const TABS: { id: Tab; icon: React.ReactNode; label: string }[] = [
    { id: 'slides',    icon: <Layout size={12} />,   label: 'SLIDES' },
    { id: 'settings',  icon: <Settings size={12} />, label: 'CONFIG' },
    { id: 'students',  icon: <Users size={12} />,    label: 'ACCÈS' },
    { id: 'analytics', icon: <BarChart2 size={12} />, label: 'STATS' },
  ]

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <div className="w-64 flex-shrink-0 border-r flex flex-col" style={{ borderColor: 'var(--border)', background: 'var(--bg2)' }}>
        {/* Course header */}
        <div className="px-4 py-3 border-b flex items-center gap-2" style={{ borderColor: 'var(--border)' }}>
          <Link href="/admin/courses" className="p-1 hover:opacity-70 transition-opacity">
            <ChevronLeft size={14} style={{ color: 'var(--muted)' }} />
          </Link>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-bold truncate">{course.title}</div>
            <span className={`badge badge-${course.status} mt-0.5 inline-block`}>{course.status}</span>
          </div>
        </div>

        {/* Tabs — 4-up grid */}
        <div className="grid grid-cols-4 border-b" style={{ borderColor: 'var(--border)' }}>
          {TABS.map(({ id, icon, label }) => (
            <button key={id} onClick={() => setTab(id)}
              className="py-2.5 flex flex-col items-center gap-0.5 transition-all"
              style={tab === id
                ? { color: 'var(--yellow)', borderBottom: '2px solid var(--yellow)', background: 'rgba(245,230,66,0.05)' }
                : { color: 'var(--muted)', borderBottom: '2px solid transparent' }}>
              {icon}
              <span style={{ fontSize: 8, letterSpacing: '0.08em', fontFamily: 'monospace' }}>{label}</span>
            </button>
          ))}
        </div>

        {tab === 'slides' && (
          <SlideList slides={slides} selected={selectedSlide} onSelect={slide => { setSelectedSlide(slide); setPreviewMode(false) }}
            onAdd={addSlide} onDelete={deleteSlide} onReorder={reorderSlides} />
        )}
        {tab === 'settings' && <CourseSettings course={course} onChange={setCourse} />}
        {tab === 'students' && (
          <StudentsTab courseId={course.id} students={students} enrollments={enrollments} onEnrollmentsChange={setEnrollments} />
        )}
        {tab === 'analytics' && (
          <AnalyticsTab enrollments={enrollments} students={students} slides={slides} />
        )}
      </div>

      {/* Main editor */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="flex items-center justify-between px-5 py-3 border-b flex-shrink-0" style={{ borderColor: 'var(--border)' }}>
          <div className="mono text-xs" style={{ color: 'var(--muted)' }}>
            {selectedSlide
              ? `slide ${slides.findIndex(s => s.id === selectedSlide.id) + 1} / ${slides.length} · ${selectedSlide.type}`
              : 'Aucune slide sélectionnée'}
          </div>
          <div className="flex items-center gap-2">
            <input ref={fileInputRef} type="file" accept=".pptx" className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) handlePptxImport(f) }} />

            <button onClick={() => fileInputRef.current?.click()} disabled={importLoading}
              className="flex items-center gap-2 px-3 py-1.5 border transition-all mono text-xs"
              style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
              {importLoading ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
              {importLoading ? 'IMPORT…' : 'PPTX'}
            </button>

            {selectedSlide && (
              <button onClick={() => setPreviewMode(v => !v)}
                className="flex items-center gap-2 px-3 py-1.5 border transition-all mono text-xs"
                style={previewMode
                  ? { borderColor: 'var(--cyan)', color: 'var(--cyan)', background: 'rgba(0,245,255,0.08)' }
                  : { borderColor: 'var(--border)', color: 'var(--muted)' }}>
                {previewMode ? <EyeOff size={12} /> : <Eye size={12} />}
                {previewMode ? 'ÉDITER' : 'APERÇU'}
              </button>
            )}

            <button onClick={() => setAiOpen(!aiOpen)}
              className="flex items-center gap-2 px-3 py-1.5 border transition-all mono text-xs"
              style={aiOpen ? { borderColor: 'var(--yellow)', color: 'var(--yellow)', background: 'rgba(245,230,66,0.08)' } : { borderColor: 'var(--border)', color: 'var(--muted)' }}>
              <Bot size={12} /> IA
            </button>

            <button onClick={() => setPresentationMode(true)}
              className="flex items-center gap-2 px-3 py-1.5 border transition-all mono text-xs"
              style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--cyan)'; e.currentTarget.style.color = 'var(--cyan)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--muted)' }}>
              <Play size={12} /> PRÉSENTER
            </button>

            <a href={`/presentation/${course.id}`} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-2 px-3 py-1.5 border transition-all mono text-xs"
              style={{ borderColor: 'var(--border)', color: 'var(--muted)', textDecoration: 'none' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--magenta)'; e.currentTarget.style.color = 'var(--magenta)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--muted)' }}
              title="Ouvrir la présentation dans un nouvel onglet">
              <ExternalLink size={12} />
            </a>

            <button onClick={publishToggle} disabled={saving}
              className="btn-primary rounded-none px-4 py-1.5 flex items-center gap-2 text-xs">
              {saving ? <Loader2 size={12} className="animate-spin" /> : course.status === 'published' ? <FileText size={12} /> : <Globe size={12} />}
              {course.status === 'published' ? 'DÉPUBLIER' : 'PUBLIER'}
            </button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          <div className={`flex-1 overflow-auto transition-all ${aiOpen ? 'w-1/2' : 'w-full'}`}>
            {selectedSlide ? (
              previewMode
                ? <AdminSlidePreview slide={selectedSlide} />
                : <SlideEditor key={`${selectedSlide.id}-${selectedSlide.type}`} slide={selectedSlide} onChange={updateSlideInList} />
            ) : (
              <div className="flex flex-col items-center justify-center h-full gap-4" style={{ color: 'var(--muted)' }}>
                <Layout size={40} style={{ opacity: 0.2 }} />
                <p className="text-sm">Sélectionne ou crée une slide</p>
              </div>
            )}
          </div>

          {aiOpen && (
            <div className="w-96 border-l flex-shrink-0 overflow-hidden" style={{ borderColor: 'var(--border)' }}>
              <AiAssistant course={course} currentSlide={selectedSlide} onUpdateSlide={replaceSlideFromAI} onAddSlide={addSlideFromAI} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Students tab ──────────────────────────────────────────────────────────────

function StudentsTab({ courseId, students, enrollments, onEnrollmentsChange }: {
  courseId: string
  students: Pick<AppUser, 'id' | 'full_name' | 'email'>[]
  enrollments: Enrollment[]
  onEnrollmentsChange: (e: Enrollment[]) => void
}) {
  const [addingId, setAddingId] = useState<string | null>(null)
  const enrolledIds = new Set(enrollments.map(e => e.student_id))
  const enrolled = students.filter(s => enrolledIds.has(s.id))
  const notEnrolled = students.filter(s => !enrolledIds.has(s.id))

  async function enroll(studentId: string) {
    setAddingId(studentId)
    const res = await fetch('/api/enrollments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ student_id: studentId, course_id: courseId })
    })
    const data = await res.json()
    if (data.error) { toast.error(data.error); setAddingId(null); return }
    const newEnrollment: Enrollment = {
      id: crypto.randomUUID(), student_id: studentId, course_id: courseId,
      progress: 0, last_slide_index: 0, completed: false,
      enrolled_at: new Date().toISOString(),
    }
    onEnrollmentsChange([...enrollments, newEnrollment])
    toast.success('Accès donné ✅')
    setAddingId(null)
  }

  async function unenroll(studentId: string) {
    const res = await fetch('/api/enrollments', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ student_id: studentId, course_id: courseId })
    })
    const data = await res.json()
    if (data.error) { toast.error(data.error); return }
    onEnrollmentsChange(enrollments.filter(e => e.student_id !== studentId))
    toast.success('Accès retiré')
  }

  const enrByStudent = Object.fromEntries(enrollments.map(e => [e.student_id, e]))

  return (
    <div className="flex flex-col flex-1 overflow-y-auto p-3 gap-2">
      {/* Enrolled */}
      {enrolled.length > 0 && (
        <>
          <div className="mono text-xs px-1 mb-1" style={{ color: 'var(--muted)', letterSpacing: '0.15em' }}>
            // INSCRITS ({enrolled.length})
          </div>
          {enrolled.map(s => {
            const e = enrByStudent[s.id]
            return (
              <div key={s.id} style={{ border: '1px solid rgba(245,230,66,0.2)', background: 'rgba(245,230,66,0.03)', padding: '10px 12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <div style={{ width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, background: 'rgba(245,230,66,0.1)', color: 'var(--yellow)', flexShrink: 0 }}>
                    {s.full_name?.[0]?.toUpperCase()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.full_name}</div>
                  </div>
                  {e?.completed && <CheckCircle2 size={12} style={{ color: 'var(--yellow)', flexShrink: 0 }} />}
                  <button onClick={() => unenroll(s.id)} style={{ color: 'rgba(255,45,155,0.6)', background: 'none', border: 'none', cursor: 'pointer', padding: 2, flexShrink: 0 }}>
                    <X size={11} />
                  </button>
                </div>
                {e && (
                  <div>
                    <div style={{ height: 3, background: 'rgba(255,255,255,0.07)' }}>
                      <div style={{ height: '100%', width: `${e.progress}%`, background: e.completed ? 'var(--yellow)' : 'var(--cyan)', transition: 'width 0.4s' }} />
                    </div>
                    <div className="mono" style={{ fontSize: 9, color: 'rgba(255,255,255,0.25)', marginTop: 3 }}>
                      {e.progress}% · slide {e.last_slide_index + 1}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </>
      )}

      {/* Not enrolled */}
      {notEnrolled.length > 0 && (
        <>
          <div className="mono text-xs px-1 mt-2 mb-1" style={{ color: 'var(--muted)', letterSpacing: '0.15em' }}>
            // NON INSCRITS ({notEnrolled.length})
          </div>
          {notEnrolled.map(s => (
            <button key={s.id} onClick={() => enroll(s.id)} disabled={addingId === s.id}
              className="flex items-center gap-2 p-3 border text-left transition-all w-full"
              style={{ borderColor: 'var(--border)' }}
              onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(0,245,255,0.3)'}
              onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}>
              <div style={{ width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, background: 'rgba(255,255,255,0.05)', color: 'var(--muted)', flexShrink: 0 }}>
                {s.full_name?.[0]?.toUpperCase()}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.full_name}</div>
              </div>
              {addingId === s.id
                ? <Loader2 size={11} className="animate-spin" style={{ color: 'var(--muted)', flexShrink: 0 }} />
                : <Plus size={11} style={{ color: 'rgba(0,245,255,0.5)', flexShrink: 0 }} />}
            </button>
          ))}
        </>
      )}

      {!students.length && (
        <p className="text-xs text-center py-4" style={{ color: 'var(--muted)' }}>Aucun étudiant encore</p>
      )}
    </div>
  )
}

// ── Analytics tab ─────────────────────────────────────────────────────────────

function AnalyticsTab({ enrollments, students, slides }: {
  enrollments: Enrollment[]
  students: Pick<AppUser, 'id' | 'full_name' | 'email'>[]
  slides: Slide[]
}) {
  const total = enrollments.length
  const completed = enrollments.filter(e => e.completed).length
  const avgProgress = total > 0 ? Math.round(enrollments.reduce((s, e) => s + e.progress, 0) / total) : 0
  const active = enrollments.filter(e => e.progress > 0 && !e.completed).length

  // Distribution buckets: 0%, 1-25%, 26-50%, 51-75%, 76-99%, 100%
  const buckets = [
    { label: '0%',    count: enrollments.filter(e => e.progress === 0).length },
    { label: '1-25',  count: enrollments.filter(e => e.progress > 0 && e.progress <= 25).length },
    { label: '26-50', count: enrollments.filter(e => e.progress > 25 && e.progress <= 50).length },
    { label: '51-75', count: enrollments.filter(e => e.progress > 50 && e.progress <= 75).length },
    { label: '76-99', count: enrollments.filter(e => e.progress >= 76 && e.progress < 100).length },
    { label: '100%',  count: completed },
  ]
  const maxBucket = Math.max(...buckets.map(b => b.count), 1)

  const studentById = Object.fromEntries(students.map(s => [s.id, s]))
  const ranked = [...enrollments].sort((a, b) => b.progress - a.progress).slice(0, 5)

  return (
    <div className="flex flex-col flex-1 overflow-y-auto p-4 gap-5">
      <div className="mono text-xs tracking-widest" style={{ color: 'var(--muted)' }}>// statistiques</div>

      {total === 0 ? (
        <p className="text-xs text-center py-6" style={{ color: 'var(--muted)' }}>Aucun étudiant inscrit</p>
      ) : (
        <>
          {/* Key stats */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {[
              { label: 'Inscrits',   value: total,       color: 'var(--cyan)',    icon: <Users size={11} /> },
              { label: 'En cours',   value: active,      color: 'var(--yellow)',  icon: <TrendingUp size={11} /> },
              { label: 'Terminés',   value: completed,   color: 'var(--magenta)', icon: <CheckCircle2 size={11} /> },
              { label: 'Moy.',       value: `${avgProgress}%`, color: '#a78bfa', icon: <BarChart2 size={11} /> },
            ].map(({ label, value, color, icon }) => (
              <div key={label} style={{ padding: '10px 12px', border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4, color }}>
                  {icon}
                  <span style={{ fontSize: 9, fontFamily: 'monospace', letterSpacing: '0.1em', color: 'var(--muted)' }}>{label.toUpperCase()}</span>
                </div>
                <div style={{ fontSize: 22, fontWeight: 900, lineHeight: 1, color }}>{value}</div>
              </div>
            ))}
          </div>

          {/* Avg progress bar */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span className="mono" style={{ fontSize: 9, color: 'var(--muted)', letterSpacing: '0.1em' }}>PROGRESSION MOYENNE</span>
              <span className="mono" style={{ fontSize: 9, color: 'var(--cyan)' }}>{avgProgress}%</span>
            </div>
            <div style={{ height: 4, background: 'rgba(255,255,255,0.06)' }}>
              <div style={{ height: '100%', width: `${avgProgress}%`, background: 'linear-gradient(90deg, var(--cyan), rgba(0,245,255,0.4))', transition: 'width 0.6s ease' }} />
            </div>
          </div>

          {/* Distribution chart */}
          <div>
            <div className="mono" style={{ fontSize: 9, color: 'var(--muted)', letterSpacing: '0.1em', marginBottom: 8 }}>DISTRIBUTION</div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 56 }}>
              {buckets.map(({ label, count }) => (
                <div key={label} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                  <span style={{ fontSize: 8, fontFamily: 'monospace', color: 'rgba(255,255,255,0.3)' }}>{count}</span>
                  <div style={{ width: '100%', height: `${Math.round((count / maxBucket) * 36) || 2}px`, background: label === '100%' ? 'var(--yellow)' : 'var(--cyan)', opacity: 0.6, minHeight: 2, transition: 'height 0.4s' }} />
                  <span style={{ fontSize: 7, fontFamily: 'monospace', color: 'rgba(255,255,255,0.2)' }}>{label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Top students */}
          {ranked.length > 0 && (
            <div>
              <div className="mono" style={{ fontSize: 9, color: 'var(--muted)', letterSpacing: '0.1em', marginBottom: 8 }}>TOP ÉTUDIANTS</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {ranked.map((e, i) => {
                  const s = studentById[e.student_id]
                  if (!s) return null
                  return (
                    <div key={e.student_id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 10, fontFamily: 'monospace', color: i === 0 ? 'var(--yellow)' : 'rgba(255,255,255,0.2)', width: 14 }}>
                        {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                      </span>
                      <span style={{ flex: 1, fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text)' }}>{s.full_name}</span>
                      {e.completed && <CheckCircle2 size={10} style={{ color: 'var(--yellow)', flexShrink: 0 }} />}
                      <span className="mono" style={{ fontSize: 9, color: 'var(--cyan)', minWidth: 28, textAlign: 'right' }}>{e.progress}%</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Slide count */}
          <div className="mono" style={{ fontSize: 9, color: 'rgba(255,255,255,0.15)', textAlign: 'center', marginTop: 'auto', paddingTop: 8 }}>
            {slides.length} slides · {total} inscrit{total > 1 ? 's' : ''}
          </div>
        </>
      )}
    </div>
  )
}

function getDefaultContent(type: Slide['type']) {
  const defaults: Record<string, object> = {
    title:    { overline: 'Module', subtitle: 'Description du cours', meta: [{ label: 'Niveau', value: 'Débutant' }] },
    concept:  { body: 'Explication du concept…', points: [{ icon: '💡', title: 'Point clé', desc: 'Description' }] },
    code:     { filename: 'example.js', code: '// Ton code ici\nconsole.log("Hello!")', language: 'javascript', note: '' },
    exercise: { level: 'Intermédiaire', duration: '20 min', steps: ['Étape 1', 'Étape 2'], tip: 'Conseil pratique' },
    resource: { resources: [{ type: 'Doc', title: 'MDN Web Docs', desc: 'Documentation officielle', url: 'https://developer.mozilla.org' }] },
    quote:    { quote: 'La citation ici…', author: 'Auteur' },
  }
  return defaults[type] || {}
}
