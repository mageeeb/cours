import { createClient } from '@/lib/supabase/server'
import { notFound, redirect } from 'next/navigation'
import { StudentCourseViewer } from '@/components/student/StudentCourseViewer'

export default async function StudentCourseViewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  // Check enrollment
  const { data: enrollment } = await supabase
    .from('enrollments').select('*').eq('student_id', user.id).eq('course_id', id).single()
  if (!enrollment) redirect('/student')

  const { data: course } = await supabase.from('courses').select('*').eq('id', id).single()
  if (!course || course.status !== 'published') notFound()

  const { data: slides } = await supabase
    .from('slides').select('*').eq('course_id', id).order('position')

  const { data: viewedSlides } = await supabase
    .from('slide_views').select('slide_id').eq('student_id', user.id)

  return (
    <StudentCourseViewer
      course={course}
      slides={slides || []}
      enrollment={enrollment}
      studentId={user.id}
      viewedSlideIds={viewedSlides?.map(v => v.slide_id) || []}
    />
  )
}
