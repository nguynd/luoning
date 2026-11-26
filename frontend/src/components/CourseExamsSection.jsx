import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import client from '../api/client'
import { cardClass, mutedTextClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import { EXAM_TITLES, formatScore } from '../utils/exam'

// Khung "Bai kiem tra" tren trang khoa hoc (F4a), chi hoc vien da dang ky.
// Chi DOC tong quan (GET): bam nut moi sang trang lam bai, dong ho chi chay khi bam "Bat dau" o do
function CourseExamsSection({ courseId, basePath }) {
  const [exams, setExams] = useState(null)

  useEffect(() => {
    client.get(`/courses/${courseId}/exams`)
      .then((response) => setExams(response.data))
      .catch(() => setExams([])) // loi -> an khung, khong lam hong trang khoa hoc
  }, [courseId])

  // Khoa chua cau hinh de nao (0 cau) va hoc vien chua thi lan nao -> khong hien gi
  const visible = (exams || []).filter((exam) => exam.totalQuestions > 0 || exam.attemptCount > 0)
  if (visible.length === 0) {
    return null
  }

  return (
    <section className={`mb-6 ${cardClass}`}>
      <h2 className="mb-4 text-xl font-bold">Bài kiểm tra</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {visible.map((exam) => {
          const examPath = `${basePath}/exams/${exam.examType}`
          const inProgress = exam.status === 'IN_PROGRESS'
          // Chua du tien do: de mo cung chua lam duoc (luot dang lam do thi van lam tiep)
          const locked = exam.progressPercent < exam.minProgressPercent
          return (
            <div key={exam.examType} className="rounded-lg border border-slate-200 p-4 dark:border-slate-700">
              <p className="font-semibold">{EXAM_TITLES[exam.examType]}</p>
              <p className={`mt-1 text-sm ${mutedTextClass}`}>
                {exam.totalQuestions} câu
                {exam.durationMinutes && ` · ${exam.durationMinutes} phút`}
                {exam.attemptCount > 0 && ` · đã làm ${exam.attemptCount} lần`}
              </p>
              {exam.bestScore != null && (
                <p className="mt-1 text-sm">Điểm cao nhất: <strong>{formatScore(exam.bestScore)}</strong>/10</p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                {/* Luot dang lam do van vao tiep duoc ke ca khi giang vien da dong de (cau 115) */}
                {inProgress && <Link className={primaryButtonClass} to={examPath}>Tiếp tục làm bài</Link>}
                {!inProgress && exam.open && locked && (
                  <span className={`text-sm ${mutedTextClass}`}>
                    🔒 Cần học tối thiểu {exam.minProgressPercent}% khóa học (bạn đang {exam.progressPercent}%)
                  </span>
                )}
                {!inProgress && exam.open && !locked && (
                  <Link className={primaryButtonClass} to={examPath}>
                    {exam.attemptCount > 0 ? 'Làm lại' : 'Làm bài'}
                  </Link>
                )}
                {!inProgress && !exam.open && <span className={`text-sm ${mutedTextClass}`}>Đề chưa mở</span>}
                {exam.status === 'SUBMITTED' && (
                  <Link className={secondaryButtonClass} to={`${examPath}/result`}>Xem lại bài gần nhất</Link>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export default CourseExamsSection
