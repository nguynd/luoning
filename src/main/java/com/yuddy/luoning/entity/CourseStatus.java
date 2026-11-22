package com.yuddy.luoning.entity;

public enum CourseStatus {
    DRAFT,          // nhap, chi giang vien thay
    PENDING_REVIEW, // giang vien da gui duyet, cho admin. Them gia tri moi -> phai ALTER CHECK constraint bang tay
    PUBLISHED,  // dang ban, ai cung thay va dang ky duoc
    ARCHIVED    // da go, hoc vien cu van hoc tiep nhung khong ai dang ky moi
}
