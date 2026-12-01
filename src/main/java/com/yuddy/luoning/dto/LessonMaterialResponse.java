package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.LessonMaterial;

import java.time.Instant;

// Khong tra fileName (ten tren o dia): client tai qua API /materials/{id}/file
public record LessonMaterialResponse(Long id, String title, long sizeBytes, Instant createdAt) {

    public LessonMaterialResponse(LessonMaterial m) {
        this(m.getId(), m.getTitle(), m.getSizeBytes(), m.getCreatedAt());
    }
}
