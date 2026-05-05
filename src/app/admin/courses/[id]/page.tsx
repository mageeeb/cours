import { createClient } from '@/lib/supabase/server'
import { notFound, redirect } from 'next/navigation'
import { CourseEditorClient } from '@/components/admin/CourseEditorClient'

export default async function CourseEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: course } = await supabase
    .from('courses').select('*').eq('id', id).single()
  if (!course) notFound()

  const { data: slides } = await supabase
    .from('slides').select('*').eq('course_id', id).order('position')

  const { data: students } = await supabase
    .from('profiles').select('id, full_name, email').eq('role', 'student')

  const { data: enrollments } = await supabase
    .from('enrollments').select('student_id').eq('course_id', id)

  return (
    <CourseEditorClient
      course={course}
      initialSlides={slides || []}
      students={students || []}
      enrolledIds={enrollments?.map(e => e.student_id) || []}
    />
  )
}
