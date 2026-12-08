import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import client from '../api/client'
import Avatar from '../components/Avatar'
import CreateInstructorForm from '../components/CreateInstructorForm'
import ErrorAlert from '../components/ErrorAlert'
import Icon from '../components/Icon'
import Pagination from '../components/Pagination'
import { cardClass, dangerButtonClass, inputClass, mutedTextClass, primaryButtonClass, secondaryButtonClass } from '../styles'
import { formatDate } from '../utils/format'
import { useConfirm } from '../context/DialogContext'

const ROLE_FILTERS = [
  { value: '', label: 'Tất cả' },
  { value: 'STUDENT', label: 'Học viên' },
  { value: 'INSTRUCTOR', label: 'Giảng viên' },
  { value: 'ADMIN', label: 'Quản trị' },
]
const ROLE_LABELS = { STUDENT: 'Học viên', INSTRUCTOR: 'Giảng viên', ADMIN: 'Quản trị' }
const ROLE_CLASSES = {
  STUDENT: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
  INSTRUCTOR: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200',
  ADMIN: 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200',
}
const badgeClass = 'rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap'
const PAGE_SIZE = 20

// Admin quan ly nguoi dung (F5): tim theo ten/email, loc theo vai tro, khoa / mo khoa, tao giang vien
function AdminUsersPage() {
  const confirm = useConfirm()
  const [searchParams, setSearchParams] = useSearchParams()
  // Bo loc, tu khoa, trang nam tren URL -> F5, Back, gui link deu giu nguyen
  const role = ROLE_FILTERS.some((item) => item.value === searchParams.get('role')) ? searchParams.get('role') : ''
  const query = searchParams.get('q') ?? ''
  const page = Math.max(Number(searchParams.get('page')) || 0, 0)
  const key = `${role}-${query}-${page}`

  const [users, setUsers] = useState(null) // { key, data }
  const [loadError, setLoadError] = useState(null)
  const [error, setError] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [reloadCount, setReloadCount] = useState(0) // tang len -> tai lai danh sach
  const [created, setCreated] = useState(null)
  const [draft, setDraft] = useState(query) // chu dang go trong o tim, chua dua len URL
  const dialogRef = useRef(null)

  useEffect(() => {
    const params = { page, size: PAGE_SIZE }
    if (role) {
      params.role = role
    }
    if (query) {
      params.q = query
    }
    // Bo loc doi khi request cu chua ve (go "ngu" roi "nguyen"): response cu ve SAU se ghi de ket qua moi.
    // ignore: effect cu bi don (cleanup) -> ket qua cua no bi bo qua (cau 169, 203)
    let ignore = false
    client.get('/admin/users', { params })
      .then((response) => {
        if (ignore) {
          return
        }
        setUsers({ key: `${role}-${query}-${page}`, data: response.data })
        setLoadError(null)
      })
      .catch((err) => !ignore && setLoadError(err))
    return () => {
      ignore = true
    }
  }, [role, query, page, reloadCount])

  function updateParams(next) {
    const params = { role, q: query, page: String(page), ...next }
    // Gia tri mac dinh khong ghi len URL cho gon
    setSearchParams(Object.fromEntries(Object.entries(params).filter(([, value]) => value && value !== '0')), { replace: true })
  }

  // Go xong 300ms moi tim (debounce): go "nguyen" khong ban 6 request, chi 1
  useEffect(() => {
    const trimmed = draft.trim()
    if (trimmed === query) {
      return
    }
    const timer = setTimeout(() => updateParams({ q: trimmed, page: '0' }), 300)
    return () => clearTimeout(timer)
  })

  async function handleToggleLock(user) {
    const action = user.locked ? 'unlock' : 'lock'
    if (!user.locked && !(await confirm({ title: 'Khóa tài khoản?', message: `${user.fullName} (${user.email}) sẽ bị đăng xuất ngay và không đăng nhập được nữa cho tới khi mở khóa.`, confirmLabel: 'Khóa tài khoản', danger: true }))) {
      return
    }
    setError(null)
    setBusyId(user.id)
    try {
      const response = await client.put(`/admin/users/${user.id}/${action}`)
      // Thay dung dong do bang du lieu server tra ve, khong tai lai ca trang
      setUsers((prev) => ({
        ...prev,
        data: { ...prev.data, content: prev.data.content.map((item) => (item.id === user.id ? response.data : item)) },
      }))
    } catch (err) {
      setError(err)
    } finally {
      setBusyId(null)
    }
  }

  function handleCreated(user) {
    setCreated(user)
    setDraft('')
    // Giang vien moi co id lon nhat -> nam o dau trang 1 cua bo loc "Giang vien"
    if (role === 'INSTRUCTOR' && page === 0 && !query) {
      setReloadCount((count) => count + 1)
    } else {
      updateParams({ role: 'INSTRUCTOR', q: '', page: '0' })
    }
  }

  function openCreate() {
    setCreated(null)
    dialogRef.current?.showModal()
    document.getElementById('create-instructor-name')?.focus()
  }

  const data = users?.data
  const stale = users?.key !== key

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Người dùng</h1>
          <p className={mutedTextClass}>Tìm tài khoản, khóa người vi phạm và tạo tài khoản cho giảng viên mới.</p>
        </div>
        <button className={primaryButtonClass} type="button" onClick={openCreate}>
          <Icon name="plus" className="mr-1.5" />Tạo giảng viên
        </button>
      </div>

      {created && (
        <p className="mb-6 rounded-lg bg-teal-50 p-3 text-teal-800 dark:bg-teal-950 dark:text-teal-200" role="status">
          Đã tạo tài khoản giảng viên {created.email}. Hãy gửi mật khẩu ban đầu cho giảng viên qua kênh riêng.
        </p>
      )}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Lọc theo vai trò">
          {ROLE_FILTERS.map((item) => (
            <button key={item.value} role="tab" aria-selected={role === item.value} type="button"
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-medium ${role === item.value
                ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                : 'border-slate-200 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-700'}`}
              onClick={() => updateParams({ role: item.value, page: '0' })}>
              {item.label}
            </button>
          ))}
        </div>
        <label className="relative block w-full sm:w-80">
          <span className="sr-only">Tìm theo tên hoặc email</span>
          <Icon name="search" className={`pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 ${mutedTextClass}`} />
          <input className={`${inputClass} mt-0! pl-9`} type="search" placeholder="Tìm theo tên hoặc email..."
            value={draft} onChange={(event) => setDraft(event.target.value)} />
        </label>
      </div>

      <ErrorAlert error={loadError} fallback="Không tải được danh sách người dùng" />
      <ErrorAlert error={error} fallback="Không cập nhật được tài khoản" />

      {!data && !loadError && <p className={`${cardClass} ${mutedTextClass}`}>Đang tải...</p>}
      {data && (
        <section className={`${cardClass} p-0! ${stale ? 'opacity-60' : ''}`}>
          <p className={`border-b border-slate-200 px-6 py-3 text-sm dark:border-slate-700 ${mutedTextClass}`}>
            {data.totalElements} tài khoản{query && <> khớp “{query}”</>}
          </p>
          {data.content.length === 0 && <p className={`px-6 py-8 text-center ${mutedTextClass}`}>Không có tài khoản nào.</p>}
          {data.content.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className={`bg-slate-50 dark:bg-slate-900/40 ${mutedTextClass}`}>
                  <tr>
                    <th className="px-6 py-2.5 font-medium">Người dùng</th>
                    <th className="px-3 py-2.5 font-medium">Vai trò</th>
                    <th className="px-3 py-2.5 font-medium">Ngày tạo</th>
                    <th className="px-3 py-2.5 font-medium">Trạng thái</th>
                    <th className="px-6 py-2.5 font-medium"><span className="sr-only">Thao tác</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                  {data.content.map((user) => (
                    <tr key={user.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={user.fullName} src={user.avatarUrl} className="size-9 shrink-0 text-xs" />
                          <div className="min-w-0">
                            <span className="block font-medium wrap-anywhere">{user.fullName}</span>
                            <span className={`block text-xs wrap-anywhere ${mutedTextClass}`}>{user.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3"><span className={`${badgeClass} ${ROLE_CLASSES[user.role]}`}>{ROLE_LABELS[user.role]}</span></td>
                      <td className="px-3 py-3 whitespace-nowrap">{formatDate(user.createdAt)}</td>
                      <td className="px-3 py-3">
                        {user.locked
                          ? <span className={`${badgeClass} bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200`}>Đã khóa</span>
                          : <span className={`${badgeClass} bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200`}>Hoạt động</span>}
                      </td>
                      <td className="px-6 py-3 text-right">
                        {/* Backend cung chan khoa admin; an nut de khoi bam ra loi */}
                        {user.role !== 'ADMIN' && (
                          <button
                            className={`${user.locked ? secondaryButtonClass : dangerButtonClass} whitespace-nowrap px-2 py-1 text-sm`}
                            type="button"
                            disabled={busyId === user.id}
                            onClick={() => handleToggleLock(user)}
                          >
                            {user.locked ? 'Mở khóa' : <><Icon name="lock" className="mr-1" />Khóa</>}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="px-6 pb-6 empty:hidden">
            <Pagination page={data.page} totalPages={data.totalPages} onChange={(newPage) => updateParams({ page: String(newPage) })} />
          </div>
        </section>
      )}

      <CreateInstructorForm dialogRef={dialogRef} onCreated={handleCreated} />
    </main>
  )
}

export default AdminUsersPage
