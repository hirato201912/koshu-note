'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const ITEMS = [
  { href: '/record', label: '記録する' },
  { href: '/history', label: '履歴・レポート' },
  { href: '/students', label: '生徒' },
]

export function AppNav() {
  const pathname = usePathname()
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-[0_-2px_12px_rgba(0,0,0,0.06)] z-20">
      <div className="flex max-w-lg mx-auto px-2 py-2 gap-2">
        {ITEMS.map(item => {
          const active = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex-1 text-center py-2.5 rounded-xl text-sm transition-colors ${
                active
                  ? 'bg-emerald-600 text-white font-bold'
                  : 'text-gray-600 font-medium hover:bg-gray-100'
              }`}
            >
              {item.label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
