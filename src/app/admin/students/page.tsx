import { createClient } from '@/lib/supabase/server'
import { StudentsClient } from '@/components/admin/StudentsClient'

export default async function StudentsPage() {
  const supabase = await createClient()
  const { data: students } = await supabase
    .from('profiles').select('*').eq('role', 'student').order('created_at')
  const { data: enrollments } = await supabase
    .from('enrollments').select('*, courses(title)')

  return <StudentsClient students={students || []} enrollments={enrollments || []} />
}
