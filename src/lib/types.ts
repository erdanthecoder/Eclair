export type Profile = {
  id: string
  username: string | null
  display_name: string
  bio: string
  school: string
  subjects: string[]
  avatar_url: string | null
  banner_url: string | null
  accent: string
  curriculum: Curriculum | null
  is_owner: boolean
  go_plus: boolean
  teacher_verified: boolean
  creator_verified: boolean
  created_at: string
  role: 'student' | 'teacher' | 'staff' | 'parent' | 'other' | null
  age_band: 'under13' | '13-15' | '16-17' | '18+' | null
  year_group: string | null
  country: string | null
  about_done_at: string | null
}

export type ResourceKind = 'guide' | 'formulas' | 'notes' | 'presentation' | 'document' | 'revision'
export type FileRef = { name: string; path: string; size: number; type: string }

export type Resource = {
  id: string
  author_id: string
  title: string
  subject: string
  level: string
  summary: string
  body: string
  kind: ResourceKind
  book_id: string | null
  unit_id: string | null
  visibility: 'private' | 'public'
  status: 'draft' | 'pending' | 'approved' | 'rejected'
  review_note: string
  submitted_at: string | null
  review_due_at: string | null
  price_cents: number
  files: FileRef[]
  cover_url: string | null
  curriculum: Curriculum | null
  rating_avg: number
  rating_count: number
  created_at: string
  updated_at: string
  author?: Profile
}

export type Question = {
  id: string
  resource_id: string
  kind: 'mcq' | 'written'
  prompt: string
  options: string[]
  correct_index: number | null
  model_answer: string
  keywords: string[]
  explanation: string
  position: number
}

export type Flashcard = { id: string; resource_id: string; front: string; back: string; position: number }

export type Book = {
  id: string; author_id: string; title: string; book_author: string; subject: string; level: string
  description: string; file_path: string | null; cover_url: string | null; curriculum: Curriculum | null; created_at: string
}
export type Unit = { id: string; book_id: string; title: string; position: number }

export const KIND_LABEL: Record<ResourceKind, string> = {
  guide: 'Explained topic', formulas: 'Formulas & equations', notes: 'Notes',
  presentation: 'Presentation', document: 'Document', revision: 'My revision',
}

export const SUBJECTS = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'History', 'Geography',
  'Computer Science', 'Economics', 'Business', 'Languages', 'Art', 'Music', 'Psychology', 'General']

export type Curriculum = 'british' | 'international' | 'american'
export const CURRICULA: { id: Curriculum; label: string; flag: string; levels: string[] }[] = [
  { id: 'british', label: 'British', flag: '🇬🇧', levels: ['KS3', 'GCSE', 'A-Level', 'AS-Level', 'BTEC', 'Scottish Nationals', 'Scottish Highers', 'University'] },
  { id: 'international', label: 'International', flag: '🌍', levels: ['IGCSE', 'Cambridge Checkpoint', 'IB MYP', 'IB Diploma (SL)', 'IB Diploma (HL)', 'Cambridge A-Level', 'University'] },
  { id: 'american', label: 'American', flag: '🇺🇸', levels: ['Middle School', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12', 'AP', 'SAT', 'ACT', 'College'] },
]
export const curriculumOf = (c: Curriculum | null | undefined) => CURRICULA.find(x => x.id === c) ?? null
