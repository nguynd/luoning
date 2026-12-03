package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.CourseAnnouncement;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CourseAnnouncementRequest(
        @NotBlank(message = "Tieu de khong duoc de trong")
        @Size(max = CourseAnnouncement.MAX_TITLE_LENGTH, message = "Tieu de toi da 200 ky tu")
        String title,
        @NotBlank(message = "Noi dung khong duoc de trong")
        @Size(max = CourseAnnouncement.MAX_BODY_LENGTH, message = "Noi dung toi da 10000 ky tu")
        String body) {
}
