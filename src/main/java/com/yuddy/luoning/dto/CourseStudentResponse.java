package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.Enrollment;
import com.yuddy.luoning.entity.ExamType;

import java.time.Instant;
import java.util.Map;

// Mot dong trong bang hoc vien cua giang vien: thong tin + diem cao nhat + so lan lam moi de + tien do
public record CourseStudentResponse(
        Long userId,
        String fullName,
        String email,
        String avatarUrl,
        Instant enrolledAt,
        double pricePaid,
        Double midtermScore,
        int midtermAttempts,
        Double finalScore,
        int finalAttempts,
        int progressPercent,
        int completedLessons,
        int totalLessons) {

    // attemptCounts: so lan lam theo loai de cua enrollment nay (khong co = 0)
    public CourseStudentResponse(Enrollment e, Map<ExamType, Long> attemptCounts, CourseProgressResponse progress) {
        this(e.getUser().getId(), e.getUser().getFullName(), e.getUser().getEmail(),
                UserResponse.avatarUrl(e.getUser()),
                e.getEnrolledAt(), e.getPricePaid(),
                e.getMidtermScore(), attemptCounts.getOrDefault(ExamType.MIDTERM, 0L).intValue(),
                e.getFinalScore(), attemptCounts.getOrDefault(ExamType.FINAL, 0L).intValue(),
                progress.percent(), progress.completedLessons(), progress.totalLessons());
    }
}
