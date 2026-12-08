import { useState } from 'react'
import client from '../api/client'
import Avatar from '../components/Avatar'
import ErrorAlert from '../components/ErrorAlert'
import { useAuth } from '../context/AuthContext'
import { cardClass, dangerButtonClass, inputClass, mutedTextClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import { formatDate } from '../utils/format'
import { useConfirm } from '../context/DialogContext'

const ROLE_LABELS = { STUDENT: 'Học viên', INSTRUCTOR: 'Giảng viên', ADMIN: 'Quản trị viên' }
const successClass = 'mb-4 rounded-lg bg-emerald-50 p-4 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
const BIO_MAX = 1000

// Trang ho so (A1 + A2 + P2): anh dai dien, thong tin ca nhan, doi mat khau
function ProfilePage() {
  const { user } = useAuth()

  return (
    <main className="mx-auto max-w-2xl space-y-6 px-4 py-8">
      <h1 className="text-2xl font-bold">Hồ sơ của bạn</h1>

      {/* key: doi tai khoan (dang xuat roi dang nhap nick khac) -> tao moi, khong giu state cua nick cu */}
      <AvatarCard key={`avatar-${user.id}`} />
      <ProfileForm key={`profile-${user.id}`} />
      <PasswordForm key={`password-${user.id}`} />
    </main>
  )
}

// Avatar hien tron ~160px -> cat VUONG o giua roi thu ve 400x400 (du net tren man hinh 2x).
// Anh dien thoai 4000x3000 (~5 MB) -> con vai chuc KB: tai nhanh, khong vuot gioi han 5 MB cua server
const AVATAR_SIZE = 400
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']

async function cropToSquare(file) {
  const bitmap = await createImageBitmap(file) // loi neu file khong phai anh that
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = AVATAR_SIZE
  canvas.height = AVATAR_SIZE
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#ffffff' // PNG trong suot -> JPEG nen trang (khong bi den)
  ctx.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE)
  // drawImage(anh, sx, sy, sw, sh, dx, dy, dw, dh): lay o vuong giua anh goc, ve vua khung 400x400
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE)
  bitmap.close()
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Không nén được ảnh'))), 'image/jpeg', 0.85)
  })
}

