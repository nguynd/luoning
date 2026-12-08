package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.CourseReview;

import java.time.Instant;

// 1 danh gia hien tren trang khoa hoc. Chi lo ten, khong lo email nguoi viet (danh sach cong khai)
public record CourseReviewResponse(
        Long id,
        Long userId,
        String reviewerName,
        String reviewerAvatarUrl,
        int rating,
        String comment,
        Instant createdAt,
        Instant updatedAt) {

    public CourseReviewResponse(CourseReview r) {
        this(r.getId(), r.getUser().getId(), r.getUser().getFullName(),
                UserResponse.avatarUrl(r.getUser()), r.getRating(), r.getComment(),
                r.getCreatedAt(), r.getUpdatedAt());
    }
}
