import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { Plus, BookOpen, ArrowRight } from 'lucide-react'
import { CourseSearchBar } from '@/components/admin/CourseSearchBar'

export default async function CoursesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams
  const supabase = await createClient()
  let query = supabase
    .from('courses')
    .select('*, slides(count), enrollments(progress, completed)')
    .order('updated_at', { ascending: false })
  if (q) query = query.ilike('title', `%${q}%`)
  const { data: courses } = await query

  const statusCount = {
    draft: courses?.filter(c => c.status === 'draft').length ?? 0,
    published: courses?.filter(c => c.status === 'published').length ?? 0,
    archived: courses?.filter(c => c.status === 'archived').length ?? 0,
  }

  return (
    <div className="p-8">
      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="mono text-xs tracking-widest mb-2" style={{ color: 'var(--muted)' }}>// gestion des cours</div>
          <h1 className="text-3xl font-extrabold tracking-tight">Mes cours</h1>
          <div className="flex gap-4 mt-3">
            {Object.entries(statusCount).map(([status, count]) => (
              <span key={status} className={`badge badge-${status}`}>{count} {status}</span>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <CourseSearchBar defaultValue={q} />
          <Link href="/admin/courses/new" className="btn-primary rounded-none px-5 py-3 flex items-center gap-2">
            <Plus size={14} /> Nouveau cours
          </Link>
        </div>
      </div>

      {/* Courses grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {courses?.map(course => {
            const enrs = (course.enrollments as unknown as { progress: number; completed: boolean }[]) ?? []
            const enrolled = enrs.length
            const completed = enrs.filter(e => e.completed).length
            const avgProgress = enrolled > 0 ? Math.round(enrs.reduce((s, e) => s + e.progress, 0) / enrolled) : 0
            const slideCount = (course.slides as unknown as {count: number}[])?.[0]?.count ?? 0
            return (
              <Link key={course.id} href={`/admin/courses/${course.id}`} className="card-neon p-5 flex flex-col gap-3 group">
                {/* Top bar */}
                <div className="h-1 w-full -mt-5 -mx-5 mb-0" style={{ width: 'calc(100% + 40px)', background: course.cover_color || 'var(--yellow)', opacity: 0.7 }} />
                <div className="flex items-start justify-between mt-2">
                  <span className={`badge badge-${course.status}`}>{course.status}</span>
                  <ArrowRight size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: 'var(--yellow)' }} />
                </div>
                <h3 className="font-bold text-base leading-tight">{course.title}</h3>
                {course.description && (
                  <p className="text-xs leading-relaxed line-clamp-2" style={{ color: 'var(--muted)' }}>{course.description}</p>
                )}
                {enrolled > 0 && (
                  <div style={{ marginTop: 2 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span className="mono" style={{ fontSize: 9, color: 'var(--muted)' }}>{enrolled} inscrit{enrolled > 1 ? 's' : ''} · {completed} terminé{completed > 1 ? 's' : ''}</span>
                      <span className="mono" style={{ fontSize: 9, color: 'var(--cyan)' }}>{avgProgress}% moy.</span>
                    </div>
                    <div style={{ height: 2, background: 'rgba(255,255,255,0.05)' }}>
                      <div style={{ height: '100%', width: `${avgProgress}%`, background: 'var(--cyan)', opacity: 0.7 }} />
                    </div>
                  </div>
                )}
                <div className="flex items-center gap-3 mt-auto pt-3 border-t" style={{ borderColor: 'var(--border)' }}>
                  <span className="mono text-xs" style={{ color: 'var(--muted)' }}>{slideCount} slides</span>
                  {course.level && <span className="mono text-xs" style={{ color: 'var(--muted)' }}>· {course.level}</span>}
                  <span className="mono text-xs ml-auto" style={{ color: 'var(--muted)' }}>
                    {new Date(course.updated_at).toLocaleDateString('fr-FR')}
                  </span>
                </div>
              </Link>
            )
          })}

        {/* New course card */}
        <Link href="/admin/courses/new"
          className="flex flex-col items-center justify-center gap-3 p-5 border border-dashed min-h-44 transition-all group hover:[border-color:var(--yellow)]"
          style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
          <Plus size={24} className="group-hover:text-yellow-400 transition-colors" />
          <span className="mono text-xs tracking-wider">NOUVEAU COURS</span>
        </Link>
      </div>

      {!courses?.length && (
        <div className="flex flex-col items-center justify-center py-24 gap-4" style={{ color: 'var(--muted)' }}>
          <BookOpen size={40} style={{ opacity: 0.3 }} />
          <p>Aucun cours. Crée le premier !</p>
          <Link href="/admin/courses/new" className="btn-primary rounded-none px-5 py-2.5 text-sm">Créer un cours</Link>
        </div>
      )}
    </div>
  )
}
