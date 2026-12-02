import { mutedTextClass } from '../styles'
import { formatPrice, formatTotalDuration } from '../utils/format'
import { courseUrl } from '../utils/slug'
import CourseCard from './CourseCard'
import Icon from './Icon'
import StarRating from './StarRating'

// "12 bai · 3 gio 20 phut" + dong sao danh gia (an khi chua co danh gia / chua co video)
function CourseMeta({ stats }) {
  if (!stats) {
    return null
  }
  if (stats.lessonCount === 0) {
    return null // "Sap ra mat" da hien thanh nhan tren anh bia
  }
  const duration = formatTotalDuration(stats.totalDurationSeconds)
  return (
    <>
      {/* Giong Udemy: 4,7 ★★★★★ (128). Chua co danh gia -> an dong nay, khong hien "0 sao" (cau 141) */}
      {stats.reviewCount > 0 && (
        <p className="flex items-center gap-1 text-sm">
          <strong className="text-amber-700 dark:text-amber-400">{stats.averageRating.toLocaleString('vi-VN')}</strong>
          <StarRating value={stats.averageRating} size="text-sm" />
          <span className={mutedTextClass}>({stats.reviewCount})</span>
        </p>
      )}
      <p className={`flex flex-wrap items-center gap-x-3 text-sm ${mutedTextClass}`}>
        <span><Icon name="book" className="mr-1" />{stats.lessonCount} bài</span>
        {duration && <span><Icon name="clock" className="mr-1" />{duration}</span>}
      </p>
    </>
  )
}

// The 1 khoa hoc tu doi tuong CourseResponse: dung chung cho trang danh sach va cac hang truot o trang chu.
// enrolled: hoc vien da dang ky -> thay GIA bang nhan "Da dang ky" (khoi tuong phai tra tien lan nua)
function CourseSummaryCard({ course, enrolled = false }) {
  return (
    <CourseCard
      to={courseUrl(course.id, course.title)}
      title={course.title}
      thumbnailUrl={course.thumbnailUrl}
      category={course.category}
      instructorName={course.instructorName}
      label={course.categoryLabel}
      badge={course.stats?.lessonCount === 0 ? 'Sắp ra mắt' : null}
    >
      <CourseMeta stats={course.stats} />
      {enrolled ? (
        <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-0.5 text-sm font-semibold text-brand-700 dark:bg-brand-950 dark:text-brand-300">
          <Icon name="check" /> Đã đăng ký
        </p>
      ) : (
        <p className="mt-2 font-bold text-brand-700 dark:text-brand-400">{formatPrice(course.price)}</p>
      )}
    </CourseCard>
  )
}

export default CourseSummaryCard
