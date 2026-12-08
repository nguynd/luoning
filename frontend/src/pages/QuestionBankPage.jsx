import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import client from '../api/client'
import ErrorAlert from '../components/ErrorAlert'
import Icon from '../components/Icon'
import InstructorCourseNav from '../components/InstructorCourseNav'
import QuestionEditDialog from '../components/QuestionEditDialog'
import { cardClass, dangerButtonClass, inputClass, mutedTextClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import { isNotFoundError } from '../utils/errors'
import { parseIdParam } from '../utils/slug'
import NotFoundPage from './NotFoundPage'
import { useConfirm } from '../context/DialogContext'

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

// Bo dau + viet thuong: go "dac diem" van tim thay "Đặc điểm" (giang vien hay go khong dau khi tim nhanh)
function normalize(text) {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()
}

// Ngan hang cau hoi cua 1 khoa (F3a): import tu file xlsx, xem, sua, xoa, tim va loc
function QuestionBankPage() {
  const confirm = useConfirm()
  const { courseId: courseParam } = useParams()
  const courseId = parseIdParam(courseParam)
  const [course, setCourse] = useState(null)
  const [questions, setQuestions] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null) // ket qua import gan nhat
  const [importing, setImporting] = useState(false)
  const [openId, setOpenId] = useState(null) // cau dang mo xem dap an
  const [editing, setEditing] = useState(null) // cau dang sua (null = hop thoai dong)
  // Tim + loc chi lam o trinh duyet: ngan hang 1 khoa vai tram cau, da tai het ve roi
  const [query, setQuery] = useState('')
  const [examFilter, setExamFilter] = useState('ALL')
  const [difficultyFilter, setDifficultyFilter] = useState('ALL')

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
    if (!(await confirm({ title: `Xóa câu ${question.code}?`, message: 'Bài thi học viên đã nộp vẫn giữ nguyên câu này.', confirmLabel: 'Xóa', danger: true }))) {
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
    // requireText: phai go dung chu moi bam duoc nut Xoa (thay window.prompt)
    const ok = await confirm({
      title: `Xóa tất cả ${questions.length} câu hỏi?`,
      message: 'Không hoàn tác được. Bài thi học viên đã làm vẫn giữ nguyên, nhưng đề đang mở sẽ không bắt đầu được cho tới khi nhập lại câu hỏi.',
      confirmLabel: 'Xóa toàn bộ',
      danger: true,
      requireText: 'XOA',
    })
    if (!ok) {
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

  // Thay cau vua sua vao dung vi tri (giu thu tu theo ma) va mo san dap an de giang vien thay ket qua
  function handleSaved(updated) {
    setQuestions((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
    setOpenId(updated.id)
  }

  const needle = normalize(query.trim())
  const visible = questions.filter((q) =>
    (examFilter === 'ALL' || q.examType === examFilter)
    && (difficultyFilter === 'ALL' || q.difficulty === Number(difficultyFilter))
    && (needle === '' || normalize(q.code).includes(needle) || normalize(q.content).includes(needle)))
  const filtering = needle !== '' || examFilter !== 'ALL' || difficultyFilter !== 'ALL'

  const midterm = countByExam(questions, 'MIDTERM')
  const final = countByExam(questions, 'FINAL')

  return (
    <InstructorCourseNav course={course}>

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

        {questions.length > 0 && (
          <div className="mb-2 grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem_10rem]">
            <label className="relative block">
              <span className="sr-only">Tìm theo mã hoặc nội dung</span>
              <Icon name="search" className={`pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 ${mutedTextClass}`} />
              <input className={`${inputClass} mt-0! pl-9`} type="search" placeholder="Tìm theo mã (Q002) hoặc nội dung..."
                value={query} onChange={(event) => setQuery(event.target.value)} />
            </label>
            <select className={`${inputClass} mt-0!`} aria-label="Lọc theo đề" value={examFilter} onChange={(event) => setExamFilter(event.target.value)}>
              <option value="ALL">Mọi loại đề</option>
              {Object.entries(EXAM_TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <select className={`${inputClass} mt-0!`} aria-label="Lọc theo mức độ" value={difficultyFilter} onChange={(event) => setDifficultyFilter(event.target.value)}>
              <option value="ALL">Mọi mức độ</option>
              {Object.entries(DIFFICULTY_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
        )}
        {filtering && (
          <p className={`mb-2 flex flex-wrap items-center gap-3 text-sm ${mutedTextClass}`} role="status">
            Hiển thị {visible.length}/{questions.length} câu
            <button className="cursor-pointer text-teal-700 hover:underline dark:text-teal-400" type="button"
              onClick={() => { setQuery(''); setExamFilter('ALL'); setDifficultyFilter('ALL') }}>
              Bỏ lọc
            </button>
          </p>
        )}
        {filtering && visible.length === 0 && <p className={`py-3 ${mutedTextClass}`}>Không có câu nào khớp.</p>}

        <ul className="divide-y divide-slate-200 dark:divide-slate-700">
          {visible.map((question) => (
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
                <div className="flex gap-2">
                  <button className={`${secondaryButtonClass} px-2 py-1 text-sm`} type="button" onClick={() => setEditing(question)}>
                    <Icon name="edit" className="mr-1" />Sửa
                  </button>
                  <button className={`${dangerButtonClass} px-2 py-1 text-sm`} type="button" onClick={() => handleDelete(question)}>
                    Xóa
                  </button>
                </div>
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

      {/* key: sua cau khac -> hop thoai moi hoan toan (state lay lai tu cau moi) */}
      {editing && (
        <QuestionEditDialog key={editing.id} courseId={courseId} question={editing}
          onSaved={handleSaved} onClose={() => setEditing(null)} />
      )}
    </InstructorCourseNav>
  )
}

export default QuestionBankPage
