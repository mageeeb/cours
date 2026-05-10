import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

async function requireAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') return null
  return user
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin()
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { student_id, course_id } = await req.json()
  if (!student_id || !course_id) return NextResponse.json({ error: 'student_id et course_id requis' }, { status: 400 })

  const db = createAdminClient()
  const { error } = await db.from('enrollments').upsert(
    { student_id, course_id, progress: 0, last_slide_index: 0, completed: false },
    { onConflict: 'student_id,course_id', ignoreDuplicates: true }
  )
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ success: true })
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin()
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { student_id, course_id } = await req.json()
  if (!student_id || !course_id) return NextResponse.json({ error: 'student_id et course_id requis' }, { status: 400 })

  const db = createAdminClient()
  const { error } = await db.from('enrollments').delete().eq('student_id', student_id).eq('course_id', course_id)
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ success: true })
}
