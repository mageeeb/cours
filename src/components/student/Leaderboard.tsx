'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { X, Trophy } from 'lucide-react'

interface Entry {
  student_id: string
  progress: number
  completed: boolean
  full_name: string
}

const MEDALS = ['🥇', '🥈', '🥉']

export function Leaderboard({ courseId, currentStudentId, onClose }: {
  courseId: string
  currentStudentId: string
  onClose: () => void
}) {
  const [entries, setEntries] = useState<Entry[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    async function load() {
      // Get enrollments for this course with profile names
      const { data } = await supabase
        .from('enrollments')
        .select('student_id, progress, completed, profiles!inner(full_name)')
        .eq('course_id', courseId)
        .order('progress', { ascending: false })
        .limit(20)

      if (data) {
        setEntries(data.map(e => ({
          student_id: e.student_id,
          progress: e.progress,
          completed: e.completed,
          full_name: (e.profiles as unknown as { full_name: string }).full_name ?? 'Étudiant',
        })))
      }
      setLoading(false)
    }
    load()
  }, [courseId])

  const myRank = entries.findIndex(e => e.student_id === currentStudentId) + 1

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(7,7,15,0.85)', backdropFilter: 'blur(10px)', padding: 24 }}
      onClick={onClose}>
      <div style={{ width: '100%', maxWidth: 480, border: '1px solid rgba(245,230,66,0.2)', background: '#0a0a14', padding: 28 }}
        onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
          <Trophy size={16} style={{ color: 'rgba(245,230,66,0.7)' }} />
          <span className="mono" style={{ flex: 1, fontSize: 11, letterSpacing: '0.2em', color: 'rgba(245,230,66,0.7)' }}>// CLASSEMENT DU COURS</span>
          {myRank > 0 && (
            <span className="mono" style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)' }}>Votre rang: #{myRank}</span>
          )}
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.3)', cursor: 'pointer', padding: 4 }}><X size={14} /></button>
        </div>

        {loading ? (
          <div className="mono" style={{ textAlign: 'center', color: 'rgba(255,255,255,0.2)', fontSize: 12, padding: '32px 0' }}>chargement···</div>
        ) : entries.length === 0 ? (
          <div className="mono" style={{ textAlign: 'center', color: 'rgba(255,255,255,0.2)', fontSize: 12, padding: '32px 0' }}>Aucun étudiant inscrit</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {entries.map((e, i) => {
              const isMe = e.student_id === currentStudentId
              return (
                <div key={e.student_id} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '10px 14px',
                  background: isMe ? 'rgba(0,245,255,0.06)' : i < 3 ? 'rgba(245,230,66,0.03)' : 'rgba(255,255,255,0.02)',
                  border: `1px solid ${isMe ? 'rgba(0,245,255,0.25)' : i < 3 ? 'rgba(245,230,66,0.12)' : 'rgba(255,255,255,0.05)'}`,
                }}>
                  <span style={{ fontSize: i < 3 ? 18 : 13, width: 28, textAlign: 'center', flexShrink: 0, color: 'rgba(255,255,255,0.3)', fontFamily: 'monospace' }}>
                    {i < 3 ? MEDALS[i] : `#${i + 1}`}
                  </span>
                  <span style={{ flex: 1, fontSize: 13, fontWeight: isMe ? 700 : 400, color: isMe ? 'rgba(0,245,255,0.9)' : '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {e.full_name}{isMe ? ' (vous)' : ''}
                  </span>
                  {e.completed && <span style={{ fontSize: 10, fontFamily: 'monospace', color: 'rgba(245,230,66,0.7)', marginRight: 4 }}>✓</span>}
                  {/* Progress bar */}
                  <div style={{ width: 80, position: 'relative' }}>
                    <div style={{ height: 3, background: 'rgba(255,255,255,0.07)', width: '100%' }}>
                      <div style={{ height: '100%', width: `${e.progress}%`, background: isMe ? 'var(--cyan)' : i < 3 ? 'rgba(245,230,66,0.6)' : 'rgba(255,255,255,0.2)', transition: 'width 0.5s ease' }} />
                    </div>
                    <span className="mono" style={{ position: 'absolute', right: 0, top: 6, fontSize: 9, color: 'rgba(255,255,255,0.3)' }}>{e.progress}%</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
