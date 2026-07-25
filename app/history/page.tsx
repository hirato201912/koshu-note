'use client'
import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import type { LoggedInTeacher, KoshuStudent, KoshuTerm, KoshuRecord, KoshuGoal } from '@/types'
import {
  SUBJECT_COLORS, UNDERSTANDING_LEVELS, understandingColor, SEASON_LABEL,
  GRADE_OPTIONS, formatDateDisplay, MATERIAL_COLORS, sortLessons, WEAK_POINT_TAGS, sortTerms,
} from '@/lib/ui'
import { TopBar } from '../topbar'
import { AppNav } from '../nav'

function toLines(text: string): string[] {
  return text.split('\n').map(s => s.trim()).filter(Boolean)
}

export default function HistoryPage() {
  const router = useRouter()
  const [teacher, setTeacher] = useState<LoggedInTeacher | null>(null)
  const [terms, setTerms] = useState<KoshuTerm[]>([])
  const [term, setTerm] = useState<KoshuTerm | null>(null)
  const [students, setStudents] = useState<KoshuStudent[]>([])
  const [student, setStudent] = useState<KoshuStudent | null>(null)
  const [records, setRecords] = useState<KoshuRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [teacherMap, setTeacherMap] = useState<Record<string, string>>({})
  const [toast, setToast] = useState('')
  const [initSel, setInitSel] = useState<{ student?: string; term?: string }>({})
  const [goal, setGoal] = useState<KoshuGoal | null>(null)
  const [goalText, setGoalText] = useState('')
  const [editingGoal, setEditingGoal] = useState(false)
  const [savingGoal, setSavingGoal] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem('koshu_teacher')
    if (!stored) { router.replace('/'); return }
    setTeacher(JSON.parse(stored))
    const p = new URLSearchParams(window.location.search)
    setInitSel({ student: p.get('student') ?? undefined, term: p.get('term') ?? undefined })
  }, [router])

  useEffect(() => {
    if (!teacher) return
    supabase.from('koshu_terms').select('*')
      .order('year', { ascending: false }).order('created_at', { ascending: false })
      .then(({ data }) => {
        const list = sortTerms((data ?? []) as KoshuTerm[])
        setTerms(list)
        const saved = list.find(t => t.id === initSel.term)
          ?? list.find(t => t.id === localStorage.getItem('koshu_selected_term'))
          ?? list.find(t => t.season === 'summer') ?? list[0] ?? null
        setTerm(saved)
      })
    supabase.from('koshu_students').select('*').eq('active', true)
      .order('grade').order('name')
      .then(({ data }) => {
        const list = (data ?? []) as KoshuStudent[]
        setStudents(list)
        const s = list.find(x => x.id === initSel.student)
        if (s) setStudent(s)
      })
    supabase.from('itoshima_teachers').select('id, name')
      .then(({ data }) => {
        const map: Record<string, string> = {}
        for (const t of data ?? []) map[t.id] = t.name
        setTeacherMap(map)
      })
  }, [teacher, initSel])

  const fetchRecords = useCallback(async () => {
    if (!term || !student) { setRecords([]); return }
    setLoading(true)
    const { data } = await supabase.from('koshu_records').select('*')
      .eq('term_id', term.id).eq('student_id', student.id)
      .order('lesson_date', { ascending: false }).order('created_at', { ascending: true })
    setRecords((data ?? []) as KoshuRecord[])
    setLoading(false)
  }, [term, student])

  useEffect(() => { fetchRecords() }, [fetchRecords])

  const fetchGoal = useCallback(async () => {
    if (!term || !student) { setGoal(null); setGoalText(''); setEditingGoal(false); return }
    const { data } = await supabase.from('koshu_goals').select('*')
      .eq('term_id', term.id).eq('student_id', student.id).maybeSingle()
    const g = (data as KoshuGoal) ?? null
    setGoal(g); setGoalText(g?.weak_points ?? ''); setEditingGoal(false)
  }, [term, student])

  useEffect(() => { fetchGoal() }, [fetchGoal])

  async function saveGoal() {
    if (!term || !student) return
    setSavingGoal(true)
    const { error } = await supabase.from('koshu_goals')
      .upsert({ term_id: term.id, student_id: student.id, weak_points: goalText.trim() },
        { onConflict: 'term_id,student_id' })
    setSavingGoal(false)
    if (error) { showToast(`保存に失敗：${error.message}`); return }
    await fetchGoal(); showToast('克服したい苦手を保存しました')
  }

  function appendGoalTag(tag: string) {
    setGoalText(prev => prev ? `${prev}\n${tag}` : tag)
  }

  function showToast(msg: string) { setToast(msg); setTimeout(() => setToast(''), 2200) }

  // 古い順（成長の流れ用）
  const chrono = [...records].sort((a, b) =>
    a.lesson_date.localeCompare(b.lesson_date) || a.created_at.localeCompare(b.created_at))

  const allCanDo = chrono.flatMap(r => toLines(r.can_do))
  // 課題は最新の授業のものを優先、なければ直近から拾う
  const latestStruggle = [...chrono].reverse().find(r => toLines(r.struggle).length > 0)
  const struggleLines = latestStruggle ? toLines(latestStruggle.struggle) : []
  // 塾コピーで取り組んだ講座（第1→第8の順）
  const allCopyLessons = sortLessons(
    chrono.flatMap(r => (r.copy_lesson ? r.copy_lesson.split('・') : []))
  )

  function buildReport(): string {
    if (!term || !student) return ''
    const L: string[] = []
    L.push(`【${term.name}】${student.name} さん 学習レポート`)
    L.push('')
    const goalWeak = goal?.weak_points?.trim() ?? ''
    if (goalWeak) {
      L.push('■ この講習で克服したい苦手（目標）')
      toLines(goalWeak).forEach(x => L.push(`・${x}`))
      L.push('')
    }
    L.push('■ できるようになったこと')
    if (allCanDo.length) allCanDo.forEach(x => L.push(`・${x}`))
    else L.push('・（記録なし）')
    L.push('')
    L.push('■ いま取り組んでいること・今後の課題')
    if (struggleLines.length) struggleLines.forEach(x => L.push(`・${x}`))
    else L.push('・（記録なし）')
    L.push('')
    if (allCopyLessons.length) {
      L.push('■ 取り組んだ講座（塾コピー）')
      L.push(`・${allCopyLessons.join('、')}`)
      L.push('')
    }
    L.push('■ 授業の記録')
    for (const r of chrono) {
      const head = [formatDateDisplay(r.lesson_date), r.subject, r.understanding && `理解度：${r.understanding}`]
        .filter(Boolean).join('／')
      L.push(`◆ ${head}`)
      const mat = [r.material, r.copy_lesson && `（${r.copy_lesson}）`].filter(Boolean).join('')
      if (mat) L.push(`　教材：${mat}`)
      if (r.content) L.push(`　学習内容：${r.content}`)
      toLines(r.can_do).forEach(x => L.push(`　できた：${x}`))
      toLines(r.next_task).forEach(x => L.push(`　次まで：${x}`))
    }
    return L.join('\n').trim()
  }

  async function copyReport() {
    const text = buildReport()
    if (!text || records.length === 0) { showToast('コピーする記録がありません'); return }
    try { await navigator.clipboard.writeText(text); showToast('レポート用の文章をコピーしました') }
    catch { showToast('コピーに失敗しました') }
  }

  if (!teacher) return null

  const grades = [...GRADE_OPTIONS, '']
  const sortedStudents = [...students].sort((a, b) => {
    const ga = grades.indexOf(a.grade), gb = grades.indexOf(b.grade)
    return ga !== gb ? ga - gb : a.name.localeCompare(b.name)
  })

  return (
    <div className="min-h-screen bg-gray-50">
      <TopBar title="履歴・レポート" teacherName={teacher.name} />

      {/* 講習会 */}
      <div className="bg-white border-b px-4 py-3">
        <div className="text-xs font-semibold text-gray-500 mb-1.5">講習会</div>
        {terms.length === 0 ? (
          <div className="text-sm text-gray-400">講習会が登録されていません</div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {terms.map(t => (
              <button key={t.id} onClick={() => { setTerm(t); localStorage.setItem('koshu_selected_term', t.id) }}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
                  term?.id === t.id ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                }`}>{SEASON_LABEL[t.season]}｜{t.name}</button>
            ))}
          </div>
        )}
      </div>

      {/* 生徒 */}
      <div className="bg-white border-b px-4 py-3">
        <div className="text-xs font-semibold text-gray-500 mb-1.5">生徒</div>
        {students.length === 0 ? (
          <div className="text-sm text-gray-400">生徒が登録されていません</div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {sortedStudents.map(s => (
              <button key={s.id} onClick={() => setStudent(s)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
                  student?.id === s.id ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                }`}>{s.grade && <span className="opacity-70 mr-1">{s.grade}</span>}{s.name}</button>
            ))}
          </div>
        )}
      </div>

      <div className="px-4 py-4 max-w-lg mx-auto pb-28">
        {!term || !student ? (
          <div className="text-center py-16 text-gray-400 text-sm">講習会と生徒を選択してください</div>
        ) : (
          <>
            {/* 克服したい苦手（目標）: 記録が無くても設定できる */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-4">
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm font-bold text-gray-800">この講習で克服したい苦手</div>
                {!editingGoal && (
                  <button onClick={() => setEditingGoal(true)}
                    className="text-xs font-semibold text-emerald-700 hover:bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg transition-colors">
                    {goal?.weak_points ? '編集' : '設定する'}
                  </button>
                )}
              </div>
              {editingGoal ? (
                <div>
                  <textarea value={goalText} onChange={e => setGoalText(e.target.value)} rows={3}
                    placeholder="期末テストに向けて克服したい苦手を記入"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400" />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {WEAK_POINT_TAGS.map(t => (
                      <button key={t} type="button" onClick={() => appendGoalTag(t)}
                        className="text-xs bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-100 rounded-full px-2.5 py-1 transition-colors">＋ {t}</button>
                    ))}
                  </div>
                  <div className="flex gap-2 mt-3">
                    <button onClick={() => { setEditingGoal(false); setGoalText(goal?.weak_points ?? '') }} disabled={savingGoal}
                      className="flex-1 py-2 rounded-lg text-sm font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50">キャンセル</button>
                    <button onClick={saveGoal} disabled={savingGoal}
                      className="flex-1 py-2 rounded-lg text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors disabled:opacity-50">
                      {savingGoal ? '保存中…' : '保存する'}
                    </button>
                  </div>
                </div>
              ) : goal?.weak_points ? (
                <div className="text-sm text-gray-700 whitespace-pre-wrap">{goal.weak_points}</div>
              ) : (
                <div className="text-sm text-gray-400">まだ設定されていません。授業のはじめに設定しておくと、レポートの軸になります。</div>
              )}
            </div>

            {loading ? (
              <div className="text-center py-12 text-gray-400 text-sm">読み込み中…</div>
            ) : records.length === 0 ? (
              <div className="text-center py-16 text-gray-400 text-sm">{student.name} さんの記録はまだありません</div>
            ) : (
              <>
            {/* 成長サマリー */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-4">
              <div className="flex items-center justify-between mb-3">
                <div className="text-sm font-bold text-gray-800">これまでの成長（{records.length}回）</div>
                <button onClick={copyReport}
                  className="text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 rounded-lg transition-colors">
                  レポートをコピー
                </button>
              </div>

              {/* 理解度の推移 */}
              <div className="mb-3">
                <div className="text-xs text-gray-400 mb-1">理解度の推移（古い→新しい）</div>
                <div className="flex items-center gap-1 flex-wrap">
                  {chrono.map(r => {
                    const lv = UNDERSTANDING_LEVELS.find(l => l.value === r.understanding)
                    return <span key={r.id} title={`${formatDateDisplay(r.lesson_date)}｜${r.understanding || '—'}`}
                      className={`w-4 h-4 rounded-full ${lv?.dot ?? 'bg-gray-200'}`} />
                  })}
                </div>
              </div>

              {/* 取り組んだ講座（塾コピー） */}
              {allCopyLessons.length > 0 && (
                <div className="mb-3">
                  <div className="text-xs text-gray-400 mb-1">取り組んだ講座（塾コピー）</div>
                  <div className="flex flex-wrap gap-1.5">
                    {allCopyLessons.map(l => (
                      <span key={l} className="text-xs font-semibold px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-700">{l}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* できるようになったこと */}
              <div className="mb-3">
                <div className="text-xs font-semibold text-emerald-700 mb-1">できるようになったこと</div>
                {allCanDo.length ? (
                  <ul className="text-sm text-gray-700 list-disc list-inside space-y-0.5">
                    {allCanDo.map((x, i) => <li key={i}>{x}</li>)}
                  </ul>
                ) : <div className="text-sm text-gray-400">記録なし</div>}
              </div>

              {/* いまの課題 */}
              <div>
                <div className="text-xs font-semibold text-amber-700 mb-1">いま取り組んでいること</div>
                {struggleLines.length ? (
                  <ul className="text-sm text-gray-700 list-disc list-inside space-y-0.5">
                    {struggleLines.map((x, i) => <li key={i}>{x}</li>)}
                  </ul>
                ) : <div className="text-sm text-gray-400">記録なし</div>}
              </div>
            </div>

            {/* 授業タイムライン */}
            <div className="text-xs font-semibold text-gray-500 mb-2 px-1">授業ごとの記録</div>
            <div className="flex flex-col gap-2">
              {records.map(r => (
                <div key={r.id} className="bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-3">
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span className="text-sm font-semibold text-gray-500">{formatDateDisplay(r.lesson_date)}</span>
                    {r.subject && <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${SUBJECT_COLORS[r.subject] ?? 'bg-gray-100 text-gray-600'}`}>{r.subject}</span>}
                    {r.understanding && <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${understandingColor(r.understanding)}`}>{r.understanding}</span>}
                    {r.material && r.material.split('・').map(m => (
                      <span key={m} className={`text-xs font-semibold px-2 py-0.5 rounded-full ${MATERIAL_COLORS[m] ?? 'bg-gray-100 text-gray-600'}`}>{m}</span>
                    ))}
                    {r.copy_lesson && <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-700">{r.copy_lesson}</span>}
                  </div>
                  {r.content && <div className="text-sm font-medium text-gray-800 mb-1">{r.content}</div>}
                  {r.can_do && (
                    <div className="text-sm text-gray-700 bg-emerald-50 rounded-lg px-3 py-1.5 mb-1 whitespace-pre-wrap">
                      <span className="font-semibold text-emerald-700">できた：</span>{r.can_do}
                    </div>
                  )}
                  {r.struggle && (
                    <div className="text-sm text-gray-700 bg-amber-50 rounded-lg px-3 py-1.5 mb-1 whitespace-pre-wrap">
                      <span className="font-semibold text-amber-700">課題：</span>{r.struggle}
                    </div>
                  )}
                  {r.next_task && <div className="text-xs text-gray-500 mt-1 whitespace-pre-wrap">次まで：{r.next_task}</div>}
                  {r.teacher_id && teacherMap[r.teacher_id] && (
                    <div className="text-xs text-gray-400 mt-1.5 text-right">{teacherMap[r.teacher_id]} 先生</div>
                  )}
                </div>
              ))}
            </div>
              </>
            )}
          </>
        )}
      </div>

      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-sm px-4 py-2 rounded-full shadow-lg z-30">{toast}</div>
      )}

      <AppNav />
    </div>
  )
}
