package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.CourseAnswer;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// Tra loi 1 cau hoi trong Hoi dap (ten khac AnswerRequest: AnswerRequest la NOP DAP AN bai thi)
public record CourseAnswerRequest(
        @NotBlank(message = "Noi dung khong duoc de trong")
        @Size(max = CourseAnswer.MAX_BODY_LENGTH, message = "Noi dung toi da 5000 ky tu")
        String body) {
}
