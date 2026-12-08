import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import client from '../api/client'
import ErrorAlert from '../components/ErrorAlert'
import { cardClass, mutedTextClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import { EXAM_TITLES, EXAM_TYPES, LETTERS, formatCountdown, formatScore } from '../utils/exam'
import { getErrorMessage, isNotFoundError } from '../utils/errors'
import { courseUrl, parseIdParam } from '../utils/slug'
import NotFoundPage from './NotFoundPage'
import { useConfirm } from '../context/DialogContext'

const WARN_SECONDS = 5 * 60 // con 5 phut: dong ho doi mau
const PAGE_SIZE = 20 // de dai -> chia trang, moi trang 20 cau

// Dong ho dem nguoc. endAt tinh tu remainingSeconds CUA SERVER cong vao Date.now() luc nhan response
// -> dong ho may hoc vien sai gio cung khong anh huong. Component rieng: chi no render lai moi giay
function Countdown({ endAt, onExpire }) {
  const [now, setNow] = useState(() => Date.now())
  const expiredRef = useRef(false)
  const remaining = (endAt - now) / 1000

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (remaining <= 0 && !expiredRef.current) {
      expiredRef.current = true // chi goi 1 lan
      onExpire()
    }
  }, [remaining, onExpire])

  const warn = remaining <= WARN_SECONDS
  return (
    <span
      className={`rounded-md px-3 py-1.5 font-mono text-lg font-semibold tabular-nums ${warn
        ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200'
        : 'bg-slate-100 dark:bg-slate-700'}`}
      role="timer"
      aria-label="Thời gian còn lại"
    >
      ⏱ {formatCountdown(remaining)}
    </span>
  )
}

