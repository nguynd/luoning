package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.AttemptQuestion;
import com.yuddy.luoning.entity.ExamAttempt;

import java.util.List;

// Ket qua tong quat + chi tiet tung cau
public record ExamReviewResponse(
        ExamResultResponse summary,
        List<ReviewQuestionResponse> questions) {

    public ExamReviewResponse(ExamAttempt attempt, List<AttemptQuestion> questions) {
        this(new ExamResultResponse(attempt), questions.stream().map(ReviewQuestionResponse::new).toList());
    }
}
