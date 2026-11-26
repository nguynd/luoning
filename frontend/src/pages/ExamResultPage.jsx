import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import client from '../api/client'
import ErrorAlert from '../components/ErrorAlert'
import { cardClass, mutedTextClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import { EXAM_TITLES, EXAM_TYPES, LETTERS, formatScore } from '../utils/exam'
import { formatDateTime } from '../utils/format'
import { isNotFoundError } from '../utils/errors'
import { courseUrl, parseIdParam } from '../utils/slug'
import NotFoundPage from './NotFoundPage'

// Ket qua 1 cau: dung / sai / bo trong
function outcome(question) {
  if (!question.selectedAnswers) {
    return 'blank'
  }
  return question.correct ? 'correct' : 'wrong'
}

const OUTCOME_BADGES = {
  correct: ['Đúng', 'bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200'],
  wrong: ['Sai', 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200'],
  blank: ['Bỏ trống', 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200'],
}

const FILTERS = [
  { value: 'all', label: 'Tất cả' },
  { value: 'wrong', label: 'Câu sai' },
  { value: 'blank', label: 'Bỏ trống' },
]

// Xem lai bai da nop gan nhat (F4b): diem + tung cau voi dap an da chon va dap an dung
function ExamResultPage() {
  const { courseId: courseParam, examType } = useParams()
  const courseId = parseIdParam(courseParam)
  const validType = EXAM_TYPES.includes(examType)
  const [data, setData] = useState(null) // { course, review }
  const [loadError, setLoadError] = useState(null)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    if (courseId === null || !validType) {
      return
    }
    // GET: chi doc, khong bao gio mo luot moi (khac POST /attempts)
    Promise.all([
      client.get(`/courses/${courseId}`),
      client.get(`/courses/${courseId}/exams/${examType}/attempts/result`),
    ])
      .then(([courseResponse, reviewResponse]) => setData({ course: courseResponse.data, review: reviewResponse.data }))
      .catch((err) => setLoadError(err))
  }, [courseId, examType, validType])

  if (courseId === null || !validType || loadError?.response?.status === 403) {
    return <NotFoundPage />
  }
  if (loadError) {
    // 404: chua lam lan nao; 409: dang lam do, chua nop
    const status = loadError.response?.status
    const message = status === 409
      ? 'Bạn đang làm dở bài này, hãy nộp bài trước khi xem kết quả.'
      : isNotFoundError(loadError) ? 'Bạn chưa làm bài kiểm tra này lần nào.' : null
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">
        <ErrorAlert error={message || loadError} fallback="Không tải được kết quả" />
        <Link className="text-teal-700 hover:underline dark:text-teal-400" to={`/courses/${courseParam}`}>← Về trang khóa học</Link>
      </main>
    )
  }
  if (!data) {
    return <main className={`mx-auto max-w-3xl px-4 py-8 ${mutedTextClass}`}>Đang tải...</main>
  }

  const { course, review } = data
  const { summary, questions } = review
  const basePath = courseUrl(course.id, course.title)
  const counts = { correct: 0, wrong: 0, blank: 0 }
  questions.forEach((question) => counts[outcome(question)]++)
  const shown = filter === 'all' ? questions : questions.filter((question) => outcome(question) === filter)

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link className="text-sm text-teal-700 hover:underline dark:text-teal-400" to={basePath}>← {course.title}</Link>

      <section className={`mt-4 ${cardClass}`}>
        <h1 className="text-2xl font-bold">Kết quả {EXAM_TITLES[examType]}</h1>
        <p className={`mt-1 text-sm ${mutedTextClass}`}>
          Lần làm thứ {summary.attemptNumber} · nộp lúc {formatDateTime(summary.submittedAt)}
        </p>
        <div className="mt-4 flex flex-wrap items-end gap-6">
          <p className="text-5xl font-bold text-teal-700 dark:text-teal-400">
            {formatScore(summary.score)}<span className="text-2xl">/10</span>
          </p>
          <ul className="text-sm">
            <li>✅ Đúng: <strong>{counts.correct}</strong></li>
            <li>❌ Sai: <strong>{counts.wrong}</strong></li>
            <li>⬜ Bỏ trống: <strong>{counts.blank}</strong></li>
          </ul>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link className={primaryButtonClass} to={`${basePath}/exams/${examType}`}>Làm lại</Link>
          <Link className={secondaryButtonClass} to={basePath}>Về trang khóa học</Link>
        </div>
      </section>

      <nav className="my-4 flex flex-wrap gap-2" aria-label="Lọc câu hỏi">
        {FILTERS.map((item) => {
          const count = item.value === 'all' ? questions.length : counts[item.value]
          return (
            <button
              key={item.value}
              type="button"
              aria-pressed={filter === item.value}
              className={`${secondaryButtonClass} ${filter === item.value ? 'border-teal-700 bg-teal-50 text-teal-800 dark:border-teal-400 dark:bg-teal-950 dark:text-teal-200' : ''}`}
              onClick={() => setFilter(item.value)}
            >
              {item.label} ({count})
            </button>
          )
        })}
      </nav>

      {shown.length === 0 && <p className={mutedTextClass}>Không có câu nào.</p>}
      <div className="space-y-4">
        {shown.map((question) => {
          const [badge, badgeClass] = OUTCOME_BADGES[outcome(question)]
          const selected = question.selectedAnswers || ''
          return (
            <section key={question.position} className={cardClass}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">Câu {question.position}{question.multipleChoice && <span className={`ml-2 text-sm font-normal ${mutedTextClass}`}>(nhiều đáp án)</span>}</p>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badgeClass}`}>{badge}</span>
              </div>
              <p className="mt-2 whitespace-pre-wrap wrap-anywhere">{question.content}</p>
              <ul className="mt-3 space-y-2">
                {question.options.map((option, index) => {
                  const letter = LETTERS[index]
                  const isCorrect = question.correctAnswers.includes(letter)
                  const isSelected = selected.includes(letter)
                  // Xanh: dap an dung. Do: minh chon nhung sai. Con lai: trung tinh
                  const tone = isCorrect
                    ? 'border-teal-600 bg-teal-50 dark:border-teal-500 dark:bg-teal-950'
                    : isSelected
                      ? 'border-red-400 bg-red-50 dark:border-red-700 dark:bg-red-950'
                      : 'border-slate-200 dark:border-slate-700'
                  return (
                    <li key={letter} className={`flex items-start justify-between gap-3 rounded-lg border p-3 ${tone}`}>
                      <span className="wrap-anywhere"><strong>{letter}.</strong> {option}</span>
                      <span className="shrink-0 text-xs whitespace-nowrap">
                        {isSelected && (isCorrect ? '✓ Bạn chọn' : '✗ Bạn chọn')}
                        {!isSelected && isCorrect && 'Đáp án đúng'}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>
    </main>
  )
}

export default ExamResultPage
