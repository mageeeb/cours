import { createClient } from '@/lib/supabase/server'
import { StudentsClient } from '@/components/admin/StudentsClient'

export default async function StudentsPage() {
  const supabase = await createClient()
  const [
    { data: students },
    { data: enrollments },
    { data: courses },
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('role', 'student').order('created_at'),
    supabase.from('enrollments').select('*, courses(id, title, cover_color)'),
    supabase.from('courses').select('id, title, cover_color, status').eq('status', 'published').order('title'),
  ])

  return <StudentsClient students={students || []} enrollments={enrollments || []} courses={courses || []} />
}
