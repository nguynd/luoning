package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.ExamAttempt;
import com.yuddy.luoning.entity.ExamConfig;
import com.yuddy.luoning.entity.ExamType;

import java.time.Duration;
import java.time.Instant;

// Tong quan 1 de thi cho hoc vien, de giao dien biet hien nut gi
// ma KHONG phai goi API bat dau thi (goi la dong ho bat dau chay)
public record ExamOverviewResponse(
        ExamType examType,
        boolean open,
        Integer durationMinutes,
        int totalQuestions,
        Status status,
        Double score,
        Long remainingSeconds,
        int attemptCount,
        Double bestScore,
        int minProgressPercent, // yeu cau cua giang vien (0 = khong yeu cau)
        int progressPercent, // tien do hien tai cua hoc vien -> giao dien bao "can hoc them"
        Long unlockLessonId) { // hoc lan luot thi xong bai nay la du dieu kien -> chen bai kiem tra sau bai do

    public enum Status {
        NOT_STARTED, // chua thi lan nao: nut "Bat dau thi" (neu open)
        IN_PROGRESS, // luot moi nhat dang lam: nut "Tiep tuc lam" + thoi gian con lai
        SUBMITTED // luot moi nhat da nop: hien diem, nut "Lam lai" (neu open)
    }

    // config va attempt (luot moi nhat) co the null (chua cau hinh / chua thi)
    public static ExamOverviewResponse of(ExamType examType, ExamConfig config, ExamAttempt attempt,
            int attemptCount, Double bestScore, int progressPercent, Long unlockLessonId) {
        int minProgress = config != null ? config.getMinProgressPercent() : 0;
        boolean open = config != null && config.isOpen();
        Integer duration = config != null ? config.getDurationMinutes() : null;

        if (attempt == null) {
            int total = config != null ? config.getTotalQuestions() : 0;
            return new ExamOverviewResponse(examType, open, duration, total, Status.NOT_STARTED, null, null,
                    attemptCount, bestScore, minProgress, progressPercent, unlockLessonId);
        }
        if (attempt.isSubmitted()) {
            return new ExamOverviewResponse(examType, open, duration, attempt.getTotalQuestions(),
                    Status.SUBMITTED, attempt.getScore(), null, attemptCount, bestScore, minProgress, progressPercent, unlockLessonId);
        }
        long remaining = Math.max(0, Duration.between(Instant.now(), attempt.getDeadline()).getSeconds());
        return new ExamOverviewResponse(examType, open, duration, attempt.getTotalQuestions(),
                Status.IN_PROGRESS, null, remaining, attemptCount, bestScore, minProgress, progressPercent, unlockLessonId);
    }
}
