import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import client from '../api/client'
import { cardClass, mutedTextClass, primaryButtonClass } from '../styles'
import { formatDateTime } from '../utils/format'

const POLL_MS = 30_000
const MAX_UPCOMING = 5

// Lich hoc truc tuyen tren trang khoa hoc (L1b). Chi hien cho hoc vien da dang ky va giang vien cua khoa
// (API tra 403 cho nguoi khac). basePath: "/courses/22-mang-may-tinh"
// bare: nam trong tab cua trang hoc -> bo khung the (tab da la 1 khoi rieng, giong Udemy)
function LiveScheduleSection({ courseId, basePath, isOwner, bare = false }) {
  const [sessions, setSessions] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    function load() {
      client.get(`/courses/${courseId}/live/sessions`)
        .then((response) => {
          if (!cancelled) {
            setSessions(response.data)
            setFailed(false)
          }
        })
        .catch(() => !cancelled && setFailed(true))
    }
    load()
    // Hoc vien mo trang truoc gio hoc -> giang vien bam "Bat dau" thi 30 giay sau nut "Vao lop" tu hien,
    // khong can F5. Tab dang an thi bo qua cho do ton request
    const timer = setInterval(() => {
      if (!document.hidden) {
        load()
      }
    }, POLL_MS)
    return () => {
      cancelled = true // tranh setState sau khi roi trang (request cu ve muon)
      clearInterval(timer)
    }
  }, [courseId])

  if (failed && !sessions) {
    return null // khong tai duoc lich thi an khoi, khong lam hong ca trang khoa hoc
  }
  if (!sessions) {
    return null
  }

  const live = sessions.filter((item) => item.status === 'LIVE')
  const upcoming = sessions
    .filter((item) => item.status === 'SCHEDULED')
    .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt))
    .slice(0, MAX_UPCOMING)

  return (
    <section className={bare ? '' : `mb-6 ${cardClass}`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold">Lớp học trực tuyến</h2>
        {isOwner && (
          <Link className="text-sm text-teal-700 hover:underline dark:text-teal-400" to={`/instructor/courses/${courseId}/live`}>
            Quản lý lịch học →
          </Link>
        )}
      </div>

      {live.map((session) => (
        <div key={session.id} className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950">
          <div className="min-w-0">
            <p className="font-semibold wrap-anywhere">
              {/* Cham do nhap nhay: dau hieu "dang phat" quen thuoc */}
              <span className="mr-2 inline-block size-2.5 animate-pulse rounded-full bg-red-600 align-middle" aria-hidden="true" />
              {session.title}
            </p>
            <p className={`text-sm ${mutedTextClass}`}>Đang diễn ra · {session.durationMinutes} phút</p>
          </div>
          <Link className={primaryButtonClass} to={`${basePath}/live/${session.id}`}>Vào lớp</Link>
        </div>
      ))}

      {live.length === 0 && upcoming.length === 0 && (
        <p className={mutedTextClass}>Chưa có buổi học trực tuyến nào sắp diễn ra.</p>
      )}
      {upcoming.length > 0 && (
        <ul className="divide-y divide-slate-200 dark:divide-slate-700">
          {upcoming.map((session) => (
            <li key={session.id} className="flex flex-wrap justify-between gap-2 py-2">
              <span className="wrap-anywhere">{session.title}</span>
              <span className={`text-sm ${mutedTextClass}`}>
                {formatDateTime(session.scheduledAt)} · {session.durationMinutes} phút
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default LiveScheduleSection
