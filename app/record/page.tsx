'use client'
import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import type { LoggedInTeacher, KoshuStudent, KoshuTerm } from '@/types'
import {
  SUBJECTS, SUBJECT_COLORS, UNDERSTANDING_LEVELS, SEASON_LABEL,
  CAN_DO_TAGS, STRUGGLE_TAGS, NEXT_TASK_TAGS, GRADE_OPTIONS, todayStr,
  MATERIALS, MATERIAL_COLORS, COPY_LESSONS, COPY_LESSON_MATERIAL, sortLessons, sortTerms,
} from '@/lib/ui'
import { TopBar } from '../topbar'
import { AppNav } from '../nav'

type DraftForm = {
  lesson_date: string
  subject: string
  materials: string[]
  copyLessons: string[]
  content: string
  understanding: string
  can_do: string
  struggle: string
  next_task: string
}

function defaultForm(): DraftForm {
  return {
    lesson_date: todayStr(), subject: '', materials: [], copyLessons: [], content: '',
    understanding: '', can_do: '', struggle: '', next_task: '',
  }
}

const SELECTED_TERM_KEY = 'koshu_selected_term'

export default function RecordPage() {
  const router = useRouter()
  const [teacher, setTeacher] = useState<LoggedInTeacher | null>(null)
  const [terms, setTerms] = useState<KoshuTerm[]>([])
  const [term, setTerm] = useState<KoshuTerm | null>(null)
  const [students, setStudents] = useState<KoshuStudent[]>([])
  const [student, setStudent] = useState<KoshuStudent | null>(null)
  const [form, setForm] = useState<DraftForm>(defaultForm)
  const [saving, setSaving] = useState(false)
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const [toast, setToast] = useState('')
  const [goalWeak, setGoalWeak] = useState('')

  const loadedKeyRef = useRef<string | null>(null)
  const draftKey = term && student ? `koshu_draft_${term.id}_${student.id}` : null

  useEffect(() => {
    const stored = localStorage.getItem('koshu_teacher')
    if (!stored) { router.replace('/'); return }
    setTeacher(JSON.parse(stored))
  }, [router])

  // 講習会（夏期を初期選択）
  useEffect(() => {
    if (!teacher) return
    supabase.from('koshu_terms').select('*').eq('active', true)
      .order('year', { ascending: false }).order('created_at', { ascending: false })
      .then(({ data }) => {
        const list = sortTerms((data ?? []) as KoshuTerm[])
        setTerms(list)
        const savedId = localStorage.getItem(SELECTED_TERM_KEY)
        const saved = list.find(t => t.id === savedId)
        const summer = list.find(t => t.season === 'summer')
        setTerm(saved ?? summer ?? list[0] ?? null)
      })
  }, [teacher])

  useEffect(() => {
    if (!teacher) return
    supabase.from('koshu_students').select('*').eq('active', true)
      .order('grade').order('name')
      .then(({ data }) => setStudents((data ?? []) as KoshuStudent[]))
  }, [teacher])

  // 選択中の生徒×講習の「克服したい苦手」を読み込み（記録中の参考に表示）
  useEffect(() => {
    if (!term || !student) { setGoalWeak(''); return }
    supabase.from('koshu_goals').select('weak_points')
      .eq('term_id', term.id).eq('student_id', student.id).maybeSingle()
      .then(({ data }) => setGoalWeak(((data?.weak_points as string) ?? '').trim()))
  }, [term, student])

  function selectTerm(t: KoshuTerm) {
    setTerm(t); localStorage.setItem(SELECTED_TERM_KEY, t.id)
  }

  // 下書き読み込み
  useEffect(() => {
    if (!draftKey) { loadedKeyRef.current = null; return }
    const saved = localStorage.getItem(draftKey)
    setForm(saved ? { ...defaultForm(), ...JSON.parse(saved) } : defaultForm())
    setSavedAt(saved ? '復元しました' : null)
    loadedKeyRef.current = draftKey
  }, [draftKey])

  // 下書き自動保存
  useEffect(() => {
    if (!draftKey || loadedKeyRef.current !== draftKey) return
    localStorage.setItem(draftKey, JSON.stringify(form))
    const d = new Date()
    setSavedAt(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} 自動保存`)
  }, [form, draftKey])

  const update = useCallback(<K extends keyof DraftForm>(key: K, value: DraftForm[K]) => {
    setForm(prev => ({ ...prev, [key]: value }))
  }, [])

  function appendTo(key: 'can_do' | 'struggle' | 'next_task', tag: string) {
    setForm(prev => ({ ...prev, [key]: prev[key] ? `${prev[key]}\n${tag}` : tag }))
  }

  function toggleMaterial(m: string) {
    setForm(prev => {
      const has = prev.materials.includes(m)
      const materials = has ? prev.materials.filter(x => x !== m) : [...prev.materials, m]
      // 塾コピーを外したら講座選択もクリア
      const copyLessons = (m === COPY_LESSON_MATERIAL && has) ? [] : prev.copyLessons
      return { ...prev, materials, copyLessons }
    })
  }

  function toggleLesson(l: string) {
    setForm(prev => ({
      ...prev,
      copyLessons: prev.copyLessons.includes(l)
        ? prev.copyLessons.filter(x => x !== l)
        : [...prev.copyLessons, l],
    }))
  }

  function showToast(msg: string) { setToast(msg); setTimeout(() => setToast(''), 2200) }

  function manualSave() {
    if (!draftKey) return
    localStorage.setItem(draftKey, JSON.stringify(form))
    showToast('途中まで端末に保存しました')
  }

  async function submit() {
    if (!term || !student || !teacher) return
    const hasContent = form.subject || form.materials.length || form.content.trim() ||
      form.can_do.trim() || form.struggle.trim() || form.understanding || form.next_task.trim()
    if (!hasContent) { showToast('内容を入力してください'); return }
    setSaving(true)
    const { error } = await supabase.from('koshu_records').insert({
      term_id: term.id, student_id: student.id, teacher_id: teacher.id,
      lesson_date: form.lesson_date, subject: form.subject,
      material: form.materials.join('・'),
      copy_lesson: sortLessons(form.copyLessons).join('・'),
      content: form.content.trim(), can_do: form.can_do.trim(),
      struggle: form.struggle.trim(), understanding: form.understanding,
      next_task: form.next_task.trim(),
    })
    setSaving(false)
    if (error) { showToast(`保存に失敗：${error.message}`); return }
    if (draftKey) localStorage.removeItem(draftKey)
    setForm(defaultForm()); setSavedAt(null)
    showToast('記録を登録しました')
  }

  if (!teacher) return null

  const grades = [...GRADE_OPTIONS, '']
  const sortedStudents = [...students].sort((a, b) => {
    const ga = grades.indexOf(a.grade), gb = grades.indexOf(b.grade)
    return ga !== gb ? ga - gb : a.name.localeCompare(b.name)
  })

  return (
    <div className="min-h-screen bg-gray-50">
      <TopBar title="記録する" teacherName={teacher.name} />

      {/* 講習会 */}
      <div className="bg-white border-b px-4 py-3">
        <div className="text-xs font-semibold text-gray-500 mb-1.5">講習会</div>
        {terms.length === 0 ? (
          <div className="text-sm text-gray-400">受付中の講習会がありません（koshu_terms に登録してください）</div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {terms.map(t => (
              <button key={t.id} onClick={() => selectTerm(t)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
                  term?.id === t.id ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                }`}>
                {SEASON_LABEL[t.season]}｜{t.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 生徒 */}
      <div className="bg-white border-b px-4 py-3">
        <div className="text-xs font-semibold text-gray-500 mb-1.5">生徒</div>
        {students.length === 0 ? (
          <div className="text-sm text-gray-400">
            生徒が登録されていません。
            <Link href="/students" className="text-emerald-600 font-semibold underline ml-1">生徒を追加</Link>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {sortedStudents.map(s => (
              <button key={s.id} onClick={() => setStudent(s)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
                  student?.id === s.id ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                }`}>
                {s.grade && <span className="opacity-70 mr-1">{s.grade}</span>}{s.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* フォーム */}
      <div className="px-4 py-4 max-w-lg mx-auto pb-28">
        {!term || !student ? (
          <div className="text-center py-16 text-gray-400 text-sm">講習会と生徒を選択してください</div>
        ) : (
          <div className="flex flex-col gap-4">
            {/* 授業のはじめに履歴確認をうながす */}
            <Link
              href={`/history?student=${student.id}&term=${term.id}`}
              className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 hover:bg-emerald-100 transition-colors"
            >
              <span className="text-sm font-semibold text-emerald-800">
                授業のはじめに「{student.name}さんのこれまで」を確認
              </span>
              <span className="text-emerald-600">→</span>
            </Link>

            {/* この夏で克服したい苦手（履歴・レポート画面で設定） */}
            {goalWeak && (
              <div className="bg-white border-l-4 border-amber-400 rounded-r-xl px-4 py-2.5 shadow-sm">
                <div className="text-xs font-semibold text-amber-700 mb-0.5">この夏で克服したい苦手</div>
                <div className="text-sm text-gray-700 whitespace-pre-wrap">{goalWeak}</div>
              </div>
            )}

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">{student.grade || '—'}</span>
              <span className="text-base font-bold text-gray-800">{student.name}</span>
              {savedAt && <span className="text-xs text-gray-400 ml-auto">{savedAt}</span>}
            </div>

            {/* 授業日 */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">授業日</label>
              <input type="date" value={form.lesson_date} onChange={e => update('lesson_date', e.target.value)}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400" />
            </div>

            {/* 教科 */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1.5">教科</label>
              <div className="flex flex-wrap gap-2">
                {SUBJECTS.map(s => (
                  <button key={s} type="button" onClick={() => update('subject', form.subject === s ? '' : s)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
                      form.subject === s ? `${SUBJECT_COLORS[s]} border-transparent ring-2 ring-offset-1 ring-emerald-300` : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                    }`}>{s}</button>
                ))}
              </div>
            </div>

            {/* 教材 */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1.5">教材（着手したもの）</label>
              <div className="flex flex-wrap gap-2">
                {MATERIALS.map(m => {
                  const on = form.materials.includes(m)
                  return (
                    <button key={m} type="button" onClick={() => toggleMaterial(m)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
                        on ? `${MATERIAL_COLORS[m]} border-transparent ring-2 ring-offset-1 ring-emerald-300` : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                      }`}>{m}</button>
                  )
                })}
              </div>
              {/* 塾コピーを選んだら講座を選択 */}
              {form.materials.includes(COPY_LESSON_MATERIAL) && (
                <div className="mt-2 bg-cyan-50 border border-cyan-100 rounded-lg p-2.5">
                  <div className="text-xs font-semibold text-cyan-800 mb-1.5">塾コピー：着手した講座</div>
                  <div className="flex flex-wrap gap-1.5">
                    {COPY_LESSONS.map(l => {
                      const on = form.copyLessons.includes(l)
                      return (
                        <button key={l} type="button" onClick={() => toggleLesson(l)}
                          className={`px-2.5 py-1 rounded-lg text-sm font-medium border transition-all ${
                            on ? 'bg-cyan-600 text-white border-cyan-600' : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                          }`}>{l}</button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* 今日の学習内容 */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">今日の学習内容</label>
              <textarea value={form.content} onChange={e => update('content', e.target.value)} rows={2}
                placeholder="例：一次関数の利用（文章題）"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400" />
            </div>

            {/* 理解度（5段階） */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1.5">理解度</label>
              <div className="grid grid-cols-5 gap-1.5">
                {UNDERSTANDING_LEVELS.map(l => {
                  const on = form.understanding === l.value
                  return (
                    <button key={l.value} type="button"
                      onClick={() => update('understanding', on ? '' : l.value)}
                      className={`flex flex-col items-center gap-1 py-2 rounded-lg border transition-all ${
                        on ? 'border-emerald-500 bg-emerald-50' : 'border-gray-200 bg-white hover:bg-gray-50'
                      }`}>
                      <span className={`w-3.5 h-3.5 rounded-full ${l.dot} ${on ? '' : 'opacity-60'}`} />
                      <span className={`text-[11px] leading-tight text-center ${on ? 'font-bold text-gray-800' : 'text-gray-500'}`}>{l.value}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* できるようになったこと */}
            <div>
              <label className="block text-xs font-semibold text-emerald-700 mb-1">できるようになったこと</label>
              <textarea value={form.can_do} onChange={e => update('can_do', e.target.value)} rows={2}
                placeholder="今日できるようになったことを記録（レポートの成長の核になります）"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400" />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {CAN_DO_TAGS.map(t => (
                  <button key={t} type="button" onClick={() => appendTo('can_do', t)}
                    className="text-xs bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-100 rounded-full px-2.5 py-1 transition-colors">＋ {t}</button>
                ))}
              </div>
            </div>

            {/* まだ難しいこと */}
            <div>
              <label className="block text-xs font-semibold text-amber-700 mb-1">まだ難しいこと・課題</label>
              <textarea value={form.struggle} onChange={e => update('struggle', e.target.value)} rows={2}
                placeholder="まだ難しい点・次に伸ばしたい点"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400" />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {STRUGGLE_TAGS.map(t => (
                  <button key={t} type="button" onClick={() => appendTo('struggle', t)}
                    className="text-xs bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-100 rounded-full px-2.5 py-1 transition-colors">＋ {t}</button>
                ))}
              </div>
            </div>

            {/* 次までに取り組むこと（任意） */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">
                次までに取り組むこと <span className="font-normal text-gray-400">（任意・宿題や自主学習）</span>
              </label>
              <textarea value={form.next_task} onChange={e => update('next_task', e.target.value)} rows={2}
                placeholder="次回までに個別に取り組んでほしいこと"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400" />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {NEXT_TASK_TAGS.map(t => (
                  <button key={t} type="button" onClick={() => appendTo('next_task', t)}
                    className="text-xs bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-200 rounded-full px-2.5 py-1 transition-colors">＋ {t}</button>
                ))}
              </div>
            </div>

            {/* 操作 */}
            <div className="flex gap-2 mt-2">
              <button type="button" onClick={manualSave}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors">
                途中保存
              </button>
              <button type="button" onClick={submit} disabled={saving}
                className="flex-[2] py-2.5 rounded-xl text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 transition-colors">
                {saving ? '登録中…' : 'この記録を登録する'}
              </button>
            </div>
            <p className="text-xs text-gray-400 text-center">
              入力は自動でこの端末に下書き保存されます。「登録」でレポート用の履歴に残ります。
            </p>
          </div>
        )}
      </div>

      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-sm px-4 py-2 rounded-full shadow-lg z-30">{toast}</div>
      )}

      <AppNav />
    </div>
  )
}
