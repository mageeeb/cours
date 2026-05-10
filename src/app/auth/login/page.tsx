'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { Loader2, Eye, EyeOff, Mail, ArrowLeft, Zap } from 'lucide-react'

type Mode = 'login' | 'reset' | 'reset-sent'

const PLATFORM_AUTHOR = process.env.NEXT_PUBLIC_PLATFORM_AUTHOR

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { toast.error(error.message); setLoading(false); return }
    window.location.href = '/'
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const redirectTo = `${process.env.NEXT_PUBLIC_SITE_URL || window.location.origin}/auth/reset-password`
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })
    if (error) { toast.error(error.message); setLoading(false); return }
    setMode('reset-sent')
    setLoading(false)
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
      <div style={{ position: 'fixed', top: '18%', left: '12%', width: 480, height: 480, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,45,155,0.09) 0%, transparent 70%)', animation: 'glow-pulse 4s ease-in-out infinite', pointerEvents: 'none' }} />
      <div style={{ position: 'fixed', bottom: '15%', right: '10%', width: 440, height: 440, borderRadius: '50%', background: 'radial-gradient(circle, rgba(245,230,66,0.07) 0%, transparent 70%)', animation: 'glow-pulse 5.5s ease-in-out infinite 1.2s', pointerEvents: 'none' }} />
      <div style={{ position: 'fixed', top: '55%', right: '28%', width: 320, height: 320, borderRadius: '50%', background: 'radial-gradient(circle, rgba(0,245,255,0.05) 0%, transparent 70%)', animation: 'glow-pulse 7s ease-in-out infinite 2.5s', pointerEvents: 'none' }} />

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
            background: mode === 'login'
              ? 'linear-gradient(90deg, var(--yellow), var(--magenta))'
              : 'var(--cyan)',
            transition: 'background 0.4s',
          }} />

          <div className="p-8">

            {/* LOGIN */}
            {mode === 'login' && (
              <div key="login" style={{ animation: 'fade-up 0.2s ease-out' }}>
                <div className="mono text-xs tracking-widest mb-6" style={{ color: 'var(--yellow)', letterSpacing: '0.2em' }}>// connexion</div>
                <form onSubmit={handleLogin} className="flex flex-col gap-4">
                  <div>
                    <label className="mono text-xs block mb-2" style={{ color: 'var(--muted)', letterSpacing: '0.15em' }}>EMAIL</label>
                    <input className="input-neon rounded-none px-4 py-3 text-sm w-full"
                      type="email" placeholder="ton@email.com"
                      value={email} onChange={e => setEmail(e.target.value)}
                      required autoFocus />
                  </div>
                  <div>
                    <label className="mono text-xs block mb-2" style={{ color: 'var(--muted)', letterSpacing: '0.15em' }}>MOT DE PASSE</label>
                    <div style={{ position: 'relative' }}>
                      <input className="input-neon rounded-none px-4 py-3 text-sm w-full"
                        style={{ paddingRight: 44 }}
                        type={showPwd ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={password} onChange={e => setPassword(e.target.value)} required />
                      <button type="button" onClick={() => setShowPwd(v => !v)}
                        style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', padding: 4, lineHeight: 0 }}>
                        {showPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>
                  <button type="submit" disabled={loading}
                    className="btn-primary rounded-none py-3 flex items-center justify-center gap-2 mt-1">
                    {loading && <Loader2 size={14} className="animate-spin" />}
                    {loading ? 'CONNEXION...' : 'SE CONNECTER'}
                  </button>
                </form>
                <button onClick={() => { setMode('reset'); setPassword('') }}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', width: '100%', marginTop: 20, fontSize: 11, fontFamily: 'monospace', color: 'rgba(255,255,255,0.3)', letterSpacing: '0.05em' }}
                  className="hover:opacity-100 transition-opacity">
                  Mot de passe oublié ?
                </button>
              </div>
            )}

            {/* RESET */}
            {mode === 'reset' && (
              <div key="reset" style={{ animation: 'fade-up 0.2s ease-out' }}>
                <div className="mono text-xs tracking-widest mb-2" style={{ color: 'var(--cyan)', letterSpacing: '0.2em' }}>// réinitialisation</div>
                <p className="text-sm mb-6 leading-relaxed" style={{ color: 'var(--muted)' }}>
                  Entre ton adresse email — on t&apos;envoie un lien pour choisir un nouveau mot de passe.
                </p>
                <form onSubmit={handleReset} className="flex flex-col gap-4">
                  <div>
                    <label className="mono text-xs block mb-2" style={{ color: 'var(--muted)', letterSpacing: '0.15em' }}>EMAIL</label>
                    <input className="input-neon rounded-none px-4 py-3 text-sm w-full"
                      type="email" placeholder="ton@email.com"
                      value={email} onChange={e => setEmail(e.target.value)}
                      required autoFocus />
                  </div>
                  <button type="submit" disabled={loading}
                    className="btn-primary rounded-none py-3 flex items-center justify-center gap-2 mt-1">
                    {loading ? <Loader2 size={14} className="animate-spin" /> : <Mail size={14} />}
                    {loading ? 'ENVOI...' : 'ENVOYER LE LIEN'}
                  </button>
                </form>
                <button onClick={() => setMode('login')}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', width: '100%', marginTop: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 11, fontFamily: 'monospace', color: 'rgba(255,255,255,0.3)', letterSpacing: '0.05em' }}
                  className="hover:opacity-100 transition-opacity">
                  <ArrowLeft size={11} /> Retour à la connexion
                </button>
              </div>
            )}

            {/* RESET SENT */}
            {mode === 'reset-sent' && (
              <div key="reset-sent" style={{ animation: 'fade-up 0.2s ease-out', textAlign: 'center', padding: '12px 0' }}>
                <div style={{ fontSize: 44, marginBottom: 16 }}>📧</div>
                <div className="mono text-xs tracking-widest mb-3" style={{ color: 'var(--cyan)', letterSpacing: '0.2em' }}>// EMAIL ENVOYÉ</div>
                <p className="text-sm leading-relaxed mb-6" style={{ color: 'var(--muted)' }}>
                  Lien envoyé à <strong style={{ color: 'var(--text)' }}>{email}</strong>.<br />
                  Vérifie ta boîte mail.
                </p>
                <button onClick={() => setMode('login')}
                  className="btn-ghost rounded-none px-5 py-2.5 mono text-xs">
                  ← Retour à la connexion
                </button>
              </div>
            )}
          </div>
        </div>

        <p className="text-center mt-6 mono" style={{ fontSize: 10, color: 'rgba(255,255,255,0.15)', letterSpacing: '0.05em' }}>
          Pas encore de compte ? Contacte ton formateur.
        </p>
      </div>
    </div>
  )
}
