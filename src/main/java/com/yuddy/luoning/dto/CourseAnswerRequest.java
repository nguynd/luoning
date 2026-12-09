package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.CourseAnswer;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// Tra loi 1 cau hoi trong Hoi dap (ten khac AnswerRequest: AnswerRequest la NOP DAP AN bai thi)
public record CourseAnswerRequest(
        @NotBlank(message = "Nội dung không được để trống")
        @Size(max = CourseAnswer.MAX_BODY_LENGTH, message = "Nội dung tối đa 5000 ký tự")
        String body) {
}
