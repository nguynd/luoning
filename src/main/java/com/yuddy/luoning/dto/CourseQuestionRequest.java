package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.CourseQuestion;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// Dat cau hoi. lessonId null = cau hoi chung cua ca khoa
public record CourseQuestionRequest(
        Long lessonId,
        @NotBlank(message = "Tieu de khong duoc de trong")
        @Size(max = CourseQuestion.MAX_TITLE_LENGTH, message = "Tieu de toi da 200 ky tu")
        String title,
        @NotBlank(message = "Noi dung khong duoc de trong")
        @Size(max = CourseQuestion.MAX_BODY_LENGTH, message = "Noi dung toi da 5000 ky tu")
        String body) {
}
