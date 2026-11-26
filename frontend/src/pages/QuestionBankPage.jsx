import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import client from '../api/client'
import ErrorAlert from '../components/ErrorAlert'
import InstructorCourseNav from '../components/InstructorCourseNav'
import { cardClass, dangerButtonClass, mutedTextClass, primaryButtonClass } from '../styles'
import { isNotFoundError } from '../utils/errors'
import { parseIdParam } from '../utils/slug'
import NotFoundPage from './NotFoundPage'

const EXAM_TYPE_LABELS = { MIDTERM: 'Giữa kỳ', FINAL: 'Cuối kỳ', BOTH: 'Cả hai' }
const DIFFICULTY_LABELS = { 1: 'Dễ', 2: 'Trung bình', 3: 'Khó' }
const LETTERS = 'ABCDEF'

// Dem so cau theo loai de x do kho -> giang vien biet du cau de cau hinh de thi chua
// (de giua ky lay cau MIDTERM + BOTH, cuoi ky lay FINAL + BOTH)
function countByExam(questions, exam) {
  const counts = { 1: 0, 2: 0, 3: 0 }
  for (const q of questions) {
    if (q.examType === exam || q.examType === 'BOTH') {
      counts[q.difficulty]++
    }
  }
  return counts
}

// Ngan hang cau hoi cua 1 khoa (F3a): import tu file xlsx, xem, xoa
function QuestionBankPage() {
  const { courseId: courseParam } = useParams()
  const courseId = parseIdParam(courseParam)
  const [course, setCourse] = useState(null)
  const [questions, setQuestions] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null) // ket qua import gan nhat
  const [importing, setImporting] = useState(false)
  const [openId, setOpenId] = useState(null) // cau dang mo xem dap an

  useEffect(() => {
    if (courseId === null) {
      return
    }
    // API cau hoi chi cho CHU khoa (khac thi 403) -> dung luon de chan giang vien khac
    Promise.all([client.get(`/courses/${courseId}`), client.get(`/courses/${courseId}/questions`)])
      .then(([courseResponse, questionsResponse]) => {
        setCourse(courseResponse.data)
        setQuestions(questionsResponse.data)
      })
      .catch((err) => setLoadError(err))
  }, [courseId])

  // 403 (khong phai chu khoa) cung hien 404: khong cho biet khoa nay co ngan hang cau hoi
  if (courseId === null || isNotFoundError(loadError) || loadError?.response?.status === 403) {
    return <NotFoundPage />
  }
  if (loadError) {
    return <main className="mx-auto max-w-5xl px-4 py-8"><ErrorAlert error={loadError} fallback="Không tải được ngân hàng câu hỏi" /></main>
  }
  if (!course || course.id !== courseId || !questions) {
    return <main className={`mx-auto max-w-5xl px-4 py-8 ${mutedTextClass}`}>Đang tải...</main>
  }

  async function handleImport(event) {
    const file = event.target.files[0]
    event.target.value = '' // sua file xong chon lai cung ten van import duoc (cau 105)
    if (!file) {
      return
    }
    setError(null)
    setResult(null)
    setImporting(true)
    try {
      const form = new FormData()
      form.append('file', file)
      const response = await client.post(`/courses/${courseId}/questions/import`, form)
      setResult(response.data)
      // Import co the CAP NHAT cau cu (trung ma) -> tai lai ca danh sach cho chac
      const list = await client.get(`/courses/${courseId}/questions`)
      setQuestions(list.data)
    } catch (err) {
      // 400 kem danh sach "Dong 5: thieu dap an dung"... ErrorAlert hien tung dong
      setError(err)
    } finally {
      setImporting(false)
    }
  }

  async function handleDelete(question) {
    if (!window.confirm(`Xóa câu ${question.code}?`)) {
      return
    }
    setError(null)
    try {
      await client.delete(`/courses/${courseId}/questions/${question.id}`)
      setQuestions((prev) => prev.filter((item) => item.id !== question.id))
    } catch (err) {
      setError(err)
    }
  }

  // Xoa ca ngan hang (vd. nhap nham file). Xac nhan 2 buoc vi khong hoan tac duoc
  async function handleDeleteAll() {
    const typed = window.prompt(
      `Xóa TẤT CẢ ${questions.length} câu hỏi của khóa này? Không hoàn tác được.\n`
      + 'Bài thi học viên đã làm vẫn giữ nguyên, nhưng đề đang mở sẽ không bắt đầu được cho tới khi nhập lại câu hỏi.\n\n'
      + 'Gõ XOA để xác nhận:',
    )
    if (typed?.trim().toUpperCase() !== 'XOA') {
      return
    }
    setError(null)
    setResult(null)
    try {
      await client.delete(`/courses/${courseId}/questions`)
      setQuestions([])
      setOpenId(null)
    } catch (err) {
      setError(err)
    }
  }

  const midterm = countByExam(questions, 'MIDTERM')
  const final = countByExam(questions, 'FINAL')

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <InstructorCourseNav course={course} />

      <section className={`mb-6 ${cardClass}`}>
        <h2 className="mb-2 text-lg font-semibold">Nhập câu hỏi từ Excel</h2>
        <ul className={`mb-4 list-disc space-y-1 pl-5 text-sm ${mutedTextClass}`}>
          <li>Mỗi dòng một câu, đúng 12 cột theo file mẫu. Dòng đầu tiên là tiêu đề.</li>
          <li>Câu trùng <strong>mã</strong> với câu đã có sẽ được <strong>cập nhật</strong>, mã mới thì thêm mới.</li>
          <li>File có bất kỳ dòng lỗi nào thì <strong>không lưu câu nào</strong>; sửa hết lỗi rồi nhập lại.</li>
        </ul>
        <div className="flex flex-wrap items-center gap-3">
          <label className={`${primaryButtonClass} ${importing ? 'pointer-events-none opacity-60' : ''}`}>
            {importing ? 'Đang nhập...' : 'Chọn file .xlsx'}
            <input
              className="hidden"
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              disabled={importing}
              onChange={handleImport}
            />
          </label>
          {/* File tinh trong frontend/public, download: trinh duyet tai ve thay vi mo */}
          <a className="text-sm text-teal-700 hover:underline dark:text-teal-400" href="/mau-cau-hoi.xlsx" download>
            Tải file mẫu
          </a>
        </div>
        {result && (
          <p className="mt-4 rounded-lg bg-teal-50 p-3 text-teal-800 dark:bg-teal-950 dark:text-teal-200" role="status">
            Đã nhập: {result.created} câu mới, {result.updated} câu cập nhật.
          </p>
        )}
      </section>

      <ErrorAlert error={error} fallback="Không nhập được file câu hỏi" />

      <section className={`mb-6 grid gap-4 sm:grid-cols-2 ${cardClass}`}>
        {[['Đề giữa kỳ', midterm], ['Đề cuối kỳ', final]].map(([label, counts]) => (
          <div key={label}>
            <p className="font-semibold">{label}: {counts[1] + counts[2] + counts[3]} câu dùng được</p>
            <p className={`text-sm ${mutedTextClass}`}>
              Dễ {counts[1]} · Trung bình {counts[2]} · Khó {counts[3]}
            </p>
          </div>
        ))}
      </section>

      <section className={cardClass}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Danh sách câu hỏi ({questions.length})</h2>
          {questions.length > 0 && (
            <button className={`${dangerButtonClass} text-sm`} type="button" onClick={handleDeleteAll}>
              Xóa tất cả
            </button>
          )}
        </div>
        {questions.length === 0 && <p className={mutedTextClass}>Chưa có câu hỏi nào. Tải file mẫu, điền rồi nhập vào.</p>}
        <ul className="divide-y divide-slate-200 dark:divide-slate-700">
          {questions.map((question) => (
            <li key={question.id} className="py-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <button
                  className="min-w-0 flex-1 cursor-pointer text-left"
                  type="button"
                  aria-expanded={openId === question.id}
                  onClick={() => setOpenId(openId === question.id ? null : question.id)}
                >
                  <span className={`mr-2 text-sm ${mutedTextClass}`}>{question.code}</span>
                  <span className="wrap-anywhere">{question.content}</span>
                  <span className={`mt-1 block text-xs ${mutedTextClass}`}>
                    {EXAM_TYPE_LABELS[question.examType]} · {DIFFICULTY_LABELS[question.difficulty]}
                    {question.multipleChoice && ' · Nhiều đáp án'}
                  </span>
                </button>
                <button className={`${dangerButtonClass} px-2 py-1 text-sm`} type="button" onClick={() => handleDelete(question)}>
                  Xóa
                </button>
              </div>
              {openId === question.id && (
                <ol className="mt-2 space-y-1 pl-2 text-sm">
                  {question.options.map((option, index) => {
                    const correct = question.correctAnswers.includes(LETTERS[index])
                    return (
                      <li key={LETTERS[index]} className={correct ? 'font-semibold text-teal-700 dark:text-teal-400' : ''}>
                        {LETTERS[index]}. {option} {correct && '✓'}
                      </li>
                    )
                  })}
                </ol>
              )}
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}

export default QuestionBankPage
