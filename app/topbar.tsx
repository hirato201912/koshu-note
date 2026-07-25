'use client'
import { useRouter } from 'next/navigation'

export function TopBar({ title, teacherName }: { title: string; teacherName?: string }) {
  const router = useRouter()
  return (
    <header className="bg-emerald-600 text-white px-4 py-3 flex items-center justify-between sticky top-0 z-10">
      <div className="flex items-center gap-2.5">
        <span className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
          <svg width="20" height="20" viewBox="0 0 512 512" aria-hidden>
            <path d="M150 268 L226 344 L372 176" fill="none" stroke="#fff" strokeWidth="54" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <div>
          <div className="text-lg font-bold leading-tight">{title}</div>
          {teacherName && <div className="text-xs text-emerald-100">{teacherName} 先生</div>}
        </div>
      </div>
      <button
        onClick={() => { localStorage.removeItem('koshu_teacher'); router.replace('/') }}
        className="text-xs bg-emerald-700 hover:bg-emerald-800 px-3 py-1.5 rounded-lg transition-colors"
      >
        ログアウト
      </button>
    </header>
  )
}
