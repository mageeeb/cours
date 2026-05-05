import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { StudentNav } from '@/components/student/StudentNav'
import type { AppUser } from '@/types'

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const admin = createAdminClient()
  const { data: profile } = await admin.from('profiles').select('*').eq('id', user.id).single()
  if (!profile) redirect('/auth/login')

  return (
    <div className="flex min-h-screen grid-bg">
      <StudentNav user={profile as AppUser} />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  )
}
