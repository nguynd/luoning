// URL than thien: /courses/22-mang-may-tinh-co-ban
// Chi so o dau (22) la that, phan chu phia sau chi de de doc
// -> doi ten khoa hoc thi link cu van mo dung khoa, khong can luu slug trong DB

// "Mạng máy tính: Cơ bản!" -> "mang-may-tinh-co-ban"
export function slugify(text) {
  return text
    .normalize('NFD') // "á" -> "a" + dau sac (tach dau ra thanh ky tu rieng)
    .replace(/[̀-ͯ]/g, '') // xoa cac ky tu dau
    .replace(/đ/g, 'd') // "đ" khong phai "d" + dau nen NFD khong tach duoc, phai doi rieng
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-') // moi cum ky tu khac chu/so -> 1 dau "-"
    .replace(/^-+|-+$/g, '') // bo "-" o dau va cuoi
    .slice(0, 80)
    .replace(/-+$/, '') // cat 80 ky tu co the de lai "-" o cuoi
}

export function courseUrl(id, title) {
  const slug = slugify(title ?? '')
  return slug ? `/courses/${id}-${slug}` : `/courses/${id}`
}

// "22-mang-may-tinh" -> 22, "22" -> 22, "abc" / "22abc" / "-5" -> null (URL sai -> trang 404)
export function parseIdParam(param) {
  const match = /^(\d+)(?:-|$)/.exec(param ?? '')
  return match ? Number(match[1]) : null
}
