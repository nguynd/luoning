package com.yuddy.luoning.entity;

// Linh vuc cua khoa hoc. Nen tang tap trung vao CNTT: cac mang CNTT + ky nang bo tro.
// Danh sach co dinh trong code: them linh vuc moi = sua file nay.
// DB luu ten enum (vd "WEB") -> doi ten/xoa 1 gia tri phai chuyen du lieu cu truoc.
// Hibernate tao CHECK constraint (courses_category_check) va ddl-auto: update KHONG cap nhat no:
// them gia tri moi -> phai sua constraint trong DB bang tay (hoac dung Flyway).
public enum Category {
    PROGRAMMING("Lập trình"),
    WEB("Phát triển web"),
    MOBILE("Lập trình di động"),
    AI("AI & Khoa học dữ liệu"),
    DATABASE("Cơ sở dữ liệu"),
    DEVOPS("DevOps & Cloud"),
    NETWORK_SECURITY("Mạng & Bảo mật"),
    UI_UX("Thiết kế UI/UX"),
    SKILLS("Kỹ năng bổ trợ"),
    OTHER("Khác");

    private final String label;

    Category(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
