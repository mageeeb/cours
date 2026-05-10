// XP rates
export const XP_PER_SLIDE = 10
export const XP_PER_COMPLETION = 100
export const XP_STREAK_BONUS = 15   // per streak day

export function computeXP(slideViewsCount: number, completedCourses: number, streakDays: number): number {
  return slideViewsCount * XP_PER_SLIDE
    + completedCourses * XP_PER_COMPLETION
    + streakDays * XP_STREAK_BONUS
}

export function xpToLevel(xp: number): { level: number; label: string; nextXP: number; progress: number } {
  const thresholds = [0, 150, 400, 800, 1500, 2500, 4000, 6000, 9000, 13000, 20000]
  const labels = ['Novice', 'Apprenti', 'Explorateur', 'Développeur', 'Expert', 'Maître', 'Grand Maître', 'Légende', 'Mythique', 'Transcendant', 'MAX']
  let level = 0
  for (let i = 0; i < thresholds.length - 1; i++) {
    if (xp >= thresholds[i]) level = i
  }
  const nextXP = thresholds[level + 1] ?? thresholds[thresholds.length - 1]
  const prevXP = thresholds[level]
  const progress = nextXP === prevXP ? 100 : Math.round(((xp - prevXP) / (nextXP - prevXP)) * 100)
  return { level: level + 1, label: labels[level], nextXP, progress }
}

// Compute streak (consecutive days ending today or yesterday)
export function computeStreak(viewedAtDates: string[]): number {
  if (!viewedAtDates.length) return 0
  const uniqueDays = new Set(viewedAtDates.map(d => d.split('T')[0]))
  const today = new Date(); today.setHours(0, 0, 0, 0)

  // Try from today, then yesterday (streak still active if last activity was yesterday)
  for (let startOffset = 0; startOffset <= 1; startOffset++) {
    const start = new Date(today)
    start.setDate(start.getDate() - startOffset)
    let streak = 0
    const cur = new Date(start)
    while (uniqueDays.has(cur.toISOString().split('T')[0])) {
      streak++
      cur.setDate(cur.getDate() - 1)
    }
    if (streak > 0) return streak
  }
  return 0
}

// ── Badge definitions ─────────────────────────────────────────────────────────

export interface Badge {
  id: string
  emoji: string
  name: string
  desc: string
  rarity: 'common' | 'rare' | 'epic' | 'legendary'
}

interface BadgeContext {
  slideViews: number
  completedCourses: number
  totalCourses: number
  streakDays: number
  xp: number
}

export const BADGES: (Badge & { check: (ctx: BadgeContext) => boolean })[] = [
  { id: 'first_step',   emoji: '🌱', name: 'Premier pas',   desc: '1ère diapo vue',              rarity: 'common',    check: c => c.slideViews >= 1 },
  { id: 'reader',       emoji: '📖', name: 'Lecteur',        desc: '25 diapos vues',              rarity: 'common',    check: c => c.slideViews >= 25 },
  { id: 'scholar',      emoji: '🎓', name: 'Érudit',         desc: '100 diapos vues',             rarity: 'rare',      check: c => c.slideViews >= 100 },
  { id: 'knowledge',    emoji: '🔥', name: 'Enflammé',       desc: '250 diapos vues',             rarity: 'epic',      check: c => c.slideViews >= 250 },
  { id: 'graduate',     emoji: '🏆', name: 'Diplômé',        desc: '1er cours terminé',           rarity: 'rare',      check: c => c.completedCourses >= 1 },
  { id: 'excellence',   emoji: '💎', name: 'Excellence',     desc: '3 cours terminés',            rarity: 'epic',      check: c => c.completedCourses >= 3 },
  { id: 'legend',       emoji: '👑', name: 'Légende',        desc: '5 cours terminés',            rarity: 'legendary', check: c => c.completedCourses >= 5 },
  { id: 'streak3',      emoji: '⚡', name: 'En série',       desc: '3 jours de suite',            rarity: 'common',    check: c => c.streakDays >= 3 },
  { id: 'streak7',      emoji: '🌊', name: 'Vague',          desc: '7 jours de suite',            rarity: 'rare',      check: c => c.streakDays >= 7 },
  { id: 'streak30',     emoji: '🚀', name: 'Orbital',        desc: '30 jours de suite',           rarity: 'legendary', check: c => c.streakDays >= 30 },
  { id: 'centurion',    emoji: '⚔️',  name: 'Centurion',     desc: '1000 XP atteints',            rarity: 'epic',      check: c => c.xp >= 1000 },
  { id: 'all_courses',  emoji: '🌐', name: 'Omniscient',     desc: 'Tous les cours terminés',     rarity: 'legendary', check: c => c.totalCourses > 0 && c.completedCourses >= c.totalCourses },
]

export function getEarnedBadges(ctx: BadgeContext): Badge[] {
  return BADGES.filter(b => b.check(ctx)).map(({ check: _c, ...b }) => b)
}

const BADGE_TARGETS: Record<string, (ctx: BadgeContext) => { current: number; target: number; unit: string }> = {
  first_step:  c => ({ current: c.slideViews,       target: 1,            unit: 'diapo vue' }),
  reader:      c => ({ current: c.slideViews,       target: 25,           unit: 'diapos vues' }),
  scholar:     c => ({ current: c.slideViews,       target: 100,          unit: 'diapos vues' }),
  knowledge:   c => ({ current: c.slideViews,       target: 250,          unit: 'diapos vues' }),
  graduate:    c => ({ current: c.completedCourses, target: 1,            unit: 'cours terminé' }),
  excellence:  c => ({ current: c.completedCourses, target: 3,            unit: 'cours terminés' }),
  legend:      c => ({ current: c.completedCourses, target: 5,            unit: 'cours terminés' }),
  streak3:     c => ({ current: c.streakDays,       target: 3,            unit: 'jours de suite' }),
  streak7:     c => ({ current: c.streakDays,       target: 7,            unit: 'jours de suite' }),
  streak30:    c => ({ current: c.streakDays,       target: 30,           unit: 'jours de suite' }),
  centurion:   c => ({ current: c.xp,               target: 1000,         unit: 'XP' }),
  all_courses: c => ({ current: c.completedCourses, target: c.totalCourses, unit: 'cours terminés' }),
}

export function getNextBadge(ctx: BadgeContext): (Badge & { progress: number; current: number; target: number; unit: string }) | null {
  const candidates = BADGES
    .filter(b => !b.check(ctx) && BADGE_TARGETS[b.id])
    .map(b => {
      const { current, target, unit } = BADGE_TARGETS[b.id](ctx)
      const progress = target > 0 ? Math.min(current / target, 1) : 0
      const { check: _, ...badge } = b
      return { ...badge, progress, current, target, unit }
    })
    .filter(b => b.target > 0)
    .sort((a, b) => b.progress - a.progress)
  return candidates[0] ?? null
}

export const RARITY_COLOR: Record<Badge['rarity'], string> = {
  common:    'rgba(160,160,180,0.6)',
  rare:      'rgba(0,180,255,0.7)',
  epic:      'rgba(167,139,250,0.8)',
  legendary: 'rgba(245,180,66,0.9)',
}
