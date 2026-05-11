'use client'
import { Search } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef } from 'react'

export function CourseSearchBar({ defaultValue }: { defaultValue?: string }) {
  const router = useRouter()
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    clearTimeout(timerRef.current)
    const val = e.target.value.trim()
    timerRef.current = setTimeout(() => {
      router.replace(val ? `/admin/courses?q=${encodeURIComponent(val)}` : '/admin/courses')
    }, 300)
  }

  return (
    <div style={{ position: 'relative' }}>
      <Search size={12} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)', pointerEvents: 'none' }} />
      <input
        className="input-neon rounded-none text-sm"
        style={{ paddingLeft: 30, paddingRight: 12, paddingTop: 7, paddingBottom: 7, width: 220 }}
        placeholder="Rechercher un cours..."
        defaultValue={defaultValue}
        onChange={handleChange}
      />
    </div>
  )
}
