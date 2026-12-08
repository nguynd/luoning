import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import Icon from '../components/Icon'
import { dangerButtonClass, inputClass, mutedTextClass, primaryButtonClass, secondaryButtonClass } from '../styles'

// Hop xac nhan + thong bao nho (toast) dung chung, thay window.confirm / alert / prompt:
// - cung giao dien + che do toi voi ca app (hop cua trinh duyet thi xau, khong dich duoc, chan ca tab)
// - confirm() tra ve Promise<boolean> -> code goi van viet tuan tu: if (!(await confirm(...))) return
const DialogContext = createContext(null)

const TOAST_MS = 4000
// Nut xoa trong hop xac nhan: nen do dac (nut danger thuong chi vien do) -> nhin la biet hanh dong nguy hiem
const solidDanger = 'border-red-600! bg-red-600! text-white! hover:bg-red-700! disabled:opacity-50'
const TOAST_STYLES = {
  success: ['success', 'text-teal-600 dark:text-teal-400'],
  error: ['error', 'text-red-600 dark:text-red-400'],
  info: ['info', 'text-sky-600 dark:text-sky-400'],
}

function ConfirmDialog({ request, onClose }) {
  const dialogRef = useRef(null)
  const [typed, setTyped] = useState('')
  const { title, message, confirmLabel = 'Xác nhận', cancelLabel = 'Hủy', danger = false, requireText } = request
  const canConfirm = !requireText || typed.trim().toUpperCase() === requireText

  useEffect(() => {
    const dialog = dialogRef.current
    dialog.showModal()
    // Hanh dong nguy hiem: focus nut Huy (lo bam Enter cung khong xoa). Phai go chu -> focus o nhap
    dialog.querySelector(requireText ? 'input' : danger ? '[data-cancel]' : '[data-confirm]')?.focus()
  }, [danger, requireText])

  return (
    // onCancel: phim Esc -> coi nhu bam Huy (chan dong mac dinh de React tu go dialog)
    <dialog ref={dialogRef} aria-labelledby="confirm-title"
      onCancel={(event) => { event.preventDefault(); onClose(false) }}
      onClick={(event) => { if (event.target === dialogRef.current) onClose(false) }} // bam ra nen toi
      className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-950/50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
      <form method="dialog" className="p-6" onSubmit={(event) => { event.preventDefault(); if (canConfirm) onClose(true) }}>
        <div className="flex gap-4">
          <span className={`flex size-10 shrink-0 items-center justify-center rounded-full ${danger
            ? 'bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-300'
            : 'bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300'}`}>
            <Icon name={danger ? 'warning' : 'info'} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="confirm-title" className="text-lg font-semibold">{title}</h2>
            {message && <div className={`mt-1 space-y-1 text-sm whitespace-pre-line ${mutedTextClass}`}>{message}</div>}
            {requireText && (
              <label className="mt-3 block text-sm font-medium">
                Gõ <strong className="font-mono">{requireText}</strong> để xác nhận
                <input className={inputClass} autoComplete="off" value={typed} onChange={(event) => setTyped(event.target.value)} />
              </label>
            )}
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button data-cancel className={secondaryButtonClass} type="button" onClick={() => onClose(false)}>{cancelLabel}</button>
          <button data-confirm className={danger ? `${dangerButtonClass} ${solidDanger}` : primaryButtonClass} type="submit" disabled={!canConfirm}>
            {confirmLabel}
          </button>
        </div>
      </form>
    </dialog>
  )
}

export function DialogProvider({ children }) {
  const [request, setRequest] = useState(null) // { ...options, resolve }
  const [toasts, setToasts] = useState([])
  const nextId = useRef(0)

  const confirm = useCallback((options) => new Promise((resolve) => {
    setRequest({ ...options, resolve, id: ++nextId.current })
  }), [])

  const toast = useCallback((message, type = 'success') => {
    const id = ++nextId.current
    setToasts((prev) => [...prev, { id, message, type }])
    setTimeout(() => setToasts((prev) => prev.filter((item) => item.id !== id)), TOAST_MS)
  }, [])

  function close(result) {
    request.resolve(result)
    setRequest(null)
  }

  return (
    <DialogContext.Provider value={{ confirm, toast }}>
      {children}
      {/* key moi lan mo -> o nhap chu xac nhan luon trong */}
      {request && <ConfirmDialog key={request.id} request={request} onClose={close} />}
      {/* aria-live: trinh doc man hinh doc thong bao ma khong can chuyen focus */}
      <div className="pointer-events-none fixed right-4 bottom-4 z-60 flex w-[min(24rem,calc(100%-2rem))] flex-col gap-2" aria-live="polite">
        {toasts.map((item) => {
          const [icon, color] = TOAST_STYLES[item.type] ?? TOAST_STYLES.info
          return (
            <div key={item.id} role={item.type === 'error' ? 'alert' : 'status'}
              className="pointer-events-auto flex items-start gap-3 rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 shadow-lg dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
              <Icon name={icon} className={`mt-0.5 ${color}`} />
              <p className="min-w-0 flex-1">{item.message}</p>
              <button type="button" aria-label="Đóng thông báo" className={`cursor-pointer ${mutedTextClass} hover:text-slate-900 dark:hover:text-white`}
                onClick={() => setToasts((prev) => prev.filter((t) => t.id !== item.id))}>
                <Icon name="close" />
              </button>
            </div>
          )
        })}
      </div>
    </DialogContext.Provider>
  )
}

// const confirm = useConfirm(); if (!(await confirm({ title, message, danger: true }))) return
export function useConfirm() {
  return useContext(DialogContext).confirm
}

// const toast = useToast(); toast('Đã lưu'), toast('Lỗi...', 'error')
export function useToast() {
  return useContext(DialogContext).toast
}
