'use client'
import { useState, useRef, useEffect } from 'react'
import type { Course, Slide } from '@/types'
import { Bot, Send, Loader2, Sparkles, Wand2, FileText, Code2, Dumbbell } from 'lucide-react'

type Message = { role: 'user' | 'assistant'; content: string }

const QUICK_ACTIONS = [
  { icon: Wand2, label: 'Améliorer cette slide', prompt: 'Améliore et enrichis le contenu de cette slide. Rends-la plus claire et pédagogique.' },
  { icon: FileText, label: 'Slide concept sur ce sujet', prompt: 'Génère une slide de type "concept" complète avec des points clés pertinents.' },
  { icon: Code2, label: 'Slide code d\'exemple', prompt: 'Génère une slide de type "code" avec un exemple pratique et bien commenté.' },
  { icon: Dumbbell, label: 'Exercice pratique', prompt: 'Génère une slide d\'exercice pratique avec des étapes claires et progressives.' },
]

export function AiAssistant({ course, currentSlide, onUpdateSlide, onAddSlide }: {
  course: Course
  currentSlide: Slide | null
  onUpdateSlide: (s: Slide) => void
  onAddSlide: (s: Partial<Slide>) => void
}) {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: `Salut Nanouchka ! 👋 Je suis là pour t'aider à préparer ton cours **"${course.title}"**.\n\nJe peux :\n- Générer des slides complètes\n- Améliorer le contenu existant\n- Créer des exercices\n- Suggérer des exemples de code\n- Reformuler des explications\n\nDis-moi ce dont tu as besoin !` }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  async function sendMessage(text?: string) {
    const msg = text || input.trim()
    if (!msg || loading) return
    setInput('')

    const userMsg: Message = { role: 'user', content: msg }
    setMessages(prev => [...prev, userMsg])
    setLoading(true)

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMsg]
            .filter(m => !m.content.startsWith('__SLIDE_DATA__'))
            .map(m => ({ role: m.role, content: m.content })),
          courseContext: {
            title: course.title,
            subject: course.subject,
            level: course.level,
            description: course.description,
          },
          currentSlide: currentSlide ? {
            type: currentSlide.type,
            title: currentSlide.title,
            content: currentSlide.content,
          } : null,
        })
      })
      const data = await res.json()
      const assistantMsg: Message = { role: 'assistant', content: data.message }
      setMessages(prev => [...prev, assistantMsg])

      // If AI returned structured slide data, propose to add it
      if (data.slide) {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: `__SLIDE_DATA__${JSON.stringify(data.slide)}`
        }])
      }
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Erreur de connexion. Réessaie.' }])
    } finally {
      setLoading(false)
    }
  }

  function renderMessage(msg: Message, i: number) {
    if (msg.content.startsWith('__SLIDE_DATA__')) {
      const slideData = JSON.parse(msg.content.replace('__SLIDE_DATA__', ''))
      return (
        <div key={i} className="flex justify-start">
          <div className="max-w-full border p-3" style={{ borderColor: 'rgba(245,230,66,0.3)', background: 'rgba(245,230,66,0.05)' }}>
            <div className="mono text-xs mb-2" style={{ color: 'var(--yellow)' }}>// slide générée</div>
            <div className="text-sm font-bold mb-1">{slideData.title}</div>
            <div className="mono text-xs mb-3" style={{ color: 'var(--muted)' }}>type: {slideData.type}</div>
            <div className="flex gap-2">
              <button onClick={() => onAddSlide(slideData)}
                className="btn-primary rounded-none px-3 py-1.5 text-xs">Ajouter au cours</button>
              {currentSlide && (
                <button onClick={() => onUpdateSlide({ ...currentSlide, type: slideData.type || currentSlide.type, title: slideData.title, content: slideData.content, speaker_notes: slideData.speaker_notes || currentSlide.speaker_notes })}
                  className="btn-ghost rounded-none px-3 py-1.5 text-xs">Remplacer actuelle</button>
              )}
            </div>
          </div>
        </div>
      )
    }

    const isUser = msg.role === 'user'
    return (
      <div key={i} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
        <div className={`max-w-xs lg:max-w-sm rounded-none px-3 py-2.5 text-sm leading-relaxed`}
          style={isUser
            ? { background: 'rgba(245,230,66,0.1)', border: '1px solid rgba(245,230,66,0.2)', color: 'var(--text)' }
            : { background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', color: 'var(--text)' }}>
          {!isUser && <div className="flex items-center gap-1.5 mb-1.5">
            <Bot size={10} style={{ color: 'var(--yellow)' }} />
            <span className="mono text-xs" style={{ color: 'var(--yellow)', fontSize: 9 }}>CLAUDE</span>
          </div>}
          <div style={{ whiteSpace: 'pre-wrap' }}
            dangerouslySetInnerHTML={{ __html: msg.content.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-4 py-3 border-b flex items-center gap-2 flex-shrink-0" style={{ borderColor: 'var(--border)' }}>
        <Sparkles size={14} style={{ color: 'var(--yellow)' }} />
        <span className="mono text-xs tracking-widest" style={{ color: 'var(--yellow)' }}>ASSISTANT CLAUDE</span>
      </div>

      {/* Quick actions */}
      <div className="px-3 py-2 border-b flex flex-col gap-1 flex-shrink-0" style={{ borderColor: 'var(--border)' }}>
        <div className="mono text-xs mb-1 px-1" style={{ color: 'var(--muted)' }}>ACTIONS RAPIDES</div>
        {QUICK_ACTIONS.map(({ icon: Icon, label, prompt }) => (
          <button key={label} onClick={() => sendMessage(prompt)}
            className="flex items-center gap-2 px-2 py-1.5 border text-left transition-all mono text-xs"
            style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--yellow)'; e.currentTarget.style.color = 'var(--yellow)' }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--muted)' }}>
            <Icon size={11} />
            <span style={{ fontSize: 10 }}>{label.toUpperCase()}</span>
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3">
        {messages.map((m, i) => renderMessage(m, i))}
        {loading && (
          <div className="flex justify-start">
            <div className="flex items-center gap-2 px-3 py-2 border" style={{ borderColor: 'var(--border)' }}>
              <Loader2 size={12} className="animate-spin" style={{ color: 'var(--yellow)' }} />
              <span className="mono text-xs" style={{ color: 'var(--muted)' }}>Claude réfléchit...</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t flex gap-2 flex-shrink-0" style={{ borderColor: 'var(--border)' }}>
        <input className="input-neon rounded-none px-3 py-2 text-sm flex-1"
          placeholder="Ex: génère une slide sur les closures..."
          value={input} onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()} />
        <button onClick={() => sendMessage()} disabled={loading || !input.trim()}
          className="btn-primary rounded-none px-3 py-2 flex-shrink-0">
          <Send size={14} />
        </button>
      </div>
    </div>
  )
}
