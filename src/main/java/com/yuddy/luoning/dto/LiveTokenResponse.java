package com.yuddy.luoning.dto;

import java.time.Instant;

// Frontend dung: room.connect(serverUrl, token)
public record LiveTokenResponse(
        String serverUrl,
        String roomName,
        String token,
        boolean canPublish,
        int durationMinutes, // giao dien an nut gia han neu vuot tong toi da
        // Thoi diem phong tu dong cua (bat dau + thoi luong + du phong) -> giao dien canh bao truoc
        Instant autoEndAt,
        // Thanh tieu de phong (giao dien giang vien kieu phong hop): ten buoi + dong ho "da dien ra bao lau"
        String title,
        Instant startedAt) {
}
