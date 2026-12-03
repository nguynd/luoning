import { useState } from 'react'
import client from '../api/client'
import Avatar from '../components/Avatar'
import ErrorAlert from '../components/ErrorAlert'
import { useAuth } from '../context/AuthContext'
import { cardClass, inputClass, mutedTextClass, primaryButtonClass } from '../styles'
import { formatDate } from '../utils/format'

const ROLE_LABELS = { STUDENT: 'Học viên', INSTRUCTOR: 'Giảng viên', ADMIN: 'Quản trị viên' }
const successClass = 'mb-4 rounded-lg bg-emerald-50 p-4 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'

// Trang ho so (A1 + A2): xem thong tin, sua ho ten, doi mat khau
function ProfilePage() {
  const { user } = useAuth()

  return (
    <main className="mx-auto max-w-2xl space-y-6 px-4 py-8">
      <h1 className="text-2xl font-bold">Hồ sơ của bạn</h1>

      <section className={`${cardClass} flex items-center gap-4`}>
        <Avatar name={user.fullName} className="size-16 text-xl" />
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold">{user.fullName}</p>
          <p className={`truncate ${mutedTextClass}`}>{user.email}</p>
          <p className={`text-sm ${mutedTextClass}`}>
            {ROLE_LABELS[user.role]}
            {user.createdAt && ` · Tham gia từ ${formatDate(user.createdAt)}`}
          </p>
        </div>
      </section>

      {/* key: doi tai khoan (dang xuat roi dang nhap nick khac) -> form tao moi, khong giu ten cua nick cu */}
      <ProfileForm key={`profile-${user.id}`} />
      <PasswordForm key={`password-${user.id}`} />
    </main>
  )
}

function ProfileForm() {
  const { user, updateUser } = useAuth()
  const [fullName, setFullName] = useState(user.fullName)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [saved, setSaved] = useState(false)

  const unchanged = fullName.trim() === user.fullName

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      const response = await client.put('/users/me', { fullName })
      // Cap nhat user trong context -> ten tren header doi ngay
      updateUser(response.data)
      setFullName(response.data.fullName)
      setSaved(true)
    } catch (err) {
      setError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className={cardClass} onSubmit={handleSubmit}>
      <h2 className="mb-4 text-lg font-semibold">Thông tin cá nhân</h2>
      <ErrorAlert error={error} fallback="Không lưu được thông tin" />
      {saved && <p className={successClass}>Đã lưu họ tên.</p>}

      <label className="mb-4 block font-medium">
        Họ và tên
        <input className={inputClass} maxLength={100} required value={fullName}
          onChange={(event) => { setFullName(event.target.value); setSaved(false) }} />
      </label>
      <label className="mb-4 block font-medium">
        Email
        {/* Email la ten dang nhap: doi email can xac minh qua mail -> huong phat trien */}
        <input className={`${inputClass} cursor-not-allowed opacity-70`} disabled value={user.email} />
        <span className={`mt-1 block text-sm font-normal ${mutedTextClass}`}>Email dùng để đăng nhập, không đổi được.</span>
      </label>

      <button className={primaryButtonClass} disabled={saving || unchanged || !fullName.trim()} type="submit">
        {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
      </button>
    </form>
  )
}

const EMPTY_PASSWORDS = { currentPassword: '', newPassword: '', confirmPassword: '' }

function PasswordForm() {
  const { login } = useAuth()
  const [form, setForm] = useState(EMPTY_PASSWORDS)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [saved, setSaved] = useState(false)

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setSaved(false)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    setSaved(false)
    // Kiem tra o FE truoc cho nhanh; backend van kiem tra lai (do dai, mat khau cu dung khong)
    if (form.newPassword.length < 6) {
      setError('Mật khẩu mới phải có ít nhất 6 ký tự')
      return
    }
    if (form.newPassword !== form.confirmPassword) {
      setError('Mật khẩu nhập lại không khớp')
      return
    }
    setSaving(true)
    try {
      const response = await client.put('/users/me/password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      })
      // Backend da vo hieu MOI token cu (ke ca token dang dung) -> luu token moi, neu khong request sau bi 401 = dang xuat
      login(response.data.accessToken, response.data.user)
      setForm(EMPTY_PASSWORDS)
      setSaved(true)
    } catch (err) {
      // Sai mat khau hien tai -> backend tra 400 (khong phai 401) nen khong bi dang xuat, chi hien loi o day
      setError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className={cardClass} onSubmit={handleSubmit}>
      <h2 className="mb-1 text-lg font-semibold">Đổi mật khẩu</h2>
      <p className={`mb-4 text-sm ${mutedTextClass}`}>Sau khi đổi, các thiết bị khác đang đăng nhập sẽ bị đăng xuất.</p>
      <ErrorAlert error={error} fallback="Không đổi được mật khẩu" />
      {saved && <p className={successClass}>Đã đổi mật khẩu.</p>}

      <label className="mb-4 block font-medium">
        Mật khẩu hiện tại
        <input autoComplete="current-password" className={inputClass} required type="password"
          value={form.currentPassword} onChange={(event) => updateField('currentPassword', event.target.value)} />
      </label>
      <label className="mb-4 block font-medium">
        Mật khẩu mới
        <input autoComplete="new-password" className={inputClass} maxLength={100} required type="password"
          value={form.newPassword} onChange={(event) => updateField('newPassword', event.target.value)} />
      </label>
      <label className="mb-4 block font-medium">
        Nhập lại mật khẩu mới
        <input autoComplete="new-password" className={inputClass} maxLength={100} required type="password"
          value={form.confirmPassword} onChange={(event) => updateField('confirmPassword', event.target.value)} />
      </label>

      <button className={primaryButtonClass} disabled={saving} type="submit">
        {saving ? 'Đang đổi...' : 'Đổi mật khẩu'}
      </button>
    </form>
  )
}

export default ProfilePage
