package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.AttemptQuestion;

import java.util.List;

// Mot cau khi xem lai bai DA NOP: co dap an dung (bai thi de tu danh gia, giong Udemy)
public record ReviewQuestionResponse(
        int position,
        String content,
        List<String> options,
        boolean multipleChoice,
        String selectedAnswers,
        String correctAnswers,
        boolean correct) {

    public ReviewQuestionResponse(AttemptQuestion q) {
        this(q.getPosition(), q.getContent(), q.getOptions(), q.isMultipleChoice(),
                q.getSelectedAnswers(), q.getCorrectAnswers(), Boolean.TRUE.equals(q.getCorrect()));
    }
}
