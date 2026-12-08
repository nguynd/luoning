import { useState } from 'react'
import client from '../api/client'
import { inputClass, mutedTextClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import ErrorAlert from './ErrorAlert'
import Icon from './Icon'

const EMPTY = { fullName: '', email: '', password: '' }

// Admin tao tai khoan giang vien (giang vien khong tu dang ky duoc). Hop thoai <dialog> giong "Tao khoa hoc":
// cha giu dialogRef va goi showModal(); dong hop (Esc, Huy, X) -> xoa form, nhat la mat khau
function CreateInstructorForm({ dialogRef, onCreated }) {
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  function setField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  function close() {
    dialogRef.current?.close()
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    setSaving(true)
    try {
      const response = await client.post('/admin/instructors', form)
      onCreated(response.data)
      close()
    } catch (err) {
      // 409: email da ton tai; 400: thieu truong / mat khau ngan
      setError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <dialog ref={dialogRef} aria-labelledby="create-instructor-title"
      className="m-auto w-full max-w-md rounded-lg border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-900/50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
      onClose={() => { setForm(EMPTY); setError(null) }}>
      <form className="p-6" onSubmit={handleSubmit}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 id="create-instructor-title" className="text-xl font-semibold">Tạo tài khoản giảng viên</h2>
          <button aria-label="Đóng" className="cursor-pointer rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-700" type="button" onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        <p className={`mb-4 text-sm ${mutedTextClass}`}>
          Giảng viên không tự đăng ký được. Gửi mật khẩu ban đầu cho họ qua kênh riêng; họ đổi lại ở trang Hồ sơ.
        </p>

        <ErrorAlert error={error} fallback="Không tạo được tài khoản" />

        <label className="mb-4 block text-sm font-semibold">
          Họ tên
          <input id="create-instructor-name" className={inputClass} required maxLength={100} value={form.fullName}
            onChange={(event) => setField('fullName', event.target.value)} />
        </label>
        <label className="mb-4 block text-sm font-semibold">
          Email
          <input className={inputClass} type="email" required value={form.email}
            onChange={(event) => setField('email', event.target.value)} />
        </label>
        <label className="mb-5 block text-sm font-semibold">
          Mật khẩu ban đầu <span className={`font-normal ${mutedTextClass}`}>(ít nhất 6 ký tự)</span>
          {/* autoComplete new-password: trinh duyet khong dien mat khau CUA ADMIN vao day */}
          <input className={inputClass} type="password" required minLength={6} maxLength={100} autoComplete="new-password"
            value={form.password} onChange={(event) => setField('password', event.target.value)} />
        </label>

        <div className="flex justify-end gap-2">
          <button className={secondaryButtonClass} type="button" onClick={close}>Hủy</button>
          <button className={primaryButtonClass} type="submit" disabled={saving}>
            {saving ? 'Đang tạo...' : 'Tạo tài khoản'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

export default CreateInstructorForm
