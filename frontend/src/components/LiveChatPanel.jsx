import { useEffect, useRef, useState } from 'react'
import { cardClass, inputClass, mutedTextClass, primaryButtonClass } from '../styles'
import Icon from './Icon'
import { getErrorMessage } from '../utils/errors'

const MAX_LENGTH = 500 // trung @Size cua ChatMessageRequest
const NEAR_BOTTOM_PX = 60

function formatTime(isoString) {
  return new Date(isoString).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
}

// Khung chat trong phong hoc (L3). onHide: nut X an chat (giong YouTube). fill: toan man hinh -> cao het, khong bo goc
function LiveChatPanel({ messages, currentUserId, canSend, onSend, onHide, fill = false }) {
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const listRef = useRef(null)
  // Nguoi dung dang o cuoi danh sach? Dang cuon len doc tin cu thi tin moi KHONG keo ho xuong
  const stickRef = useRef(true)

  useEffect(() => {
    const list = listRef.current
    if (list && stickRef.current) {
      list.scrollTop = list.scrollHeight
    }
  }, [messages])

  function handleScroll() {
    const list = listRef.current
    stickRef.current = list.scrollHeight - list.scrollTop - list.clientHeight < NEAR_BOTTOM_PX
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const content = text.trim()
    if (!content || sending) {
      return
    }
    setSending(true)
    setError(null)
    try {
      await onSend(content)
      setText('') // chi xoa khi gui thanh cong: loi thi nguoi dung khong mat tin vua go
      stickRef.current = true // tu gui -> luon cuon xuong de thay tin cua minh
    } catch (err) {
      // 429: gui qua nhanh; 409: buoi hoc da ket thuc
      setError(getErrorMessage(err, 'Không gửi được tin nhắn'))
    } finally {
      setSending(false)
    }
  }

  return (
    // lg: cao bang khung video; dien thoai: nam duoi video, cao co dinh
    <section className={`flex flex-col p-0! ${fill ? 'h-full rounded-none!' : 'h-96 lg:h-full'} ${cardClass}`} aria-label="Trò chuyện">
      <div className="flex items-center justify-between border-b border-slate-200 py-2 pr-2 pl-4 dark:border-slate-700">
        <h2 className="font-semibold">Trò chuyện</h2>
        {onHide && (
          <button aria-label="Ẩn trò chuyện" className="cursor-pointer rounded-md p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700" title="Ẩn trò chuyện (c)" type="button" onClick={onHide}>
            <Icon name="close" />
          </button>
        )}
      </div>
      {/* aria-live: trinh doc man hinh doc tin moi ma nguoi dung khong can di chuyen toi */}
      <ol ref={listRef} onScroll={handleScroll} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3" aria-live="polite">
        {messages.length === 0 && <li className={`text-sm ${mutedTextClass}`}>Chưa có tin nhắn nào.</li>}
        {messages.map((message) => {
          const mine = message.userId === currentUserId
          // Kieu Messenger: tin cua minh ben phai (khong can ten), nguoi khac ben trai kem ten
          return (
            <li key={message.id} className={`flex flex-col text-sm ${mine ? 'items-end' : 'items-start'}`}>
              {!mine && (
                <p className="mb-0.5 flex flex-wrap items-baseline gap-x-2 px-1">
                  <span className={`font-semibold ${message.instructor ? 'text-teal-700 dark:text-teal-400' : ''}`}>
                    {message.senderName}
                  </span>
                  {message.instructor && (
                    <span className="rounded bg-teal-100 px-1.5 text-xs text-teal-800 dark:bg-teal-900 dark:text-teal-200">Giảng viên</span>
                  )}
                </p>
              )}
              {/* max-w-[85%]: bong bong khong chiem het chieu ngang -> nhin ro ben trai / ben phai.
                  whitespace-pre-wrap: giu xuong dong; wrap-anywhere: link dai khong tran khung */}
              <p
                className={`max-w-[85%] rounded-2xl px-3 py-2 whitespace-pre-wrap wrap-anywhere ${mine
                  ? 'rounded-br-sm bg-teal-700 text-white'
                  : 'rounded-bl-sm bg-slate-100 dark:bg-slate-700'}`}
              >
                {message.content}
              </p>
              <span className={`mt-0.5 px-1 text-xs ${mutedTextClass}`}>{formatTime(message.createdAt)}</span>
            </li>
          )
        })}
      </ol>
      <form className="border-t border-slate-200 p-3 dark:border-slate-700" onSubmit={handleSubmit}>
        {error && <p className="mb-2 text-sm text-red-700 dark:text-red-300" role="alert">{error}</p>}
        <div className="flex gap-2">
          <input
            className={inputClass.replace('mt-1.5 ', '')}
            value={text}
            maxLength={MAX_LENGTH}
            placeholder={canSend ? 'Nhập tin nhắn...' : 'Đang kết nối...'}
            aria-label="Tin nhắn"
            disabled={!canSend}
            onChange={(event) => setText(event.target.value)}
          />
          <button className={`${primaryButtonClass} shrink-0`} type="submit" disabled={!canSend || sending || !text.trim()}>
            Gửi
          </button>
        </div>
      </form>
    </section>
  )
}

export default LiveChatPanel
