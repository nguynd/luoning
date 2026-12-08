import { useState } from 'react'
import { dangerButtonClass, inputClass, secondaryButtonClass } from '../styles'

// Nut hanh dong can ly do (tu choi duyet, go khoa vi pham).
// Bam nut -> mo o nhap ly do -> xac nhan. Mo them 1 buoc de admin khong bam nham.
// onSubmit(reason) tra ve Promise: loi thi giu nguyen o nhap (khong mat chu da go)
// buttonClassName: chinh them nut mo (vd cao bang cac nut ben canh)
function ReasonForm({ buttonLabel, confirmLabel, placeholder, onSubmit, buttonClassName = '' }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!open) {
    return (
      <button className={`${dangerButtonClass} ${buttonClassName}`} type="button" onClick={() => setOpen(true)}>
        {buttonLabel}
      </button>
    )
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    try {
      await onSubmit(reason.trim())
    } finally {
      setSubmitting(false) // component cha co the da go form nay (vd khoa bien khoi danh sach) - van an toan
    }
  }

  return (
    <form className="mt-3 w-full" onSubmit={handleSubmit}>
      <label className="block text-sm font-semibold">
        Lý do (giảng viên sẽ thấy)
        <textarea
          className={inputClass}
          rows={3}
          maxLength={500}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder={placeholder}
          required
          autoFocus
        />
      </label>
      <div className="mt-3 flex gap-3">
        {/* trim: chi go dau cach thi khong cho gui (backend cung tra 400) */}
        <button className={dangerButtonClass} type="submit" disabled={submitting || reason.trim() === ''}>
          {submitting ? 'Đang gửi...' : confirmLabel}
        </button>
        <button className={secondaryButtonClass} type="button" onClick={() => setOpen(false)} disabled={submitting}>
          Hủy
        </button>
      </div>
    </form>
  )
}

export default ReasonForm
