'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { LayoutDashboard, BookOpen, Users, LogOut, Zap } from 'lucide-react'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import type { AppUser } from '@/types'

const NAV = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/courses', label: 'Cours', icon: BookOpen },
  { href: '/admin/students', label: 'Étudiants', icon: Users },
]

export function AdminNav({ user }: { user: AppUser }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  async function logout() {
    await supabase.auth.signOut()
    router.push('/auth/login')
  }

  return (
    <aside className="flex flex-col h-screen w-60 border-r sticky top-0" style={{ borderColor: 'var(--border)', background: 'var(--bg2)' }}>
      {/* Logo */}
      <div className="flex items-center gap-2 px-5 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
        <Zap size={16} style={{ color: 'var(--yellow)' }} />
        <span className="mono text-xs tracking-widest" style={{ color: 'var(--yellow)' }}>
          COURSE<span style={{ color: 'var(--magenta)' }}>OS</span>
        </span>
        <span className="mono text-xs ml-auto px-1.5 py-0.5 rounded" style={{ background: 'rgba(245,230,66,0.1)', color: 'var(--yellow)', fontSize: 8 }}>ADMIN</span>
      </div>

      {/* Nav */}
      <nav className="flex flex-col gap-1 p-3 flex-1">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== '/admin' && pathname.startsWith(href))
          return (
            <Link key={href} href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 text-sm border-l-2 transition-all',
                active
                  ? 'border-yellow-neon bg-yellow-50/5'
                  : 'border-transparent hover:border-white/10 hover:bg-white/2'
              )}
              style={active ? { borderColor: 'var(--yellow)', color: 'var(--yellow)' } : { color: 'var(--muted)' }}
            >
              <Icon size={15} />
              <span>{label}</span>
            </Link>
          )
        })}
      </nav>

      {/* User */}
      <div className="p-3 border-t" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-3 px-3 py-2 mb-1">
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
            style={{ background: 'rgba(245,230,66,0.15)', color: 'var(--yellow)' }}>
            {user.full_name?.[0]?.toUpperCase() || 'N'}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-semibold truncate" style={{ color: 'var(--text)' }}>{user.full_name || 'Nanouchka'}</span>
            <span className="text-xs truncate" style={{ color: 'var(--muted)', fontSize: 10 }}>{user.email}</span>
          </div>
        </div>
        <button onClick={logout}
          className="btn-ghost w-full rounded-none py-2 px-3 flex items-center gap-2 text-xs justify-center">
          <LogOut size={12} /> Déconnexion
        </button>
      </div>
    </aside>
  )
}
