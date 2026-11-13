package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.AttemptQuestion;

import java.util.List;

// Cau hoi gui cho HOC VIEN khi dang thi: KHONG co truong dap an dung (correctAnswers).
// id la id cua AttemptQuestion (cau trong de), khong phai id trong ngan hang.
public record ExamQuestionResponse(
        Long id,
        int position,
        String content,
        List<String> options,
        boolean multipleChoice,
        String selectedAnswers) {

    public ExamQuestionResponse(AttemptQuestion q) {
        this(q.getId(), q.getPosition(), q.getContent(), q.getOptions(), q.isMultipleChoice(),
                q.getSelectedAnswers());
    }
}
