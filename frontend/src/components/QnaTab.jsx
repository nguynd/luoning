import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import client from '../api/client'
import { dangerButtonClass, inputClass, mutedTextClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import { getErrorMessage } from '../utils/errors'
import { formatTimeAgo } from '../utils/format'
import Avatar from './Avatar'
import Icon from './Icon'
import { useConfirm } from '../context/DialogContext'

const PAGE_SIZE = 10
const MAX_TITLE = 200 // trung CourseQuestion.MAX_TITLE_LENGTH
const MAX_BODY = 5000 // trung CourseQuestion / CourseAnswer.MAX_BODY_LENGTH
const linkButtonClass = 'cursor-pointer text-sm font-semibold text-brand-700 hover:underline dark:text-brand-400'

// Nhan nho canh ten: "Giang vien" (cau tra loi chinh thuc) / "Da giai dap"
function Badge({ children }) {
  return (
    <span className="rounded bg-brand-50 px-1.5 py-0.5 text-xs font-medium text-brand-800 dark:bg-brand-950 dark:text-brand-200">
      {children}
    </span>
  )
}

// "Bai giang so 3" / "Cau hoi chung": cau hoi gan voi bai nao
function lessonLabel(question) {
  return question.lessonOrderIndex ? `Bài giảng số ${question.lessonOrderIndex}` : 'Câu hỏi chung'
}

// ---------- Form dat cau hoi ----------
function AskForm({ courseId, lessons, currentLessonId, onCreated, onCancel }) {
  // Mac dinh gan vao bai dang hoc (thuong hoi ve bai dang xem); "" = cau hoi chung.
  // Trang quan ly cua giang vien khong co "bai dang hoc" (null) -> mac dinh cau hoi chung
  const [lessonId, setLessonId] = useState(currentLessonId == null ? '' : String(currentLessonId))
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const response = await client.post(`/courses/${courseId}/qna`, {
        lessonId: lessonId === '' ? null : Number(lessonId),
        title,
        body,
      })
      onCreated(response.data)
    } catch (err) {
      setError(getErrorMessage(err, 'Không gửi được câu hỏi'))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <button type="button" className={linkButtonClass} onClick={onCancel}>← Quay lại tất cả câu hỏi</button>
      <h2 className="text-xl font-bold">Đặt câu hỏi mới</h2>
      <p className={`text-sm ${mutedTextClass}`}>
        Mẹo: tìm thử trước, có thể câu hỏi của bạn đã được trả lời. Ghi rõ lỗi gặp phải và bạn đã thử những gì.
      </p>
      <label className="block font-medium">
        Bài giảng
        <select className={inputClass} value={lessonId} onChange={(event) => setLessonId(event.target.value)}>
          <option value="">Câu hỏi chung (không thuộc bài nào)</option>
          {lessons.map((lesson) => (
            <option key={lesson.id} value={lesson.id}>{lesson.orderIndex}. {lesson.title}</option>
          ))}
        </select>
      </label>
      <label className="block font-medium">
        Tiêu đề
        <input className={inputClass} required maxLength={MAX_TITLE} value={title}
          placeholder="Ví dụ: Chạy app báo lỗi port 8080 đã bị chiếm" onChange={(event) => setTitle(event.target.value)} />
      </label>
      <label className="block font-medium">
        Nội dung
        <textarea className={inputClass} required rows={6} maxLength={MAX_BODY} value={body}
          onChange={(event) => setBody(event.target.value)} />
      </label>
      {error && <p className="text-sm text-red-700 dark:text-red-300" role="alert">{error}</p>}
      <button className={primaryButtonClass} type="submit" disabled={busy}>{busy ? 'Đang gửi...' : 'Đăng câu hỏi'}</button>
    </form>
  )
}

