package com.yuddy.luoning.dto;

import java.util.List;

// Tien do ca khoa cua 1 hoc vien:
// - percent: % theo THOI LUONG (bai 30 phut nang hon bai 2 phut), 0-100
// - watchedSeconds: tong "diem xa nhat da toi" cua cac bai (tua cung tinh, moi bai toi da = thoi luong)
// - resume: bai + giay de nut "Hoc tiep" mo toi; null = da hoc xong ca khoa (hoac khoa chua co bai)
// - lessons: chi cac bai da co tien do (bai chua mo lan nao thi khong co trong danh sach)
public record CourseProgressResponse(
        int completedLessons,
        int totalLessons,
        long watchedSeconds,
        long totalDurationSeconds,
        int percent,
        boolean courseCompleted,
        Resume resume,
        List<LessonProgressResponse> lessons) {

    public record Resume(Long lessonId, int positionSeconds) {
    }
}
