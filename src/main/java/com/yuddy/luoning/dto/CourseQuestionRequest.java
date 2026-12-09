package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.CourseQuestion;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// Dat cau hoi. lessonId null = cau hoi chung cua ca khoa
public record CourseQuestionRequest(
        Long lessonId,
        @NotBlank(message = "Tiêu đề không được để trống")
        @Size(max = CourseQuestion.MAX_TITLE_LENGTH, message = "Tiêu đề tối đa 200 ký tự")
        String title,
        @NotBlank(message = "Nội dung không được để trống")
        @Size(max = CourseQuestion.MAX_BODY_LENGTH, message = "Nội dung tối đa 5000 ký tự")
        String body) {
}
