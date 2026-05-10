import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { BookOpen, ArrowRight, CheckCircle2, Zap } from 'lucide-react'
import { computeXP, computeStreak, getEarnedBadges, getNextBadge, xpToLevel, RARITY_COLOR } from '@/lib/gamification'

export default async function StudentCoursesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [{ data: enrollments }, { data: profile }, { data: slideViews }] = await Promise.all([
    supabase.from('enrollments').select('*, courses(*)').eq('student_id', user!.id).order('enrolled_at', { ascending: false }),
    supabase.from('profiles').select('full_name').eq('id', user!.id).single(),
    supabase.from('slide_views').select('viewed_at').eq('student_id', user!.id),
  ])

  // Gamification
  const completedCourses = enrollments?.filter(e => e.completed).length ?? 0
  const slideViewsCount = slideViews?.length ?? 0
  const streakDays = computeStreak(slideViews?.map(v => v.viewed_at) ?? [])
  const xp = computeXP(slideViewsCount, completedCourses, streakDays)
  const { label: levelLabel, level, nextXP, progress: levelProgress } = xpToLevel(xp)
  const ctx = { slideViews: slideViewsCount, completedCourses, totalCourses: enrollments?.length ?? 0, streakDays, xp }
  const badges = getEarnedBadges(ctx)
  const nextBadge = getNextBadge(ctx)

  // Activity calendar — last 14 days
  const today = new Date()
  const calendarDays = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(today)
    d.setDate(d.getDate() - (13 - i))
    const dateStr = d.toISOString().split('T')[0]
    const count = slideViews?.filter(v => v.viewed_at.startsWith(dateStr)).length ?? 0
    const isToday = i === 13
    const isYesterday = i === 12
    return { dateStr, count, isToday, isYesterday }
  })

  // Continue course — highest in-progress (not completed)
  const continueEnrollment = (enrollments ?? [])
    .filter(e => !e.completed && e.progress > 0)
    .sort((a, b) => b.progress - a.progress)[0] ?? null

  const firstName = profile?.full_name?.split(' ')[0] ?? ''

  return (
    <div className="p-8 max-w-6xl">

      {/* ── Greeting ── */}
      <div className="mb-8">
        <div className="mono text-xs tracking-widest mb-1" style={{ color: 'var(--muted)' }}>// espace étudiant</div>
        <h1 className="text-3xl font-extrabold tracking-tight">
          {firstName && <span style={{ color: 'var(--cyan)' }}>{firstName} </span>}
          <span style={{ color: 'var(--text)' }}>— bonjour 👋</span>
        </h1>
      </div>

      {/* ── Continue hero ── */}
      {continueEnrollment && (() => {
        const c = continueEnrollment.courses as unknown as { id: string; title: string; description: string; cover_color: string }
        if (!c) return null
        return (
          <div className="mb-8 border" style={{ borderColor: c.cover_color ? `${c.cover_color}40` : 'var(--border)', background: c.cover_color ? `${c.cover_color}08` : 'var(--glass)', position: 'relative', overflow: 'hidden' }}>
            {/* Accent bar */}
            <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, background: c.cover_color || 'var(--cyan)' }} />
            <div className="p-5 pl-7 flex items-center gap-6">
              <div className="flex-1 min-w-0">
                <div className="mono text-xs mb-1.5" style={{ color: c.cover_color || 'var(--cyan)', opacity: 0.8, letterSpacing: '0.15em' }}>// REPRENDRE</div>
                <div className="font-bold text-base leading-tight mb-3">{c.title}</div>
                <div style={{ height: 3, background: 'rgba(255,255,255,0.06)', width: '100%', maxWidth: 320 }}>
                  <div style={{ height: '100%', width: `${continueEnrollment.progress}%`, background: c.cover_color || 'var(--cyan)', transition: 'width 0.6s ease' }} />
                </div>
                <div className="mono text-xs mt-2" style={{ color: 'rgba(255,255,255,0.3)' }}>{continueEnrollment.progress}% vu</div>
              </div>
              <Link href={`/student/courses/${c.id}`}
                className="flex items-center gap-2 px-6 py-3 mono text-sm font-bold flex-shrink-0 transition-all"
                style={{ background: c.cover_color ? `${c.cover_color}18` : 'rgba(0,245,255,0.08)', border: `1px solid ${c.cover_color ? `${c.cover_color}50` : 'rgba(0,245,255,0.3)'}`, color: c.cover_color || 'var(--cyan)' }}>
                Continuer <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        )
      })()}

      {/* ── XP Panel ── */}
      <div className="mb-8 p-6 border" style={{ borderColor: 'var(--border)', background: 'var(--glass)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 0.9fr 1fr', gap: 28, alignItems: 'start' }}>

          {/* XP & Level */}
          <div>
            <div className="mono text-xs mb-1" style={{ color: 'var(--muted)', letterSpacing: '0.15em' }}>NIVEAU {level}</div>
            <div className="font-extrabold" style={{ fontSize: 30, color: 'var(--yellow)', lineHeight: 1 }}>
              {xp.toLocaleString()} <span style={{ fontSize: 14, opacity: 0.45 }}>XP</span>
            </div>
            <div className="mono text-xs mt-1" style={{ color: 'var(--yellow)', opacity: 0.6 }}>{levelLabel}</div>
            <div style={{ height: 4, background: 'rgba(255,255,255,0.06)', marginTop: 12, position: 'relative', overflow: 'hidden', borderRadius: 2 }}>
              <div style={{ height: '100%', width: `${levelProgress}%`, background: 'linear-gradient(90deg, var(--yellow), rgba(245,180,66,0.5))', boxShadow: '0 0 10px var(--yellow)', transition: 'width 1s ease' }} />
            </div>
            <div className="mono" style={{ fontSize: 9, color: 'rgba(255,255,255,0.18)', marginTop: 5 }}>
              {(nextXP - xp).toLocaleString()} XP pour niveau suivant
            </div>
          </div>

          {/* Streak + calendar */}
          <div>
            <div className="mono text-xs mb-1" style={{ color: 'var(--muted)', letterSpacing: '0.15em' }}>STREAK</div>
            <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1, color: streakDays >= 7 ? '#ff6b35' : streakDays >= 3 ? '#ffd93d' : 'rgba(255,255,255,0.35)' }}>
              {streakDays > 0 ? '🔥' : '💤'} {streakDays}<span style={{ fontSize: 13, opacity: 0.5 }}> j.</span>
            </div>
            <div className="mono text-xs mt-1 mb-3" style={{ color: 'rgba(255,255,255,0.2)' }}>
              {streakDays === 0 ? 'Revenez demain' : streakDays >= 7 ? 'Impressionnant !' : streakDays >= 3 ? 'Continue !' : 'En route !'}
            </div>
            {/* 14-day activity calendar */}
            <div style={{ display: 'flex', gap: 3, alignItems: 'flex-end' }}>
              {calendarDays.map(({ dateStr, count, isToday }) => {
                const intensity = count === 0 ? 0 : count <= 2 ? 0.25 : count <= 6 ? 0.55 : 0.9
                return (
                  <div key={dateStr} title={`${dateStr} · ${count} diapos`}
                    style={{
                      width: 10, height: 10, flexShrink: 0,
                      background: count === 0 ? 'rgba(255,255,255,0.05)' : `rgba(0,245,255,${intensity})`,
                      outline: isToday ? '1px solid rgba(0,245,255,0.5)' : 'none',
                    }}
                  />
                )
              })}
            </div>
            <div className="mono" style={{ fontSize: 8, color: 'rgba(255,255,255,0.15)', marginTop: 4 }}>14 derniers jours</div>
          </div>

          {/* Stats */}
          <div>
            <div className="mono text-xs mb-1" style={{ color: 'var(--muted)', letterSpacing: '0.15em' }}>PROGRESSION</div>
            <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1, color: 'var(--cyan)' }}>
              {completedCourses} <span style={{ fontSize: 13, opacity: 0.45 }}>/ {enrollments?.length ?? 0}</span>
            </div>
            <div className="mono text-xs mt-1" style={{ color: 'rgba(255,255,255,0.22)' }}>cours terminés</div>
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div className="mono" style={{ fontSize: 9, color: 'rgba(255,255,255,0.18)' }}>
                <Zap size={8} style={{ display: 'inline', marginRight: 3, color: 'var(--yellow)' }} />
                {slideViewsCount} diapos vues
              </div>
              <div className="mono" style={{ fontSize: 9, color: 'rgba(255,255,255,0.18)' }}>
                <CheckCircle2 size={8} style={{ display: 'inline', marginRight: 3, color: 'var(--cyan)' }} />
                {(enrollments?.length ?? 0) - completedCourses} cours en cours
              </div>
            </div>
          </div>

          {/* Badges + next badge */}
          <div>
            <div className="mono text-xs mb-2" style={{ color: 'var(--muted)', letterSpacing: '0.15em' }}>
              BADGES ({badges.length})
            </div>
            {/* Earned badges */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: nextBadge ? 12 : 0 }}>
              {badges.map(b => (
                <div key={b.id} title={`${b.name} — ${b.desc}`}
                  style={{ width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, border: `1px solid ${RARITY_COLOR[b.rarity]}`, background: 'rgba(255,255,255,0.03)' }}>
                  {b.emoji}
                </div>
              ))}
              {badges.length === 0 && !nextBadge && (
                <span className="mono" style={{ fontSize: 10, color: 'rgba(255,255,255,0.15)' }}>Aucun badge encore</span>
              )}
            </div>

            {/* Next badge preview */}
            {nextBadge && (
              <div style={{ padding: '8px 10px', border: '1px dashed rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.02)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <span style={{ fontSize: 14, opacity: 0.4, filter: 'grayscale(1)' }}>{nextBadge.emoji}</span>
                  <div>
                    <div style={{ fontSize: 10, fontWeight: 600, color: 'rgba(255,255,255,0.5)' }}>{nextBadge.name}</div>
                    <div className="mono" style={{ fontSize: 8, color: 'rgba(255,255,255,0.2)' }}>{nextBadge.desc}</div>
                  </div>
                </div>
                <div style={{ height: 2, background: 'rgba(255,255,255,0.06)' }}>
                  <div style={{ height: '100%', width: `${Math.round(nextBadge.progress * 100)}%`, background: RARITY_COLOR[nextBadge.rarity], opacity: 0.7 }} />
                </div>
                <div className="mono" style={{ fontSize: 8, color: 'rgba(255,255,255,0.2)', marginTop: 3 }}>
                  {nextBadge.current} / {nextBadge.target} {nextBadge.unit}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Course list ── */}
      <div className="mb-5 flex items-center justify-between">
        <div className="mono text-xs tracking-widest" style={{ color: 'var(--muted)' }}>// mes cours ({enrollments?.length ?? 0})</div>
        {enrollments && enrollments.length > 0 && (
          <div style={{ display: 'flex', gap: 16 }}>
            {([
              { label: 'En cours', count: enrollments.filter(e => !e.completed && e.progress > 0).length, color: 'var(--cyan)' },
              { label: 'Terminés', count: completedCourses, color: 'var(--yellow)' },
              { label: 'Non commencés', count: enrollments.filter(e => e.progress === 0).length, color: 'var(--muted)' },
            ]).filter(s => s.count > 0).map(s => (
              <span key={s.label} className="mono" style={{ fontSize: 10, color: s.color }}>
                {s.count} {s.label.toLowerCase()}
              </span>
            ))}
          </div>
        )}
      </div>

      {enrollments?.length ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {enrollments.map(enrollment => {
            const course = enrollment.courses as unknown as { id: string; title: string; description: string; cover_color: string; level: string; duration_minutes: number }
            if (!course) return null

            const isCompleted = enrollment.completed
            const isStarted = enrollment.progress > 0
            const isContinue = continueEnrollment?.id === enrollment.id

            const accentColor = isCompleted ? 'var(--yellow)' : isStarted ? (course.cover_color || 'var(--cyan)') : 'rgba(255,255,255,0.15)'
            const cardBg = isCompleted ? 'rgba(245,230,66,0.03)' : isStarted ? 'rgba(255,255,255,0.02)' : 'transparent'
            const cardBorder = isCompleted ? 'rgba(245,230,66,0.2)' : isContinue ? `${course.cover_color || 'rgba(0,245,255,0.4)'}60` : 'var(--border)'

            return (
              <Link key={enrollment.id} href={`/student/courses/${course.id}`}
                className="flex flex-col p-5 gap-3 group border transition-all"
                style={{
                  borderColor: cardBorder,
                  background: cardBg,
                  opacity: !isStarted && !isCompleted ? 0.65 : 1,
                }}
                onMouseEnter={undefined}
                onMouseLeave={undefined}>

                {/* Top color bar */}
                <div style={{ height: 2, width: 'calc(100% + 40px)', marginTop: -20, marginLeft: -20, background: accentColor, opacity: isCompleted ? 0.9 : isStarted ? 0.6 : 0.2, flexShrink: 0 }} />

                {/* Status + arrow */}
                <div className="flex items-center justify-between mt-1">
                  {isCompleted ? (
                    <span className="mono text-xs flex items-center gap-1.5" style={{ color: 'var(--yellow)' }}>
                      <CheckCircle2 size={11} /> TERMINÉ
                    </span>
                  ) : isStarted ? (
                    <span className="mono text-xs" style={{ color: course.cover_color || 'var(--cyan)', fontWeight: 600 }}>
                      {enrollment.progress}%
                    </span>
                  ) : (
                    <span className="mono text-xs" style={{ color: 'rgba(255,255,255,0.2)' }}>non commencé</span>
                  )}
                  <ArrowRight size={13} className="opacity-0 group-hover:opacity-100 transition-opacity"
                    style={{ color: isCompleted ? 'var(--yellow)' : 'var(--cyan)' }} />
                </div>

                {/* Title + description */}
                <h3 className="font-bold text-sm leading-tight">{course.title}</h3>
                {course.description && (
                  <p className="text-xs leading-relaxed line-clamp-2" style={{ color: 'var(--muted)' }}>{course.description}</p>
                )}

                {/* Progress bar */}
                <div className="mt-auto" style={{ height: 2, background: 'rgba(255,255,255,0.05)' }}>
                  <div style={{
                    height: '100%',
                    width: `${enrollment.progress}%`,
                    background: isCompleted ? 'var(--yellow)' : (course.cover_color || 'var(--cyan)'),
                    opacity: isCompleted ? 0.8 : 0.7,
                  }} />
                </div>

                {/* Meta */}
                <div className="flex items-center gap-3">
                  {course.level && <span className="mono text-xs" style={{ color: 'rgba(255,255,255,0.25)' }}>{course.level}</span>}
                  {course.duration_minutes && <span className="mono text-xs" style={{ color: 'rgba(255,255,255,0.2)' }}>· {course.duration_minutes} min</span>}
                  {isContinue && !isCompleted && (
                    <span className="mono text-xs ml-auto" style={{ color: course.cover_color || 'var(--cyan)', opacity: 0.8 }}>continuer →</span>
                  )}
                </div>
              </Link>
            )
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-24 gap-4 border border-dashed" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
          <BookOpen size={40} style={{ opacity: 0.15 }} />
          <div className="text-center">
            <p className="font-semibold mb-1" style={{ color: 'var(--text)' }}>Aucun cours pour l&apos;instant</p>
            <p className="text-sm">Ton formateur t&apos;ajoutera à des cours bientôt.</p>
          </div>
        </div>
      )}
    </div>
  )
}
