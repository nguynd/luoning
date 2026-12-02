import { useState } from 'react'
import Icon from './Icon'

const STORAGE_KEY = 'theme' // trung voi doan script trong index.html

// Doc trang thai THAT tren trang (index.html da dat class truoc khi React chay) -> khong lech nhau
function isDarkNow() {
  return document.documentElement.classList.contains('dark')
}

// Cong tac truot sang / toi tren header. Mac dinh sang; lua chon duoc nho cho lan sau.
// role="switch" + aria-checked: chuan cho nut bat/tat -> trinh doc man hinh doc "cong tac, dang bat"
function ThemeToggle() {
  const [dark, setDark] = useState(isDarkNow)

  function toggle() {
    const next = !dark
    document.documentElement.classList.toggle('dark', next) // Tailwind: lop dark: chi bat khi co .dark
    try {
      localStorage.setItem(STORAGE_KEY, next ? 'dark' : 'light')
    } catch {
      // tab an danh / chan bo nho: van doi duoc trong lan nay, chi khong nho
    }
    setDark(next)
  }

  // 500 ms + ease-in-out: truot cham, em (tang toc o giua, cham lai khi toi noi)
  const motion = 'duration-500 ease-in-out'
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Giao diện tối"
      title={dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
      onClick={toggle}
      // Ranh: 56 x 28 px. focus-visible: vien khi di bang phim Tab (khong hien khi bam chuot)
      className={`relative inline-flex h-7 w-14 shrink-0 cursor-pointer items-center rounded-full transition-colors ${motion}
        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600
        ${dark ? 'bg-slate-700' : 'bg-slate-200'}`}
    >
      {/* Nut tron truot: 24 px, cach mep 2 px; bat -> dich sang phai 28 px.
          Che do toi: nut cung toi (khong de 1 cham trang choi giua nen toi) */}
      <span
        aria-hidden="true"
        className={`absolute left-0.5 flex size-6 items-center justify-center rounded-full shadow transition ${motion}
          ${dark ? 'translate-x-7 bg-slate-900 text-slate-200' : 'translate-x-0 bg-white text-amber-500'}`}
      >
        {/* Icon SVG thay emoji: giong nhau tren moi may, doi mau theo text-* */}
        <Icon name={dark ? 'moon' : 'sun'} className="text-xs" />
      </span>
    </button>
  )
}

export default ThemeToggle
