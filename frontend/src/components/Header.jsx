import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { secondaryButtonClass } from '../styles'
import Avatar from './Avatar'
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
          {/* Ngoai cung ben phai: avatar + ten -> trang ho so (doi ten, doi mat khau) */}
          {!loading && user && (
            <NavLink className={({ isActive }) => `flex items-center gap-2 rounded-full py-1 pr-3 pl-1 hover:bg-slate-100 dark:hover:bg-slate-700 ${isActive ? 'font-semibold text-teal-700 dark:text-teal-400' : ''}`}
              to="/profile" title="Hồ sơ của bạn">
              <Avatar name={user.fullName} className="size-8 text-xs" />
              <span className="max-w-40 truncate">{user.fullName}</span>
            </NavLink>
          )}
        </div>
      </div>
    </header>
  )
}

export default Header
