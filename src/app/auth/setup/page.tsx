'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2, CheckCircle2, AlertTriangle } from 'lucide-react'

type Step = 'loading' | 'form' | 'done' | 'error'

export default function SetupPage() {
  const [step, setStep] = useState<Step>('loading')
  const [fullName, setFullName] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    // Detect hash error (e.g. expired invite link)
    const hash = window.location.hash
    if (hash.includes('error=')) {
      const params = new URLSearchParams(hash.replace('#', ''))
      setErrorMsg(params.get('error_description') || 'Lien invalide ou expiré.')
      setStep('error')
      return
    }

    let settled = false
    const settle = (session: { user: { user_metadata?: { full_name?: string } } } | null) => {
      if (settled) return
      settled = true
      if (session) {
        setFullName(session.user.user_metadata?.full_name || '')
        setStep('form')
      } else {
        setErrorMsg('Lien invalide ou expiré. Demande un nouvel accès à ton formateur.')
        setStep('error')
      }
    }

    // Listen for auth state change — fires when @supabase/ssr detects hash tokens or PKCE code
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) settle(session)
    })

    // Handle PKCE flow (?code=...)
    const code = new URLSearchParams(window.location.search).get('code')
    if (code) {
      supabase.auth.exchangeCodeForSession(code)
        .then(({ data, error }) => {
          if (error) { settle(null); return }
          settle(data.session)
        })
    }

    // Check for existing session (e.g. implicit hash flow already parsed)
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) settle(session)
    })

    // Timeout fallback
    const timer = setTimeout(() => {
      if (!settled) settle(null)
    }, 6000)

    return () => {
      subscription.unsubscribe()
      clearTimeout(timer)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!fullName.trim()) { toast.error('Veuillez entrer votre nom'); return }
    if (password.length < 8) { toast.error('Minimum 8 caractères'); return }
    if (password !== confirm) { toast.error('Les mots de passe ne correspondent pas'); return }

    setSubmitting(true)

    const { error: authError } = await supabase.auth.updateUser({
      password,
      data: { full_name: fullName.trim() },
    })
    if (authError) { toast.error(authError.message); setSubmitting(false); return }

    // Sync profile full_name
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      await supabase.from('profiles').update({ full_name: fullName.trim() }).eq('id', user.id)
    }

    setStep('done')
    setTimeout(() => router.push('/student'), 2000)
  }

  return (
    <div className="min-h-screen grid-bg scanlines flex items-center justify-center p-4">
      <div className="fixed top-1/4 left-1/4 w-96 h-96 rounded-full opacity-40 pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(0,245,255,0.06) 0%, transparent 70%)' }} />
      <div className="fixed bottom-1/4 right-1/4 w-96 h-96 rounded-full opacity-40 pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(245,230,66,0.05) 0%, transparent 70%)' }} />

      <div className="w-full max-w-md relative z-10">
        {/* Logo */}
        <div className="mb-12 text-center">
          <div className="mono text-xs tracking-widest mb-3" style={{ color: 'var(--muted)' }}>// plateforme de cours</div>
          <h1 className="text-5xl font-extrabold tracking-tight" style={{ lineHeight: 0.95 }}>
            COURSE<span style={{ color: 'var(--yellow)' }}>OS</span>
          </h1>
        </div>

        {step === 'loading' && (
          <div className="card-neon p-10 flex flex-col items-center gap-4">
            <Loader2 size={28} className="animate-spin" style={{ color: 'var(--cyan)' }} />
            <p className="mono text-xs tracking-widest" style={{ color: 'var(--muted)' }}>VÉRIFICATION DU LIEN...</p>
          </div>
        )}

        {step === 'error' && (
          <div className="card-neon p-8 flex flex-col items-center gap-4 text-center">
            <AlertTriangle size={28} style={{ color: 'var(--magenta)' }} />
            <div className="mono text-xs tracking-widest" style={{ color: 'var(--magenta)' }}>// LIEN INVALIDE</div>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{errorMsg}</p>
            <a href="/auth/login" className="btn-ghost rounded-none px-5 py-2.5 text-xs mono tracking-wider">
              RETOUR À LA CONNEXION
            </a>
          </div>
        )}

        {step === 'done' && (
          <div className="card-neon p-10 flex flex-col items-center gap-4 text-center">
            <CheckCircle2 size={32} style={{ color: 'var(--cyan)' }} />
            <div className="mono text-xs tracking-widest" style={{ color: 'var(--cyan)' }}>// COMPTE ACTIVÉ</div>
            <p className="text-sm" style={{ color: 'var(--muted)' }}>Bienvenue ! Redirection en cours...</p>
            <Loader2 size={16} className="animate-spin" style={{ color: 'var(--muted)' }} />
          </div>
        )}

        {step === 'form' && (
          <div className="card-neon p-8">
            <div className="mono text-xs tracking-widest mb-2" style={{ color: 'var(--cyan)' }}>// activation du compte</div>
            <p className="text-sm mb-6" style={{ color: 'var(--muted)' }}>
              Confirme ton nom et choisis ton mot de passe pour accéder à tes cours.
            </p>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <label className="mono text-xs tracking-wider" style={{ color: 'var(--muted)' }}>NOM COMPLET</label>
                <input
                  className="input-neon rounded-none px-4 py-3 text-sm w-full"
                  placeholder="Prénom Nom"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  required
                  autoFocus
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="mono text-xs tracking-wider" style={{ color: 'var(--muted)' }}>MOT DE PASSE</label>
                <input
                  className="input-neon rounded-none px-4 py-3 text-sm w-full"
                  type="password"
                  placeholder="Min. 8 caractères"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="mono text-xs tracking-wider" style={{ color: 'var(--muted)' }}>CONFIRMER LE MOT DE PASSE</label>
                <input
                  className="input-neon rounded-none px-4 py-3 text-sm w-full"
                  type="password"
                  placeholder="••••••••"
                  value={confirm}
                  onChange={e => setConfirm(e.target.value)}
                  required
                />
              </div>
              {password && confirm && password !== confirm && (
                <p className="mono text-xs" style={{ color: 'var(--magenta)' }}>
                  ✗ Les mots de passe ne correspondent pas
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary rounded-none py-3 px-6 flex items-center justify-center gap-2 mt-2 w-full"
              >
                {submitting ? <Loader2 size={14} className="animate-spin" /> : null}
                {submitting ? 'ACTIVATION...' : 'ACTIVER MON COMPTE'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}
