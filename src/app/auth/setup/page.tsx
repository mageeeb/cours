'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2, CheckCircle2, AlertTriangle, Eye, EyeOff, Zap } from 'lucide-react'

type Step = 'loading' | 'form' | 'done' | 'error'

const PLATFORM_AUTHOR = process.env.NEXT_PUBLIC_PLATFORM_AUTHOR

function passwordStrength(pwd: string): { score: number; label: string; color: string } {
  if (!pwd) return { score: 0, label: '', color: '' }
  let score = 0
  if (pwd.length >= 8) score++
  if (/[A-Z]/.test(pwd)) score++
  if (/[0-9]/.test(pwd)) score++
  if (/[^A-Za-z0-9]/.test(pwd)) score++
  const levels = [
    { label: 'Faible',   color: 'var(--magenta)' },
    { label: 'Faible',   color: 'var(--magenta)' },
    { label: 'Moyen',    color: 'var(--yellow)' },
    { label: 'Bon',      color: 'var(--cyan)' },
    { label: 'Fort',     color: '#4ade80' },
  ]
  return { score, ...levels[score] }
}

export default function SetupPage() {
  const [step, setStep] = useState<Step>('loading')
  const [fullName, setFullName] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const supabase = createClient()
  const router = useRouter()

  const strength = passwordStrength(password)
  const mismatch = password && confirm && password !== confirm

  useEffect(() => {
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

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) settle(session)
    })

    const code = new URLSearchParams(window.location.search).get('code')
    if (code) {
      supabase.auth.exchangeCodeForSession(code)
        .then(({ data, error }) => {
          if (error) { settle(null); return }
          settle(data.session)
        })
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) settle(session)
    })

    const timer = setTimeout(() => { if (!settled) settle(null) }, 6000)
    return () => { subscription.unsubscribe(); clearTimeout(timer) }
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

    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      await supabase.from('profiles').update({ full_name: fullName.trim() }).eq('id', user.id)
    }

    setStep('done')
    setTimeout(() => router.push('/student'), 2000)
  }

  return (
    <div className="min-h-screen grid-bg scanlines flex items-center justify-center p-4">
      <style>{`
        @keyframes glow-pulse {
          0%, 100% { opacity: 0.35; }
          50% { opacity: 0.65; }
        }
        @keyframes fade-up {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* Animated glows */}
      <div style={{ position: 'fixed', top: '18%', left: '12%', width: 480, height: 480, borderRadius: '50%', background: 'radial-gradient(circle, rgba(0,245,255,0.08) 0%, transparent 70%)', animation: 'glow-pulse 4s ease-in-out infinite', pointerEvents: 'none' }} />
      <div style={{ position: 'fixed', bottom: '15%', right: '10%', width: 440, height: 440, borderRadius: '50%', background: 'radial-gradient(circle, rgba(245,230,66,0.06) 0%, transparent 70%)', animation: 'glow-pulse 5.5s ease-in-out infinite 1.2s', pointerEvents: 'none' }} />
      <div style={{ position: 'fixed', top: '55%', right: '28%', width: 320, height: 320, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,45,155,0.04) 0%, transparent 70%)', animation: 'glow-pulse 7s ease-in-out infinite 2.5s', pointerEvents: 'none' }} />

      <div className="w-full max-w-sm relative z-10">

        {/* Logo */}
        <div className="mb-10 text-center" style={{ animation: 'fade-up 0.4s ease-out' }}>
          <div className="flex items-center justify-center gap-2 mb-4">
            <Zap size={14} style={{ color: 'var(--yellow)' }} />
            <span className="mono text-xs tracking-widest" style={{ color: 'rgba(255,255,255,0.25)', letterSpacing: '0.3em' }}>PLATEFORME DE COURS</span>
          </div>
          <h1 className="text-5xl font-extrabold tracking-tight" style={{ lineHeight: 0.9 }}>
            COURSE<span style={{ color: 'var(--yellow)', textShadow: '0 0 20px rgba(245,230,66,0.4)' }}>OS</span>
          </h1>
          <div style={{ height: 2, width: 40, background: 'var(--cyan)', margin: '14px auto 0', boxShadow: '0 0 12px var(--cyan)' }} />
          {PLATFORM_AUTHOR && (
            <div className="mt-4 mono text-xs" style={{ color: 'rgba(255,255,255,0.2)', letterSpacing: '0.15em' }}>par {PLATFORM_AUTHOR}</div>
          )}
        </div>

        {/* Card */}
        <div style={{ border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(8,8,18,0.85)', backdropFilter: 'blur(24px)', animation: 'fade-up 0.4s ease-out 0.1s both' }}>
          {/* Top accent bar */}
          <div style={{
            height: 2,
            background: step === 'error'
              ? 'var(--magenta)'
              : step === 'done'
                ? 'var(--cyan)'
                : 'linear-gradient(90deg, var(--cyan), var(--yellow))',
            transition: 'background 0.4s',
          }} />

          <div className="p-8">

            {step === 'loading' && (
              <div style={{ animation: 'fade-up 0.2s ease-out', textAlign: 'center', padding: '20px 0' }}>
                <Loader2 size={28} className="animate-spin" style={{ color: 'var(--cyan)', margin: '0 auto 16px' }} />
                <p className="mono text-xs tracking-widest" style={{ color: 'var(--muted)', letterSpacing: '0.2em' }}>VÉRIFICATION DU LIEN...</p>
              </div>
            )}

            {step === 'error' && (
              <div style={{ animation: 'fade-up 0.2s ease-out', textAlign: 'center', padding: '12px 0' }}>
                <div style={{ fontSize: 44, marginBottom: 16 }}>🔗</div>
                <div className="mono text-xs tracking-widest mb-3" style={{ color: 'var(--magenta)', letterSpacing: '0.2em' }}>// LIEN INVALIDE</div>
                <p className="text-sm leading-relaxed mb-6" style={{ color: 'var(--muted)' }}>{errorMsg}</p>
                <a href="/auth/login" className="btn-ghost rounded-none px-5 py-2.5 mono text-xs">
                  ← Retour à la connexion
                </a>
              </div>
            )}

            {step === 'done' && (
              <div style={{ animation: 'fade-up 0.2s ease-out', textAlign: 'center', padding: '12px 0' }}>
                <CheckCircle2 size={44} style={{ color: 'var(--cyan)', margin: '0 auto 16px' }} />
                <div className="mono text-xs tracking-widest mb-3" style={{ color: 'var(--cyan)', letterSpacing: '0.2em' }}>// COMPTE ACTIVÉ</div>
                <p className="text-sm mb-4" style={{ color: 'var(--muted)' }}>Bienvenue ! Redirection en cours...</p>
                <Loader2 size={14} className="animate-spin" style={{ color: 'var(--muted)', margin: '0 auto' }} />
              </div>
            )}

            {step === 'form' && (
              <div key="form" style={{ animation: 'fade-up 0.2s ease-out' }}>
                <div className="mono text-xs tracking-widest mb-2" style={{ color: 'var(--cyan)', letterSpacing: '0.2em' }}>// activation du compte</div>
                <p className="text-sm mb-6 leading-relaxed" style={{ color: 'var(--muted)' }}>
                  Confirme ton nom et choisis un mot de passe pour accéder à tes cours.
                </p>
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                  <div>
                    <label className="mono text-xs block mb-2" style={{ color: 'var(--muted)', letterSpacing: '0.15em' }}>NOM COMPLET</label>
                    <input
                      className="input-neon rounded-none px-4 py-3 text-sm w-full"
                      placeholder="Prénom Nom"
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      required
                      autoFocus
                    />
                  </div>

                  <div>
                    <label className="mono text-xs block mb-2" style={{ color: 'var(--muted)', letterSpacing: '0.15em' }}>MOT DE PASSE</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        className="input-neon rounded-none px-4 py-3 text-sm w-full"
                        style={{ paddingRight: 44 }}
                        type={showPwd ? 'text' : 'password'}
                        placeholder="Min. 8 caractères"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        required
                      />
                      <button type="button" onClick={() => setShowPwd(v => !v)}
                        style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', padding: 4, lineHeight: 0 }}>
                        {showPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                    {/* Strength indicator */}
                    {password && (
                      <div className="mt-2">
                        <div style={{ display: 'flex', gap: 3, marginBottom: 4 }}>
                          {[1, 2, 3, 4].map(i => (
                            <div key={i} style={{
                              flex: 1, height: 2,
                              background: i <= strength.score ? strength.color : 'rgba(255,255,255,0.1)',
                              transition: 'background 0.3s',
                            }} />
                          ))}
                        </div>
                        <span className="mono" style={{ fontSize: 10, color: strength.color, letterSpacing: '0.1em' }}>{strength.label}</span>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="mono text-xs block mb-2" style={{ color: 'var(--muted)', letterSpacing: '0.15em' }}>CONFIRMER LE MOT DE PASSE</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        className="input-neon rounded-none px-4 py-3 text-sm w-full"
                        style={{ paddingRight: 44 }}
                        type={showConfirm ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={confirm}
                        onChange={e => setConfirm(e.target.value)}
                        required
                      />
                      <button type="button" onClick={() => setShowConfirm(v => !v)}
                        style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', padding: 4, lineHeight: 0 }}>
                        {showConfirm ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                    {mismatch && (
                      <p className="mono mt-2" style={{ fontSize: 10, color: 'var(--magenta)', letterSpacing: '0.05em' }}>
                        ✗ Les mots de passe ne correspondent pas
                      </p>
                    )}
                    {confirm && !mismatch && password === confirm && (
                      <p className="mono mt-2" style={{ fontSize: 10, color: '#4ade80', letterSpacing: '0.05em' }}>
                        ✓ Les mots de passe correspondent
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || !!mismatch}
                    className="btn-primary rounded-none py-3 flex items-center justify-center gap-2 mt-1">
                    {submitting && <Loader2 size={14} className="animate-spin" />}
                    {submitting ? 'ACTIVATION...' : 'ACTIVER MON COMPTE'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
