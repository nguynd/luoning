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
        @NotBlank(message = "Tieu de khong duoc de trong") @Size(max = 200, message = "Tieu de toi da 200 ky tu") String title,
        @NotNull(message = "Thieu thoi gian bat dau") Instant scheduledAt,
        @Min(value = 15, message = "Toi thieu 15 phut") @Max(value = LiveSession.MAX_DURATION_MINUTES, message = "Toi da 480 phut") int durationMinutes) {
}
