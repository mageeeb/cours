import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { BookOpen, Users, Eye, TrendingUp, Plus, ArrowRight, GraduationCap } from 'lucide-react'

export default async function AdminDashboard() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [
    { count: totalCourses },
    { count: publishedCourses },
    { count: totalStudents },
    { count: totalEnrollments },
    { data: recentCourses },
    { data: profile },
  ] = await Promise.all([
    supabase.from('courses').select('*', { count: 'exact', head: true }),
    supabase.from('courses').select('*', { count: 'exact', head: true }).eq('status', 'published'),
    supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'student'),
    supabase.from('enrollments').select('*', { count: 'exact', head: true }).eq('completed', true),
    supabase.from('courses').select('id, title, status, updated_at, cover_color').order('updated_at', { ascending: false }).limit(5),
    supabase.from('profiles').select('full_name').eq('id', user!.id).single(),
  ])

  const firstName = profile?.full_name?.split(' ')[0] ?? 'Formateur'

  const stats = [
    { label: 'Cours publiés', value: publishedCourses ?? 0, icon: Eye, color: 'var(--cyan)' },
    { label: 'Étudiants', value: totalStudents ?? 0, icon: Users, color: 'var(--magenta)' },
    { label: 'Cours terminés', value: totalEnrollments ?? 0, icon: GraduationCap, color: 'var(--yellow)' },
    { label: 'En brouillon', value: (totalCourses ?? 0) - (publishedCourses ?? 0), icon: TrendingUp, color: '#a78bfa' },
  ]

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-10">
        <div className="mono text-xs tracking-widest mb-2" style={{ color: 'var(--muted)' }}>// tableau de bord</div>
        <h1 className="text-4xl font-extrabold tracking-tight">
          Bonjour, <span style={{ color: 'var(--yellow)' }}>{firstName}</span> 👋
        </h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>Prête à créer un nouveau cours ?</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card-neon p-5">
            <div className="flex items-start justify-between mb-4">
              <div className="p-2 rounded" style={{ background: `${color}15` }}>
                <Icon size={16} style={{ color }} />
              </div>
            </div>
            <div className="text-3xl font-extrabold mb-1" style={{ color }}>{value}</div>
            <div className="mono text-xs" style={{ color: 'var(--muted)' }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-10">
        <Link href="/admin/courses/new"
          className="card-neon p-6 flex items-center gap-4 col-span-1 group"
          style={{ borderColor: 'rgba(245,230,66,0.2)', background: 'rgba(245,230,66,0.03)' }}>
          <div className="w-10 h-10 flex items-center justify-center"
            style={{ background: 'rgba(245,230,66,0.15)', border: '1px solid rgba(245,230,66,0.3)' }}>
            <Plus size={18} style={{ color: 'var(--yellow)' }} />
          </div>
          <div>
            <div className="font-bold mb-0.5">Nouveau cours</div>
            <div className="text-xs" style={{ color: 'var(--muted)' }}>Créer avec l'aide de l'IA</div>
          </div>
          <ArrowRight size={16} className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: 'var(--yellow)' }} />
        </Link>
        <Link href="/admin/students"
          className="card-neon p-6 flex items-center gap-4 col-span-1 group">
          <div className="w-10 h-10 flex items-center justify-center"
            style={{ background: 'rgba(255,45,155,0.1)', border: '1px solid rgba(255,45,155,0.2)' }}>
            <Users size={18} style={{ color: 'var(--magenta)' }} />
          </div>
          <div>
            <div className="font-bold mb-0.5">Gérer les élèves</div>
            <div className="text-xs" style={{ color: 'var(--muted)' }}>Créer comptes & accès</div>
          </div>
          <ArrowRight size={16} className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: 'var(--yellow)' }} />
        </Link>
        <Link href="/admin/courses"
          className="card-neon p-6 flex items-center gap-4 col-span-1 group">
          <div className="w-10 h-10 flex items-center justify-center"
            style={{ background: 'rgba(0,245,255,0.08)', border: '1px solid rgba(0,245,255,0.2)' }}>
            <BookOpen size={18} style={{ color: 'var(--cyan)' }} />
          </div>
          <div>
            <div className="font-bold mb-0.5">Tous les cours</div>
            <div className="text-xs" style={{ color: 'var(--muted)' }}>Voir & éditer</div>
          </div>
          <ArrowRight size={16} className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: 'var(--yellow)' }} />
        </Link>
      </div>

      {/* Recent courses */}
      <div>
        <div className="flex items-center justify-between mb-5">
          <div className="mono text-xs tracking-widest" style={{ color: 'var(--muted)' }}>// cours récents</div>
          <Link href="/admin/courses" className="mono text-xs" style={{ color: 'var(--yellow)' }}>voir tout →</Link>
        </div>
        <div className="flex flex-col gap-2">
          {recentCourses?.map(course => (
            <Link key={course.id} href={`/admin/courses/${course.id}`}
              className="card-neon flex items-center gap-4 px-5 py-4 group">
              <div className="w-2 h-8 flex-shrink-0" style={{ background: course.cover_color || 'var(--yellow)' }} />
              <div className="flex-1 min-w-0">
                <div className="font-semibold truncate">{course.title}</div>
                <div className="mono text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
                  modifié {new Date(course.updated_at).toLocaleDateString('fr-FR')}
                </div>
              </div>
              <span className={`badge badge-${course.status}`}>{course.status}</span>
              <ArrowRight size={14} className="opacity-0 group-hover:opacity-100 transition-opacity ml-2" style={{ color: 'var(--yellow)' }} />
            </Link>
          ))}
          {!recentCourses?.length && (
            <div className="card-neon p-8 text-center" style={{ color: 'var(--muted)' }}>
              <p className="text-sm">Aucun cours encore. <Link href="/admin/courses/new" style={{ color: 'var(--yellow)' }}>Créer le premier →</Link></p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
