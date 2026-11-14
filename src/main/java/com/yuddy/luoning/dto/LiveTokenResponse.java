package com.yuddy.luoning.dto;

// Frontend dung: room.connect(serverUrl, token)
public record LiveTokenResponse(
        String serverUrl,
        String roomName,
        String token,
        boolean canPublish) {
}
