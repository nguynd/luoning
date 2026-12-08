import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import client from '../api/client'
import useCategories from '../hooks/useCategories'
import { STATUS_LABELS, statusBadgeClass } from '../utils/courseStatus'
import { formatPrice } from '../utils/format'
import { courseUrl } from '../utils/slug'

const cardClass = 'rounded-lg border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800'
const inputClass = 'mt-1.5 block w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5 font-normal focus:border-teal-700 focus:outline-none dark:border-slate-700 dark:bg-slate-900'
const errorClass = 'mb-4 rounded-lg bg-red-50 p-4 text-red-700 dark:bg-red-950 dark:text-red-300'

// Tao nhanh chi can ten, linh vuc, gia. Mo ta va cac phan khac sua o trang chi tiet ngay sau do
const emptyForm = { title: '', category: 'OTHER', price: 0 }

function InstructorDashboardPage() {
  const [courses, setCourses] = useState([])
  const [loadError, setLoadError] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const categories = useCategories()
  const navigate = useNavigate()

  useEffect(() => {
    client.get('/instructor/courses')
      .then((response) => setCourses(response.data))
      .catch((err) => setLoadError(err.response?.data?.detail ?? 'Không tải được khóa học của bạn'))
  }, [])

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  async function handleCreate(event) {
    event.preventDefault()
    setFormError('')
    setSubmitting(true)
    try {
      const response = await client.post('/courses', { ...form, price: Number(form.price) })
      // Tao xong -> sang trang sua de nhap tiep mo ta, anh bia, bai giang (giong Udemy)
      navigate(`/instructor/courses/${response.data.id}`)
    } catch (err) {
      setFormError(err.response?.data?.detail ?? 'Không tạo được khóa học')
      setSubmitting(false) // chi tat khi loi: thanh cong thi trang nay da bi go, set state la thua
    }
  }

  return (
    <main className="mx-auto grid max-w-5xl gap-6 px-4 py-8 lg:grid-cols-[1fr_340px]">
      <section>
        <h1 className="mb-1 text-3xl font-bold">Khóa học của tôi</h1>
        <p className="mb-6 text-slate-500 dark:text-slate-400">Chọn một khóa học để quản lý bài giảng.</p>

        {loadError && <p className={errorClass}>{loadError}</p>}
        {!loadError && courses.length === 0 && (
          <p className={`${cardClass} text-slate-500 dark:text-slate-400`}>Bạn chưa có khóa học nào.</p>
        )}

        <ul className="space-y-3">
          {courses.map((course) => (
            <li key={course.id} className={cardClass}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Link
                    className="font-semibold wrap-anywhere hover:text-teal-700 dark:hover:text-teal-400"
                    to={`/instructor/courses/${course.id}`}
                  >
                    {course.title}
                  </Link>
                  <span className={statusBadgeClass(course.status)}>{STATUS_LABELS[course.status]}</span>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <span className="whitespace-nowrap text-slate-600 dark:text-slate-400">
                    {formatPrice(course.price)}
                  </span>

                  <Link
                    className="whitespace-nowrap text-sm font-medium text-teal-700 hover:underline dark:text-teal-400"
                    to={courseUrl(course.id, course.title)}
                  >
                    Xem trang khóa học
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <form className={`h-fit ${cardClass}`} onSubmit={handleCreate}>
        <h2 className="mb-4 text-xl font-semibold">Tạo khóa học mới</h2>

        {formError && <p className={errorClass}>{formError}</p>}

        <label className="mb-4 block text-sm font-semibold">
          Tên khóa học
          <input className={inputClass} name="title" value={form.title} onChange={handleChange} maxLength={100} required />
        </label>

        <label className="mb-4 block text-sm font-semibold">
          Lĩnh vực
          <select className={inputClass} name="category" value={form.category} onChange={handleChange}>
            {categories.map((item) => (
              <option key={item.code} value={item.code}>{item.label}</option>
            ))}
          </select>
        </label>

        <label className="mb-4 block text-sm font-semibold">
          Giá (VNĐ, nhập 0 nếu miễn phí)
          <input className={inputClass} type="number" name="price" min={0} step={1000} value={form.price} onChange={handleChange} required />
        </label>

        <button
          className="w-full cursor-pointer rounded-md bg-teal-700 px-4 py-2.5 font-semibold text-white hover:bg-teal-800 disabled:cursor-wait disabled:opacity-60"
          type="submit"
          disabled={submitting}
        >
          {submitting ? 'Đang tạo...' : 'Tạo khóa học'}
        </button>
      </form>
    </main>
  )
}

export default InstructorDashboardPage
