'use client'
import { useState } from 'react'
import type { Slide } from '@/types'
import { SLIDE_TYPE_COLORS, SLIDE_TYPE_LABELS } from '@/lib/utils'
import { Plus, Trash2, GripVertical } from 'lucide-react'

const SLIDE_TYPES: Slide['type'][] = ['title', 'concept', 'code', 'exercise', 'resource', 'quote']

export function SlideList({ slides, selected, onSelect, onAdd, onDelete, onReorder }: {
  slides: Slide[]
  selected: Slide | null
  onSelect: (s: Slide) => void
  onAdd: (type: Slide['type']) => void
  onDelete: (id: string) => void
  onReorder: (slides: Slide[]) => void
}) {
  const [showAddMenu, setShowAddMenu] = useState(false)
  const [dragging, setDragging] = useState<number | null>(null)

  function handleDragStart(i: number) { setDragging(i) }
  function handleDragOver(e: React.DragEvent, i: number) {
    e.preventDefault()
    if (dragging === null || dragging === i) return
    const newSlides = [...slides]
    const [moved] = newSlides.splice(dragging, 1)
    newSlides.splice(i, 0, moved)
    setDragging(i)
    onReorder(newSlides)
  }
  function handleDragEnd() { setDragging(null) }

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <div className="flex-1 overflow-y-auto py-2">
        {slides.map((slide, i) => {
          const color = SLIDE_TYPE_COLORS[slide.type]
          const isSelected = selected?.id === slide.id
          return (
            <div key={slide.id}
              draggable
              onDragStart={() => handleDragStart(i)}
              onDragOver={e => handleDragOver(e, i)}
              onDragEnd={handleDragEnd}
              onClick={() => onSelect(slide)}
              className="flex items-center gap-2 mx-2 px-2 py-2 cursor-pointer border mb-1 group transition-all"
              style={isSelected ? { borderColor: color, background: `${color}10` } : { borderColor: 'transparent' }}
              onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = 'rgba(255,255,255,0.03)' }}
              onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = 'transparent' }}>
              <GripVertical size={12} style={{ color: 'var(--muted)', opacity: 0.4 }} className="flex-shrink-0" />
              <div className="w-1 h-8 flex-shrink-0" style={{ background: color }} />
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold truncate" style={isSelected ? { color } : { color: 'var(--text)' }}>
                  {slide.title}
                </div>
                <div className="mono text-xs" style={{ color: 'var(--muted)', fontSize: 9 }}>
                  {String(i + 1).padStart(2, '0')} · {SLIDE_TYPE_LABELS[slide.type]}
                </div>
              </div>
              <button onClick={e => { e.stopPropagation(); onDelete(slide.id) }}
                className="opacity-0 group-hover:opacity-100 p-1 transition-opacity"
                style={{ color: 'var(--magenta)' }}>
                <Trash2 size={11} />
              </button>
            </div>
          )
        })}
      </div>

      {/* Add slide */}
      <div className="border-t p-3 flex-shrink-0" style={{ borderColor: 'var(--border)' }}>
        {showAddMenu ? (
          <div className="flex flex-col gap-1">
            <div className="mono text-xs mb-2 px-1" style={{ color: 'var(--muted)' }}>TYPE DE SLIDE</div>
            {SLIDE_TYPES.map(type => (
              <button key={type} onClick={() => { onAdd(type); setShowAddMenu(false) }}
                className="flex items-center gap-2 px-3 py-2 border text-left transition-all mono text-xs"
                style={{ borderColor: 'var(--border)', color: SLIDE_TYPE_COLORS[type] }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                <div className="w-2 h-2 flex-shrink-0" style={{ background: SLIDE_TYPE_COLORS[type] }} />
                {SLIDE_TYPE_LABELS[type].toUpperCase()}
              </button>
            ))}
            <button onClick={() => setShowAddMenu(false)} className="mono text-xs py-1" style={{ color: 'var(--muted)' }}>Annuler</button>
          </div>
        ) : (
          <button onClick={() => setShowAddMenu(true)}
            className="btn-ghost w-full rounded-none py-2 flex items-center justify-center gap-2 text-xs">
            <Plus size={12} /> AJOUTER SLIDE
          </button>
        )}
      </div>
    </div>
  )
}
