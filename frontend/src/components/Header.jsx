import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { secondaryButtonClass } from '../styles'

// Menu theo vai tro: moi vai tro thay dung nhung muc minh dung duoc
const MENU = {
  STUDENT: [{ to: '/my-courses', label: 'Khóa học của tôi' }],
  INSTRUCTOR: [{ to: '/instructor', label: 'Quản lý khóa học' }],
  ADMIN: [
    { to: '/admin/reviews', label: 'Duyệt khóa học' },
    { to: '/admin/users', label: 'Người dùng' },
  ],
}

// NavLink tu biet link nao dang mo -> to dam muc hien tai
function navClass({ isActive }) {
  return isActive ? 'font-semibold text-teal-700 dark:text-teal-400' : 'hover:underline'
}

function Header() {
  const { user, loading, logout } = useAuth()

  return (
    <header className="border-b border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 p-4">
        <Link className="text-xl font-bold text-teal-700 dark:text-teal-400" to="/">Luoning</Link>

        {!loading && (user ? (
          <nav className="flex flex-wrap items-center gap-4">
            {(MENU[user.role] ?? []).map((item) => (
              <NavLink key={item.to} className={navClass} to={item.to}>{item.label}</NavLink>
            ))}
            <span className="text-slate-500 dark:text-slate-400">{user.fullName}</span>
            <button className={secondaryButtonClass} type="button" onClick={logout}>Đăng xuất</button>
          </nav>
        ) : (
          <nav className="flex items-center gap-4">
            <NavLink className={navClass} to="/login">Đăng nhập</NavLink>
            <NavLink className={navClass} to="/register">Đăng ký</NavLink>
          </nav>
        ))}
      </div>
    </header>
  )
}

export default Header
