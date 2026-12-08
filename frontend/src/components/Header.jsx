import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { primaryButtonClass, secondaryButtonClass } from '../styles'
import ExploreMenu from './ExploreMenu'
import Logo from './Logo'
import NotificationBell from './NotificationBell'
import ThemeToggle from './ThemeToggle'
import UserMenu from './UserMenu'

// Header gon (giong Udemy): trai = logo + Kham pha; phai = sang/toi, chuong, avatar.
// Cac trang theo vai tro (Khoa hoc cua toi, Lich su thanh toan, Duyet khoa hoc...) nam trong menu avatar (UserMenu)
function Header() {
  const { user, loading } = useAuth()

  return (
    <header className="border-b border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:p-4">
        <div className="flex min-w-0 items-center gap-1 sm:gap-4">
          <Logo />
          <ExploreMenu />
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <ThemeToggle />
          {/* loading: dang hoi /me -> chua biet dang nhap hay chua, khong hien gi de khoi nhay nut */}
          {!loading && (user ? (
            <>
              {/* key: doi tai khoan -> chuong moi hoan toan (khong giu so dem cua nguoi truoc) */}
              <NotificationBell key={user.id} />
              <UserMenu />
            </>
          ) : (
            <>
              <Link className={`${secondaryButtonClass} py-2!`} to="/login">Đăng nhập</Link>
              <Link className={`${primaryButtonClass} py-2! max-sm:hidden`} to="/register">Đăng ký</Link>
            </>
          ))}
        </div>
      </div>
    </header>
  )
}

export default Header
