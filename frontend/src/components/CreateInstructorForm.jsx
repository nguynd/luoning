import { useState } from 'react'
import client from '../api/client'
import { cardClass, inputClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import ErrorAlert from './ErrorAlert'

const EMPTY = { fullName: '', email: '', password: '' }

// Admin tao tai khoan giang vien (giang vien khong tu dang ky duoc, xem cau duyet khoa hoc)
function CreateInstructorForm({ onCreated }) {
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  if (!open) {
    return (
      <button className={`mb-6 ${primaryButtonClass}`} type="button" onClick={() => setOpen(true)}>
        + Tạo tài khoản giảng viên
      </button>
    )
  }

  function setField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    setSaving(true)
    try {
      const response = await client.post('/admin/instructors', form)
      onCreated(response.data)
      setForm(EMPTY) // xoa mat khau khoi state ngay khi xong
      setOpen(false)
    } catch (err) {
      // 409: email da ton tai; 400: thieu truong / mat khau ngan
      setError(err)
    } finally {
      setSaving(false)
    }
  }

  function handleCancel() {
    setForm(EMPTY)
    setError(null)
    setOpen(false)
  }

  return (
    <form className={`mb-6 ${cardClass}`} onSubmit={handleSubmit}>
      <h2 className="mb-4 text-lg font-semibold">Tạo tài khoản giảng viên</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block text-sm font-medium">
          Họ tên
          <input className={inputClass} required maxLength={100} value={form.fullName}
            onChange={(event) => setField('fullName', event.target.value)} />
        </label>
        <label className="block text-sm font-medium">
          Email
          <input className={inputClass} type="email" required value={form.email}
            onChange={(event) => setField('email', event.target.value)} />
        </label>
        <label className="block text-sm font-medium">
          Mật khẩu ban đầu
          {/* autoComplete new-password: trinh duyet khong dien mat khau CUA ADMIN vao day */}
          <input className={inputClass} type="password" required minLength={6} maxLength={100} autoComplete="new-password"
            value={form.password} onChange={(event) => setField('password', event.target.value)} />
        </label>
      </div>
      <div className="mt-4">
        <ErrorAlert error={error} fallback="Không tạo được tài khoản" />
        <div className="flex gap-3">
          <button className={primaryButtonClass} type="submit" disabled={saving}>
            {saving ? 'Đang tạo...' : 'Tạo tài khoản'}
          </button>
          <button className={secondaryButtonClass} type="button" onClick={handleCancel}>Hủy</button>
        </div>
      </div>
    </form>
  )
}

export default CreateInstructorForm
