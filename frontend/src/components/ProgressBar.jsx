// Thanh tien do 0-100%. role="progressbar" + aria-*: trinh doc man hinh doc duoc "38 phan tram"
function ProgressBar({ percent }) {
  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
      role="progressbar"
      aria-label="Tiến độ khóa học"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className="h-full rounded-full bg-teal-600 transition-[width]" style={{ width: `${percent}%` }} />
    </div>
  )
}

export default ProgressBar
