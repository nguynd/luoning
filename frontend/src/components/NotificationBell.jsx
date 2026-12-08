import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import client from '../api/client'
import { mutedTextClass } from '../styles'
import { getErrorMessage } from '../utils/errors'
import { formatTimeAgo } from '../utils/format'
import Icon from './Icon'

const POLL_MS = 30_000 // hoi lai so chua doc moi 30 giay (polling; day tuc thi bang SSE de o huong phat trien)
const PAGE_SIZE = 10

// Icon theo loai thong bao (trung NotificationType o backend)
const TYPE_ICONS = {
  COURSE_ANNOUNCEMENT: 'bullhorn',
  QUESTION_ANSWERED: 'message',
  LIVE_SCHEDULED: 'video',
  NEW_QUESTION: 'circle-question',
  NEW_ENROLLMENT: 'users',
  COURSE_SUBMITTED: 'shield-check',
  COURSE_APPROVED: 'success',
  COURSE_REJECTED: 'failed',
  COURSE_TAKEN_DOWN: 'warning',
}

// Chuong thong bao tren header (N2). Header gan key = user.id -> dang xuat / doi tai khoan thi tao moi,
// khong con so dem / danh sach cua nguoi truoc.
// - So chua doc: API rieng chi tra 1 con so (cau 171), hoi moi 30 giay.
//   Tab dang AN (document.hidden) thi bo qua -> khong ton pin / bang thong; quay lai tab thi hoi ngay.
// - Danh sach: chi tai khi BAM MO chuong
function NotificationBell() {
  const navigate = useNavigate()
  const rootRef = useRef(null)
  const [count, setCount] = useState(0)
  const [open, setOpen] = useState(false)
  const [list, setList] = useState(null) // { items, page, hasMore } - null: chua tai
  const [error, setError] = useState(null)

  useEffect(() => {
    let ignore = false
    function refresh() {
      if (document.hidden) {
        return
      }
      client.get('/notifications/unread-count')
        .then((response) => {
          if (!ignore) {
            setCount(response.data.count)
          }
        })
        .catch(() => {}) // loi mang thoang qua: giu so cu, 30 giay sau thu lai
    }
    refresh()
    const timer = setInterval(refresh, POLL_MS)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      ignore = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])

  // Dong khi bam ra ngoai / Esc (giong menu Kham pha). Chi nghe khi dang mo
  useEffect(() => {
    if (!open) {
      return
    }
    function handleOutside(event) {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false)
      }
    }
    function handleKey(event) {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  async function loadPage(page) {
    try {
      const response = await client.get('/notifications', { params: { page, size: PAGE_SIZE } })
      setList((prev) => ({
        items: page === 0 ? response.data.content : [...prev.items, ...response.data.content],
        page,
        hasMore: page + 1 < response.data.totalPages,
      }))
      setError(null)
    } catch (err) {
      setError(getErrorMessage(err, 'Không tải được thông báo'))
    }
  }

  function toggle() {
    const next = !open
    setOpen(next)
    if (next) {
      loadPage(0) // moi lan mo: tai lai trang dau (co the vua co thong bao moi)
    }
  }

  async function handleClick(item) {
    setOpen(false)
    if (!item.read) {
      setCount((value) => Math.max(0, value - 1))
      setList((prev) => ({ ...prev, items: prev.items.map((old) => (old.id === item.id ? { ...old, read: true } : old)) }))
      // Khong cho xong moi chuyen trang: danh dau loi thi lan hoi sau so dem tu dung lai
      client.put(`/notifications/${item.id}/read`).catch(() => {})
    }
    navigate(item.link)
  }

  async function markAllRead() {
    try {
      await client.put('/notifications/read-all')
      setCount(0)
      setList((prev) => prev && { ...prev, items: prev.items.map((item) => ({ ...item, read: true })) })
    } catch (err) {
      setError(getErrorMessage(err, 'Không cập nhật được'))
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={count > 0 ? `Thông báo, ${count} chưa đọc` : 'Thông báo'}
        className="relative flex size-10 cursor-pointer items-center justify-center rounded-full text-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
      >
        <Icon name="bell" />
        {count > 0 && (
          // 9+: so lon khong lam cham do phinh to che mat chuong
          <span className="absolute top-0.5 right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] leading-none font-bold text-white">
            {count > 9 ? '9+' : count}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute top-full right-0 z-30 mt-2 w-96 max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-700">
            <p className="font-semibold">Thông báo</p>
            {count > 0 && (
              <button type="button" onClick={markAllRead}
                className="cursor-pointer text-sm font-medium text-brand-700 hover:underline dark:text-brand-400">
                Đánh dấu tất cả đã đọc
              </button>
            )}
          </div>

          <div className="max-h-[70vh] overflow-y-auto">
            {error && <p className="px-4 py-3 text-sm text-red-700 dark:text-red-300" role="alert">{error}</p>}
            {!list && !error && <p className={`px-4 py-6 text-center text-sm ${mutedTextClass}`}>Đang tải...</p>}
            {list?.items.length === 0 && (
              <p className={`px-4 py-8 text-center text-sm ${mutedTextClass}`}>Bạn chưa có thông báo nào.</p>
            )}
            <ul className="divide-y divide-slate-100 dark:divide-slate-700">
              {list?.items.map((item) => (
                <li key={item.id}>
                  <button type="button" onClick={() => handleClick(item)}
                    className={`flex w-full cursor-pointer gap-3 px-4 py-3 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-700 ${item.read ? '' : 'bg-brand-50/60 dark:bg-brand-950/40'}`}>
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                      <Icon name={TYPE_ICONS[item.type] ?? 'bell'} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`line-clamp-3 wrap-anywhere ${item.read ? '' : 'font-semibold'}`}>{item.message}</span>
                      <span className={`mt-0.5 block text-xs ${item.read ? mutedTextClass : 'text-brand-700 dark:text-brand-400'}`}>
                        {formatTimeAgo(item.occurredAt)}
                      </span>
                    </span>
                    {/* Cham xanh: chua doc (khong chi dua vao mau nen, nguoi mu mau van thay) */}
                    {!item.read && <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-brand-600" aria-label="Chưa đọc" />}
                  </button>
                </li>
              ))}
            </ul>
            {list?.hasMore && (
              <button type="button" onClick={() => loadPage(list.page + 1)}
                className="w-full cursor-pointer border-t border-slate-200 py-2.5 text-sm font-medium text-brand-700 hover:bg-slate-50 dark:border-slate-700 dark:text-brand-400 dark:hover:bg-slate-700">
                Xem thông báo cũ hơn
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default NotificationBell
