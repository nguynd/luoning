package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.AttemptQuestion;
import com.yuddy.luoning.entity.ExamAttempt;
import com.yuddy.luoning.entity.ExamType;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

// remainingSeconds tinh tren server: dong ho may hoc vien co the lech, khong dung de dem gio
public record ExamAttemptResponse(
        Long attemptId,
        ExamType examType,
        Instant startedAt,
        Instant deadline,
        long remainingSeconds,
        int totalQuestions,
        List<ExamQuestionResponse> questions) {

    public ExamAttemptResponse(ExamAttempt attempt, List<AttemptQuestion> questions) {
        this(attempt.getId(), attempt.getExamType(), attempt.getStartedAt(), attempt.getDeadline(),
                Math.max(0, Duration.between(Instant.now(), attempt.getDeadline()).getSeconds()),
                attempt.getTotalQuestions(),
                questions.stream().map(ExamQuestionResponse::new).toList());
    }
}
