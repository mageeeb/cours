'use client'
import { usePathname } from 'next/navigation'
import { StudentNav } from '@/components/student/StudentNav'
import type { AppUser } from '@/types'

export function StudentLayoutClient({ user, children }: { user: AppUser; children: React.ReactNode }) {
  const pathname = usePathname()
  if (pathname.startsWith('/student/courses/')) return <>{children}</>
  return (
    <div className="flex min-h-screen grid-bg">
      <StudentNav user={user} />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  )
}
