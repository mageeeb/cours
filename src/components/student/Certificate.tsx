'use client'
import { useEffect, useRef, useState } from 'react'
import { Download, X } from 'lucide-react'

interface Props {
  studentName: string
  courseName: string
  onClose: () => void
}

export function Certificate({ studentName, courseName, onClose }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const W = 1200, H = 840
    canvas.width = W
    canvas.height = H

    // Background
    ctx.fillStyle = '#07070f'
    ctx.fillRect(0, 0, W, H)

    // Radial glow center
    const grd = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 550)
    grd.addColorStop(0, 'rgba(245,230,66,0.04)')
    grd.addColorStop(1, 'transparent')
    ctx.fillStyle = grd
    ctx.fillRect(0, 0, W, H)

    // Outer border
    ctx.strokeStyle = 'rgba(245,230,66,0.6)'
    ctx.lineWidth = 2
    ctx.strokeRect(36, 36, W - 72, H - 72)

    // Inner border
    ctx.strokeStyle = 'rgba(245,230,66,0.2)'
    ctx.lineWidth = 1
    ctx.strokeRect(48, 48, W - 96, H - 96)

    // Corner ornaments
    const corners = [[60, 60], [W - 60, 60], [60, H - 60], [W - 60, H - 60]]
    corners.forEach(([cx, cy]) => {
      ctx.strokeStyle = 'rgba(245,230,66,0.5)'
      ctx.lineWidth = 1.5
      ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.stroke()
      ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2); ctx.stroke()
    })

    // Decorative big quote
    ctx.fillStyle = 'rgba(245,230,66,0.03)'
    ctx.font = '900 360px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.fillText('"', W / 2 + 20, H / 2 + 160)

    // Header label
    ctx.fillStyle = 'rgba(245,230,66,0.55)'
    ctx.font = '600 11px monospace'
    ctx.textAlign = 'center'
    ctx.letterSpacing = '0.3em'
    ctx.fillText('// COURSEOS — CERTIFICAT DE COMPLÉTION', W / 2, 130)

    // Stars
    ;[W / 2 - 160, W / 2, W / 2 + 160].forEach(x => {
      ctx.fillStyle = 'rgba(245,230,66,0.4)'
      ctx.font = '18px sans-serif'
      ctx.fillText('★', x, 175)
    })

    // Separator
    const sepGrd = ctx.createLinearGradient(180, 0, W - 180, 0)
    sepGrd.addColorStop(0, 'transparent')
    sepGrd.addColorStop(0.3, 'rgba(245,230,66,0.3)')
    sepGrd.addColorStop(0.7, 'rgba(245,230,66,0.3)')
    sepGrd.addColorStop(1, 'transparent')
    ctx.strokeStyle = sepGrd
    ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(180, 200); ctx.lineTo(W - 180, 200); ctx.stroke()

    // "Certifie que" label
    ctx.fillStyle = 'rgba(255,255,255,0.3)'
    ctx.font = '300 16px sans-serif'
    ctx.letterSpacing = '0.05em'
    ctx.fillText('Certifie que', W / 2, 265)

    // Student name
    ctx.fillStyle = '#ffffff'
    ctx.font = '900 62px sans-serif'
    ctx.letterSpacing = '-0.02em'
    ctx.fillText(studentName, W / 2, 345)

    // Underline name
    const nameW = ctx.measureText(studentName).width
    ctx.strokeStyle = 'rgba(0,245,255,0.5)'
    ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(W / 2 - nameW / 2, 360); ctx.lineTo(W / 2 + nameW / 2, 360); ctx.stroke()

    // "a complété avec succès"
    ctx.fillStyle = 'rgba(255,255,255,0.35)'
    ctx.font = '300 18px sans-serif'
    ctx.letterSpacing = '0.02em'
    ctx.fillText('a complété avec succès le cours', W / 2, 420)

    // Course name
    ctx.fillStyle = 'rgba(0,245,255,0.9)'
    ctx.font = '700 32px sans-serif'
    ctx.letterSpacing = '0'
    ctx.fillText(courseName, W / 2, 475)

    // Date
    const dateStr = new Date().toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' })
    ctx.fillStyle = 'rgba(255,255,255,0.25)'
    ctx.font = '400 13px monospace'
    ctx.fillText(dateStr, W / 2, 530)

    // Bottom separator
    ctx.strokeStyle = sepGrd
    ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(180, 580); ctx.lineTo(W - 180, 580); ctx.stroke()

    // Platform branding
    ctx.fillStyle = 'rgba(245,230,66,0.7)'
    ctx.font = '700 22px monospace'
    ctx.fillText('COURSE', W / 2 - 20, 635)
    ctx.fillStyle = 'rgba(245,230,66,0.4)'
    ctx.font = '700 22px monospace'
    ctx.fillText('OS', W / 2 + 66, 635)

    ctx.fillStyle = 'rgba(255,255,255,0.1)'
    ctx.font = '400 11px monospace'
    ctx.fillText('Plateforme de formation interactive', W / 2, 662)

    // Signature dots
    ;[W / 2 - 8, W / 2, W / 2 + 8].forEach(x => {
      ctx.fillStyle = 'rgba(245,230,66,0.3)'
      ctx.beginPath(); ctx.arc(x, 710, 3, 0, Math.PI * 2); ctx.fill()
    })

    setReady(true)
  }, [studentName, courseName])

  function download() {
    const canvas = canvasRef.current
    if (!canvas) return
    const link = document.createElement('a')
    link.download = `certificat-${courseName.toLowerCase().replace(/\s+/g, '-')}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'rgba(7,7,15,0.92)', backdropFilter: 'blur(12px)', padding: 24 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20, width: '100%', maxWidth: 900 }}>
        <div className="mono" style={{ flex: 1, fontSize: 11, letterSpacing: '0.2em', color: 'rgba(245,230,66,0.6)' }}>// FÉLICITATIONS — COURS TERMINÉ 🎉</div>
        <button onClick={download} disabled={!ready}
          style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 18px', border: '1px solid rgba(0,245,255,0.4)', background: 'rgba(0,245,255,0.08)', color: 'rgba(0,245,255,0.9)', cursor: 'pointer', fontFamily: 'monospace', fontSize: 11, letterSpacing: '0.1em' }}>
          <Download size={12} /> TÉLÉCHARGER
        </button>
        <button onClick={onClose} style={{ padding: '8px', border: '1px solid rgba(255,255,255,0.1)', background: 'transparent', color: 'rgba(255,255,255,0.4)', cursor: 'pointer', display: 'flex' }}>
          <X size={16} />
        </button>
      </div>

      {/* Canvas preview */}
      <div style={{ width: '100%', maxWidth: 900, border: '1px solid rgba(245,230,66,0.2)', boxShadow: '0 0 80px rgba(245,230,66,0.08)' }}>
        <canvas ref={canvasRef} style={{ width: '100%', height: 'auto', display: 'block' }} />
      </div>

      <p style={{ marginTop: 16, fontSize: 11, fontFamily: 'monospace', color: 'rgba(255,255,255,0.2)', letterSpacing: '0.1em' }}>
        +100 XP — Cours terminé à 100%
      </p>
    </div>
  )
}
