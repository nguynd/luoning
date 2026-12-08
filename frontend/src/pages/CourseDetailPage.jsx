import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import client from '../api/client'
import Avatar from '../components/Avatar'
import CourseThumbnail from '../components/CourseThumbnail'
import CourseExamsSection from '../components/CourseExamsSection'
import CourseReviewsSection from '../components/CourseReviewsSection'
import ErrorAlert from '../components/ErrorAlert'
import Icon from '../components/Icon'
import LiveScheduleSection from '../components/LiveScheduleSection'
import LessonMaterialsDropdown from '../components/LessonMaterialsDropdown'
import ProgressBar from '../components/ProgressBar'
import ReasonForm from '../components/ReasonForm'
import StarRating from '../components/StarRating'
import { useAuth } from '../context/AuthContext'
import { cardClass, mutedTextClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import { lastCourseListUrl } from '../utils/courseListUrl'
import { isNotFoundError } from '../utils/errors'
import { STATUS_LABELS } from '../utils/courseStatus'
import { learnAction } from '../utils/progress'
import { courseUrl, parseIdParam } from '../utils/slug'
import NotFoundPage from './NotFoundPage'
import { formatDuration, formatPrice, formatTotalDuration } from '../utils/format'

const tagClass = 'ml-2 rounded bg-teal-100 px-1.5 py-0.5 text-xs text-teal-800 dark:bg-teal-900 dark:text-teal-200'

// Khoi noi dung co tieu de. Danh sach rong -> an ca khoi (khoa chua nhap thi khong hien khung trong)
function Section({ title, children }) {
  return (
    <section className={`mb-6 ${cardClass}`}>
      <h2 className="mb-4 text-xl font-bold">{title}</h2>
      {children}
    </section>
  )
}

function CheckList({ items }) {
  return (
    <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
      {items.map((item) => (
        <li className="flex gap-2" key={item}>
          <span className="text-teal-600 dark:text-teal-400">✓</span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}

function BulletList({ items }) {
  return (
    <ul className="list-disc space-y-1 pl-5">
      {items.map((item) => <li key={item}>{item}</li>)}
    </ul>
  )
}

function CourseDetailPage() {
  // URL dang /courses/22-mang-may-tinh-co-ban -> chi lay so 22
  const { courseId: courseParam } = useParams()
  const courseId = parseIdParam(courseParam)
  const location = useLocation()
  // Quay lai dung trang/tu khoa cua danh sach lan cuoi xem (ke ca khi da vao bai hoc roi quay ra)
  const backTo = lastCourseListUrl()
  const { user, loading: authLoading } = useAuth()
  const [course, setCourse] = useState(null)
  const [lessons, setLessons] = useState([])
  // { courseId, userId, data }: luu kem courseId VA userId -> chuyen khoa khac / dang xuat / doi tai khoan
  // thi tien do cu tu het hieu luc (truoc day chi kem courseId: dang xuat van thay ✓ va tai lieu cua nguoi cu)
  const [progressState, setProgressState] = useState(null)
  const [error, setError] = useState(null)
  const [enrollError, setEnrollError] = useState(null)
  const [enrolling, setEnrolling] = useState(false)

  // Thong tin khoa hoc va danh sach bai la cong khai
  useEffect(() => {
    if (courseId === null) {
      return // URL sai -> khong goi API, ben duoi hien trang 404
    }
    Promise.all([
      client.get(`/courses/${courseId}`),
      client.get(`/courses/${courseId}/lessons`),
    ])
      .then(([courseResponse, lessonsResponse]) => {
        setCourse(courseResponse.data)
        setLessons(lessonsResponse.data)
      })
      .catch((err) => setError(err))
  }, [courseId])

  // Chi hoc vien moi co tien do. 1 API tra loi 2 cau hoi:
  // 200 -> da dang ky + tien do; 403 -> chua dang ky (khong can tai ca danh sach /enrollments/me)
  // CHI 403 moi la "chua dang ky". Loi mang/500 ma cung coi la chua dang ky -> hoc vien da dang ky
  // thay nut "Dang ky hoc", bam vao bi 409 (cau 99 trong NOTES)
  function loadProgress() {
    return client.get(`/courses/${courseId}/progress`)
      .then((response) => setProgressState({ courseId, userId: user.id, data: response.data }))
      .catch((err) => setProgressState({ courseId, userId: user.id, data: null, failed: err.response?.status !== 403 }))
  }

  useEffect(() => {
    if (user?.role !== 'STUDENT' || courseId === null) {
      return
    }
    loadProgress()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- loadProgress chi dung courseId va user
  }, [user, courseId])

  async function handleEnroll() {
    setEnrollError(null)
    setEnrolling(true)
    try {
      await client.post(`/courses/${courseId}/enroll`)
      await loadProgress() // vua dang ky: tien do 0%, nut "Bat dau hoc"
    } catch (err) {
      setEnrollError(err)
    } finally {
      setEnrolling(false)
    }
  }

  // Khoa co phi (V3): tao don + link VNPay roi chuyen ca trang sang VNPay.
  // Thanh toan xong VNPay chuyen ve /payment/result?paymentId=... (trang do hoi server ket qua)
  async function handleBuy() {
    setEnrollError(null)
    setEnrolling(true)
    try {
      const response = await client.post(`/courses/${courseId}/payments`)
      // href (khong phai navigate): VNPay la trang NGOAI ung dung, khong phai 1 route cua React
      window.location.href = response.data.paymentUrl
    } catch (err) {
      setEnrollError(err)
      setEnrolling(false) // thanh cong thi giu "dang chuyen..." cho toi khi trang VNPay mo
    }
  }

  // /courses/9999, /courses/abc, khoa con nhap -> trang 404
  if (courseId === null || isNotFoundError(error)) {
    return <NotFoundPage />
  }

  if (error) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-8">
        <ErrorAlert error={error} fallback="Không tải được khóa học" />
      </main>
    )
  }

  // course.id khac courseId: dang chuyen sang khoa khac, du lieu cu chua duoc thay
  if (!course || course.id !== courseId) {
    return <main className={`mx-auto max-w-6xl px-4 py-8 ${mutedTextClass}`}>Đang tải...</main>
  }

  // /courses/22 hoac slug cu (khoa da doi ten) -> chuyen sang URL dung, replace de nut Back khong quay lai URL cu.
  // state: giu thong tin di kem (vd state.from cua trang dang nhap)
  const basePath = courseUrl(course.id, course.title)
  if (location.pathname !== basePath) {
    return <Navigate to={basePath + location.search} state={location.state} replace />
  }

  const isOwner = user?.id === course.instructorId
  const currentProgress = progressState?.courseId === courseId && progressState.userId === user?.id ? progressState : null
  const progress = currentProgress?.data ?? null
  const progressFailed = currentProgress?.failed === true
  const enrolled = progress !== null
  // Bai da xong -> dau check trong danh sach bai
  const completedIds = new Set(progress?.lessons.filter((row) => row.completed).map((row) => row.lessonId))
  const isAdmin = user?.role === 'ADMIN'
  // Admin xem duoc moi bai de duyet noi dung (backend: LessonService.hasFullAccess)
  const canWatch = enrolled || isOwner || isAdmin
  const stats = course.stats
  const totalDuration = formatTotalDuration(stats?.totalDurationSeconds)
  // Bai xem thu dau tien dong vai "video gioi thieu" khi bam vao anh bia
  const introLesson = lessons.find((lesson) => lesson.preview)
  const firstLesson = lessons[0]
  // Admin dang duyet / giang vien: khong co bai xem thu van bam anh bia de mo bai 1
  const reviewLesson = (isAdmin || isOwner) && !introLesson ? firstLesson : null

  function renderAction() {
    if (authLoading) {
      return null
    }
    if (!user) {
      // state.from: dang nhap xong quay lai dung trang khoa hoc nay
      return (
        <Link className={`block text-center ${primaryButtonClass}`} to="/login" state={{ from: location }}>
          Đăng nhập để đăng ký
        </Link>
      )
    }
    if (isOwner) {
      return (
        <>
          <p className="mb-3 font-semibold text-teal-700 dark:text-teal-400">Bạn là giảng viên của khóa học này</p>
          <Link className={`block text-center ${primaryButtonClass}`} to={`/instructor/courses/${course.id}`}>Quản lý khóa học</Link>
        </>
      )
    }
    if (progressFailed) {
      return (
        <>
          <p className="mb-3 text-red-700 dark:text-red-300">Không tải được trạng thái đăng ký.</p>
          <button className={`w-full ${primaryButtonClass}`} type="button" onClick={loadProgress}>Thử lại</button>
        </>
      )
    }
    if (enrolled) {
      const action = learnAction(basePath, { ...progress, resumeLessonId: progress.resume?.lessonId }, firstLesson?.id)
      return (
        <>
          {progress.totalLessons > 0 && (
            <div className="mb-4">
              <ProgressBar percent={progress.percent} />
              <p className={`mt-1.5 text-sm ${mutedTextClass}`}>
                {progress.courseCompleted ? 'Đã hoàn thành khóa học ✓' : `${progress.percent}% hoàn thành`}
                {' · '}{progress.completedLessons}/{progress.totalLessons} bài
              </p>
            </div>
          )}
          {action.to ? (
            <Link className={`block text-center ${primaryButtonClass}`} to={action.to}>{action.label}</Link>
          ) : (
            <p className="font-semibold text-teal-700 dark:text-teal-400">Bạn đã đăng ký · khóa học sắp có bài</p>
          )}
        </>
      )
    }
    if (isAdmin) {
      return renderAdminAction()
    }
    if (user.role !== 'STUDENT') {
      return null
    }
    if (course.price === 0) {
      return (
        <button className={`w-full ${primaryButtonClass}`} type="button" onClick={handleEnroll} disabled={enrolling}>
          {enrolling ? 'Đang đăng ký...' : 'Đăng ký miễn phí'}
        </button>
      )
    }
    // Khoa co phi: backend chan dang ky thang (402) -> thanh toan qua VNPay
    return (
      <>
        <button className={`w-full ${primaryButtonClass}`} type="button" onClick={handleBuy} disabled={enrolling}>
          {enrolling ? 'Đang chuyển sang VNPay...' : 'Mua khóa học'}
        </button>
        <p className={`mt-2 text-center text-xs ${mutedTextClass}`}>Thanh toán an toàn qua VNPay (thẻ ATM, Visa, QR)</p>
      </>
    )
  }

  // Admin: go khoa vi pham dang xuat ban. Khoa cho duyet thi duyet o trang /admin/reviews
  function renderAdminAction() {
    if (course.status === 'PENDING_REVIEW') {
      return (
        <div className="space-y-2">
          {firstLesson && (
            <Link className={`block text-center ${primaryButtonClass}`} to={`${basePath}/lessons/${firstLesson.id}`}>
              <Icon name="play-circle" className="mr-1.5" />Xem bài giảng để duyệt
            </Link>
          )}
          <Link className={`block text-center ${secondaryButtonClass} py-2.5!`} to="/admin/reviews">Về trang duyệt</Link>
        </div>
      )
    }
    if (course.status !== 'PUBLISHED') {
      return null
    }
    return (
      <ReasonForm
        buttonLabel="Gỡ khóa học vi phạm"
        confirmLabel="Xác nhận gỡ"
        placeholder="Ví dụ: Mô tả chứa nội dung quảng cáo"
        onSubmit={async (reason) => {
          const response = await client.put(`/admin/courses/${course.id}/takedown`, { reason })
          setCourse({ ...course, status: response.data.status, rejectionReason: response.data.rejectionReason })
        }}
      />
    )
  }

  return (
    <main>
      {/* Khoa chua cong khai: chi chu khoa, hoc vien da dang ky va admin vao duoc -> nhac ro trang thai */}
      {course.status !== 'PUBLISHED' && (
        <p className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200" role="status">
          Khóa học đang ở trạng thái <strong>{STATUS_LABELS[course.status]}</strong>, không hiện trong danh sách công khai.
          {course.rejectionReason && (isOwner || isAdmin) && <> Lý do của admin: {course.rejectionReason}</>}
        </p>
      )}
      {/* ===== Phan dau trang (nen toi) ===== */}
      <section className="bg-slate-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-8 lg:py-10">
          <p className="text-sm">
            <Link className="text-teal-300 hover:underline" to={backTo}>← Tất cả khóa học</Link>
            {/* Bam vao linh vuc -> danh sach da loc san theo linh vuc do */}
            <span className="mx-2 text-slate-500">/</span>
            <Link className="text-teal-300 hover:underline" to={`/?category=${course.category}`}>{course.categoryLabel}</Link>
          </p>
          <div className="mt-4 lg:max-w-[calc(100%-380px)]">
            <h1 className="mb-3 text-3xl font-bold wrap-anywhere lg:text-4xl">{course.title}</h1>
            {course.subtitle && <p className="mb-4 text-lg text-slate-200">{course.subtitle}</p>}
            <p className="text-slate-300">
              Giảng viên: <span className="font-semibold text-white">{course.instructorName}</span>
            </p>
            {stats && (
              <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-slate-300">
                {stats.reviewCount > 0 && (
                  <>
                    <strong className="text-amber-400">{stats.averageRating.toLocaleString('vi-VN')}</strong>
                    <StarRating value={stats.averageRating} size="text-sm" />
                    <span>({stats.reviewCount} đánh giá) ·</span>
                  </>
                )}
                <span>{stats.studentCount} học viên · {stats.lessonCount} bài{totalDuration && ` · ${totalDuration}`}</span>
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-[1fr_340px]">
        {/* ===== Cot phai: anh bia + gia + nut (mobile: nam tren noi dung) ===== */}
        <aside className="lg:order-2">
          <div className={`overflow-hidden p-0! lg:sticky lg:top-4 ${cardClass}`}>
            {introLesson || reviewLesson ? (
              <Link className="group relative block" to={`${basePath}/lessons/${(introLesson ?? reviewLesson).id}`}>
                <CourseThumbnail url={course.thumbnailUrl} title={course.title} category={course.category} eager />
                <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/40 text-white transition group-hover:bg-black/55">
                  <span className="flex size-14 items-center justify-center rounded-full bg-white text-2xl text-slate-900">▶</span>
                  <span className="font-semibold">{introLesson ? 'Xem giới thiệu khóa học' : 'Xem bài 1'}</span>
                </span>
              </Link>
            ) : (
              <CourseThumbnail url={course.thumbnailUrl} title={course.title} category={course.category} eager />
            )}

            <div className="p-5">
              <p className="mb-4 text-3xl font-bold">{formatPrice(course.price)}</p>
              {renderAction()}
              {enrollError && (
                <div className="mt-4">
                  <ErrorAlert error={enrollError} fallback="Không đăng ký được khóa học" />
                </div>
              )}

              {stats && (
                <ul className={`mt-5 space-y-1 text-sm ${mutedTextClass}`}>
                  <li>🎬 {stats.lessonCount} bài giảng{totalDuration && ` · ${totalDuration} video`}</li>
                  {lessons.some((lesson) => lesson.preview) && <li>👀 Có bài xem thử miễn phí</li>}
                  <li>📝 Bài kiểm tra giữa kỳ và cuối kỳ</li>
                  <li>📡 Lớp học trực tuyến (live)</li>
                </ul>
              )}
            </div>
          </div>
        </aside>

        {/* ===== Cot trai: noi dung ===== */}
        <div className="min-w-0 lg:order-1">
          {/* Dat tren cung: buoi dang LIVE la viec gap nhat cua hoc vien */}
          {(enrolled || isOwner) && <LiveScheduleSection courseId={course.id} basePath={basePath} isOwner={isOwner} />}
          {/* API tong quan bai thi dua tren enrollment -> chi hoc vien da dang ky */}
          {enrolled && <CourseExamsSection courseId={course.id} basePath={basePath} />}

          {course.learningOutcomes.length > 0 && (
            <Section title="Bạn sẽ học được gì">
              <CheckList items={course.learningOutcomes} />
            </Section>
          )}

          <Section title="Nội dung khóa học">
            <p className={`mb-3 text-sm ${mutedTextClass}`}>
              {lessons.length} bài{totalDuration && ` · tổng thời lượng ${totalDuration}`}
            </p>
            {lessons.length === 0 && <p className={mutedTextClass}>Khóa học chưa có bài giảng.</p>}
            <ol className="divide-y divide-slate-200 rounded-md border border-slate-200 dark:divide-slate-700 dark:border-slate-700">
              {lessons.map((lesson) => {
                const open = canWatch || lesson.preview
                return (
                  <li className="px-4 py-3" key={lesson.id}>
                    <div className="flex items-center justify-between gap-4">
                    <span className="min-w-0 wrap-anywhere">
                      <span className={`mr-3 ${mutedTextClass}`}>{lesson.orderIndex}.</span>
                      {/* Mo duoc -> icon play + chu mau link: nhin la biet bam vao xem duoc (truoc chi gach chan khi re chuot) */}
                      {open ? (
                        <Link className="text-teal-700 hover:underline dark:text-teal-400" to={`${basePath}/lessons/${lesson.id}`}>
                          <Icon name="play-circle" className="mr-1.5" />{lesson.title}
                        </Link>
                      ) : (
                        lesson.title
                      )}
                      {!canWatch && lesson.preview && <span className={tagClass}>Xem thử</span>}
                      {completedIds.has(lesson.id) && (
                        <span className="ml-2 text-teal-700 dark:text-teal-400" title="Đã học xong">✓</span>
                      )}
                    </span>
                    <span className={`whitespace-nowrap text-sm ${mutedTextClass}`}>
                      {open ? formatDuration(lesson.durationSeconds) : `🔒 ${formatDuration(lesson.durationSeconds)}`}
                    </span>
                    </div>
                    {/* Tai lieu can quyen day du (canWatch): bai xem thu van KHONG mo duoc tai lieu */}
                    <LessonMaterialsDropdown className="mt-1 ml-7" courseId={course.id} lessonId={lesson.id}
                      count={lesson.materialCount} canOpen={canWatch} />
                  </li>
                )
              })}
            </ol>
          </Section>

          {course.requirements.length > 0 && (
            <Section title="Yêu cầu">
              <BulletList items={course.requirements} />
            </Section>
          )}

          {course.description && (
            <Section title="Mô tả">
              <p className="whitespace-pre-line wrap-anywhere">{course.description}</p>
            </Section>
          )}

          {course.targetAudience.length > 0 && (
            <Section title="Khóa học này dành cho ai">
              <BulletList items={course.targetAudience} />
            </Section>
          )}

          {/* Giong Udemy: gioi thieu giang vien ngay truoc phan danh gia (P3) */}
          <Section title="Giảng viên">
            <div className="flex items-center gap-4">
              <Avatar name={course.instructorName} src={course.instructorAvatarUrl} className="size-20 text-2xl" />
              <p className="text-lg font-semibold">{course.instructorName}</p>
            </div>
            {course.instructorBio && (
              <p className="mt-4 whitespace-pre-line wrap-anywhere">{course.instructorBio}</p>
            )}
          </Section>

          {/* Ai cung xem duoc danh gia; chi hoc vien da dang ky moi viet duoc */}
          <CourseReviewsSection courseId={course.id} canReview={enrolled} />
        </div>
      </div>
    </main>
  )
}

export default CourseDetailPage
