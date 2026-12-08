package com.yuddy.luoning.dto;

import java.time.Instant;

import com.yuddy.luoning.entity.CourseAnswer;

// authorIsInstructor: FE gan nhan "Giang vien" -> nguoi doc biet day la cau tra loi chinh thuc
public record CourseAnswerResponse(
        Long id,
        String body,
        Long authorId,
        String authorName,
        String authorAvatarUrl,
        boolean authorIsInstructor,
        Instant createdAt) {

    public CourseAnswerResponse(CourseAnswer a, Long instructorId) {
        this(a.getId(), a.getBody(), a.getAuthor().getId(), a.getAuthor().getFullName(),
                UserResponse.avatarUrl(a.getAuthor()), a.getAuthor().getId().equals(instructorId), a.getCreatedAt());
    }
}
