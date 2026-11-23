import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import client from '../api/client'
import CreateInstructorForm from '../components/CreateInstructorForm'
import ErrorAlert from '../components/ErrorAlert'
import Pagination from '../components/Pagination'
import { cardClass, dangerButtonClass, mutedTextClass, secondaryButtonClass } from '../styles'
import { formatDate } from '../utils/format'

const ROLE_FILTERS = [
  { value: '', label: 'Tất cả' },
  { value: 'STUDENT', label: 'Học viên' },
  { value: 'INSTRUCTOR', label: 'Giảng viên' },
  { value: 'ADMIN', label: 'Quản trị' },
]
const ROLE_LABELS = { STUDENT: 'Học viên', INSTRUCTOR: 'Giảng viên', ADMIN: 'Quản trị' }
const PAGE_SIZE = 20

// Admin quan ly nguoi dung (F5): loc theo vai tro, khoa / mo khoa, tao giang vien
function AdminUsersPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  // Bo loc + trang nam tren URL -> F5, Back, gui link deu giu nguyen
  const role = ROLE_FILTERS.some((item) => item.value === searchParams.get('role')) ? searchParams.get('role') : ''
  const page = Math.max(Number(searchParams.get('page')) || 0, 0)
  const key = `${role}-${page}`

  const [users, setUsers] = useState(null) // { key, data }
  const [loadError, setLoadError] = useState(null)
  const [error, setError] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [reloadCount, setReloadCount] = useState(0) // tang len -> tai lai danh sach
  const [created, setCreated] = useState(null)

  useEffect(() => {
    const params = { page, size: PAGE_SIZE }
    if (role) {
      params.role = role
    }
    client.get('/admin/users', { params })
      .then((response) => {
        setUsers({ key: `${role}-${page}`, data: response.data })
        setLoadError(null)
      })
      .catch((err) => setLoadError(err))
  }, [role, page, reloadCount])

  function updateParams(next) {
    const params = { role, page: String(page), ...next }
    // Gia tri mac dinh khong ghi len URL cho gon
    setSearchParams(Object.fromEntries(Object.entries(params).filter(([, value]) => value && value !== '0')))
  }

  async function handleToggleLock(user) {
    const action = user.locked ? 'unlock' : 'lock'
    if (!user.locked && !window.confirm(`Khóa tài khoản ${user.email}? Người này sẽ không đăng nhập được nữa.`)) {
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
    // Giang vien moi co id lon nhat -> nam o dau trang 1 cua bo loc "Giang vien"
    if (role === 'INSTRUCTOR' && page === 0) {
      setReloadCount((count) => count + 1)
    } else {
      updateParams({ role: 'INSTRUCTOR', page: '0' })
    }
  }

  const data = users?.data
  const stale = users?.key !== key

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-6 text-3xl font-bold">Quản lý người dùng</h1>

      <CreateInstructorForm onCreated={handleCreated} />
      {created && (
        <p className="mb-6 rounded-lg bg-teal-50 p-3 text-teal-800 dark:bg-teal-950 dark:text-teal-200" role="status">
          Đã tạo tài khoản giảng viên {created.email}. Hãy gửi mật khẩu ban đầu cho giảng viên qua kênh riêng.
        </p>
      )}

      <nav className="mb-4 flex flex-wrap gap-2" aria-label="Lọc theo vai trò">
        {ROLE_FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={role === item.value}
            className={`${secondaryButtonClass} ${role === item.value ? 'border-teal-700 bg-teal-50 text-teal-800 dark:border-teal-400 dark:bg-teal-950 dark:text-teal-200' : ''}`}
            onClick={() => updateParams({ role: item.value, page: '0' })}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <ErrorAlert error={loadError} fallback="Không tải được danh sách người dùng" />
      <ErrorAlert error={error} fallback="Không cập nhật được tài khoản" />

      {!data && !loadError && <p className={mutedTextClass}>Đang tải...</p>}
      {data && (
        <section className={`${cardClass} ${stale ? 'opacity-60' : ''}`}>
          <p className={`mb-4 text-sm ${mutedTextClass}`}>{data.totalElements} tài khoản</p>
          {data.content.length === 0 && <p className={mutedTextClass}>Không có tài khoản nào.</p>}
          {data.content.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className={`border-b border-slate-200 dark:border-slate-700 ${mutedTextClass}`}>
                  <tr>
                    <th className="py-2 pr-4 font-medium">Người dùng</th>
                    <th className="py-2 pr-4 font-medium">Vai trò</th>
                    <th className="py-2 pr-4 font-medium">Ngày tạo</th>
                    <th className="py-2 pr-4 font-medium">Trạng thái</th>
                    <th className="py-2 font-medium"><span className="sr-only">Thao tác</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                  {data.content.map((user) => (
                    <tr key={user.id}>
                      <td className="py-3 pr-4">
                        <span className="block font-medium wrap-anywhere">{user.fullName}</span>
                        <span className={`block text-xs wrap-anywhere ${mutedTextClass}`}>{user.email}</span>
                      </td>
                      <td className="py-3 pr-4">{ROLE_LABELS[user.role]}</td>
                      <td className="py-3 pr-4">{formatDate(user.createdAt)}</td>
                      <td className="py-3 pr-4">
                        {user.locked
                          ? <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800 dark:bg-red-950 dark:text-red-200">Đã khóa</span>
                          : <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-medium text-teal-800 dark:bg-teal-900 dark:text-teal-200">Hoạt động</span>}
                      </td>
                      <td className="py-3 text-right">
                        {/* Backend cung chan khoa admin; an nut de khoi bam ra loi */}
                        {user.role !== 'ADMIN' && (
                          <button
                            className={`${user.locked ? secondaryButtonClass : dangerButtonClass} whitespace-nowrap px-2 py-1 text-sm`}
                            type="button"
                            disabled={busyId === user.id}
                            onClick={() => handleToggleLock(user)}
                          >
                            {user.locked ? 'Mở khóa' : 'Khóa'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination page={data.page} totalPages={data.totalPages} onChange={(newPage) => updateParams({ page: String(newPage) })} />
        </section>
      )}
    </main>
  )
}

export default AdminUsersPage
