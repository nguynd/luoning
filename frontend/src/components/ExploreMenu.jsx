import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import useCategories from '../hooks/useCategories'
import { categoryIcon } from '../utils/categories'
import Icon from './Icon'

// Nut "Kham pha" tren header (giong Udemy): xo ra danh sach linh vuc -> /courses?category=...
// - Re chuot vao: mo; roi chuot: dong (may tinh)
// - Bam nut: mo / dong (ban phim, man hinh cam ung khong co "re chuot")
// - Esc hoac bam ra ngoai: dong; bam 1 muc: dong roi chuyen trang
function ExploreMenu() {
  const categories = useCategories()
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)

  useEffect(() => {
    if (!open) {
      return
    }
    function handleOutside(event) {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false)
      }
    }
    function handleKey(event) {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }
    // Chi nghe khi dang mo: dong menu thi go listener, khong ton tai nguyen
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  const close = () => setOpen(false)

  return (
    <div ref={rootRef} className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={close}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((value) => !value)}
        className={`flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-2 font-medium whitespace-nowrap sm:px-3 transition ${open
          ? 'bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300'
          : 'hover:bg-slate-100 dark:hover:bg-slate-700'}`}
      >
        Khám phá <Icon name="chevron-down" className={`text-xs transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        // pt-2 thay vi mt-2: khoang trong giua nut va bang VAN thuoc vung re chuot -> di chuot xuong khong bi dong
        <div className="absolute top-full left-0 z-30 w-72 pt-2">
          <nav
            aria-label="Khám phá theo lĩnh vực"
            className="rounded-lg border border-slate-200 bg-white py-2 shadow-lg dark:border-slate-700 dark:bg-slate-800"
          >
            <p className="px-4 pt-1 pb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
              Khám phá theo lĩnh vực
            </p>
            <ul>
              {categories.map((item) => {
                return (
                  <li key={item.code}>
                    <Link
                      to={`/courses?category=${item.code}`}
                      onClick={close}
                      className="flex items-center gap-3 px-4 py-2 text-sm hover:bg-slate-50 hover:text-brand-700 dark:hover:bg-slate-700 dark:hover:text-brand-300"
                    >
                      {/* Mau logo, nen rat nhat: gon mat, dong nhat voi thuong hieu */}
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-brand-50 text-xs text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                        <Icon name={categoryIcon(item.code)} />
                      </span>
                      {item.label}
                    </Link>
                  </li>
                )
              })}
            </ul>
            <div className="mt-1 border-t border-slate-200 pt-1 dark:border-slate-700">
              <Link
                to="/courses"
                onClick={close}
                className="flex items-center justify-between px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-slate-50 dark:text-brand-400 dark:hover:bg-slate-700"
              >
                Tất cả khóa học <Icon name="chevron-right" className="text-xs" />
              </Link>
            </div>
          </nav>
        </div>
      )}
    </div>
  )
}

export default ExploreMenu
