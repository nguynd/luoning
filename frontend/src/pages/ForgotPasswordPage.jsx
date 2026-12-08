import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import client from '../api/client'
import ErrorAlert from '../components/ErrorAlert'
import { cardClass, inputClass, mutedTextClass, primaryButtonClass } from '../styles'

// Trung app.password-reset.resend-cooldown-seconds o backend. Backend moi la noi chan that;
// dem nguoc o day chi de nguoi dung khong bam "Gui lai" vo ich (bam som -> server lang lang bo qua)
const RESEND_COOLDOWN_SECONDS = 60

// Quen mat khau (A3b), 2 buoc tren cung 1 trang:
// 1. Nhap email -> server gui ma 6 so (luon bao "da gui", ke ca email khong ton tai)
// 2. Nhap ma + mat khau moi -> thanh cong thi ve trang dang nhap, dien san email
function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [step, setStep] = useState('email') // 'email' | 'reset'
  const [resendAt, setResendAt] = useState(0) // thoi diem (ms) duoc bam "Gui lai ma"

  function codeSent() {
    setResendAt(Date.now() + RESEND_COOLDOWN_SECONDS * 1000)
    setStep('reset')
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className={`mx-auto mt-12 max-w-sm ${cardClass}`}>
        <h1 className="mb-2 text-2xl font-bold">Quên mật khẩu</h1>
        {step === 'email' ? (
          <EmailStep email={email} setEmail={setEmail} onSent={codeSent} />
        ) : (
          <ResetStep email={email} resendAt={resendAt} onResent={codeSent}
            onChangeEmail={() => setStep('email')} />
        )}
        <p className="mt-4 text-center text-sm">
          <Link className="text-teal-700 hover:underline dark:text-teal-400" to="/login">Quay lại đăng nhập</Link>
        </p>
      </div>
    </main>
  )
}

function EmailStep({ email, setEmail, onSent }) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await client.post('/auth/forgot-password', { email })
      onSent()
    } catch (err) {
      setError(err)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <p className={`mb-5 text-sm ${mutedTextClass}`}>
        Nhập email đã đăng ký. Chúng tôi sẽ gửi mã xác nhận 6 số để bạn đặt mật khẩu mới.
      </p>
      <ErrorAlert error={error} fallback="Không gửi được yêu cầu" />
      <label className="mb-4 block text-sm font-semibold">
        Email
        <input autoComplete="email" autoFocus className={inputClass} required type="email" value={email}
          onChange={(event) => setEmail(event.target.value)} />
      </label>
      <button className={`w-full ${primaryButtonClass}`} disabled={submitting} type="submit">
        {submitting ? 'Đang gửi...' : 'Gửi mã xác nhận'}
      </button>
    </form>
  )
}

// So giay con lai toi resendAt, tu dem nguoc moi giay; het thoi gian thi dung interval
function useSecondsLeft(targetMs) {
  const [now, setNow] = useState(() => Date.now())
  const left = Math.max(0, Math.ceil((targetMs - now) / 1000))
  const counting = left > 0

  // Chi bat/tat interval khi doi trang thai "dang dem" (khong tao lai moi giay)
  useEffect(() => {
    if (!counting) {
      return
    }
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [counting])

  return left
}

const EMPTY_FORM = { code: '', newPassword: '', confirmPassword: '' }

function ResetStep({ email, resendAt, onResent, onChangeEmail }) {
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const secondsLeft = useSecondsLeft(resendAt)

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function handleResend() {
    setError(null)
    setNotice(null)
    setResending(true)
    try {
      await client.post('/auth/forgot-password', { email })
      setForm((current) => ({ ...current, code: '' })) // ma cu het hieu luc khi co ma moi
      setNotice('Đã gửi mã mới. Mã cũ không còn dùng được.')
      onResent()
    } catch (err) {
      setError(err)
    } finally {
      setResending(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    setNotice(null)
    if (form.newPassword.length < 6) {
      setError('Mật khẩu mới phải có ít nhất 6 ký tự')
      return
    }
    if (form.newPassword !== form.confirmPassword) {
      setError('Mật khẩu nhập lại không khớp')
      return
    }
    setSubmitting(true)
    try {
      await client.post('/auth/reset-password', { email, code: form.code, newPassword: form.newPassword })
      // Trang dang nhap doc state nay: hien thong bao xanh + dien san email
      navigate('/login', { replace: true, state: { email, message: 'Đặt lại mật khẩu thành công. Hãy đăng nhập bằng mật khẩu mới.' } })
    } catch (err) {
      setError(err)
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <p className={`mb-5 text-sm ${mutedTextClass}`}>
        Nếu <span className="font-semibold text-slate-700 dark:text-slate-200">{email}</span> đã đăng ký, mã 6 số đã được gửi
        tới email này (hiệu lực 15 phút). Không thấy thì xem thêm mục Spam.{' '}
        <button className="cursor-pointer text-teal-700 hover:underline dark:text-teal-400" type="button" onClick={onChangeEmail}>
          Đổi email
        </button>
      </p>
      <ErrorAlert error={error} fallback="Không đặt lại được mật khẩu" />
      {notice && <p className="mb-4 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">{notice}</p>}

      <label className="mb-4 block text-sm font-semibold">
        Mã xác nhận
        {/* one-time-code: dien thoai goi y ma tu tin nhan/email; inputMode numeric: hien ban phim so */}
        <input autoComplete="one-time-code" autoFocus className={`${inputClass} text-center font-mono text-xl tracking-[0.5em]`}
          inputMode="numeric" maxLength={6} pattern="\d{6}" placeholder="••••••" required title="Mã gồm 6 chữ số"
          value={form.code} onChange={(event) => updateField('code', event.target.value.replace(/\D/g, ''))} />
      </label>
      <label className="mb-4 block text-sm font-semibold">
        Mật khẩu mới
        <input autoComplete="new-password" className={inputClass} maxLength={100} required type="password"
          value={form.newPassword} onChange={(event) => updateField('newPassword', event.target.value)} />
      </label>
      <label className="mb-4 block text-sm font-semibold">
        Nhập lại mật khẩu mới
        <input autoComplete="new-password" className={inputClass} maxLength={100} required type="password"
          value={form.confirmPassword} onChange={(event) => updateField('confirmPassword', event.target.value)} />
      </label>

      <button className={`w-full ${primaryButtonClass}`} disabled={submitting} type="submit">
        {submitting ? 'Đang đặt lại...' : 'Đặt lại mật khẩu'}
      </button>
      <p className={`mt-3 text-center text-sm ${mutedTextClass}`}>
        Chưa nhận được mã?{' '}
        {secondsLeft > 0 ? (
          <span>Gửi lại sau {secondsLeft} giây</span>
        ) : (
          <button className="cursor-pointer font-semibold text-teal-700 hover:underline disabled:opacity-60 dark:text-teal-400"
            disabled={resending} type="button" onClick={handleResend}>
            {resending ? 'Đang gửi...' : 'Gửi lại mã'}
          </button>
        )}
      </p>
    </form>
  )
}

export default ForgotPasswordPage
