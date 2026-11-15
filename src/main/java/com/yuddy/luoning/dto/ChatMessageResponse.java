package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.ChatMessage;

import java.time.Instant;

// Dung cho ca API lich su va goi tin phat qua LiveKit -> frontend xu ly mot dinh dang duy nhat
public record ChatMessageResponse(
        Long id,
        Long userId,
        String senderName,
        boolean instructor, // de giao dien to mau tin cua giang vien
        String content,
        Instant createdAt) {

    public ChatMessageResponse(ChatMessage m, Long instructorId) {
        this(m.getId(), m.getUser().getId(), m.getUser().getFullName(),
                m.getUser().getId().equals(instructorId), m.getContent(), m.getCreatedAt());
    }
}
