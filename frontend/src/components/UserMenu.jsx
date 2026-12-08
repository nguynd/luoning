import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { mutedTextClass } from '../styles'
import Avatar from './Avatar'
import Icon from './Icon'
import { PROFILE_LINK, ROLE_LINKS } from '../utils/accountLinks'

const ROLE_LABELS = { STUDENT: 'Học viên', INSTRUCTOR: 'Giảng viên', ADMIN: 'Quản trị viên' }

const itemClass = ({ isActive }) =>
  `flex items-center gap-3 px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-700 ${isActive
    ? 'font-semibold text-brand-700 dark:text-brand-300'
    : 'hover:text-brand-700 dark:hover:text-brand-300'}`

// Icon co do rong khac nhau (mu tot nghiep rong hon hinh nguoi) -> dat trong o rong co dinh, can giua
// de chu cac muc thang hang
function MenuIcon({ name }) {
  return <span className="flex w-5 shrink-0 justify-center"><Icon name={name} /></span>
}

// Avatar + ten ngoai cung ben phai header. Cach mo giong nut "Kham pha":
// - Re chuot vao: mo; roi chuot: dong (may tinh)
// - Bam: mo / dong (ban phim, man hinh cam ung khong co "re chuot")
// - Esc, bam ra ngoai, hoac chuyen trang: dong
function UserMenu() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const location = useLocation()

  // Bam 1 muc -> URL doi -> dong menu (khong can gan onClick cho tung muc)
  const [lastPath, setLastPath] = useState(location.pathname)
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname)
    setOpen(false)
  }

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
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((value) => !value)}
        className={`flex cursor-pointer items-center gap-2 rounded-full py-1 pr-3 pl-1 transition ${open
          ? 'bg-slate-100 dark:bg-slate-700'
          : 'hover:bg-slate-100 dark:hover:bg-slate-700'}`}>
        <Avatar name={user.fullName} src={user.avatarUrl} className="size-8 text-xs" />
        <span className="max-w-40 truncate max-sm:hidden">{user.fullName}</span>
        <Icon name="chevron-down" className={`text-xs transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        // pt-2 thay vi mt-2: khoang trong giua nut va bang VAN thuoc vung re chuot -> di chuot xuong khong bi dong
        <div className="absolute top-full right-0 z-30 w-72 pt-2">
          <div className="rounded-lg border border-slate-200 bg-white py-2 shadow-lg dark:border-slate-700 dark:bg-slate-800">
            <div className="flex items-center gap-3 border-b border-slate-200 px-4 pt-1 pb-3 dark:border-slate-700">
              <Avatar name={user.fullName} src={user.avatarUrl} className="size-12 shrink-0 text-sm" />
              <div className="min-w-0">
                <p className="truncate font-semibold">{user.fullName}</p>
                <p className={`truncate text-sm ${mutedTextClass}`}>{user.email}</p>
                <p className="text-xs font-semibold text-brand-700 dark:text-brand-300">{ROLE_LABELS[user.role]}</p>
              </div>
            </div>

            <nav aria-label="Tài khoản" className="py-1">
              {[PROFILE_LINK, ...(ROLE_LINKS[user.role] ?? [])].map((item) => (
                <NavLink key={item.to} className={itemClass} end={item.end} to={item.to}>
                  <MenuIcon name={item.icon} />{item.label}
                </NavLink>
              ))}
            </nav>

            <div className="border-t border-slate-200 pt-1 dark:border-slate-700">
              <button type="button" onClick={logout}
                className="flex w-full cursor-pointer items-center gap-3 px-4 py-2 text-left text-sm text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950">
                <MenuIcon name="log-out" />Đăng xuất
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default UserMenu
