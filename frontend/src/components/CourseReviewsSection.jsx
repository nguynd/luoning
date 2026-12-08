import { useCallback, useEffect, useState } from 'react'
import client from '../api/client'
import { cardClass, dangerButtonClass, inputClass, mutedTextClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import { getErrorMessage } from '../utils/errors'
import { formatDate } from '../utils/format'
import Avatar from './Avatar'
import StarRating from './StarRating'
import { useConfirm } from '../context/DialogContext'

const PAGE_SIZE = 10
const MAX_COMMENT = 1000 // trung CourseReview.MAX_COMMENT_LENGTH
const RATING_LABELS = { 1: 'Rất tệ', 2: 'Tệ', 3: 'Bình thường', 4: 'Hay', 5: 'Rất hay' }

// Chon so sao: 5 nut bam. Di chuot qua -> to sang tam thoi de nguoi dung thay truoc minh chon gi
function StarPicker({ value, onChange }) {
  const [hover, setHover] = useState(0)
  const shown = hover || value
  return (
    <div className="flex items-center gap-2">
      <div className="flex" role="radiogroup" aria-label="Số sao" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} sao`}
            className={`cursor-pointer px-0.5 text-3xl leading-none ${star <= shown ? 'text-amber-500' : 'text-slate-300 dark:text-slate-600'}`}
            onMouseEnter={() => setHover(star)}
            onClick={() => onChange(star)}
          >
            ★
          </button>
        ))}
      </div>
      {shown > 0 && <span className={`text-sm ${mutedTextClass}`}>{RATING_LABELS[shown]}</span>}
    </div>
  )
}

// Form danh gia cua hoc vien da dang ky: tao moi / sua / xoa
function MyReviewForm({ courseId, onChanged }) {
  const confirm = useConfirm()
  const [loaded, setLoaded] = useState(false)
  const [existing, setExisting] = useState(null) // danh gia da luu (null = chua danh gia)
  const [editing, setEditing] = useState(false)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    // 204 (chua danh gia) -> data rong, khong vao catch (cau 137)
    client.get(`/courses/${courseId}/reviews/me`)
      .then((response) => {
        const review = response.status === 204 ? null : response.data
        setExisting(review)
        setRating(review?.rating ?? 0)
        setComment(review?.comment ?? '')
        setLoaded(true)
      })
      .catch(() => setLoaded(true))
  }, [courseId])

  if (!loaded) {
    return null
  }

  async function handleSave(event) {
    event.preventDefault()
    if (rating === 0) {
      setError('Hãy chọn số sao')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const response = await client.put(`/courses/${courseId}/reviews/me`, { rating, comment })
      setExisting(response.data)
      setComment(response.data.comment ?? '')
      setEditing(false)
      onChanged()
    } catch (err) {
      setError(getErrorMessage(err, 'Không lưu được đánh giá'))
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!(await confirm({ title: 'Xóa đánh giá của bạn?', message: 'Bạn có thể viết lại đánh giá mới bất cứ lúc nào.', confirmLabel: 'Xóa', danger: true }))) {
      return
    }
    setBusy(true)
    setError(null)
    try {
      await client.delete(`/courses/${courseId}/reviews/me`)
      setExisting(null)
      setRating(0)
      setComment('')
      setEditing(false)
      onChanged()
    } catch (err) {
      setError(getErrorMessage(err, 'Không xóa được đánh giá'))
    } finally {
      setBusy(false)
    }
  }

  // Da danh gia va khong dang sua -> hien danh gia cua minh + nut Sua / Xoa
  if (existing && !editing) {
    return (
      <div className="mb-6 rounded-lg border border-teal-200 bg-teal-50 p-4 dark:border-teal-900 dark:bg-teal-950">
        <p className="mb-1 text-sm font-semibold">Đánh giá của bạn</p>
        <StarRating value={existing.rating} />
        {existing.comment && <p className="mt-2 whitespace-pre-wrap wrap-anywhere">{existing.comment}</p>}
        <div className="mt-3 flex gap-2">
          <button className={`${secondaryButtonClass} text-sm`} type="button" onClick={() => setEditing(true)}>Sửa</button>
          <button className={`${dangerButtonClass} text-sm`} type="button" disabled={busy} onClick={handleDelete}>Xóa</button>
        </div>
        {error && <p className="mt-2 text-sm text-red-700 dark:text-red-300" role="alert">{error}</p>}
      </div>
    )
  }

  return (
    <form className="mb-6 rounded-lg border border-slate-200 p-4 dark:border-slate-700" onSubmit={handleSave}>
      <p className="mb-2 font-semibold">{existing ? 'Sửa đánh giá của bạn' : 'Bạn thấy khóa học này thế nào?'}</p>
      <StarPicker value={rating} onChange={setRating} />
      <label className="mt-3 block text-sm font-medium">
        Nhận xét (không bắt buộc)
        <textarea
          className={inputClass}
          rows={3}
          maxLength={MAX_COMMENT}
          value={comment}
          placeholder="Chia sẻ trải nghiệm của bạn để giúp người học khác"
          onChange={(event) => setComment(event.target.value)}
        />
      </label>
      <p className={`mt-1 text-right text-xs ${mutedTextClass}`}>{comment.length}/{MAX_COMMENT}</p>
      {error && <p className="mb-2 text-sm text-red-700 dark:text-red-300" role="alert">{error}</p>}
      <div className="flex gap-2">
        <button className={primaryButtonClass} type="submit" disabled={busy}>{busy ? 'Đang gửi...' : 'Gửi đánh giá'}</button>
        {existing && (
          <button className={secondaryButtonClass} type="button" onClick={() => {
            // Huy sua -> tra lai noi dung da luu
            setRating(existing.rating)
            setComment(existing.comment ?? '')
            setError(null)
            setEditing(false)
          }}>
            Hủy
          </button>
        )}
      </div>
    </form>
  )
}

// Khoi "Danh gia" tren trang khoa hoc (R2). canReview: hoc vien da dang ky
// bare: nam trong tab cua trang hoc -> bo khung the (tab da la 1 khoi rieng, giong Udemy)
function CourseReviewsSection({ courseId, canReview, bare = false }) {
  const [summary, setSummary] = useState(null)
  const [reviews, setReviews] = useState([])
  const [page, setPage] = useState(0) // trang da tai xong cuoi cung
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)

  // Tai lai tu dau: lan dau vao trang va sau khi hoc vien gui / sua / xoa danh gia
  const reload = useCallback(() => {
    Promise.all([
      client.get(`/courses/${courseId}/reviews/summary`),
      client.get(`/courses/${courseId}/reviews`, { params: { page: 0, size: PAGE_SIZE } }),
    ])
      .then(([summaryResponse, listResponse]) => {
        setSummary(summaryResponse.data)
        setReviews(listResponse.data.content)
        setPage(0)
        setHasMore(listResponse.data.totalPages > 1)
      })
      .catch(() => setSummary(null)) // loi -> an khoi, khong lam hong trang khoa hoc
  }, [courseId])

  useEffect(() => {
    reload()
  }, [reload])

  // "Xem them": noi trang tiep theo vao cuoi danh sach (khong thay the)
  async function loadMore() {
    setLoadingMore(true)
    try {
      const response = await client.get(`/courses/${courseId}/reviews`, { params: { page: page + 1, size: PAGE_SIZE } })
      // Loc trung theo id: co nguoi vua gui danh gia moi lam lech trang -> tranh hien 1 danh gia 2 lan
      setReviews((prev) => [...prev, ...response.data.content.filter((item) => !prev.some((old) => old.id === item.id))])
      setPage(page + 1)
      setHasMore(page + 2 < response.data.totalPages)
    } finally {
      setLoadingMore(false)
    }
  }

  if (!summary) {
    return null
  }

  return (
    <section className={bare ? '' : `mb-6 ${cardClass}`} aria-label="Đánh giá của học viên">
      <h2 className="mb-4 text-xl font-bold">Đánh giá của học viên</h2>

      {summary.total > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-6">
          <div className="text-center">
            <p className="text-5xl font-bold text-amber-600 dark:text-amber-400">{summary.average.toLocaleString('vi-VN')}</p>
            <StarRating value={summary.average} />
            <p className={`mt-1 text-sm ${mutedTextClass}`}>{summary.total} đánh giá</p>
          </div>
          {/* Bieu do thanh 5 -> 1 sao */}
          <ul className="min-w-48 flex-1 space-y-1">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = summary.counts[star - 1]
              const percent = Math.round((count * 100) / summary.total)
              return (
                <li key={star} className="flex items-center gap-2 text-sm">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div className="h-full rounded-full bg-amber-500" style={{ width: `${percent}%` }} />
                  </div>
                  <span className="w-12 whitespace-nowrap">{star} ★</span>
                  <span className={`w-10 text-right ${mutedTextClass}`}>{percent}%</span>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {canReview && <MyReviewForm courseId={courseId} onChanged={reload} />}

      {summary.total === 0 && <p className={mutedTextClass}>Chưa có đánh giá nào.</p>}
      <ul className="divide-y divide-slate-200 dark:divide-slate-700">
        {reviews.map((review) => (
          <li key={review.id} className="flex gap-4 py-5">
            <Avatar name={review.reviewerName} src={review.reviewerAvatarUrl} />
            <div className="min-w-0">
              <p className="font-semibold">{review.reviewerName}</p>
              <div className="flex flex-wrap items-center gap-x-2">
                <StarRating value={review.rating} size="text-sm" />
                <span className={`text-xs ${mutedTextClass}`}>
                  {formatDate(review.updatedAt)}
                  {review.updatedAt !== review.createdAt && ' (đã sửa)'}
                </span>
              </div>
              {review.comment && <p className="mt-2 whitespace-pre-wrap wrap-anywhere">{review.comment}</p>}
            </div>
          </li>
        ))}
      </ul>
      {hasMore && (
        <button className={`mt-2 ${secondaryButtonClass}`} type="button" disabled={loadingMore} onClick={loadMore}>
          {loadingMore ? 'Đang tải...' : 'Xem thêm đánh giá'}
        </button>
      )}
    </section>
  )
}

export default CourseReviewsSection
