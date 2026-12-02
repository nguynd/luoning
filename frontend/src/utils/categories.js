// Icon rieng cho tung linh vuc (ma linh vuc trung enum Category o backend).
// Dung cho anh bia du phong (khoa chua co anh), menu "Kham pha" va nut loc o /courses.
// Mau: tat ca theo MAU THUONG HIEU (teal cua logo) cho gon mat, khong moi linh vuc 1 mau (quyet dinh 03/12:
// "khong qua sac so"). Linh vuc van phan biet duoc nho ICON.
export const CATEGORY_ICONS = {
  PROGRAMMING: 'code',
  WEB: 'globe',
  MOBILE: 'mobile',
  AI: 'brain',
  DATABASE: 'database',
  DEVOPS: 'cloud',
  NETWORK_SECURITY: 'shield-check',
  UI_UX: 'palette',
  SKILLS: 'lightbulb',
  OTHER: 'layers',
}

// Linh vuc la / thieu -> icon cua "Khac"
export function categoryIcon(code) {
  return CATEGORY_ICONS[code] ?? CATEGORY_ICONS.OTHER
}
