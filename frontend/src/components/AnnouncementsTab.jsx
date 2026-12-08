import { useEffect, useState } from 'react'
import client from '../api/client'
import { inputClass, mutedTextClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import { getErrorMessage } from '../utils/errors'
import { formatTimeAgo } from '../utils/format'
import Avatar from './Avatar'
import Icon from './Icon'
import { useConfirm } from '../context/DialogContext'

const PAGE_SIZE = 5
const MAX_TITLE = 200 // trung CourseAnnouncement.MAX_TITLE_LENGTH
const MAX_BODY = 10000 // trung CourseAnnouncement.MAX_BODY_LENGTH

// Form dung chung cho DANG MOI va SUA (initial = ban dang sua)
function AnnouncementForm({ initial, onSubmit, onCancel }) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [body, setBody] = useState(initial?.body ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await onSubmit({ title, body })
    } catch (err) {
      setError(getErrorMessage(err, 'Không lưu được bản cập nhật'))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-lg border border-slate-200 p-4 dark:border-slate-700">
      <p className="font-semibold">{initial ? 'Sửa bản cập nhật' : 'Đăng cập nhật mới cho cả lớp'}</p>
      <label className="block text-sm font-medium">
        Tiêu đề
        <input className={inputClass} required maxLength={MAX_TITLE} value={title}
          placeholder="Ví dụ: Đổi lịch live tuần này" onChange={(event) => setTitle(event.target.value)} />
      </label>
      <label className="block text-sm font-medium">
        Nội dung
        <textarea className={inputClass} required rows={8} maxLength={MAX_BODY} value={body}
          onChange={(event) => setBody(event.target.value)} />
      </label>
      {error && <p className="text-sm text-red-700 dark:text-red-300" role="alert">{error}</p>}
      <div className="flex gap-2">
        <button className={primaryButtonClass} type="submit" disabled={busy}>
          {busy ? 'Đang lưu...' : initial ? 'Lưu thay đổi' : 'Đăng'}
        </button>
        <button className={secondaryButtonClass} type="button" onClick={onCancel}>Hủy</button>
      </div>
    </form>
  )
}

