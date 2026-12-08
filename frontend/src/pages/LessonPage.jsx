import { Fragment, useEffect, useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import client from '../api/client'
import AnnouncementsTab from '../components/AnnouncementsTab'
import CourseExamsSection from '../components/CourseExamsSection'
import CourseReviewsSection from '../components/CourseReviewsSection'
import ErrorAlert from '../components/ErrorAlert'
import LessonMaterials from '../components/LessonMaterials'
import LessonMaterialsDropdown from '../components/LessonMaterialsDropdown'
import LiveScheduleSection from '../components/LiveScheduleSection'
import QnaTab from '../components/QnaTab'
import Avatar from '../components/Avatar'
import Icon from '../components/Icon'
import { useAuth } from '../context/AuthContext'
import useLessonProgress from '../hooks/useLessonProgress'
import { mutedTextClass, primaryButtonClass } from '../styles'
import { isNotFoundError } from '../utils/errors'
import { parseIdParam } from '../utils/slug'
import { EXAM_TITLES } from '../utils/exam'
import { formatDuration, formatTotalDuration } from '../utils/format'
import NotFoundPage from './NotFoundPage'

const linkClass = 'text-teal-700 hover:underline dark:text-teal-400'

// Cac tab duoi video (giong Udemy). show(ctx): tab chi hien voi nguoi phu hop
const TABS = [
  { key: 'overview', label: 'Tổng quan', show: () => true },
  // Hoi dap: chi nguoi trong lop (hoc vien da dang ky / giang vien / admin) = nguoi co quyen day du
  { key: 'qna', label: 'Hỏi đáp', show: (ctx) => ctx.fullAccess },
  { key: 'updates', label: 'Cập nhật', show: (ctx) => ctx.fullAccess },
  { key: 'materials', label: 'Tài liệu', show: (ctx) => ctx.fullAccess },
  { key: 'exams', label: 'Bài kiểm tra', show: (ctx) => ctx.isStudent },
  { key: 'live', label: 'Lớp trực tuyến', show: (ctx) => ctx.isStudent || ctx.isOwner },
  { key: 'reviews', label: 'Đánh giá', show: () => true },
]

// 1 so lieu lon + nhan nho ben duoi (giong hang "4,8 / 1.344 hoc vien / 31,5 gio" cua Udemy)
function Stat({ value, label, children }) {
  return (
    <div>
      <p className="flex items-center gap-1 text-lg font-bold">{value}{children}</p>
      <p className={`text-xs ${mutedTextClass}`}>{label}</p>
    </div>
  )
}

// 1 khoi "nhan ben trai | noi dung ben phai", cac khoi ngan bang duong ke
function InfoRow({ label, children }) {
  return (
    <div className="grid gap-2 border-t border-slate-200 py-6 sm:grid-cols-[160px_1fr] sm:gap-6 dark:border-slate-700">
      <h3 className="font-semibold">{label}</h3>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

const DESCRIPTION_PREVIEW = 400 // mo ta dai hon -> thu gon, bam "Hien them"

// Tab "Tong quan": thong tin khoa hoc gon (ban day du nam o trang gioi thieu khoa hoc)
function OverviewTab({ course, lessons }) {
  const [expanded, setExpanded] = useState(false)
  const stats = course.stats
  const totalDuration = formatTotalDuration(stats?.totalDurationSeconds)
  const longDescription = (course.description?.length ?? 0) > DESCRIPTION_PREVIEW
  return (
    <div>
      <h2 className="text-2xl font-bold wrap-anywhere">{course.title}</h2>
      {course.subtitle && <p className={`mt-1 ${mutedTextClass}`}>{course.subtitle}</p>}

      <div className="mt-4 mb-6 flex flex-wrap gap-x-10 gap-y-3">
        {stats?.reviewCount > 0 && (
          <Stat value={stats.averageRating.toLocaleString('vi-VN')} label={`${stats.reviewCount} đánh giá`}>
            <span className="text-amber-500">★</span>
          </Stat>
        )}
        <Stat value={(stats?.studentCount ?? 0).toLocaleString('vi-VN')} label="Học viên" />
        <Stat value={lessons.length} label="Bài giảng" />
        {totalDuration && <Stat value={totalDuration} label="Tổng thời lượng" />}
      </div>

      <InfoRow label="Theo số liệu">
        <ul className="grid gap-1 sm:grid-cols-2">
          <li>Lĩnh vực: {course.categoryLabel}</li>
          <li>Bài giảng: {lessons.length}</li>
          <li>Học viên: {(stats?.studentCount ?? 0).toLocaleString('vi-VN')}</li>
          {totalDuration && <li>Video: tổng {totalDuration}</li>}
        </ul>
      </InfoRow>

      {course.learningOutcomes.length > 0 && (
        <InfoRow label="Bạn sẽ học được gì">
          <ul className="space-y-2">
            {course.learningOutcomes.map((item) => (
              <li className="flex gap-2" key={item}>
                <span className="text-brand-700 dark:text-brand-400">✓</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </InfoRow>
      )}

      {course.requirements.length > 0 && (
        <InfoRow label="Yêu cầu">
          <ul className="list-disc space-y-1 pl-5">
            {course.requirements.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </InfoRow>
      )}

      {course.description && (
        <InfoRow label="Mô tả">
          {/* line-clamp: cat bang CSS (giu nguyen chu, chi an bot dong) -> khong phai cat chuoi giua chu */}
          <p className={`whitespace-pre-line wrap-anywhere ${longDescription && !expanded ? 'line-clamp-6' : ''}`}>
            {course.description}
          </p>
          {longDescription && (
            <button type="button" className="mt-2 cursor-pointer text-sm font-semibold text-brand-700 hover:underline dark:text-brand-400"
              onClick={() => setExpanded((value) => !value)}>
              {expanded ? 'Thu gọn ▴' : 'Hiện thêm ▾'}
            </button>
          )}
        </InfoRow>
      )}

      <InfoRow label="Giảng viên">
        <div className="flex items-center gap-3">
          <Avatar name={course.instructorName} src={course.instructorAvatarUrl} className="size-12 text-base" />
          <p className="font-semibold">{course.instructorName}</p>
        </div>
        {course.instructorBio && (
          <p className={`mt-3 whitespace-pre-line wrap-anywhere text-sm ${mutedTextClass}`}>{course.instructorBio}</p>
        )}
      </InfoRow>
    </div>
  )
}

// Trang thai 1 de voi hoc vien: lam duoc / chua du tien do / de dong
function examState(exam) {
  if (exam.status === 'IN_PROGRESS') {
    return 'ready' // luot dang lam do: luon vao tiep duoc
  }
  if (!exam.open) {
    return 'closed'
  }
  return exam.progressPercent >= exam.minProgressPercent ? 'ready' : 'locked'
}

// Khung 1 dong trong danh sach ben phai: cot icon trai + ten + dong phu (giong Udemy)
const sideRowClass = 'flex gap-3 px-4 py-3 text-sm'

// 1 dong bai kiem tra chen trong danh sach bai (giong Udemy chen quiz giua cac bai)
function ExamSidebarItem({ exam, coursePath }) {
  const state = examState(exam)
  const body = (
    <>
      <Icon name="clipboard" className="mt-0.5 w-4 shrink-0" />
      <span className="min-w-0">
        <span className="block">{EXAM_TITLES[exam.examType]}</span>
        <span className={`mt-0.5 block text-xs ${mutedTextClass}`}>
          {state === 'closed' && 'Đề chưa mở'}
          {state === 'locked' && <><Icon name="lock" className="mr-1" />Cần học {exam.minProgressPercent}% khóa học</>}
          {state === 'ready' && `${exam.totalQuestions} câu · ${exam.status === 'IN_PROGRESS' ? 'Làm tiếp →' : 'Làm bài →'}`}
        </span>
      </span>
    </>
  )
  if (state !== 'ready') {
    return <li className={`${sideRowClass} ${mutedTextClass}`}>{body}</li>
  }
  return (
    <li>
      <Link className={`${sideRowClass} font-medium text-brand-700 hover:bg-slate-50 dark:text-brand-400 dark:hover:bg-slate-700`}
        to={`${coursePath}/exams/${exam.examType}`}>
        {body}
      </Link>
    </li>
  )
}

function LessonPage() {
  // courseParam = "22-mang-may-tinh-co-ban": goi API bang so 22, tao link bang nguyen chuoi (giu phan chu de doc)
  const { courseId: courseParam, lessonId } = useParams()
  const courseId = parseIdParam(courseParam)
  const coursePath = `/courses/${courseParam}`
  const location = useLocation()
  // Tab dang mo nam tren URL (?tab=reviews): F5 / gui link van mo dung tab
  const [searchParams, setSearchParams] = useSearchParams()
  const [lesson, setLesson] = useState(null)
  const [lessons, setLessons] = useState([])
  const [course, setCourse] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (courseId === null) {
      return
    }
    Promise.all([
      client.get(`/courses/${courseId}/lessons/${lessonId}`),
      client.get(`/courses/${courseId}/lessons`),
      client.get(`/courses/${courseId}`),
    ])
      .then(([lessonResponse, lessonsResponse, courseResponse]) => {
        setLesson(lessonResponse.data)
        setLessons(lessonsResponse.data)
        setCourse(courseResponse.data)
        setError(null)
      })
      .catch((err) => setError(err))
  }, [courseId, lessonId])

  // Chi luu tien do cho HOC VIEN da dang ky (fullAccess). Giang vien/admin cung co fullAccess
  // nhung khong co enrollment -> API tra 403, nen loc bang role.
  // Hook phai goi TRUOC cac lenh return ben duoi (quy tac cua hook: moi lan render goi cung thu tu)
  const { user } = useAuth()
  const trackProgress = user?.role === 'STUDENT' && lesson?.id === Number(lessonId) && lesson.fullAccess
  const { videoRef, handlers: progressHandlers, completedIds } = useLessonProgress(courseId, lessonId, trackProgress)

  // Bai kiem tra chen vao danh sach bai (chi hoc vien da dang ky). Tai lai moi khi co them bai xong
  // (completedIds.size tang) -> vua xem xong bai mo khoa thi o kiem tra tu chuyen tu 🔒 sang "Lam bai"
  const [exams, setExams] = useState([])
  const completedCount = completedIds.size
  useEffect(() => {
    if (!trackProgress) {
      return
    }
    client.get(`/courses/${courseId}/exams`)
      .then((response) => setExams(response.data.filter((exam) => exam.totalQuestions > 0 || exam.attemptCount > 0)))
      .catch(() => setExams([])) // loi -> chi khong hien bai kiem tra, trang hoc van dung
  }, [courseId, trackProgress, completedCount])

  // Bai/khoa khong ton tai, id sai kieu, bai khong thuoc khoa nay -> trang 404.
  // 401 (chua dang nhap) va 403 (chua dang ky) KHONG phai 404: bai co that, chi la chua duoc xem
  if (courseId === null || isNotFoundError(error)) {
    return <NotFoundPage />
  }

  if (error) {
    // 401: khach mo bai khong phai preview -> moi dang nhap, xong quay lai dung bai nay
    const needLogin = error.response?.status === 401
    return (
      <main className="mx-auto max-w-5xl px-4 py-8">
        <ErrorAlert error={error} fallback="Không tải được bài giảng" />
        <div className="flex gap-4">
          {needLogin && (
            <Link className={primaryButtonClass} to="/login" state={{ from: location }}>Đăng nhập</Link>
          )}
          <Link className={`self-center ${linkClass}`} to={coursePath}>← Về trang khóa học</Link>
        </div>
      </main>
    )
  }

  // Khi chuyen bai, lesson cu van con cho toi khi bai moi tai xong
  if (!lesson || lesson.id !== Number(lessonId) || !course) {
    return <main className={`mx-auto max-w-5xl px-4 py-8 ${mutedTextClass}`}>Đang tải...</main>
  }

  // Dang xem thu: chi cac bai preview la mo duoc
  const canOpen = (item) => lesson.fullAccess || item.preview
  const openable = lessons.filter(canOpen)
  const position = openable.findIndex((item) => item.id === lesson.id)
  const previous = openable[position - 1]
  const next = openable[position + 1]

  // Chuyen bai GIU NGUYEN tab dang mo (dang doc Danh gia, bam bai khac van o Danh gia)
  const lessonUrl = (id) => `${coursePath}/lessons/${id}${location.search}`

  const tabContext = {
    fullAccess: lesson.fullAccess,
    isStudent: Boolean(trackProgress),
    isOwner: user?.id === course.instructorId,
  }
  const tabs = TABS.filter((tab) => tab.show(tabContext))
  // ?tab= la / khong duoc xem (vd khach xem thu mo link ?tab=exams) -> ve Tong quan
  const requestedTab = searchParams.get('tab')
  const activeTab = tabs.some((tab) => tab.key === requestedTab) ? requestedTab : 'overview'
  // replace: doi tab khong chen them muc vao lich su -> nut Back ve trang truoc, khong lui tung tab
  const selectTab = (key) => setSearchParams(key === 'overview' ? {} : { tab: key }, { replace: true })
  const completedInCourse = lessons.filter((item) => completedIds.has(item.id)).length

  return (
    // Rong hon cac trang khac (max-w-screen-2xl): trang hoc uu tien video to, giong Udemy
    <main className="mx-auto grid max-w-screen-2xl gap-6 px-4 py-6 lg:grid-cols-[1fr_360px]">
      <div className="min-w-0">
        <Link className={`text-sm ${linkClass}`} to={coursePath}>← Về trang khóa học</Link>

        {!lesson.fullAccess && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-amber-50 p-4 text-amber-900 dark:bg-amber-950 dark:text-amber-200">
            <span>Bạn đang xem thử. Đăng ký khóa học để xem toàn bộ {lessons.length} bài.</span>
            <Link className={primaryButtonClass} to={coursePath}>Xem khóa học</Link>
          </div>
        )}

        <div className="mt-4 overflow-hidden rounded-lg bg-black">
          {lesson.videoUrl ? (
            // key giup trinh duyet tai lai video khi chuyen sang bai khac
            <video
              key={lesson.id}
              ref={videoRef}
              className="aspect-video w-full"
              src={lesson.videoUrl}
              controls
              {...progressHandlers}
            />
          ) : (
            <p className="flex aspect-video items-center justify-center text-slate-300">Bài này chưa có video</p>
          )}
        </div>

        <h1 className="mt-4 text-2xl font-bold wrap-anywhere">{lesson.orderIndex}. {lesson.title}</h1>

        {trackProgress && exams
          .filter((exam) => exam.unlockLessonId === lesson.id && examState(exam) === 'ready' && exam.status !== 'SUBMITTED')
          .map((exam) => (
            <div key={exam.examType} className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-teal-50 p-4 dark:bg-teal-950">
              <p>🎉 Bạn đã đủ điều kiện làm <strong>{EXAM_TITLES[exam.examType]}</strong>.</p>
              <Link className={primaryButtonClass} to={`${coursePath}/exams/${exam.examType}`}>
                {exam.status === 'IN_PROGRESS' ? 'Làm tiếp' : 'Làm bài kiểm tra'}
              </Link>
            </div>
          ))}

        <div className="mt-4 flex justify-between gap-4">
          {previous ? (
            <Link className={linkClass} to={lessonUrl(previous.id)}>← Bài trước</Link>
          ) : <span />}
          {next && (
            <Link className={linkClass} to={lessonUrl(next.id)}>Bài tiếp theo →</Link>
          )}
        </div>

        {/* Thanh tab: man hinh hep thi cuon ngang (an thanh cuon), khong xuong dong */}
        <div role="tablist" aria-label="Thông tin bài học" className="no-scrollbar mt-6 flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-700">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              id={`tab-${tab.key}`}
              aria-selected={activeTab === tab.key}
              aria-controls="lesson-tabpanel"
              onClick={() => selectTab(tab.key)}
              className={`-mb-px cursor-pointer border-b-2 px-3 py-2.5 font-medium whitespace-nowrap transition ${activeTab === tab.key
                ? 'border-brand-700 text-brand-700 dark:border-brand-400 dark:text-brand-400'
                : `border-transparent ${mutedTextClass} hover:text-slate-900 dark:hover:text-slate-100`}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Chi ve tab dang mo: tab khac khong goi API thua */}
        {/* Noi dung tab nam GIUA, cot hep (max-w-3xl) -> dong chu khong qua dai, de doc (giong Udemy) */}
        <div role="tabpanel" id="lesson-tabpanel" aria-labelledby={`tab-${activeTab}`} className="mx-auto max-w-3xl py-8">
          {activeTab === 'overview' && <OverviewTab course={course} lessons={lessons} />}
          {/* key: doi bai -> tai lai tai lieu cua bai moi */}
          {activeTab === 'materials' && (
            <LessonMaterials key={lesson.id} bare courseId={courseId} lessonId={lesson.id} emptyText="Bài này chưa có tài liệu." />
          )}
          {/* key: vua hoc xong them bai -> tai lai (tien do / khoa mo co the doi) */}
          {activeTab === 'exams' && (
            <CourseExamsSection key={completedCount} bare courseId={courseId} basePath={coursePath} emptyText="Khóa học chưa có bài kiểm tra." />
          )}
          {activeTab === 'live' && <LiveScheduleSection bare courseId={courseId} basePath={coursePath} isOwner={tabContext.isOwner} />}
          {activeTab === 'qna' && (
            <QnaTab courseId={courseId} lessonId={lesson.id} lessons={lessons} user={user}
              isModerator={tabContext.isOwner || user?.role === 'ADMIN'} />
          )}
          {activeTab === 'updates' && <AnnouncementsTab courseId={courseId} isModerator={tabContext.isOwner || user?.role === 'ADMIN'} />}
          {activeTab === 'reviews' && <CourseReviewsSection bare courseId={courseId} canReview={tabContext.isStudent} />}
        </div>
      </div>

      {/* Dinh ben phai khi cuon trang, cuon rieng khi khoa nhieu bai. Moi bai 1 khoi, ngan bang duong ke (giong Udemy) */}
      <aside className="h-fit overflow-hidden rounded-lg border border-slate-200 bg-white lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto dark:border-slate-700 dark:bg-slate-800">
        <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-700">
          <h2 className="font-semibold">Nội dung khóa học</h2>
          <p className={`text-xs ${mutedTextClass}`}>
            {trackProgress ? `Đã học ${completedInCourse}/${lessons.length} bài` : `${lessons.length} bài`}
          </p>
        </div>
        <ol className="divide-y divide-slate-200 dark:divide-slate-700">
          {/* De khong yeu cau tien do (0%) -> nam dau danh sach */}
          {trackProgress && exams.filter((exam) => exam.unlockLessonId === null).map((exam) => (
            <ExamSidebarItem key={exam.examType} exam={exam} coursePath={coursePath} />
          ))}
          {lessons.map((item) => {
            // Cac de mo khoa ngay sau bai nay
            const examsAfter = trackProgress ? exams.filter((exam) => exam.unlockLessonId === item.id) : []
            const done = completedIds.has(item.id)
            const current = item.id === lesson.id
            const label = (
              <>
                {/* Cot trang thai: xong = o vuong to mau co dau check, chua xong = o vuong rong */}
                <span
                  className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border text-[10px] ${done
                    ? 'border-brand-700 bg-brand-700 text-white dark:border-brand-400 dark:bg-brand-400 dark:text-slate-900'
                    : 'border-slate-400 dark:border-slate-500'}`}
                  aria-label={done ? 'Đã học xong' : undefined}
                >
                  {done && <Icon name="check" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block wrap-anywhere">{item.orderIndex}. {item.title}</span>
                  <span className={`mt-0.5 flex items-center gap-1.5 text-xs font-normal ${mutedTextClass}`}>
                    {canOpen(item)
                      ? <><Icon name="play-circle" />{formatDuration(item.durationSeconds)}</>
                      : <><Icon name="lock" />{formatDuration(item.durationSeconds)}</>}
                    {!lesson.fullAccess && item.preview && !current && (
                      <span className="rounded bg-brand-50 px-1.5 py-0.5 text-brand-800 dark:bg-brand-950 dark:text-brand-200">Xem thử</span>
                    )}
                  </span>
                </span>
              </>
            )

            // Tai lieu dinh kem: NAM NGOAI the Link (nut bam long trong link la HTML sai, bam nut lai nhay trang).
            // pl-11 = le 16px + cot o vuong 16px + khoang cach 12px -> thang hang voi ten bai
            const materialsRow = (
              <LessonMaterialsDropdown className="-mt-2 pr-4 pb-3 pl-11" courseId={courseId} lessonId={item.id}
                count={item.materialCount} canOpen={lesson.fullAccess} />
            )

            // Bai bi khoa: chi hien ten, khong bam duoc
            if (!canOpen(item)) {
              return (
                <li key={item.id} className={mutedTextClass}>
                  <div className={sideRowClass}>{label}</div>
                  {materialsRow}
                </li>
              )
            }
            return (
              <Fragment key={item.id}>
                {/* Nen "dang hoc" dat o <li> -> to ca dong tai lieu ben duoi */}
                <li className={current ? 'bg-brand-50 dark:bg-brand-950' : ''}>
                  <Link
                    aria-current={current ? 'page' : undefined}
                    className={`${sideRowClass} ${current
                      ? 'font-semibold text-brand-900 dark:text-brand-100'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                    to={lessonUrl(item.id)}
                  >
                    {label}
                  </Link>
                  {materialsRow}
                </li>
                {examsAfter.map((exam) => <ExamSidebarItem key={exam.examType} exam={exam} coursePath={coursePath} />)}
              </Fragment>
            )
          })}
        </ol>
      </aside>
    </main>
  )
}

export default LessonPage
