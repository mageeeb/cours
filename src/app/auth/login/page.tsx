'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      toast.error(error.message)
      setLoading(false)
      return
    }
    window.location.href = '/'
  }

  return (
    <div className="min-h-screen grid-bg scanlines flex items-center justify-center p-4">
      {/* Glows */}
      <div className="fixed top-1/4 left-1/4 w-96 h-96 rounded-full opacity-40 pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(255,45,155,0.08) 0%, transparent 70%)' }} />
      <div className="fixed bottom-1/4 right-1/4 w-96 h-96 rounded-full opacity-40 pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(245,230,66,0.06) 0%, transparent 70%)' }} />

      <div className="w-full max-w-md relative z-10">
        {/* Logo */}
        <div className="mb-12 text-center">
          <div className="mono text-xs tracking-widest mb-3" style={{ color: 'var(--muted)' }}>// plateforme de cours</div>
          <h1 className="text-5xl font-extrabold tracking-tight" style={{ lineHeight: 0.95 }}>
            COURSE<span style={{ color: 'var(--yellow)' }}>OS</span>
          </h1>
          <div className="mt-3 text-sm" style={{ color: 'var(--muted)' }}>par Nanouchka</div>
        </div>

        {/* Form */}
        <div className="card-neon p-8">
          <div className="mono text-xs tracking-widest mb-6" style={{ color: 'var(--yellow)' }}>// connexion</div>
          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <label className="mono text-xs tracking-wider" style={{ color: 'var(--muted)' }}>EMAIL</label>
              <input
                className="input-neon rounded-none px-4 py-3 text-sm w-full"
                type="email" placeholder="ton@email.com"
                value={email} onChange={e => setEmail(e.target.value)}
                required autoFocus
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="mono text-xs tracking-wider" style={{ color: 'var(--muted)' }}>MOT DE PASSE</label>
              <input
                className="input-neon rounded-none px-4 py-3 text-sm w-full"
                type="password" placeholder="••••••••"
                value={password} onChange={e => setPassword(e.target.value)}
                required
              />
            </div>
            <button
              type="submit" disabled={loading}
              className="btn-primary rounded-none py-3 px-6 flex items-center justify-center gap-2 mt-2 w-full"
            >
              {loading ? <Loader2 size={14} className="animate-spin" /> : null}
              {loading ? 'CONNEXION...' : 'SE CONNECTER'}
            </button>
          </form>
        </div>

        <p className="text-center text-xs mt-6" style={{ color: 'var(--muted)' }}>
          Pas encore de compte ? Contacte ton formateur.
        </p>
      </div>
    </div>
  )
}
