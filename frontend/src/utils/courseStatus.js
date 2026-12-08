// Nhan va mau cho trang thai khoa hoc (enum CourseStatus o backend)
export const STATUS_LABELS = {
  DRAFT: 'Nháp',
  PENDING_REVIEW: 'Chờ duyệt',
  PUBLISHED: 'Đã xuất bản',
  ARCHIVED: 'Đã gỡ',
}

const STATUS_CLASSES = {
  DRAFT: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
  PENDING_REVIEW: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200',
  PUBLISHED: 'bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200',
  ARCHIVED: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200',
}

// Chi mau (khong kich thuoc): dung cho nhan tron tren anh bia (CourseCard badgeClass)
export function statusColorClass(status) {
  return STATUS_CLASSES[status] ?? ''
}

export function statusBadgeClass(status) {
  return `rounded px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${STATUS_CLASSES[status] ?? ''}`
}