function scrollToQuestion(id) {
  document.getElementById(`question-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

// "AC" -> Set{A, C}; null -> Set rong
const toSet = (value) => new Set(value ? value.split('') : [])
// Set -> "AC" (sap xep giong backend) hoac null
const fromSet = (set) => (set.size ? [...set].sort().join('') : null)

// Trang lam bai thi cua hoc vien (F4a)
function ExamPage() {
  const confirm = useConfirm()
  const { courseId: courseParam, examType } = useParams()
  const courseId = parseIdParam(courseParam)
  const validType = EXAM_TYPES.includes(examType)

  const [course, setCourse] = useState(null)
  const [overview, setOverview] = useState(null) // tong quan de nay (GET, khong lam dong ho chay)
  const [loadError, setLoadError] = useState(null)
  const [attempt, setAttempt] = useState(null) // { data, endAt }
  const [answers, setAnswers] = useState({}) // dang chon tren giao dien: { questionId: "AC" | null }
  const [saved, setSaved] = useState({}) // da luu tren server
  const [page, setPage] = useState(0)
  const scrollTargetRef = useRef(null) // id cau can cuon toi SAU KHI trang moi render xong
  const [savingId, setSavingId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null) // sau khi nop

  // Nhan de thi tu server (bat dau moi hoac vao lai luot dang lam do)
  function applyAttempt(data) {
    const fromServer = Object.fromEntries(data.questions.map((q) => [q.id, q.selectedAnswers]))
    setAttempt({ data, endAt: Date.now() + data.remainingSeconds * 1000 })
    setAnswers(fromServer)
    setSaved(fromServer)
    setPage(0)
  }

  useEffect(() => {
    if (courseId === null || !validType) {
      return
    }
    let cancelled = false
    Promise.all([client.get(`/courses/${courseId}`), client.get(`/courses/${courseId}/exams`)])
      .then(async ([courseResponse, examsResponse]) => {
        const exam = examsResponse.data.find((item) => item.examType === examType)
        // Dang co luot lam do (F5, mat mang, quay lai) -> vao lai luon. POST tra lai DUNG luot do,
        // khong tao luot moi. Chua thi / da nop -> CHO hoc vien bam "Bat dau" (POST se mo luot moi)
        const resume = exam?.status === 'IN_PROGRESS'
          ? await client.post(`/courses/${courseId}/exams/${examType}/attempts`)
          : null
        if (cancelled) {
          return
        }
        setCourse(courseResponse.data)
        setOverview(exam)
        if (resume) {
          applyAttempt(resume.data)
        }
      })
      .catch((err) => !cancelled && setLoadError(err))
    return () => {
      cancelled = true
    }
  }, [courseId, examType, validType])

  const dirtyIds = attempt
    ? attempt.data.questions.filter((q) => (answers[q.id] ?? null) !== (saved[q.id] ?? null)).map((q) => q.id)
    : []

  // Bam so o danh sach cau thuoc TRANG KHAC: doi trang truoc -> React render trang moi -> effect nay moi
  // tim thay the cua cau do de cuon toi (cuon ngay trong onClick thi the chua ton tai)
  useEffect(() => {
    const target = scrollTargetRef.current
    if (target !== null) {
      scrollTargetRef.current = null
      scrollToQuestion(target)
    }
  }, [page])

  // Con cau chua luu ma dong tab / F5 -> trinh duyet hoi lai
  useEffect(() => {
    if (dirtyIds.length === 0 || result) {
      return
    }
    const warn = (event) => {
      event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirtyIds.length, result])

  // 403 (chua dang ky) cung hien 404 giong cac trang khac
  if (courseId === null || !validType || isNotFoundError(loadError) || loadError?.response?.status === 403) {
    return <NotFoundPage />
  }
  if (loadError) {
    return <main className="mx-auto max-w-5xl px-4 py-8"><ErrorAlert error={loadError} fallback="Không tải được bài kiểm tra" /></main>
  }
  if (!course || !overview) {
    return <main className={`mx-auto max-w-5xl px-4 py-8 ${mutedTextClass}`}>Đang tải...</main>
  }

  const basePath = courseUrl(course.id, course.title)
  const title = EXAM_TITLES[examType]
  const base = `/courses/${courseId}/exams/${examType}/attempts`

  async function handleStart() {
    setBusy(true)
    setError(null)
    try {
      const response = await client.post(base)
      applyAttempt(response.data)
    } catch (err) {
      setError(err) // 409: de chua mo / ngan hang khong du cau
    } finally {
      setBusy(false)
    }
  }

  // Luu 1 cau. Tra ve true neu thanh cong
  async function saveQuestion(question) {
    const value = answers[question.id] ?? null
    const response = await client.put(`${base}/answers/${question.id}`, { selected: value ? value.split('') : [] })
    setSaved((prev) => ({ ...prev, [question.id]: response.data.selectedAnswers }))
  }

  // Moi cau co nut luu rieng; luu cau nay khong khoa cac cau khac
  async function handleSave(question) {
    setSavingId(question.id)
    setError(null)
    try {
      await saveQuestion(question)
    } catch (err) {
      setError({ position: question.position, err })
    } finally {
      setSavingId(null)
    }
  }

  async function submit(auto) {
    setBusy(true)
    setError(null)
    try {
      // Het gio: co luu not cac cau da chon ma chua luu (server con nhan them 30 giay)
      if (auto) {
        for (const question of attempt.data.questions.filter((q) => dirtyIds.includes(q.id))) {
          try {
            await saveQuestion(question)
          } catch {
            // qua 30 giay -> server tu choi, bo qua
          }
        }
      }
      const response = await client.post(`${base}/submit`)
      setResult(response.data)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  async function handleSubmit() {
    const unanswered = attempt.data.questions.filter((q) => !saved[q.id]).length
    const lines = []
    if (unanswered > 0) {
      lines.push(`Còn ${unanswered} câu chưa có đáp án đã lưu.`)
    }
    if (dirtyIds.length > 0) {
      lines.push(`${dirtyIds.length} câu đã chọn nhưng CHƯA LƯU sẽ không được tính.`)
    }
    // Con cau chua luu -> to mau canh bao (danger) de hoc vien doc ky truoc khi nop
    if (await confirm({ title: `Nộp bài ${title}?`, message: lines.length ? lines.join('\n') : 'Bạn đã lưu đáp án cho mọi câu. Nộp xong không sửa được nữa.', confirmLabel: 'Nộp bài', danger: lines.length > 0 })) {
      submit(false)
    }
  }

  const backLink = (
    <Link className="text-sm text-teal-700 hover:underline dark:text-teal-400" to={basePath}>← {course.title}</Link>
  )

  // ===== Da nop =====
  if (result) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">
        {backLink}
        <section className={`mt-4 text-center ${cardClass}`}>
          <h1 className="text-2xl font-bold">{title}: đã nộp bài</h1>
          <p className="mt-4 text-5xl font-bold text-teal-700 dark:text-teal-400">{formatScore(result.score)}<span className="text-2xl">/10</span></p>
          <p className={`mt-2 ${mutedTextClass}`}>Đúng {result.correctCount}/{result.totalQuestions} câu · lần làm thứ {result.attemptNumber}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link className={primaryButtonClass} to={`${basePath}/exams/${examType}/result`}>Xem chi tiết đáp án</Link>
            <Link className={secondaryButtonClass} to={basePath}>Về trang khóa học</Link>
          </div>
        </section>
      </main>
    )
  }

  // ===== Chua bat dau (hoac da nop lan truoc): man hinh xac nhan, dong ho CHUA chay =====
  if (!attempt) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">
        {backLink}
        <section className={`mt-4 ${cardClass}`}>
          <h1 className="text-2xl font-bold">{title}</h1>
          <ul className={`mt-4 list-disc space-y-1 pl-5 ${mutedTextClass}`}>
            <li>{overview.totalQuestions} câu, thời gian {overview.durationMinutes} phút. Đồng hồ chạy ngay khi bấm bắt đầu.</li>
            <li>Mỗi câu bấm <strong>"Lưu câu trả lời"</strong> mới được tính; sửa lại được trước khi nộp.</li>
            <li>Hết giờ hệ thống tự nộp bài. Mất mạng hay tải lại trang thì vào lại vẫn tiếp tục được.</li>
            <li>Mỗi lần làm là một đề ngẫu nhiên mới; hệ thống giữ điểm cao nhất.</li>
          </ul>
          {overview.minProgressPercent > 0 && (
            <p className={`mt-4 ${overview.progressPercent < overview.minProgressPercent ? 'text-amber-700 dark:text-amber-300' : ''}`}>
              Yêu cầu học tối thiểu {overview.minProgressPercent}% khóa học trước khi làm bài; bạn đang ở {overview.progressPercent}%.
            </p>
          )}
          {overview.bestScore != null && (
            <p className="mt-4">
              Điểm cao nhất hiện tại: <strong>{formatScore(overview.bestScore)}</strong>/10
              {overview.status === 'SUBMITTED' && (
                <Link className="ml-3 text-teal-700 hover:underline dark:text-teal-400" to={`${basePath}/exams/${examType}/result`}>
                  Xem lại bài gần nhất →
                </Link>
              )}
            </p>
          )}
          <div className="mt-6">
            <ErrorAlert error={error} fallback="Không bắt đầu được bài kiểm tra" />
            {overview.open ? (
              <button className={primaryButtonClass} type="button"
                disabled={busy || overview.progressPercent < overview.minProgressPercent} onClick={handleStart}>
                {busy ? 'Đang tạo đề...' : overview.attemptCount > 0 ? 'Làm lại' : 'Bắt đầu làm bài'}
              </button>
            ) : (
              <p className={mutedTextClass}>Đề đang đóng, chưa làm được.</p>
            )}
          </div>
        </section>
      </main>
    )
  }

  // ===== Dang lam bai: ca de tren 1 trang, cuon de doc; de dai thi chia trang =====
  const questions = attempt.data.questions
  const pageCount = Math.ceil(questions.length / PAGE_SIZE)
  const pageQuestions = questions.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)

  function toggle(question, letter) {
    const selected = toSet(answers[question.id])
    const next = question.multipleChoice ? new Set(selected) : new Set()
    if (question.multipleChoice && next.has(letter)) {
      next.delete(letter)
    } else {
      next.add(letter)
    }
    setAnswers((prev) => ({ ...prev, [question.id]: fromSet(next) }))
  }

  function goToQuestion(index) {
    const targetPage = Math.floor(index / PAGE_SIZE)
    if (targetPage === page) {
      scrollToQuestion(questions[index].id) // cung trang: the da co, cuon luon
    } else {
      scrollTargetRef.current = questions[index].id
      setPage(targetPage)
    }
  }

  function goToPage(newPage) {
    setPage(newPage)
    window.scrollTo({ top: 0 })
  }

  // error: loi chung (vd. nop bai) hoac { position, err } khi luu 1 cau
  const errorMessage = error
    ? error.position
      ? `Câu ${error.position}: ${getErrorMessage(error.err, 'Không lưu được câu trả lời')}`
      : getErrorMessage(error, 'Có lỗi xảy ra')
    : null

  return (
    <main className="mx-auto max-w-5xl px-4 py-6">
      {/* sticky: cuon xuong doc de van thay dong ho va nut nop */}
      <div className="sticky top-0 z-10 -mx-4 mb-4 flex flex-wrap items-center justify-between gap-3 bg-white/95 px-4 py-3 backdrop-blur dark:bg-slate-900/95">
        <h1 className="text-lg font-bold">{title}</h1>
        <div className="flex items-center gap-3">
          <Countdown endAt={attempt.endAt} onExpire={() => submit(true)} />
          <button className={primaryButtonClass} type="button" disabled={busy} onClick={handleSubmit}>Nộp bài</button>
        </div>
      </div>

      <ErrorAlert error={errorMessage} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_220px]">
        <div className="min-w-0 space-y-4">
          {pageQuestions.map((question) => {
            const selected = toSet(answers[question.id])
            const dirty = dirtyIds.includes(question.id)
            return (
              // scroll-mt-24: cuon toi thi chua cho thanh dong ho dinh o tren, khong che mat dau cau
              <section key={question.id} id={`question-${question.id}`} className={`scroll-mt-24 ${cardClass}`}>
                <p className={`text-sm ${mutedTextClass}`}>
                  <strong className="text-slate-900 dark:text-slate-100">Câu {question.position}</strong>
                  {question.multipleChoice && ' · chọn TẤT CẢ đáp án đúng'}
                </p>
                <p className="mt-2 whitespace-pre-wrap wrap-anywhere">{question.content}</p>

                <fieldset className="mt-3 space-y-2">
                  <legend className="sr-only">Các phương án của câu {question.position}</legend>
                  {question.options.map((option, index) => {
                    const letter = LETTERS[index]
                    const checked = selected.has(letter)
                    return (
                      <label
                        key={letter}
                        className={`flex cursor-pointer gap-3 rounded-lg border p-3 ${checked
                          ? 'border-teal-700 bg-teal-50 dark:border-teal-400 dark:bg-teal-950'
                          : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-700'}`}
                      >
                        {/* Nhieu dap an -> checkbox; 1 dap an -> radio. name rieng tung cau: radio cau nay khong bo chon cau khac */}
                        <input
                          type={question.multipleChoice ? 'checkbox' : 'radio'}
                          name={`q-${question.id}`}
                          checked={checked}
                          onChange={() => toggle(question, letter)}
                        />
                        <span className="wrap-anywhere"><strong>{letter}.</strong> {option}</span>
                      </label>
                    )
                  })}
                </fieldset>

                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <button className={`${primaryButtonClass} px-3 py-1.5 text-sm`} type="button"
                    disabled={savingId === question.id || !dirty} onClick={() => handleSave(question)}>
                    {savingId === question.id ? 'Đang lưu...' : 'Lưu câu trả lời'}
                  </button>
                  {dirty && <span className="text-sm text-amber-700 dark:text-amber-300">Chưa lưu</span>}
                  {!dirty && saved[question.id] && <span className="text-sm text-teal-700 dark:text-teal-400">✓ Đã lưu</span>}
                </div>
              </section>
            )
          })}

          {pageCount > 1 && (
            <nav className="flex items-center justify-center gap-4" aria-label="Trang của đề">
              <button className={secondaryButtonClass} type="button" disabled={page === 0} onClick={() => goToPage(page - 1)}>← Trang trước</button>
              <span className={mutedTextClass}>Trang {page + 1}/{pageCount}</span>
              <button className={secondaryButtonClass} type="button" disabled={page === pageCount - 1} onClick={() => goToPage(page + 1)}>Trang sau →</button>
            </nav>
          )}
        </div>

        {/* lg:sticky: danh sach cau dung yen ben phai khi cuon de; top-20 = ngay duoi thanh dong ho */}
        <aside className={`${cardClass} h-fit lg:sticky lg:top-20`}>
          <p className="mb-3 text-sm font-semibold">Danh sách câu</p>
          {/* De rat dai (100+ cau) -> o so tu cuon ben trong, khong day khung qua man hinh */}
          <div className="grid max-h-[50vh] grid-cols-5 gap-2 overflow-y-auto p-0.5">
            {questions.map((q, index) => {
              const dirty = dirtyIds.includes(q.id)
              const done = !dirty && saved[q.id]
              const onThisPage = Math.floor(index / PAGE_SIZE) === page
              return (
                <button
                  key={q.id}
                  type="button"
                  aria-label={`Câu ${q.position}${done ? ', đã lưu' : ''}${dirty ? ', chưa lưu' : ''}`}
                  onClick={() => goToQuestion(index)}
                  className={`cursor-pointer rounded-md py-1.5 text-sm font-medium ${onThisPage ? '' : 'opacity-50'} ${done
                    ? 'bg-teal-700 text-white'
                    : dirty
                      ? 'bg-amber-200 text-amber-900 dark:bg-amber-800 dark:text-amber-100'
                      : 'bg-slate-100 dark:bg-slate-700'}`}
                >
                  {q.position}
                </button>
              )
            })}
          </div>
          <ul className={`mt-4 space-y-1 text-xs ${mutedTextClass}`}>
            <li><span className="mr-1 inline-block size-3 rounded bg-teal-700 align-middle" /> Đã lưu</li>
            <li><span className="mr-1 inline-block size-3 rounded bg-amber-200 align-middle dark:bg-amber-800" /> Đã chọn, chưa lưu</li>
            <li><span className="mr-1 inline-block size-3 rounded bg-slate-100 align-middle dark:bg-slate-700" /> Chưa làm</li>
            {pageCount > 1 && <li>Số mờ: câu ở trang khác</li>}
          </ul>
        </aside>
      </div>
    </main>
  )
}

export default ExamPage
