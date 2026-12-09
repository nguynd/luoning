package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.LiveSession;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;

// scheduledAt dang ISO-8601, vi du "2026-11-20T13:00:00Z" (Z = gio UTC)
public record LiveSessionRequest(
        @NotBlank(message = "Tiêu đề không được để trống") @Size(max = 200, message = "Tiêu đề tối đa 200 ký tự") String title,
        @NotNull(message = "Thiếu thời gian bắt đầu") Instant scheduledAt,
        @Min(value = 15, message = "Tối thiểu 15 phút") @Max(value = LiveSession.MAX_DURATION_MINUTES, message = "Tối đa 480 phút") int durationMinutes) {
}
