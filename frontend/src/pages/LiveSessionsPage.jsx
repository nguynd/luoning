import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import client from '../api/client'
import ErrorAlert from '../components/ErrorAlert'
import Icon from '../components/Icon'
import InstructorCourseNav from '../components/InstructorCourseNav'
import LiveSessionForm from '../components/LiveSessionForm'
import { useAuth } from '../context/AuthContext'
import { cardClass, dangerButtonClass, mutedTextClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import { isNotFoundError } from '../utils/errors'
import { formatDateTime } from '../utils/format'
import { parseIdParam } from '../utils/slug'
import NotFoundPage from './NotFoundPage'
import { useConfirm } from '../context/DialogContext'

const smallButton = 'px-3! py-1.5! text-sm'
const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

// "còn 3 giờ", "còn 2 ngày", "đã quá giờ": giang vien biet ngay buoi nao sap toi
function untilLabel(isoString, now) {
  const minutes = Math.round((new Date(isoString) - now) / 60000)
  if (minutes < 0) {
    return 'Đã tới giờ bắt đầu'
  }
  if (minutes < 60) {
    return `Còn ${minutes} phút`
  }
  if (minutes < 24 * 60) {
    return `Còn ${Math.round(minutes / 60)} giờ`
  }
  return `Còn ${Math.round(minutes / (24 * 60))} ngày`
}

function formatTime(isoString) {
  return new Date(isoString).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
}

// O lich nho ben trai moi buoi: thu + ngay + thang, nhin nhu to lich
function DateBlock({ isoString, muted }) {
  const date = new Date(isoString)
  return (
    <div className={`flex w-14 shrink-0 flex-col items-center rounded-lg border py-1.5 text-center ${muted
      ? 'border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400'
      : 'border-brand-200 bg-brand-50 text-brand-800 dark:border-brand-900 dark:bg-brand-950 dark:text-brand-200'}`}>
      <span className="text-[11px] font-semibold uppercase">{WEEKDAYS[date.getDay()]}</span>
      <span className="text-xl leading-6 font-bold tabular-nums">{date.getDate()}</span>
      <span className="text-[11px]">Th{date.getMonth() + 1}</span>
    </div>
  )
}

// Sap xep de hien: dang LIVE len dau, roi sap toi (gan nhat truoc), cuoi cung la da xong (moi nhat truoc)
const STATUS_ORDER = { LIVE: 0, SCHEDULED: 1, ENDED: 2 }
function sortSessions(sessions) {
  return [...sessions].sort((a, b) => {
    if (a.status !== b.status) {
      return STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
    }
    const diff = new Date(a.scheduledAt) - new Date(b.scheduledAt)
    return a.status === 'ENDED' ? -diff : diff
  })
}

// Giang vien quan ly buoi hoc truc tuyen cua khoa (L1a): len lich, sua, xoa, bat dau, ket thuc
function LiveSessionsPage() {
  const confirm = useConfirm()
  const { courseId: courseParam } = useParams()
  const courseId = parseIdParam(courseParam)
  const { user } = useAuth()
  const [course, setCourse] = useState(null)
  const [sessions, setSessions] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [error, setError] = useState(null)
  const [creating, setCreating] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [busyId, setBusyId] = useState(null)
  // Moc "bay gio" lay 1 lan khi mo trang (render phai thuan, khong goi new Date() moi lan ve)
  const [now] = useState(() => new Date())

  useEffect(() => {
    if (courseId === null) {
      return
    }
    Promise.all([client.get(`/courses/${courseId}`), client.get(`/courses/${courseId}/live/sessions`)])
      .then(([courseResponse, sessionsResponse]) => {
        setCourse(courseResponse.data)
        setSessions(sessionsResponse.data)
      })
      .catch((err) => setLoadError(err))
  }, [courseId])

  // API buoi hoc cho ca hoc vien da dang ky -> phai tu chan: chi CHU khoa moi vao trang quan ly
  if (courseId === null || isNotFoundError(loadError) || loadError?.response?.status === 403
    || (course && user && course.instructorId !== user.id)) {
    return <NotFoundPage />
  }
  if (loadError) {
    return <main className="mx-auto max-w-5xl px-4 py-8"><ErrorAlert error={loadError} fallback="Không tải được lịch học" /></main>
  }
  if (!course || course.id !== courseId || !sessions) {
    return <main className={`mx-auto max-w-5xl px-4 py-8 ${mutedTextClass}`}>Đang tải...</main>
  }

  const base = `/courses/${courseId}/live/sessions`

  // Thay 1 buoi trong danh sach bang du lieu server tra ve
  function replaceSession(updated) {
    setSessions((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
  }

  async function handleCreate(payload) {
    const response = await client.post(base, payload) // loi -> nem ra, form tu hien
    setSessions((prev) => [...prev, response.data])
    setCreating(false)
  }

  async function handleUpdate(id, payload) {
    const response = await client.put(`${base}/${id}`, payload)
    replaceSession(response.data)
    setEditingId(null)
  }

  // Bam nut thao tac: start / end / delete. 409 (vd: dang co buoi khac LIVE) -> hien loi
  async function runAction(session, action) {
    if (action === 'delete' && !(await confirm({ title: 'Xóa buổi học?', message: `"${session.title}" sẽ bị xóa khỏi lịch của học viên.`, confirmLabel: 'Xóa', danger: true }))) {
      return
    }
    if (action === 'end' && !(await confirm({ title: 'Kết thúc buổi học?', message: 'Mọi người trong phòng sẽ bị ngắt kết nối và không vào lại được.', confirmLabel: 'Kết thúc', danger: true }))) {
      return
    }
    setError(null)
    setBusyId(session.id)
    try {
      if (action === 'delete') {
        await client.delete(`${base}/${session.id}`)
        setSessions((prev) => prev.filter((item) => item.id !== session.id))
      } else {
        const response = await client.post(`${base}/${session.id}/${action}`)
        replaceSession(response.data)
      }
    } catch (err) {
      setError(err)
    } finally {
      setBusyId(null)
    }
  }

  const sorted = sortSessions(sessions)
  const live = sorted.filter((item) => item.status === 'LIVE')
  const upcoming = sorted.filter((item) => item.status === 'SCHEDULED')
  const ended = sorted.filter((item) => item.status === 'ENDED')
  const hasLive = live.length > 0

  // Dong cua 1 buoi sap toi / da xong. Dang sua -> thay ca dong bang form
  function renderRow(session) {
    const busy = busyId === session.id
    const isEnded = session.status === 'ENDED'
    if (editingId === session.id) {
      return (
        <li key={session.id} className="p-5">
          <LiveSessionForm initial={session} submitLabel="Lưu" onSubmit={(payload) => handleUpdate(session.id, payload)}
            onCancel={() => setEditingId(null)} />
        </li>
      )
    }
    return (
      <li key={session.id} className="flex flex-wrap items-center gap-4 p-4 sm:flex-nowrap">
        <DateBlock isoString={session.scheduledAt} muted={isEnded} />
        <div className="min-w-0 flex-1">
          <p className={`font-medium wrap-anywhere ${isEnded ? mutedTextClass : ''}`}>{session.title}</p>
          <p className={`mt-0.5 flex flex-wrap items-center gap-x-3 text-sm ${mutedTextClass}`}>
            <span className="inline-flex items-center gap-1.5"><Icon name="clock" className="text-xs" />{formatTime(session.scheduledAt)} · {session.durationMinutes} phút</span>
            {!isEnded && <span className="font-medium text-brand-700 dark:text-brand-400">{untilLabel(session.scheduledAt, now)}</span>}
            {session.endedAt && <span>Kết thúc lúc {formatDateTime(session.endedAt)}</span>}
          </p>
        </div>
        {!isEnded && (
          <div className="flex gap-2">
            {/* Backend chi cho 1 buoi LIVE moi khoa -> an nut luon cho do bam ra 409 */}
            {!hasLive && (
              <button className={`${primaryButtonClass} ${smallButton}`} type="button" disabled={busy}
                onClick={() => runAction(session, 'start')}>
                <Icon name="play-circle" className="mr-1.5" />Bắt đầu
              </button>
            )}
            <button className={`${secondaryButtonClass} ${smallButton}`} type="button" disabled={busy}
              aria-label={`Sửa buổi ${session.title}`} title="Sửa" onClick={() => setEditingId(session.id)}>
              <Icon name="edit" />
            </button>
            <button className={`${dangerButtonClass} ${smallButton}`} type="button" disabled={busy}
              aria-label={`Xóa buổi ${session.title}`} title="Xóa" onClick={() => runAction(session, 'delete')}>
              <Icon name="trash" />
            </button>
          </div>
        )}
      </li>
    )
  }

  return (
    <InstructorCourseNav course={course}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Lớp trực tuyến</h2>
          <p className={`text-sm ${mutedTextClass}`}>
            {upcoming.length} buổi sắp tới · {ended.length} buổi đã kết thúc. Học viên đã đăng ký nhận thông báo khi bạn lên lịch.
          </p>
        </div>
        {!creating && (
          <button className={primaryButtonClass} type="button" onClick={() => setCreating(true)}>
            <Icon name="plus" className="mr-1.5" />Lên lịch buổi học
          </button>
        )}
      </div>

      {creating && (
        <section className={`mb-6 ${cardClass}`}>
          <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold"><Icon name="calendar" className="text-brand-700 dark:text-brand-400" />Lên lịch buổi học mới</h3>
          <LiveSessionForm submitLabel="Lên lịch" onSubmit={handleCreate} onCancel={() => setCreating(false)} />
        </section>
      )}

      <ErrorAlert error={error} fallback="Không thực hiện được thao tác" />

      {/* Buoi dang LIVE: the noi bat rieng, nut Vao lop to nhat trang */}
      {live.map((session) => (
        <section key={session.id} className="mb-6 flex flex-wrap items-center gap-4 rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900 dark:bg-red-950/40">
          <span className="relative flex size-3">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-red-500 opacity-75 motion-reduce:hidden" />
            <span className="relative inline-flex size-3 rounded-full bg-red-600" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold tracking-wide text-red-700 uppercase dark:text-red-300">Đang diễn ra</p>
            <p className="text-lg font-semibold wrap-anywhere">{session.title}</p>
            <p className={`text-sm ${mutedTextClass}`}>Bắt đầu {formatDateTime(session.startedAt ?? session.scheduledAt)} · {session.durationMinutes} phút</p>
          </div>
          <div className="flex gap-2">
            <Link className={primaryButtonClass} to={`/courses/${courseId}/live/${session.id}`}>
              <Icon name="video" className="mr-1.5" />Vào lớp
            </Link>
            <button className={dangerButtonClass} type="button" disabled={busyId === session.id}
              onClick={() => runAction(session, 'end')}>
              Kết thúc
            </button>
          </div>
        </section>
      ))}

      <section className={`${cardClass} p-0! overflow-hidden`}>
        <h3 className="border-b border-slate-200 px-5 py-3 font-semibold dark:border-slate-700">Sắp tới ({upcoming.length})</h3>
        {upcoming.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300">
              <Icon name="calendar" />
            </span>
            <p className="font-medium">Chưa có buổi nào sắp tới</p>
            <p className={`text-sm ${mutedTextClass}`}>Lên lịch một buổi để học viên biết trước và vào lớp đúng giờ.</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-700">{upcoming.map(renderRow)}</ul>
        )}
      </section>

      {ended.length > 0 && (
        // Lich su it khi can xem -> thu gon mac dinh
        <details className={`mt-6 ${cardClass} p-0! overflow-hidden`}>
          <summary className="cursor-pointer px-5 py-3 font-semibold select-none">Đã kết thúc ({ended.length})</summary>
          <ul className="divide-y divide-slate-100 border-t border-slate-200 dark:divide-slate-700 dark:border-slate-700">{ended.map(renderRow)}</ul>
        </details>
      )}
    </InstructorCourseNav>
  )
}

export default LiveSessionsPage
