'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { BookOpen, LogOut, Zap } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { AppUser } from '@/types'

export function StudentNav({ user }: { user: AppUser }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  async function logout() { await supabase.auth.signOut(); router.push('/auth/login') }

  return (
    <aside className="flex flex-col h-screen w-60 border-r sticky top-0" style={{ borderColor: 'var(--border)', background: 'var(--bg2)' }}>
      <div className="flex items-center gap-2 px-5 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
        <Zap size={16} style={{ color: 'var(--cyan)' }} />
        <span className="mono text-xs tracking-widest" style={{ color: 'var(--cyan)' }}>COURSE<span style={{ color: 'var(--yellow)' }}>OS</span></span>
      </div>
      <nav className="flex flex-col gap-1 p-3 flex-1">
        <Link href="/student"
          className={cn('flex items-center gap-3 px-3 py-2.5 text-sm border-l-2 transition-all',
            pathname === '/student' ? '' : 'border-transparent')}
          style={pathname === '/student' ? { borderColor: 'var(--cyan)', color: 'var(--cyan)', background: 'rgba(0,245,255,0.05)' } : { color: 'var(--muted)' }}>
          <BookOpen size={15} /> Mes cours
        </Link>
      </nav>
      <div className="p-3 border-t" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-3 px-3 py-2 mb-1">
          <div className="w-7 h-7 flex items-center justify-center text-xs font-bold"
            style={{ background: 'rgba(0,245,255,0.1)', color: 'var(--cyan)' }}>
            {user.full_name?.[0]?.toUpperCase()}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-semibold truncate">{user.full_name}</span>
            <span className="text-xs truncate" style={{ color: 'var(--muted)', fontSize: 10 }}>{user.email}</span>
          </div>
        </div>
        <button onClick={logout} className="btn-ghost w-full rounded-none py-2 px-3 flex items-center gap-2 text-xs justify-center">
          <LogOut size={12} /> Déconnexion
        </button>
      </div>
    </aside>
  )
}
