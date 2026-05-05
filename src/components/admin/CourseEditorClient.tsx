'use client'
import { useState, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import type { Course, Slide, AppUser } from '@/types'
import { SlideList } from './SlideList'
import { SlideEditor } from './SlideEditor'
import { CourseSettings } from './CourseSettings'
import { AiAssistant } from './AiAssistant'
import { PresentationMode } from './PresentationMode'
import {
  Settings, Layout, Bot, Play, Eye, Loader2,
  ChevronLeft, Globe, FileText, Upload
} from 'lucide-react'
import Link from 'next/link'

type Tab = 'slides' | 'settings' | 'students'

export function CourseEditorClient({
  course: initialCourse,
  initialSlides,
  students,
  enrolledIds,
}: {
  course: Course
  initialSlides: Slide[]
  students: Pick<AppUser, 'id' | 'full_name' | 'email'>[]
  enrolledIds: string[]
}) {
  const [course, setCourse] = useState(initialCourse)
  const [slides, setSlides] = useState(initialSlides)
  const [selectedSlide, setSelectedSlide] = useState<Slide | null>(initialSlides[0] || null)
  const [tab, setTab] = useState<Tab>('slides')
  const [aiOpen, setAiOpen] = useState(false)
  const [presentationMode, setPresentationMode] = useState(false)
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
      type: updated.type,
      title: updated.title,
      content: updated.content,
      speaker_notes: updated.speaker_notes,
    }).eq('id', updated.id)
    toast.success('Slide remplacée ✨')
  }, [supabase])

  async function addSlide(type: Slide['type']) {
    const position = slides.length
    const { data, error } = await supabase.from('slides').insert({
      course_id: course.id,
      position,
      type,
      title: type === 'title' ? 'Nouvelle slide titre' : type === 'code' ? 'Exemple de code' : type === 'exercise' ? 'Exercice pratique' : type === 'resource' ? 'Ressources' : 'Nouveau concept',
      content: getDefaultContent(type),
      speaker_notes: '',
    }).select().single()
    if (error) { toast.error('Erreur ajout slide'); return }
    const newSlides = [...slides, data]
    setSlides(newSlides)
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
    const updates = reordered.map(s => supabase.from('slides').update({ position: s.position }).eq('id', s.id))
    await Promise.all(updates)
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

  async function handlePptxImport(file: File) {
    setImportLoading(true)
    const formData = new FormData()
    formData.append('file', file)
    formData.append('courseContext', JSON.stringify({
      title: course.title,
      subject: course.subject,
      level: course.level,
    }))
    try {
      const res = await fetch('/api/ai/import-pptx', { method: 'POST', body: formData })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Erreur import'); return }
      const importedSlides: Partial<Slide>[] = data.slides
      for (const slide of importedSlides) {
        await addSlideFromAI(slide)
      }
      toast.success(`${importedSlides.length} slides importées depuis le PPTX ✨`)
    } catch {
      toast.error('Erreur lors de l\'import PPTX')
    } finally {
      setImportLoading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function addSlideFromAI(slide: Partial<Slide>) {
    const position = slides.length
    const { data, error } = await supabase.from('slides').insert({
      course_id: course.id,
      position,
      type: slide.type || 'concept',
      title: slide.title || 'Slide IA',
      content: slide.content || {},
      speaker_notes: slide.speaker_notes || '',
    }).select().single()
    if (!error) {
      setSlides(prev => [...prev, data])
      setSelectedSlide(data)
      toast.success('Slide générée par l\'IA ✨')
    }
  }

  if (presentationMode) {
    return <PresentationMode course={course} slides={slides} onClose={() => setPresentationMode(false)} />
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar — slides list */}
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

        {/* Tabs */}
        <div className="flex border-b" style={{ borderColor: 'var(--border)' }}>
          {(['slides', 'settings', 'students'] as Tab[]).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className="flex-1 py-2 mono text-xs tracking-wider transition-all"
              style={tab === t ? { color: 'var(--yellow)', borderBottom: '2px solid var(--yellow)' } : { color: 'var(--muted)' }}>
              {t === 'slides' ? <Layout size={12} className="mx-auto" /> : t === 'settings' ? <Settings size={12} className="mx-auto" /> : <Eye size={12} className="mx-auto" />}
              <span className="block mt-0.5 text-center" style={{ fontSize: 9 }}>{t.toUpperCase()}</span>
            </button>
          ))}
        </div>

        {tab === 'slides' && (
          <SlideList slides={slides} selected={selectedSlide} onSelect={setSelectedSlide}
            onAdd={addSlide} onDelete={deleteSlide} onReorder={reorderSlides} />
        )}
        {tab === 'settings' && (
          <CourseSettings course={course} onChange={setCourse} />
        )}
        {tab === 'students' && (
          <StudentsTab courseId={course.id} students={students} enrolledIds={enrolledIds} />
        )}
      </div>

      {/* Main editor */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="flex items-center justify-between px-5 py-3 border-b flex-shrink-0" style={{ borderColor: 'var(--border)' }}>
          <div className="mono text-xs" style={{ color: 'var(--muted)' }}>
            {selectedSlide ? `slide ${(slides.findIndex(s => s.id === selectedSlide.id) + 1)} / ${slides.length}` : 'Aucune slide sélectionnée'}
          </div>
          <div className="flex items-center gap-2">
            <input ref={fileInputRef} type="file" accept=".pptx" className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) handlePptxImport(f) }} />
            <button onClick={() => fileInputRef.current?.click()} disabled={importLoading}
              className="flex items-center gap-2 px-3 py-1.5 border transition-all mono text-xs"
              style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
              {importLoading ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
              {importLoading ? 'IMPORT...' : 'PPTX'}
            </button>
            <button onClick={() => setAiOpen(!aiOpen)}
              className="flex items-center gap-2 px-3 py-1.5 border transition-all mono text-xs"
              style={aiOpen ? { borderColor: 'var(--yellow)', color: 'var(--yellow)', background: 'rgba(245,230,66,0.08)' } : { borderColor: 'var(--border)', color: 'var(--muted)' }}>
              <Bot size={12} /> IA CLAUDE
            </button>
            <button onClick={() => setPresentationMode(true)}
              className="flex items-center gap-2 px-3 py-1.5 border transition-all mono text-xs"
              style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--cyan)'; e.currentTarget.style.color = 'var(--cyan)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--muted)' }}>
              <Play size={12} /> PRÉSENTER
            </button>
            <button onClick={publishToggle} disabled={saving}
              className="btn-primary rounded-none px-4 py-1.5 flex items-center gap-2 text-xs">
              {saving ? <Loader2 size={12} className="animate-spin" /> : course.status === 'published' ? <FileText size={12} /> : <Globe size={12} />}
              {course.status === 'published' ? 'DÉPUBLIER' : 'PUBLIER'}
            </button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Slide editor */}
          <div className={`flex-1 overflow-auto transition-all ${aiOpen ? 'w-1/2' : 'w-full'}`}>
            {selectedSlide ? (
              <SlideEditor key={`${selectedSlide.id}-${selectedSlide.type}`} slide={selectedSlide} onChange={updateSlideInList} />
            ) : (
              <div className="flex flex-col items-center justify-center h-full gap-4" style={{ color: 'var(--muted)' }}>
                <Layout size={40} style={{ opacity: 0.2 }} />
                <p className="text-sm">Sélectionne ou crée une slide</p>
              </div>
            )}
          </div>

          {/* AI Assistant panel */}
          {aiOpen && (
            <div className="w-96 border-l flex-shrink-0 overflow-hidden" style={{ borderColor: 'var(--border)' }}>
              <AiAssistant
                course={course}
                currentSlide={selectedSlide}
                onUpdateSlide={replaceSlideFromAI}
                onAddSlide={addSlideFromAI}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function StudentsTab({ courseId, students, enrolledIds: initialEnrolled }: {
  courseId: string
  students: Pick<AppUser, 'id' | 'full_name' | 'email'>[]
  enrolledIds: string[]
}) {
  const [enrolled, setEnrolled] = useState(new Set(initialEnrolled))
  const supabase = createClient()

  async function toggleEnrollment(studentId: string) {
    if (enrolled.has(studentId)) {
      await supabase.from('enrollments').delete().eq('student_id', studentId).eq('course_id', courseId)
      setEnrolled(prev => { const s = new Set(prev); s.delete(studentId); return s })
      toast.success('Accès retiré')
    } else {
      await supabase.from('enrollments').insert({ student_id: studentId, course_id: courseId })
      setEnrolled(prev => new Set([...prev, studentId]))
      toast.success('Accès donné ✅')
    }
  }

  return (
    <div className="flex flex-col gap-1 p-3 overflow-y-auto flex-1">
      <div className="mono text-xs tracking-widest mb-2 px-1" style={{ color: 'var(--muted)' }}>// accès étudiants</div>
      {students.map(s => (
        <button key={s.id} onClick={() => toggleEnrollment(s.id)}
          className="flex items-center gap-3 p-3 border text-left transition-all"
          style={enrolled.has(s.id) ? { borderColor: 'rgba(245,230,66,0.3)', background: 'rgba(245,230,66,0.05)' } : { borderColor: 'var(--border)' }}>
          <div className="w-6 h-6 flex items-center justify-center text-xs font-bold flex-shrink-0"
            style={{ background: 'rgba(245,230,66,0.1)', color: 'var(--yellow)' }}>
            {s.full_name?.[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold truncate">{s.full_name}</div>
            <div className="text-xs truncate" style={{ color: 'var(--muted)', fontSize: 10 }}>{s.email}</div>
          </div>
          <div className="w-4 h-4 border flex items-center justify-center flex-shrink-0"
            style={{ borderColor: enrolled.has(s.id) ? 'var(--yellow)' : 'var(--border)', background: enrolled.has(s.id) ? 'var(--yellow)' : 'transparent' }}>
            {enrolled.has(s.id) && <span style={{ fontSize: 10, color: '#0a0a0f', fontWeight: 'bold' }}>✓</span>}
          </div>
        </button>
      ))}
      {!students.length && <p className="text-xs text-center py-4" style={{ color: 'var(--muted)' }}>Aucun étudiant encore</p>}
    </div>
  )
}

function getDefaultContent(type: Slide['type']) {
  const defaults: Record<string, object> = {
    title: { overline: 'Module', subtitle: 'Description du cours', meta: [{ label: 'Niveau', value: 'Débutant' }] },
    concept: { body: 'Explication du concept...', points: [{ icon: '💡', title: 'Point clé', desc: 'Description' }] },
    code: { filename: 'example.js', code: '// Ton code ici\nconsole.log("Hello!")', language: 'javascript', note: '' },
    exercise: { level: 'Intermédiaire', duration: '20 min', steps: ['Étape 1', 'Étape 2'], tip: 'Conseil pratique' },
    resource: { resources: [{ type: 'Doc', title: 'MDN Web Docs', desc: 'Documentation officielle', url: 'https://developer.mozilla.org' }] },
    quote: { quote: 'La citation ici...', author: 'Auteur' },
  }
  return defaults[type] || {}
}
