import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import client from '../api/client'
import ErrorAlert from '../components/ErrorAlert'
import Pagination from '../components/Pagination'
import { cardClass, mutedTextClass } from '../styles'
import { formatDateTime, formatPrice } from '../utils/format'
import { courseUrl } from '../utils/slug'

const PAGE_SIZE = 20

// Trang thai hien thi. PENDING qua 15 phut = link VNPay het han (co expired tu server)
function paymentState(payment) {
  if (payment.status === 'PENDING') {
    return payment.expired ? 'EXPIRED' : 'PENDING'
  }
  return payment.status
}

const STATES = {
  PAID: ['Thành công', 'bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200'],
  FAILED: ['Không thành công', 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200'],
  PENDING: ['Đang chờ xác nhận', 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'],
  EXPIRED: ['Đã hết hạn', 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'],
}

// Lich su thanh toan cua hoc vien (V4)
function PaymentHistoryPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const page = Math.max(Number(searchParams.get('page')) || 0, 0)
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    client.get('/payments/me', { params: { page, size: PAGE_SIZE } })
      .then((response) => setData(response.data))
      .catch((err) => setError(err))
  }, [page])

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-6 text-3xl font-bold">Lịch sử thanh toán</h1>
      <ErrorAlert error={error} fallback="Không tải được lịch sử thanh toán" />
      {!data && !error && <p className={mutedTextClass}>Đang tải...</p>}
      {data && data.totalElements === 0 && (
        <p className={mutedTextClass}>Bạn chưa có giao dịch nào. Các khóa học có phí được thanh toán qua VNPay.</p>
      )}
      {data && data.content.length > 0 && (
        <section className={cardClass}>
          <ul className="divide-y divide-slate-200 dark:divide-slate-700">
            {data.content.map((payment) => {
              const state = paymentState(payment)
              const [label, badgeClass] = STATES[state]
              const coursePath = courseUrl(payment.courseId, payment.courseTitle)
              return (
                <li key={payment.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div className="min-w-0">
                    <Link className="font-medium hover:underline wrap-anywhere" to={coursePath}>{payment.courseTitle}</Link>
                    <p className={`text-sm ${mutedTextClass}`}>
                      #{payment.id} · {formatDateTime(payment.createdAt)}
                      {payment.paidAt && ` · thanh toán lúc ${formatDateTime(payment.paidAt)}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-semibold">{formatPrice(payment.amount)}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badgeClass}`}>{label}</span>
                    {state === 'PAID' && (
                      <Link className="text-sm text-teal-700 hover:underline dark:text-teal-400" to={coursePath}>Vào học →</Link>
                    )}
                    {/* Dang cho: co the IPN chua ve -> xem trang ket qua (tu hoi lai server) */}
                    {state === 'PENDING' && (
                      <Link className="text-sm text-teal-700 hover:underline dark:text-teal-400" to={`/payment/result?paymentId=${payment.id}`}>
                        Kiểm tra →
                      </Link>
                    )}
                    {/* That bai / het han: mua lai tu trang khoa hoc (tao don MOI, khong dung lai don cu) */}
                    {(state === 'FAILED' || state === 'EXPIRED') && (
                      <Link className="text-sm text-teal-700 hover:underline dark:text-teal-400" to={coursePath}>Mua lại →</Link>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            onChange={(newPage) => setSearchParams(newPage > 0 ? { page: String(newPage) } : {})}
          />
        </section>
      )}
    </main>
  )
}

export default PaymentHistoryPage
