import { getErrorDetails, getErrorMessage } from '../utils/errors'

// Hien loi tu backend: cau thong bao chinh + danh sach loi chi tiet (neu co)
// Cach dung: <ErrorAlert error={err} fallback="Không tải được khóa học" />
function ErrorAlert({ error, fallback }) {
  if (!error) {
    return null
  }

  // Cho phep truyen thang mot chuoi (loi tu kiem tra o frontend)
  const message = typeof error === 'string' ? error : getErrorMessage(error, fallback)
  const details = typeof error === 'string' ? [] : getErrorDetails(error)

  return (
    <div className="mb-4 rounded-lg bg-red-50 p-4 text-red-700 dark:bg-red-950 dark:text-red-300" role="alert">
      <p>{message}</p>
      {details.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {details.map((detail) => (
            <li key={detail}>{detail}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default ErrorAlert
