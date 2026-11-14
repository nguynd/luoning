package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.Enrollment;
import com.yuddy.luoning.entity.ExamType;

import java.time.Instant;
import java.util.Map;

// Mot dong trong bang hoc vien cua giang vien: thong tin + diem cao nhat + so lan lam moi de
public record CourseStudentResponse(
        Long userId,
        String fullName,
        String email,
        Instant enrolledAt,
        double pricePaid,
        Double midtermScore,
        int midtermAttempts,
        Double finalScore,
        int finalAttempts) {

    // attemptCounts: so lan lam theo loai de cua enrollment nay (khong co = 0)
    public CourseStudentResponse(Enrollment e, Map<ExamType, Long> attemptCounts) {
        this(e.getUser().getId(), e.getUser().getFullName(), e.getUser().getEmail(),
                e.getEnrolledAt(), e.getPricePaid(),
                e.getMidtermScore(), attemptCounts.getOrDefault(ExamType.MIDTERM, 0L).intValue(),
                e.getFinalScore(), attemptCounts.getOrDefault(ExamType.FINAL, 0L).intValue());
    }
}
