'use client'
import { useRouter } from 'next/navigation'
import { PresentationMode } from './PresentationMode'
import type { Course, Slide } from '@/types'

export function PresentationPageClient({ course, slides }: { course: Course; slides: Slide[] }) {
  const router = useRouter()
  return (
    <PresentationMode
      course={course}
      slides={slides}
      onClose={() => router.push(`/admin/courses/${course.id}`)}
    />
  )
}
