export type LoggedInTeacher = {
  id: string
  name: string
  code: number
}

// 講習会専用の生徒（yesta_students とは分離）
export type KoshuStudent = {
  id: string
  name: string
  grade: string   // 任意（''もあり）
  note: string    // 任意
  active: boolean
  created_at: string
}

export type Season = 'summer' | 'winter' | 'spring'

// 講習会マスタ
export type KoshuTerm = {
  id: string
  name: string        // 例: 2026 夏期講習
  season: Season
  year: number
  start_date: string | null
  end_date: string | null
  active: boolean
  created_at: string
}

// 授業記録（1コマ＝1レコード。成長の記録）
export type KoshuRecord = {
  id: string
  term_id: string
  student_id: string
  teacher_id: string | null
  lesson_date: string
  subject: string
  material: string         // 使った教材（フォレスタステップ / 塾コピー、複数は「・」）
  copy_lesson: string      // 塾コピーの講座（第1講座〜、複数は「・」）
  content: string          // 今日の学習内容
  can_do: string           // できるようになったこと
  struggle: string         // まだ難しいこと・課題
  understanding: string    // 理解度（5段階ラベル）
  next_task: string        // 次までに取り組むこと（任意）
  created_at: string
  updated_at: string
}

// 講習×生徒ごとの目標（この講習で克服したい苦手）
export type KoshuGoal = {
  id: string
  term_id: string
  student_id: string
  weak_points: string
  updated_at: string
  created_at: string
}
