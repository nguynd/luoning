package com.yuddy.luoning.entity;

// Loai thong bao chuong (N1). Luu dang chuoi (EnumType.STRING).
// LUU Y: Hibernate tao CHECK constraint cho cot enum luc TAO BANG; them gia tri moi sau nay phai ALTER tay
// (ddl-auto: update khong sua constraint - xem NOTES phan "Gotchas")
public enum NotificationType {
    COURSE_ANNOUNCEMENT, // giang vien dang "Cap nhat" -> hoc vien cua khoa
    QUESTION_ANSWERED,   // co nguoi tra loi cau hoi cua minh -> nguoi hoi
    LIVE_SCHEDULED,      // giang vien len lich buoi live -> hoc vien cua khoa
    NEW_QUESTION,        // hoc vien dat cau hoi moi -> giang vien cua khoa
    NEW_ENROLLMENT,      // co hoc vien dang ky -> giang vien (GOP: moi khoa toi da 1 dong chua doc)
    COURSE_SUBMITTED,    // giang vien gui duyet khoa -> moi admin (gui lai khi chua doc -> GOP vao dong cu)
    COURSE_APPROVED,     // admin duyet -> giang vien cua khoa
    COURSE_REJECTED,     // admin tu choi (kem ly do) -> giang vien
    COURSE_TAKEN_DOWN    // admin go khoa dang xuat ban vi vi pham (kem ly do) -> giang vien
}
