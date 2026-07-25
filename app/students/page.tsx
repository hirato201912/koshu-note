'use client'
import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import type { LoggedInTeacher, KoshuStudent } from '@/types'
import { GRADE_OPTIONS } from '@/lib/ui'
import { TopBar } from '../topbar'
import { AppNav } from '../nav'

export default function StudentsPage() {
  const router = useRouter()
  const [teacher, setTeacher] = useState<LoggedInTeacher | null>(null)
  const [students, setStudents] = useState<KoshuStudent[]>([])
  const [loading, setLoading] = useState(true)
  const [modalMode, setModalMode] = useState<'add' | 'edit' | null>(null)
  const [editing, setEditing] = useState<KoshuStudent | null>(null)
  const [name, setName] = useState('')
  const [grade, setGrade] = useState('')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')
  const [confirmRetire, setConfirmRetire] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem('koshu_teacher')
    if (!stored) { router.replace('/'); return }
    setTeacher(JSON.parse(stored))
  }, [router])

  const fetchStudents = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('koshu_students')
      .select('*')
      .eq('active', true)
      .order('grade')
      .order('name')
    setStudents((data ?? []) as KoshuStudent[])
    setLoading(false)
  }, [])

  useEffect(() => { if (teacher) fetchStudents() }, [teacher, fetchStudents])

  function openAdd() {
    setEditing(null); setName(''); setGrade(''); setNote(''); setErr(''); setConfirmRetire(false)
    setModalMode('add')
  }
  function openEdit(s: KoshuStudent) {
    setEditing(s); setName(s.name); setGrade(s.grade); setNote(s.note); setErr(''); setConfirmRetire(false)
    setModalMode('edit')
  }
  function close() { setModalMode(null); setEditing(null); setConfirmRetire(false) }

  async function save() {
    const nm = name.trim()
    if (!nm) return
    setSaving(true); setErr('')
    if (modalMode === 'edit' && editing) {
      const { error } = await supabase.from('koshu_students')
        .update({ name: nm, grade, note: note.trim() }).eq('id', editing.id)
      setSaving(false)
      if (error) { setErr(error.message); return }
    } else {
      const { error } = await supabase.from('koshu_students')
        .insert({ name: nm, grade, note: note.trim() })
      setSaving(false)
      if (error) { setErr(error.message); return }
    }
    await fetchStudents(); close()
  }

  async function retire() {
    if (!editing) return
    setSaving(true); setErr('')
    const { error } = await supabase.from('koshu_students').update({ active: false }).eq('id', editing.id)
    setSaving(false)
    if (error) { setErr(error.message); return }
    await fetchStudents(); close()
  }

  if (!teacher) return null

  // 学年ごとにグループ（学年順→未設定は最後）
  const order = [...GRADE_OPTIONS, '']
  const grouped = [...students].sort((a, b) => {
    const ga = order.indexOf(a.grade), gb = order.indexOf(b.grade)
    return ga !== gb ? ga - gb : a.name.localeCompare(b.name)
  })

  return (
    <div className="min-h-screen bg-gray-50">
      <TopBar title="生徒" teacherName={teacher.name} />

      <div className="px-4 py-4 max-w-lg mx-auto pb-28">
        <div className="flex items-center justify-between mb-4">
          <div className="text-sm text-gray-500">{students.length}人</div>
          <button
            onClick={openAdd}
            className="text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 px-4 py-2 rounded-xl transition-colors"
          >
            ＋ 生徒を追加
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12 text-gray-400 text-sm">読み込み中…</div>
        ) : students.length === 0 ? (
          <div className="text-center py-16 text-gray-400 text-sm">
            まだ生徒がいません。<br />「＋ 生徒を追加」から登録してください。
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {grouped.map(s => (
              <button
                key={s.id}
                onClick={() => openEdit(s)}
                className="flex items-center gap-3 bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-3 text-left hover:border-emerald-200 transition-colors"
              >
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 shrink-0">
                  {s.grade || '—'}
                </span>
                <span className="text-base font-bold text-gray-800">{s.name}</span>
                {s.note && <span className="text-xs text-gray-400 truncate flex-1 text-right">{s.note}</span>}
                <span className="text-xs text-gray-400 ml-auto shrink-0">編集</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {modalMode && (
        <div className="fixed inset-0 z-30 flex items-end sm:items-center justify-center bg-black/40 px-4">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-xl p-5 mb-4 sm:mb-0">
            <div className="text-base font-bold text-gray-800 mb-4">
              {modalMode === 'edit' ? '生徒を編集' : '生徒を追加'}
            </div>

            <label className="block text-xs font-semibold text-gray-500 mb-1">名前</label>
            <input
              type="text" value={name} onChange={e => setName(e.target.value)}
              placeholder="例：山田 太郎"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-emerald-400"
            />

            <label className="block text-xs font-semibold text-gray-500 mb-1.5">学年（任意）</label>
            <div className="flex flex-wrap gap-2 mb-4">
              {GRADE_OPTIONS.map(g => (
                <button
                  key={g} type="button"
                  onClick={() => setGrade(grade === g ? '' : g)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
                    grade === g ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>

            <label className="block text-xs font-semibold text-gray-500 mb-1">メモ（任意）</label>
            <input
              type="text" value={note} onChange={e => setNote(e.target.value)}
              placeholder="例：中学受験・算数中心"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-emerald-400"
            />

            {err && <div className="text-xs text-red-600 mb-3">{err}</div>}

            <div className="flex gap-2">
              <button onClick={close} disabled={saving}
                className="flex-1 py-2 rounded-lg text-sm font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50">
                キャンセル
              </button>
              <button onClick={save} disabled={saving || !name.trim()}
                className="flex-1 py-2 rounded-lg text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors disabled:opacity-50">
                {saving ? '保存中…' : modalMode === 'edit' ? '保存する' : '追加する'}
              </button>
            </div>

            {modalMode === 'edit' && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                {!confirmRetire ? (
                  <button onClick={() => setConfirmRetire(true)} disabled={saving}
                    className="w-full py-2 rounded-lg text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50">
                    この生徒を一覧から外す
                  </button>
                ) : (
                  <div>
                    <div className="text-xs text-gray-600 mb-2 text-center">
                      {editing?.name} さんを一覧から外します。<br />（記録は残ります）
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => setConfirmRetire(false)} disabled={saving}
                        className="flex-1 py-2 rounded-lg text-sm font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50">
                        やめる
                      </button>
                      <button onClick={retire} disabled={saving}
                        className="flex-1 py-2 rounded-lg text-sm font-semibold text-white bg-red-600 hover:bg-red-700 transition-colors disabled:opacity-50">
                        {saving ? '処理中…' : '外す'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <AppNav />
    </div>
  )
}
