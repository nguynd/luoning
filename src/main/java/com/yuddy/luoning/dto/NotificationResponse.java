package com.yuddy.luoning.dto;

import java.time.Instant;

import com.yuddy.luoning.entity.Notification;
import com.yuddy.luoning.entity.NotificationType;

// type: FE chon icon (chuong, tin nhan, video...); message + link: hien chu va chuyen trang khi bam
public record NotificationResponse(
        Long id,
        NotificationType type,
        String message,
        String link,
        int groupCount,
        boolean read,
        Instant occurredAt) {

    public NotificationResponse(Notification n) {
        this(n.getId(), n.getType(), n.getMessage(), n.getLink(), n.getGroupCount(), n.isRead(), n.getOccurredAt());
    }
}
