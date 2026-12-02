import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import client from '../api/client'
import ErrorAlert from '../components/ErrorAlert'
import { cardClass, mutedTextClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import { formatPrice } from '../utils/format'
import { courseUrl } from '../utils/slug'

const POLL_MS = 2000
const MAX_POLLS = 15 // ~30 giay

// Mot so ma vnp_ResponseCode pho bien -> cau de hieu (CHI de giai thich, khong dung de quyet dinh)
const RESPONSE_MESSAGES = {
  24: 'Bạn đã hủy giao dịch.',
  11: 'Giao dịch hết hạn thanh toán.',
  51: 'Tài khoản không đủ số dư.',
  13: 'Nhập sai mã OTP.',
}

// Trang VNPay chuyen ve sau khi thanh toan (V3): /payment/result?paymentId=5&vnp_ResponseCode=00&...
// KHONG tin tham so vnp_* tren URL (cau 146): hoi server trang thai don. Server chi doi sang PAID khi
// nhan IPN; IPN co the toi SAU trinh duyet vai giay -> hoi lai moi 2 giay toi khi het PENDING
function PaymentResultPage() {
  const [searchParams] = useSearchParams()
  const paymentId = Number(searchParams.get('paymentId'))
  const responseCode = searchParams.get('vnp_ResponseCode')
  const [payment, setPayment] = useState(null)
  const [error, setError] = useState(null)
  const [polls, setPolls] = useState(0)

  useEffect(() => {
    if (!paymentId) {
      return
    }
    let timer
    let cancelled = false
    let count = 0
    async function check() {
      try {
        const response = await client.get(`/payments/${paymentId}`)
        if (cancelled) {
          return
        }
        setPayment(response.data)
        count += 1
        setPolls(count)
        if (response.data.status === 'PENDING' && !response.data.expired && count < MAX_POLLS) {
          timer = setTimeout(check, POLL_MS)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err)
        }
      }
    }
    check()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [paymentId])

  if (!paymentId) {
    return <main className="mx-auto max-w-xl px-4 py-8"><ErrorAlert error="Thiếu mã giao dịch" /></main>
  }
  if (error) {
    return <main className="mx-auto max-w-xl px-4 py-8"><ErrorAlert error={error} fallback="Không tải được kết quả thanh toán" /></main>
  }
  if (!payment) {
    return <main className={`mx-auto max-w-xl px-4 py-8 ${mutedTextClass}`}>Đang kiểm tra kết quả thanh toán...</main>
  }

  const coursePath = courseUrl(payment.courseId, payment.courseTitle)
  // Link VNPay da het han ma van PENDING: khach khong the thanh toan nua -> khong hien "dang cho"
  const stillWaiting = payment.status === 'PENDING' && !payment.expired && polls < MAX_POLLS

  return (
    <main className="mx-auto max-w-xl px-4 py-8">
      <section className={`text-center ${cardClass}`} role="status">
        {payment.status === 'PAID' && (
          <>
            <p className="text-5xl">✅</p>
            <h1 className="mt-2 text-2xl font-bold">Thanh toán thành công</h1>
            <p className={`mt-2 ${mutedTextClass}`}>Bạn đã có thể học «{payment.courseTitle}».</p>
            <Link className={`mt-6 inline-block ${primaryButtonClass}`} to={coursePath}>Vào học ngay</Link>
          </>
        )}
        {payment.status === 'FAILED' && (
          <>
            <p className="text-5xl">❌</p>
            <h1 className="mt-2 text-2xl font-bold">Thanh toán không thành công</h1>
            <p className={`mt-2 ${mutedTextClass}`}>{RESPONSE_MESSAGES[responseCode] || 'Giao dịch bị hủy hoặc bị từ chối.'} Bạn chưa bị trừ tiền.</p>
            <Link className={`mt-6 inline-block ${primaryButtonClass}`} to={coursePath}>Quay lại khóa học</Link>
          </>
        )}
        {payment.status === 'PENDING' && (
          <>
            <p className="text-5xl">⏳</p>
            <h1 className="mt-2 text-2xl font-bold">
              {stillWaiting ? 'Đang chờ VNPay xác nhận...' : payment.expired ? 'Giao dịch đã hết hạn' : 'Chưa nhận được xác nhận'}
            </h1>
            <p className={`mt-2 ${mutedTextClass}`}>
              {stillWaiting
                ? 'Thường chỉ mất vài giây, vui lòng không đóng trang.'
                : 'VNPay chưa gửi kết quả. Nếu bạn đã bị trừ tiền, khóa học sẽ tự mở khi hệ thống nhận được xác nhận; hãy kiểm tra lại sau ít phút ở mục "Khóa học của tôi".'}
            </p>
            {!stillWaiting && (
              <div className="mt-6 flex justify-center gap-2">
                <Link className={primaryButtonClass} to="/my-courses">Khóa học của tôi</Link>
                <Link className={secondaryButtonClass} to={coursePath}>Về trang khóa học</Link>
              </div>
            )}
          </>
        )}
        <p className={`mt-6 text-sm ${mutedTextClass}`}>
          {payment.courseTitle} · {formatPrice(payment.amount)} · mã giao dịch #{payment.id}
        </p>
      </section>
    </main>
  )
}

export default PaymentResultPage
