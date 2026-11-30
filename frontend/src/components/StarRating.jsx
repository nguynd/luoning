// Hien so sao (chi doc). value 4.3 -> 4 sao day + 1 sao do mot phan.
// Cach ve: hang sao xam o duoi, hang sao vang o tren cat theo % chieu rong -> hien duoc sao le (4.3)
function StarRating({ value, size = 'text-base' }) {
  const percent = Math.max(0, Math.min(5, value)) / 5 * 100
  return (
    <span className={`relative inline-block leading-none ${size}`} role="img" aria-label={`${value.toLocaleString('vi-VN')} trên 5 sao`}>
      <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">★★★★★</span>
      <span className="absolute inset-0 overflow-hidden whitespace-nowrap text-amber-500" style={{ width: `${percent}%` }} aria-hidden="true">
        ★★★★★
      </span>
    </span>
  )
}

export default StarRating
