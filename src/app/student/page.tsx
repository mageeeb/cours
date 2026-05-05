import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { BookOpen, Clock, ArrowRight, Trophy } from 'lucide-react'

export default async function StudentCoursesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: enrollments } = await supabase
    .from('enrollments')
    .select('*, courses(*)')
    .eq('student_id', user!.id)
    .order('enrolled_at', { ascending: false })

  const { data: profile } = await supabase
    .from('profiles').select('full_name').eq('id', user!.id).single()

  const completed = enrollments?.filter(e => e.completed).length ?? 0
  const inProgress = enrollments?.filter(e => !e.completed && e.progress > 0).length ?? 0

  return (
    <div className="p-8">
      <div className="mb-10">
        <div className="mono text-xs tracking-widest mb-2" style={{ color: 'var(--muted)' }}>// espace étudiant</div>
        <h1 className="text-3xl font-extrabold tracking-tight">
          Mes cours, <span style={{ color: 'var(--cyan)' }}>{profile?.full_name?.split(' ')[0]}</span>
        </h1>
        <div className="flex gap-6 mt-4">
          <div className="flex items-center gap-2">
            <Trophy size={14} style={{ color: 'var(--yellow)' }} />
            <span className="text-sm">{completed} terminé{completed !== 1 ? 's' : ''}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock size={14} style={{ color: 'var(--cyan)' }} />
            <span className="text-sm">{inProgress} en cours</span>
          </div>
        </div>
      </div>

      {enrollments?.length ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {enrollments.map(enrollment => {
            const course = enrollment.courses as unknown as { id: string; title: string; description: string; cover_color: string; level: string; duration_minutes: number }
            if (!course) return null
            return (
              <Link key={enrollment.id} href={`/student/courses/${course.id}`}
                className="card-neon flex flex-col p-5 gap-3 group">
                <div className="h-1 w-full -mt-5 -mx-5 mb-0 transition-opacity" style={{ width: 'calc(100% + 40px)', background: course.cover_color || 'var(--cyan)', opacity: 0.7 }} />
                <div className="flex items-center justify-between mt-2">
                  {enrollment.completed ? (
                    <span className="mono text-xs px-2 py-0.5" style={{ background: 'rgba(245,230,66,0.1)', color: 'var(--yellow)', border: '1px solid rgba(245,230,66,0.3)' }}>TERMINÉ ✓</span>
                  ) : (
                    <span className="mono text-xs" style={{ color: 'var(--muted)' }}>{enrollment.progress}% vu</span>
                  )}
                  <ArrowRight size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: 'var(--cyan)' }} />
                </div>
                <h3 className="font-bold text-base leading-tight">{course.title}</h3>
                {course.description && (
                  <p className="text-xs leading-relaxed line-clamp-2" style={{ color: 'var(--muted)' }}>{course.description}</p>
                )}
                {/* Progress bar */}
                <div className="h-1 rounded-full overflow-hidden mt-auto" style={{ background: 'rgba(255,255,255,0.05)' }}>
                  <div className="h-full transition-all" style={{ width: `${enrollment.progress}%`, background: 'var(--cyan)' }} />
                </div>
                <div className="flex items-center gap-3">
                  {course.level && <span className="mono text-xs" style={{ color: 'var(--muted)' }}>{course.level}</span>}
                  {course.duration_minutes && <span className="mono text-xs" style={{ color: 'var(--muted)' }}>· {course.duration_minutes} min</span>}
                </div>
              </Link>
            )
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-24 gap-4" style={{ color: 'var(--muted)' }}>
          <BookOpen size={48} style={{ opacity: 0.2 }} />
          <div className="text-center">
            <p className="font-semibold mb-1">Aucun cours disponible pour le moment</p>
            <p className="text-sm">Ton formateur t'ajoutera à des cours bientôt.</p>
          </div>
        </div>
      )}
    </div>
  )
}
