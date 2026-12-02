import { Link } from 'react-router-dom'
import { mutedTextClass } from '../styles'
import EelMascot from './EelMascot'

const linkClass = 'hover:text-brand-700 hover:underline dark:hover:text-brand-400'
// Tinh 1 lan khi nap file: goi Date trong luc render la "khong thuan" (moi lan render co the khac)
const YEAR = new Date().getFullYear()

// Chan trang chung cua moi trang (H3b). Co dong ghi nguon icon: Font Awesome Free yeu cau CC BY 4.0
function Footer() {
  return (
    <footer className="mt-12 border-t border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-[2fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2">
            <EelMascot className="h-9 w-auto" />
            <span className="font-display text-lg font-extrabold text-brand-700 dark:text-brand-400">Luoning</span>
          </div>
          <p className={`mt-3 max-w-sm text-sm ${mutedTextClass}`}>
            Nền tảng học lập trình trực tuyến: video bài giảng, lớp học trực tuyến cùng giảng viên và bài kiểm tra.
          </p>
        </div>
        <nav aria-label="Khám phá">
          <p className="mb-2 font-semibold">Khám phá</p>
          <ul className={`space-y-1.5 text-sm ${mutedTextClass}`}>
            <li><Link className={linkClass} to="/">Trang chủ</Link></li>
            <li><Link className={linkClass} to="/courses">Tất cả khóa học</Link></li>
            <li><Link className={linkClass} to="/my-courses">Khóa học của tôi</Link></li>
          </ul>
        </nav>
        <nav aria-label="Tài khoản">
          <p className="mb-2 font-semibold">Tài khoản</p>
          <ul className={`space-y-1.5 text-sm ${mutedTextClass}`}>
            <li><Link className={linkClass} to="/login">Đăng nhập</Link></li>
            <li><Link className={linkClass} to="/register">Đăng ký</Link></li>
          </ul>
        </nav>
      </div>
      <div className={`border-t border-slate-200 py-4 text-center text-xs dark:border-slate-700 ${mutedTextClass}`}>
        © {YEAR} Luoning · Đồ án tốt nghiệp ·{' '}
        Icon: <a className={linkClass} href="https://fontawesome.com" target="_blank" rel="noreferrer">Font Awesome</a>{' '}
        (<a className={linkClass} href="https://fontawesome.com/license/free" target="_blank" rel="noreferrer">CC BY 4.0</a>)
      </div>
    </footer>
  )
}

export default Footer
