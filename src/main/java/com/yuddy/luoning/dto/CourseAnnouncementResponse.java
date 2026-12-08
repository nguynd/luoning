package com.yuddy.luoning.dto;

import java.time.Instant;

import com.yuddy.luoning.entity.CourseAnnouncement;

public record CourseAnnouncementResponse(
        Long id,
        String title,
        String body,
        Long authorId,
        String authorName,
        String authorAvatarUrl,
        Instant createdAt,
        Instant updatedAt) {

    public CourseAnnouncementResponse(CourseAnnouncement a) {
        this(a.getId(), a.getTitle(), a.getBody(), a.getAuthor().getId(), a.getAuthor().getFullName(),
                UserResponse.avatarUrl(a.getAuthor()), a.getCreatedAt(), a.getUpdatedAt());
    }
}
