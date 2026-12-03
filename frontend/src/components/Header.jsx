import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { secondaryButtonClass } from '../styles'
import ExploreMenu from './ExploreMenu'
import Logo from './Logo'
import NotificationBell from './NotificationBell'
import ThemeToggle from './ThemeToggle'

// Menu theo vai tro: moi vai tro thay dung nhung muc minh dung duoc
const MENU = {
  STUDENT: [
    { to: '/my-courses', label: 'Khóa học của tôi' },
    { to: '/my-payments', label: 'Lịch sử thanh toán' },
  ],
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
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 p-4">
        {/* Logo + nut Kham pha dung sat nhau ben trai (giong Udemy) */}
        <div className="flex items-center gap-4">
          <Logo />
          <ExploreMenu />
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {!loading && (user ? (
            <nav className="flex flex-wrap items-center gap-4">
              {(MENU[user.role] ?? []).map((item) => (
                <NavLink key={item.to} className={navClass} to={item.to}>{item.label}</NavLink>
              ))}
              {/* key: doi tai khoan -> chuong moi hoan toan (khong giu so dem cua nguoi truoc) */}
              <NotificationBell key={user.id} />
              <span className="text-slate-500 dark:text-slate-400">{user.fullName}</span>
              <button className={secondaryButtonClass} type="button" onClick={logout}>Đăng xuất</button>
            </nav>
          ) : (
            <nav className="flex items-center gap-4">
              <NavLink className={navClass} to="/login">Đăng nhập</NavLink>
              <NavLink className={navClass} to="/register">Đăng ký</NavLink>
            </nav>
          ))}
          {/* Hien ca khi chua dang nhap */}
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}

export default Header
