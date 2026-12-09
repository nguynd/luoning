package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.CourseAnnouncement;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CourseAnnouncementRequest(
        @NotBlank(message = "Tiêu đề không được để trống")
        @Size(max = CourseAnnouncement.MAX_TITLE_LENGTH, message = "Tiêu đề tối đa 200 ký tự")
        String title,
        @NotBlank(message = "Nội dung không được để trống")
        @Size(max = CourseAnnouncement.MAX_BODY_LENGTH, message = "Nội dung tối đa 10000 ký tự")
        String body) {
}