// ---------- Chi tiet 1 cau hoi + cac tra loi ----------
function QuestionDetail({ courseId, questionId, user, isModerator, onBack, onChanged }) {
  const confirm = useConfirm()
  // Luu kem questionId -> mo cau khac thi du lieu cu tu het hieu luc (khong setState trong effect)
  const [detail, setDetail] = useState({ id: null, data: null })
  const [loadError, setLoadError] = useState(null)
  const [reply, setReply] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    client.get(`/courses/${courseId}/qna/${questionId}`)
      .then((response) => {
        setDetail({ id: questionId, data: response.data })
        setLoadError(null)
      })
      .catch((err) => setLoadError(err))
  }, [courseId, questionId])

  if (loadError) {
    return (
      <div className="space-y-3">
        <button type="button" className={linkButtonClass} onClick={onBack}>← Quay lại tất cả câu hỏi</button>
        <p className="text-red-700 dark:text-red-300" role="alert">{getErrorMessage(loadError, 'Không tải được câu hỏi')}</p>
      </div>
    )
  }
  if (detail.id !== questionId) {
    return <p className={mutedTextClass}>Đang tải...</p>
  }

  const { question, answers } = detail.data
  const canManageQuestion = question.authorId === user.id || isModerator
  const update = (data) => setDetail({ id: questionId, data })

  async function run(action, fallback) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(getErrorMessage(err, fallback))
    } finally {
      setBusy(false)
    }
  }

  const handleReply = (event) => {
    event.preventDefault()
    run(async () => {
      const response = await client.post(`/courses/${courseId}/qna/${questionId}/answers`, { body: reply })
      update({ question: { ...question, answerCount: question.answerCount + 1 }, answers: [...answers, response.data] })
      setReply('')
      onChanged()
    }, 'Không gửi được câu trả lời')
  }

  const toggleResolved = () => run(async () => {
    const response = await client.put(`/courses/${courseId}/qna/${questionId}/resolved`, { resolved: !question.resolved })
    update({ question: response.data, answers })
    onChanged()
  }, 'Không cập nhật được')

  const deleteQuestion = async () => {
    if (!(await confirm({ title: 'Xóa câu hỏi?', message: 'Câu hỏi cùng mọi câu trả lời sẽ bị xóa.', confirmLabel: 'Xóa', danger: true }))) {
      return
    }
    run(async () => {
      await client.delete(`/courses/${courseId}/qna/${questionId}`)
      onChanged()
      onBack()
    }, 'Không xóa được câu hỏi')
  }

  const deleteAnswer = async (answer) => {
    if (!(await confirm({ title: 'Xóa câu trả lời này?', confirmLabel: 'Xóa', danger: true }))) {
      return
    }
    run(async () => {
      await client.delete(`/courses/${courseId}/qna/${questionId}/answers/${answer.id}`)
      update({
        question: { ...question, answerCount: question.answerCount - 1 },
        answers: answers.filter((item) => item.id !== answer.id),
      })
      onChanged()
    }, 'Không xóa được câu trả lời')
  }

  return (
    <div>
      <button type="button" className={linkButtonClass} onClick={onBack}>← Quay lại tất cả câu hỏi</button>

      <article className="mt-4 flex gap-4">
        <Avatar name={question.authorName} src={question.authorAvatarUrl} />
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-bold wrap-anywhere">{question.title}</h2>
          <p className={`mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs ${mutedTextClass}`}>
            <span className="font-medium text-slate-700 dark:text-slate-300">{question.authorName}</span>
            {question.authorIsInstructor && <Badge>Giảng viên</Badge>}
            <span>· {lessonLabel(question)} · {formatTimeAgo(question.createdAt)}</span>
            {question.resolved && <Badge><Icon name="check" className="mr-1" />Đã giải đáp</Badge>}
          </p>
          <p className="mt-3 whitespace-pre-wrap wrap-anywhere">{question.body}</p>
          {canManageQuestion && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button className={`${secondaryButtonClass} text-sm`} type="button" disabled={busy} onClick={toggleResolved}>
                {question.resolved ? 'Bỏ đánh dấu đã giải đáp' : 'Đánh dấu đã giải đáp'}
              </button>
              <button className={`${dangerButtonClass} text-sm`} type="button" disabled={busy} onClick={deleteQuestion}>Xóa câu hỏi</button>
            </div>
          )}
        </div>
      </article>

      <h3 className="mt-8 border-b border-slate-200 pb-2 font-semibold dark:border-slate-700">
        {answers.length} câu trả lời
      </h3>
      <ul className="divide-y divide-slate-200 dark:divide-slate-700">
        {answers.map((answer) => (
          <li key={answer.id} className="flex gap-4 py-5">
            <Avatar name={answer.authorName} src={answer.authorAvatarUrl} />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{answer.authorName}</span>
                {answer.authorIsInstructor && <Badge>Giảng viên</Badge>}
                <span className={`text-xs ${mutedTextClass}`}>{formatTimeAgo(answer.createdAt)}</span>
              </p>
              <p className="mt-1 whitespace-pre-wrap wrap-anywhere">{answer.body}</p>
              {(answer.authorId === user.id || isModerator) && (
                <button type="button" disabled={busy} onClick={() => deleteAnswer(answer)}
                  className={`mt-2 cursor-pointer text-xs hover:text-red-700 hover:underline ${mutedTextClass}`}>
                  Xóa
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      <form onSubmit={handleReply} className="mt-4 flex gap-4 border-t border-slate-200 pt-5 dark:border-slate-700">
        <Avatar name={user.fullName} src={user.avatarUrl} />
        <div className="flex-1">
          <textarea className={`${inputClass} mt-0`} required rows={3} maxLength={MAX_BODY} value={reply}
            placeholder="Viết câu trả lời của bạn" onChange={(event) => setReply(event.target.value)} />
          {error && <p className="mt-2 text-sm text-red-700 dark:text-red-300" role="alert">{error}</p>}
          <button className={`mt-2 ${primaryButtonClass}`} type="submit" disabled={busy || !reply.trim()}>Gửi câu trả lời</button>
        </div>
      </form>
    </div>
  )
}

// ---------- Tab "Hoi dap" (Q2), giong Udemy Q&A ----------
// Cau hoi dang mo nam tren URL (?tab=qna&question=2): F5 / gui link / bam thong bao (sau nay) mo dung cau hoi.
// lessonId: bai dang hoc (trang hoc). Trang quan ly cua giang vien truyen null -> bo loc liet ke tung bai
function QnaTab({ courseId, lessonId = null, lessons, user, isModerator }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const questionId = searchParams.get('question')
  const [asking, setAsking] = useState(false)
  const [scope, setScope] = useState('all') // all | current (bai dang hoc) | id cua 1 bai cu the
  const [status, setStatus] = useState('') // '' | unresolved | unanswered
  const [draft, setDraft] = useState('') // dang go trong o tim
  const [keyword, setKeyword] = useState('') // da bam tim
  const [reloadToken, setReloadToken] = useState(0)
  const [list, setList] = useState({ key: null, items: [], page: 0, hasMore: false, total: 0 })
  const [error, setError] = useState(null)
  const [loadingMore, setLoadingMore] = useState(false)

  // Moi bo loc 1 "khoa": doi loc / doi bai (khi loc theo bai) / vua hoi hay xoa -> tai lai tu trang dau
  const filterLessonId = scope === 'all' ? null : scope === 'current' ? lessonId : Number(scope)
  const listKey = `${courseId}|${filterLessonId}|${keyword}|${status}|${reloadToken}`
  const params = (page) => ({ lessonId: filterLessonId ?? undefined, q: keyword || undefined, status: status || undefined, page, size: PAGE_SIZE })

  useEffect(() => {
    // Bo loc doi khi request cu CHUA VE (vd tim "java" roi doi bo loc ngay): request cu ve SAU se ghi de
    // ket qua moi -> list.key la key cu -> ket qua dung bi mat, man hinh ket "Dang tai...".
    // ignore: effect cu bi don (cleanup) -> ket qua cua no bi bo qua (cau 169)
    let ignore = false
    client.get(`/courses/${courseId}/qna`, { params: params(0) })
      .then((response) => {
        if (ignore) {
          return
        }
        setList({ key: listKey, items: response.data.content, page: 0, hasMore: response.data.totalPages > 1, total: response.data.totalElements })
        setError(null)
      })
      .catch((err) => {
        if (!ignore) {
          setError(getErrorMessage(err, 'Không tải được hỏi đáp'))
        }
      })
    return () => {
      ignore = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- listKey da gom du cac gia tri cua params
  }, [listKey])

  // replace: mo / dong cau hoi khong chen them muc lich su (giong doi tab)
  function openQuestion(id) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      if (id === null) {
        next.delete('question')
      } else {
        next.set('question', id)
      }
      return next
    }, { replace: true })
  }

  const reload = () => setReloadToken((value) => value + 1)

  async function loadMore() {
    setLoadingMore(true)
    try {
      const response = await client.get(`/courses/${courseId}/qna`, { params: params(list.page + 1) })
      // Loc trung theo id: vua co cau hoi moi lam lech trang -> tranh hien 1 cau 2 lan
      setList((prev) => ({
        ...prev,
        items: [...prev.items, ...response.data.content.filter((item) => !prev.items.some((old) => old.id === item.id))],
        page: prev.page + 1,
        hasMore: prev.page + 2 < response.data.totalPages,
      }))
    } catch (err) {
      setError(getErrorMessage(err, 'Không tải được hỏi đáp'))
    } finally {
      setLoadingMore(false)
    }
  }

  if (questionId) {
    return (
      <QuestionDetail key={questionId} courseId={courseId} questionId={questionId} user={user}
        isModerator={isModerator} onBack={() => openQuestion(null)} onChanged={reload} />
    )
  }

  if (asking) {
    return (
      <AskForm courseId={courseId} lessons={lessons} currentLessonId={lessonId} onCancel={() => setAsking(false)}
        onCreated={(question) => {
          setAsking(false)
          reload()
          openQuestion(question.id) // vua hoi xong -> mo luon cau do (thay ngay noi dung da dang)
        }} />
    )
  }

  const loaded = list.key === listKey

  return (
    <div>
      <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); setKeyword(draft.trim()) }}>
        <input className={`${inputClass} mt-0`} type="search" value={draft} placeholder="Tìm kiếm câu hỏi trong khóa học"
          aria-label="Tìm kiếm câu hỏi" onChange={(event) => setDraft(event.target.value)} />
        <button className={`${primaryButtonClass} px-3`} type="submit" aria-label="Tìm"><Icon name="search" /></button>
      </form>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
          Bộ lọc:
          <select className={`${inputClass} mt-0 w-auto! max-w-xs py-1.5`} aria-label="Lọc theo bài giảng" value={scope}
            onChange={(event) => setScope(event.target.value)}>
            <option value="all">Tất cả các bài giảng</option>
            {lessonId != null
              ? <option value="current">Bài giảng hiện tại</option>
              : lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>Bài {lesson.orderIndex}. {lesson.title}</option>)}
          </select>
          {/* Giang vien loc "Chua co tra loi" de biet cau nao dang cho minh */}
          <select className={`${inputClass} mt-0 w-auto! py-1.5`} aria-label="Lọc theo trạng thái" value={status}
            onChange={(event) => setStatus(event.target.value)}>
            <option value="">Mọi trạng thái</option>
            <option value="unresolved">Chưa giải đáp</option>
            <option value="unanswered">Chưa có trả lời</option>
          </select>
        </div>
        <button className={`${secondaryButtonClass} text-sm`} type="button" onClick={() => setAsking(true)}>
          <Icon name="plus" className="mr-1" />Đặt câu hỏi mới
        </button>
      </div>

      <h2 className="mt-6 mb-2 text-lg font-bold">
        {keyword ? `Kết quả cho "${keyword}"` : status === 'unanswered' ? 'Câu hỏi chưa có trả lời'
          : status === 'unresolved' ? 'Câu hỏi chưa giải đáp' : 'Tất cả câu hỏi trong khóa học này'}
        {loaded && <span className={`ml-2 text-base font-normal ${mutedTextClass}`}>({list.total})</span>}
      </h2>

      {error && <p className="text-sm text-red-700 dark:text-red-300" role="alert">{error}</p>}
      {!loaded && !error && <p className={mutedTextClass}>Đang tải...</p>}
      {loaded && list.items.length === 0 && (
        <p className={`py-6 ${mutedTextClass}`}>
          {keyword ? 'Không tìm thấy câu hỏi phù hợp.'
            : status ? 'Không còn câu hỏi nào ở trạng thái này.' : 'Chưa có câu hỏi nào. Hãy là người đầu tiên đặt câu hỏi!'}
        </p>
      )}

      {loaded && (
        <ul className="divide-y divide-slate-200 dark:divide-slate-700">
          {list.items.map((question) => (
            <li key={question.id}>
              <button type="button" onClick={() => openQuestion(question.id)}
                className="flex w-full cursor-pointer gap-4 rounded-md px-2 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800">
                <Avatar name={question.authorName} src={question.authorAvatarUrl} />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold wrap-anywhere">{question.title}</span>
                    {question.resolved && <Badge><Icon name="check" className="mr-1" />Đã giải đáp</Badge>}
                  </span>
                  {/* 1 dong noi dung: du de doan dung cau minh can, bam vao moi doc het */}
                  <span className={`mt-0.5 line-clamp-1 text-sm ${mutedTextClass}`}>{question.body}</span>
                  <span className={`mt-1 block text-xs ${mutedTextClass}`}>
                    {question.authorName} · {lessonLabel(question)} · {formatTimeAgo(question.createdAt)}
                  </span>
                </span>
                <span title="Số câu trả lời"
                  className={`flex shrink-0 items-start gap-1.5 text-sm ${isModerator && question.answerCount === 0 ? 'font-semibold text-amber-700 dark:text-amber-300' : mutedTextClass}`}>
                  {question.answerCount} <Icon name="message" className="mt-0.5" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {loaded && list.hasMore && (
        <button className={`mt-3 ${secondaryButtonClass}`} type="button" disabled={loadingMore} onClick={loadMore}>
          {loadingMore ? 'Đang tải...' : 'Xem thêm câu hỏi'}
        </button>
      )}
    </div>
  )
}

export default QnaTab
