import { Link } from 'react-router-dom'
import { cardClass, mutedTextClass } from '../styles'

// The so lieu dung chung cho dashboard giang vien va admin: nhan nho -> so lon -> dong giai thich.
// to: ca the la link (vd "3 khoa cho duyet" -> hang cho duyet); highlight: vien mau khi can admin chu y
function StatTile({ label, value, detail, to, highlight = false }) {
  const className = `block ${cardClass} ${highlight ? 'border-sky-300! bg-sky-50! dark:border-sky-800! dark:bg-sky-950/40!' : ''} ${to ? 'transition hover:shadow-md' : ''}`
  const content = (
    <>
      <p className={`text-sm ${mutedTextClass}`}>{label}</p>
      <p className="mt-1 text-3xl font-semibold tabular-nums">{value}</p>
      {detail && <p className={`mt-1 text-sm ${mutedTextClass}`}>{detail}</p>}
    </>
  )
  return to ? <Link className={className} to={to}>{content}</Link> : <div className={className}>{content}</div>
}

export default StatTile