function AvatarCard() {
  const confirm = useConfirm()
  const { user, updateUser } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function handleFile(event) {
    const file = event.target.files[0]
    event.target.value = '' // chon lai cung file van kich hoat onChange
    if (!file) {
      return
    }
    if (!ACCEPTED.includes(file.type)) {
      setError('Chỉ chấp nhận ảnh JPG, PNG hoặc WEBP')
      return
    }
    setError(null)
    setBusy(true)
    try {
      const form = new FormData()
      form.append('file', await cropToSquare(file), 'avatar.jpg')
      const response = await client.post('/users/me/avatar', form)
      updateUser(response.data) // header doi anh ngay
    } catch (err) {
      setError(err.response ? err : 'Không đọc được ảnh. Hãy thử ảnh khác.')
    } finally {
      setBusy(false)
    }
  }

  async function handleRemove() {
    if (!(await confirm({ title: 'Xóa ảnh đại diện?', message: 'Ảnh sẽ được thay bằng chữ cái đầu tên của bạn.', confirmLabel: 'Xóa ảnh', danger: true }))) {
      return
    }
    setError(null)
    setBusy(true)
    try {
      const response = await client.delete('/users/me/avatar')
      updateUser(response.data)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={cardClass}>
      <ErrorAlert error={error} fallback="Không cập nhật được ảnh đại diện" />
      <div className="flex flex-col items-center gap-5 sm:flex-row">
        <Avatar name={user.fullName} src={user.avatarUrl} className="size-28 text-3xl" />
        <div className="min-w-0 text-center sm:text-left">
          <p className="truncate text-lg font-semibold">{user.fullName}</p>
          <p className={`truncate ${mutedTextClass}`}>{user.email}</p>
          <p className={`text-sm ${mutedTextClass}`}>
            {ROLE_LABELS[user.role]}
            {user.createdAt && ` · Tham gia từ ${formatDate(user.createdAt)}`}
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
            {/* label boc input file an: bam nut = mo hop chon file */}
            <label className={`${secondaryButtonClass} ${busy ? 'pointer-events-none opacity-60' : ''}`}>
              {busy ? 'Đang tải...' : user.avatarUrl ? 'Đổi ảnh' : 'Tải ảnh lên'}
              <input accept={ACCEPTED.join(',')} className="hidden" disabled={busy} type="file" onChange={handleFile} />
            </label>
            {user.avatarUrl && (
              <button className={dangerButtonClass} disabled={busy} type="button" onClick={handleRemove}>Xóa ảnh</button>
            )}
          </div>
          <p className={`mt-2 text-xs ${mutedTextClass}`}>JPG, PNG hoặc WEBP. Ảnh được cắt vuông ở giữa.</p>
        </div>
      </div>
    </section>
  )
}

// <input type="date"> dung chuoi "YYYY-MM-DD"; "en-CA" cho dung dang nay theo gio MAY (khong lech ngay nhu toISOString)
function todayString() {
  return new Date().toLocaleDateString('en-CA')
}

function ProfileForm() {
  const { user, updateUser } = useAuth()
  const isInstructor = user.role === 'INSTRUCTOR'
  const [form, setForm] = useState({
    fullName: user.fullName,
    dateOfBirth: user.dateOfBirth ?? '',
    bio: user.bio ?? '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [saved, setSaved] = useState(false)

  const unchanged = form.fullName.trim() === user.fullName
    && form.dateOfBirth === (user.dateOfBirth ?? '')
    && form.bio.trim() === (user.bio ?? '')

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setSaved(false)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      // PUT gui DAY DU ho so: o ngay sinh de trong -> null = xoa ngay sinh
      const response = await client.put('/users/me', {
        fullName: form.fullName,
        dateOfBirth: form.dateOfBirth || null,
        bio: form.bio,
      })
      // Cap nhat user trong context -> ten tren header doi ngay
      updateUser(response.data)
      setForm({
        fullName: response.data.fullName,
        dateOfBirth: response.data.dateOfBirth ?? '',
        bio: response.data.bio ?? '',
      })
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
      {saved && <p className={successClass}>Đã lưu thông tin.</p>}

      <label className="mb-4 block font-medium">
        Họ và tên
        <input className={inputClass} maxLength={100} required value={form.fullName}
          onChange={(event) => updateField('fullName', event.target.value)} />
      </label>
      <label className="mb-4 block font-medium">
        Email
        {/* Email la ten dang nhap: doi email can xac minh qua mail -> huong phat trien */}
        <input className={`${inputClass} cursor-not-allowed opacity-70`} disabled value={user.email} />
        <span className={`mt-1 block text-sm font-normal ${mutedTextClass}`}>Email dùng để đăng nhập, không đổi được.</span>
      </label>
      <label className="mb-4 block font-medium">
        Ngày sinh <span className={`font-normal ${mutedTextClass}`}>(không bắt buộc)</span>
        {/* max: trinh duyet khong cho chon ngay tuong lai; backend van kiem tra lai */}
        <input className={inputClass} max={todayString()} min="1900-01-01" type="date" value={form.dateOfBirth}
          onChange={(event) => updateField('dateOfBirth', event.target.value)} />
        <span className={`mt-1 block text-sm font-normal ${mutedTextClass}`}>Chỉ bạn nhìn thấy.</span>
      </label>
      {isInstructor && (
        <label className="mb-4 block font-medium">
          Giới thiệu bản thân
          <textarea className={`${inputClass} min-h-32`} maxLength={BIO_MAX} value={form.bio}
            placeholder="Kinh nghiệm, chuyên môn, nơi làm việc..."
            onChange={(event) => updateField('bio', event.target.value)} />
          <span className={`mt-1 flex justify-between text-sm font-normal ${mutedTextClass}`}>
            <span>Hiển thị cho học viên ở trang khóa học của bạn.</span>
            <span>{form.bio.length}/{BIO_MAX}</span>
          </span>
        </label>
      )}

      <button className={primaryButtonClass} disabled={saving || unchanged || !form.fullName.trim()} type="submit">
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
