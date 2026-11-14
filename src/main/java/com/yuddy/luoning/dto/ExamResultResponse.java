package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.ExamAttempt;
import com.yuddy.luoning.entity.ExamType;

import java.time.Instant;

// Ket qua tong quat sau khi nop; chi tiet tung cau o buoc 5.7
public record ExamResultResponse(
        Long attemptId,
        ExamType examType,
        int attemptNumber,
        Double score,
        Integer correctCount,
        int totalQuestions,
        Instant submittedAt) {

    public ExamResultResponse(ExamAttempt a) {
        this(a.getId(), a.getExamType(), a.getAttemptNumber(), a.getScore(), a.getCorrectCount(), a.getTotalQuestions(),
                a.getSubmittedAt());
    }
}
