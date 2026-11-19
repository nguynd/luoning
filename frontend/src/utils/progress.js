// Chon nut hanh dong cho 1 khoa DA DANG KY. Dung chung cho "Khoa hoc cua toi" va trang chi tiet
// -> 2 trang luon hien giong nhau.
// progress: { totalLessons, completedLessons, percent, courseCompleted, resumeLessonId }
// firstLessonId: co thi "Xem lai" mo bai 1, khong co thi ve trang khoa hoc
export function learnAction(basePath, progress, firstLessonId) {
  // Thu tu kiem tra quan trong: khoa 0 bai co resumeLessonId = null giong khoa da xong (cau 93 trong NOTES)
  if (progress.totalLessons === 0) {
    return { label: 'Sắp có bài', to: null }
  }
  if (progress.courseCompleted) {
    return {
      label: 'Xem lại khóa học',
      to: firstLessonId ? `${basePath}/lessons/${firstLessonId}` : basePath,
    }
  }
  const started = progress.percent > 0 || progress.completedLessons > 0
  return {
    label: started ? 'Học tiếp' : 'Bắt đầu học',
    to: `${basePath}/lessons/${progress.resumeLessonId}`,
  }
}
