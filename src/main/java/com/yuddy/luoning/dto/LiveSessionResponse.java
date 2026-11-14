package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.LiveSession;
import com.yuddy.luoning.entity.LiveSessionStatus;

import java.time.Instant;

public record LiveSessionResponse(
        Long id,
        String title,
        Instant scheduledAt,
        int durationMinutes,
        LiveSessionStatus status,
        Instant startedAt,
        Instant endedAt) {

    public LiveSessionResponse(LiveSession s) {
        this(s.getId(), s.getTitle(), s.getScheduledAt(), s.getDurationMinutes(), s.getStatus(),
                s.getStartedAt(), s.getEndedAt());
    }
}
