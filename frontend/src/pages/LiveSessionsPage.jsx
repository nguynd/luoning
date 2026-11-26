import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import client from '../api/client'
import ErrorAlert from '../components/ErrorAlert'
import InstructorCourseNav from '../components/InstructorCourseNav'
import LiveSessionForm from '../components/LiveSessionForm'
import { useAuth } from '../context/AuthContext'
import { cardClass, dangerButtonClass, mutedTextClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import { isNotFoundError } from '../utils/errors'
import { formatDateTime } from '../utils/format'
import { parseIdParam } from '../utils/slug'
import NotFoundPage from './NotFoundPage'

const STATUS_BADGES = {
  SCHEDULED: ['Đã lên lịch', 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200'],
  LIVE: ['Đang diễn ra', 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200'],
  ENDED: ['Đã kết thúc', 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'],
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
    if (action === 'delete' && !window.confirm(`Xóa buổi "${session.title}"?`)) {
      return
    }
    if (action === 'end' && !window.confirm('Kết thúc buổi học? Mọi người trong phòng sẽ bị ngắt kết nối.')) {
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
  const hasLive = sessions.some((item) => item.status === 'LIVE')

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <InstructorCourseNav course={course} />

      {creating ? (
        <section className={`mb-6 ${cardClass}`}>
          <h2 className="mb-4 text-lg font-semibold">Lên lịch buổi học mới</h2>
          <LiveSessionForm submitLabel="Lên lịch" onSubmit={handleCreate} onCancel={() => setCreating(false)} />
        </section>
      ) : (
        <button className={`mb-6 ${primaryButtonClass}`} type="button" onClick={() => setCreating(true)}>
          + Lên lịch buổi học
        </button>
      )}

      <ErrorAlert error={error} fallback="Không thực hiện được thao tác" />

      <section className={cardClass}>
        <h2 className="mb-4 text-lg font-semibold">Buổi học trực tuyến ({sessions.length})</h2>
        {sessions.length === 0 && <p className={mutedTextClass}>Chưa có buổi học nào.</p>}
        <ul className="divide-y divide-slate-200 dark:divide-slate-700">
          {sorted.map((session) => {
            const [label, badgeClass] = STATUS_BADGES[session.status]
            const busy = busyId === session.id
            return (
              <li key={session.id} className="py-4">
                {editingId === session.id ? (
                  <LiveSessionForm
                    initial={session}
                    submitLabel="Lưu"
                    onSubmit={(payload) => handleUpdate(session.id, payload)}
                    onCancel={() => setEditingId(null)}
                  />
                ) : (
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium wrap-anywhere">
                        {session.title}
                        <span className={`ml-2 rounded-full px-2.5 py-0.5 align-middle text-xs font-medium ${badgeClass}`}>{label}</span>
                      </p>
                      <p className={`mt-1 text-sm ${mutedTextClass}`}>
                        {formatDateTime(session.scheduledAt)} · {session.durationMinutes} phút
                        {session.endedAt && ` · kết thúc lúc ${formatDateTime(session.endedAt)}`}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {session.status === 'SCHEDULED' && (
                        <>
                          {/* Backend chi cho 1 buoi LIVE moi khoa -> an nut luon cho do bam ra 409 */}
                          {!hasLive && (
                            <button className={`${primaryButtonClass} px-3 py-1.5 text-sm`} type="button" disabled={busy}
                              onClick={() => runAction(session, 'start')}>
                              Bắt đầu
                            </button>
                          )}
                          <button className={`${secondaryButtonClass} text-sm`} type="button" disabled={busy}
                            onClick={() => setEditingId(session.id)}>
                            Sửa
                          </button>
                          <button className={`${dangerButtonClass} text-sm`} type="button" disabled={busy}
                            onClick={() => runAction(session, 'delete')}>
                            Xóa
                          </button>
                        </>
                      )}
                      {session.status === 'LIVE' && (
                        <Link className={`${primaryButtonClass} px-3 py-1.5 text-sm`} to={`/courses/${courseId}/live/${session.id}`}>
                          Vào lớp
                        </Link>
                      )}
                      {session.status === 'LIVE' && (
                        <button className={`${dangerButtonClass} text-sm`} type="button" disabled={busy}
                          onClick={() => runAction(session, 'end')}>
                          Kết thúc
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </section>
    </main>
  )
}

export default LiveSessionsPage
