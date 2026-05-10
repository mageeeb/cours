export type UserRole = 'admin' | 'student'

export interface AppUser {
  id: string
  email: string
  full_name: string
  role: UserRole
  avatar_url?: string
  created_at: string
}

export type SlideType = 'title' | 'concept' | 'code' | 'exercise' | 'resource' | 'quote'

export interface SlideContent {
  // title slide
  overline?: string
  subtitle?: string
  meta?: { label: string; value: string }[]
  // concept slide
  body?: string
  points?: { icon: string; title: string; desc: string }[]
  // code slide
  filename?: string
  code?: string
  language?: string
  note?: string
  // exercise slide
  level?: string
  duration?: string
  steps?: string[]
  tip?: string
  // resource slide
  resources?: { type: string; title: string; desc: string; url: string }[]
  // quote slide
  quote?: string
  author?: string
  // side interactive code panel (any slide type)
  sideCode?: string
  sideLanguage?: string
  sideHtml?: string
  // auto-correction: JS assertions run against student code
  tests?: string
  // solution code shown on demand
  solution?: string
}

export interface Slide {
  id: string
  course_id: string
  position: number
  type: SlideType
  title: string
  content: SlideContent
  speaker_notes?: string
  created_at: string
  updated_at: string
}

export type CourseStatus = 'draft' | 'published' | 'archived'

export interface Course {
  id: string
  title: string
  description?: string
  tags: string[]
  status: CourseStatus
  subject?: string
  duration_minutes?: number
  level?: string
  cover_color?: string
  author_id: string
  created_at: string
  updated_at: string
  slides?: Slide[]
  _count?: { slides: number; enrolled: number }
}

export interface Enrollment {
  id: string
  student_id: string
  course_id: string
  progress: number
  last_slide_index: number
  completed: boolean
  enrolled_at: string
}

export interface SlideView {
  id: string
  student_id: string
  slide_id: string
  viewed_at: string
}
