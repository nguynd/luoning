import { Link } from 'react-router-dom'
import { mutedTextClass } from '../styles'
import CourseThumbnail from './CourseThumbnail'

// The khoa hoc dung chung (trang chu, "Khoa hoc cua toi", ...).
// Ca the la 1 link. "children" = phan rieng cua tung trang (gia, ngay dang ky, ...), nam o cuoi the.
// label: dong chu nho tren tieu de (vd linh vuc). Khong truyen thi khong hien
// category: ma linh vuc -> anh bia du phong dung icon + mau cua linh vuc. badge: nhan nho goc tren trai anh bia
// badgeClass: doi mau nhan (vd trang giang vien to mau theo trang thai Nhap / Cho duyet...)
const DEFAULT_BADGE_CLASS = 'bg-white/95 text-slate-800 dark:bg-slate-900/90 dark:text-slate-100'

function CourseCard({ to, title, thumbnailUrl, category, instructorName, label, badge, badgeClass = DEFAULT_BADGE_CLASS, children }) {
  return (
    <Link
      className="group flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white transition hover:shadow-md dark:border-slate-700 dark:bg-slate-800"
      to={to}
    >
      <div className="relative">
        <CourseThumbnail url={thumbnailUrl} title={title} category={category} />
        {badge && (
          <span className={`absolute top-2 left-2 rounded-full px-2.5 py-0.5 text-xs font-semibold shadow-sm ${badgeClass}`}>
            {badge}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        {label && <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-400">{label}</p>}
        <h2 className="mb-1 line-clamp-2 font-semibold wrap-anywhere group-hover:underline">{title}</h2>
        {instructorName && <p className={`text-sm ${mutedTextClass}`}>{instructorName}</p>}
        <div className="mb-3" />
        <div className="mt-auto">{children}</div>
      </div>
    </Link>
  )
}

export default CourseCard
