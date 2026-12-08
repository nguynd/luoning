import { Link } from 'react-router-dom'
import EelMascot from './EelMascot'

// Logo = linh vat con luon + chu "Luoning" (font tieu de Montserrat). Bam vao -> trang chu
function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2" aria-label="Luoning, về trang chủ">
      <EelMascot className="h-10 w-auto" />
      <span className="max-sm:hidden font-display text-xl font-extrabold tracking-tight text-brand-700 dark:text-brand-400">
        Luoning
      </span>
    </Link>
  )
}

export default Logo
