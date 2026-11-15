import { Link } from 'react-router-dom'
import { mutedTextClass } from '../styles'

function NotFoundPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-16 text-center">
      <p className="mb-2 text-5xl font-bold text-teal-700 dark:text-teal-400">404</p>
      <h1 className="mb-2 text-2xl font-bold">Không tìm thấy trang</h1>
      <p className={`mb-6 ${mutedTextClass}`}>Đường dẫn có thể đã sai hoặc trang đã bị xóa.</p>
      <Link className="text-teal-700 hover:underline dark:text-teal-400" to="/">Về trang chủ</Link>
    </main>
  )
}

export default NotFoundPage
