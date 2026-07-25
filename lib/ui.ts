import type { Season } from '@/types'

// ===== デザインの基調 =====
// primary = emerald（緑：成長・達成）。イエスタ系（indigo/pink）とは独立した配色。

export const SUBJECTS = ['英語', '数学', '国語', '理科', '社会', 'その他'] as const

// ===== 教材 =====
export const MATERIALS = ['フォレスタステップ', '塾コピー'] as const
export const COPY_LESSON_MATERIAL = '塾コピー'

export const MATERIAL_COLORS: Record<string, string> = {
  フォレスタステップ: 'bg-indigo-100 text-indigo-700',
  塾コピー: 'bg-cyan-100 text-cyan-700',
}

// 塾コピーの講座（第1〜第8）
export const COPY_LESSONS = [
  '第1講座', '第2講座', '第3講座', '第4講座',
  '第5講座', '第6講座', '第7講座', '第8講座',
]

// 講座を第1→第8の順に並べる（「・」区切り文字列や配列を渡す）
export function sortLessons(lessons: string[]): string[] {
  return [...new Set(lessons)].sort(
    (a, b) => COPY_LESSONS.indexOf(a) - COPY_LESSONS.indexOf(b)
  )
}

export const SUBJECT_COLORS: Record<string, string> = {
  英語: 'bg-red-100 text-red-700',
  数学: 'bg-orange-100 text-orange-700',
  理科: 'bg-sky-100 text-sky-700',
  社会: 'bg-blue-100 text-blue-700',
  国語: 'bg-purple-100 text-purple-700',
  その他: 'bg-gray-100 text-gray-600',
}

// ===== 理解度（5段階） =====
// value は保存する文字列、それに対応する色を持つ
export type UnderstandingLevel = {
  value: string
  short: string
  color: string     // バッジ色
  dot: string       // 選択スケールの丸色
}

export const UNDERSTANDING_LEVELS: UnderstandingLevel[] = [
  { value: 'まだこれから',   short: '1', color: 'bg-rose-100 text-rose-700',       dot: 'bg-rose-400' },
  { value: '練習中',         short: '2', color: 'bg-amber-100 text-amber-700',     dot: 'bg-amber-400' },
  { value: 'できてきた',     short: '3', color: 'bg-lime-100 text-lime-700',       dot: 'bg-lime-500' },
  { value: 'ひとりでできる', short: '4', color: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
  { value: 'バッチリ！',     short: '5', color: 'bg-teal-100 text-teal-700',       dot: 'bg-teal-500' },
]

export function understandingColor(value: string): string {
  return UNDERSTANDING_LEVELS.find(l => l.value === value)?.color ?? 'bg-gray-100 text-gray-600'
}

export const SEASON_LABEL: Record<Season, string> = {
  summer: '夏期',
  winter: '冬期',
  spring: '春期',
}

// 学年内の時系列順（夏期→冬期→春期）。ボタンの並びに使う。
export const SEASON_ORDER: Record<Season, number> = { summer: 0, winter: 1, spring: 2 }

export function sortTerms<T extends { year: number; season: Season }>(terms: T[]): T[] {
  return [...terms].sort((a, b) => a.year - b.year || SEASON_ORDER[a.season] - SEASON_ORDER[b.season])
}

// ===== 入力補助（クイックタグ） =====
export const CAN_DO_TAGS = [
  '基本問題が解けるようになった',
  '解き方を自分で説明できた',
  'ミスが減ってきた',
  '時間内に解けるようになった',
  '応用問題に挑戦できた',
  '前回の復習ができていた',
]

export const STRUGGLE_TAGS = [
  '基礎の反復がもう少し必要',
  'ケアレスミスが出やすい',
  '文章題の読み取りが課題',
  '途中式を書く習慣をつけたい',
  '解くのに時間がかかる',
]

export const NEXT_TASK_TAGS = [
  '今日の類題をもう一度',
  '間違えた問題の解き直し',
  '基本問題の反復',
  '用語・単語の暗記',
]

// この講習で克服したい苦手（目標）の入力補助
export const WEAK_POINT_TAGS = [
  '英語の文法', '英単語・熟語', '数学の計算', '数学の関数・図形',
  '国語の読解', '理科の暗記・計算', '社会の暗記', '応用・記述問題',
]

export const GRADE_OPTIONS = [
  '小1', '小2', '小3', '小4', '小5', '小6',
  '中1', '中2', '中3', '高1', '高2', '高3',
]

// ===== 日付ヘルパー =====
export function formatDateDisplay(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00')
  const m = d.getMonth() + 1
  const day = d.getDate()
  const dow = ['日', '月', '火', '水', '木', '金', '土'][d.getDay()]
  return `${m}月${day}日（${dow}）`
}

export function todayStr(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