// Tab "Cap nhat" (N3), giong tab Announcements cua Udemy: giang vien gui ca lop (doi lich, mo de, bo sung tai lieu).
// Ten "Cap nhat" (khong phai "Thong bao") de khong nham voi chuong thong bao tren header.
// isModerator: giang vien cua khoa / admin -> duoc dang, sua, xoa
function AnnouncementsTab({ courseId, isModerator }) {
  const confirm = useConfirm()
  const [state, setState] = useState({ courseId: null, items: [], page: 0, hasMore: false })
  const [error, setError] = useState(null)
  const [creating, setCreating] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [loadingMore, setLoadingMore] = useState(false)

  useEffect(() => {
    let ignore = false // doi khoa khi request cu chua ve -> bo ket qua cu (cau 169)
    client.get(`/courses/${courseId}/announcements`, { params: { page: 0, size: PAGE_SIZE } })
      .then((response) => {
        if (!ignore) {
          setState({ courseId, items: response.data.content, page: 0, hasMore: response.data.totalPages > 1 })
          setError(null)
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(getErrorMessage(err, 'Không tải được cập nhật'))
        }
      })
    return () => {
      ignore = true
    }
  }, [courseId])

  async function loadMore() {
    setLoadingMore(true)
    try {
      const response = await client.get(`/courses/${courseId}/announcements`, { params: { page: state.page + 1, size: PAGE_SIZE } })
      setState((prev) => ({
        ...prev,
        // Loc trung theo id: vua dang ban moi lam lech trang
        items: [...prev.items, ...response.data.content.filter((item) => !prev.items.some((old) => old.id === item.id))],
        page: prev.page + 1,
        hasMore: prev.page + 2 < response.data.totalPages,
      }))
    } catch (err) {
      setError(getErrorMessage(err, 'Không tải được cập nhật'))
    } finally {
      setLoadingMore(false)
    }
  }

  async function create(values) {
    const response = await client.post(`/courses/${courseId}/announcements`, values)
    setState((prev) => ({ ...prev, items: [response.data, ...prev.items] })) // ban moi len dau
    setCreating(false)
  }

  async function update(id, values) {
    const response = await client.put(`/courses/${courseId}/announcements/${id}`, values)
    setState((prev) => ({ ...prev, items: prev.items.map((item) => (item.id === id ? response.data : item)) }))
    setEditingId(null)
  }

  async function remove(item) {
    if (!(await confirm({ title: 'Xóa bản cập nhật?', message: `"${item.title}" sẽ bị xóa khỏi tab Cập nhật của học viên.`, confirmLabel: 'Xóa', danger: true }))) {
      return
    }
    try {
      await client.delete(`/courses/${courseId}/announcements/${item.id}`)
      setState((prev) => ({ ...prev, items: prev.items.filter((old) => old.id !== item.id) }))
    } catch (err) {
      setError(getErrorMessage(err, 'Không xóa được bản cập nhật'))
    }
  }

  const loaded = state.courseId === courseId

  return (
    <div>
      {isModerator && !creating && (
        <button className={primaryButtonClass} type="button" onClick={() => setCreating(true)}>
          <Icon name="plus" className="mr-1.5" />Đăng cập nhật mới
        </button>
      )}
      {creating && <AnnouncementForm onSubmit={create} onCancel={() => setCreating(false)} />}

      {error && <p className="mt-4 text-sm text-red-700 dark:text-red-300" role="alert">{error}</p>}
      {!loaded && !error && <p className={mutedTextClass}>Đang tải...</p>}
      {loaded && state.items.length === 0 && (
        <p className={`py-6 ${mutedTextClass}`}>
          {isModerator ? 'Chưa có bản cập nhật nào. Hãy gửi lời chào đầu tiên tới lớp học!' : 'Giảng viên chưa đăng cập nhật nào.'}
        </p>
      )}

      <div className="divide-y divide-slate-200 dark:divide-slate-700">
        {loaded && state.items.map((item) => (
          editingId === item.id ? (
            <div key={item.id} className="py-6">
              <AnnouncementForm initial={item} onSubmit={(values) => update(item.id, values)} onCancel={() => setEditingId(null)} />
            </div>
          ) : (
            <article key={item.id} className="py-8">
              <header className="flex items-center gap-3">
                <Avatar name={item.authorName} src={item.authorAvatarUrl} className="size-11 text-sm" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-brand-700 dark:text-brand-400">{item.authorName}</p>
                  <p className={`text-sm ${mutedTextClass}`}>
                    đã đăng một cập nhật · {formatTimeAgo(item.createdAt)}
                    {item.updatedAt !== item.createdAt && ' (đã sửa)'}
                  </p>
                </div>
                {isModerator && (
                  <div className="flex gap-1">
                    <button type="button" title="Sửa" aria-label={`Sửa "${item.title}"`} onClick={() => setEditingId(item.id)}
                      className="cursor-pointer rounded p-2 text-slate-500 hover:bg-slate-100 hover:text-brand-700 dark:text-slate-400 dark:hover:bg-slate-700">
                      <Icon name="edit" />
                    </button>
                    <button type="button" title="Xóa" aria-label={`Xóa "${item.title}"`} onClick={() => remove(item)}
                      className="cursor-pointer rounded p-2 text-slate-500 hover:bg-red-50 hover:text-red-700 dark:text-slate-400 dark:hover:bg-red-950">
                      <Icon name="trash" />
                    </button>
                  </div>
                )}
              </header>
              <h2 className="mt-4 text-lg font-bold wrap-anywhere">{item.title}</h2>
              {/* pre-wrap: giu xuong dong / doan van giang vien go (giong email) */}
              <p className="mt-3 leading-relaxed whitespace-pre-wrap wrap-anywhere">{item.body}</p>
            </article>
          )
        ))}
      </div>

      {loaded && state.hasMore && (
        <button className={`mt-2 ${secondaryButtonClass}`} type="button" disabled={loadingMore} onClick={loadMore}>
          {loadingMore ? 'Đang tải...' : 'Xem thêm cập nhật'}
        </button>
      )}
    </div>
  )
}

export default AnnouncementsTab
