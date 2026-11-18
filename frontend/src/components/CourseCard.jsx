import { Link } from 'react-router-dom'
import { mutedTextClass } from '../styles'
import CourseThumbnail from './CourseThumbnail'

// The khoa hoc dung chung (trang chu, "Khoa hoc cua toi", ...).
// Ca the la 1 link. "children" = phan rieng cua tung trang (gia, ngay dang ky, ...), nam o cuoi the.
// label: dong chu nho tren tieu de (vd linh vuc). Khong truyen thi khong hien
function CourseCard({ to, title, thumbnailUrl, instructorName, label, children }) {
  return (
    <Link
      className="group flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white transition hover:shadow-md dark:border-slate-700 dark:bg-slate-800"
      to={to}
    >
      <CourseThumbnail url={thumbnailUrl} title={title} />
      <div className="flex flex-1 flex-col p-4">
        {label && <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-400">{label}</p>}
        <h2 className="mb-1 line-clamp-2 font-semibold wrap-anywhere group-hover:underline">{title}</h2>
        <p className={`mb-3 text-sm ${mutedTextClass}`}>{instructorName}</p>
        <div className="mt-auto">{children}</div>
      </div>
    </Link>
  )
}

export default CourseCard
