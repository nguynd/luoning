package com.yuddy.luoning.dto;

import java.time.Instant;

// Thoi luong moi sau khi gia han. Dung cho ca response cua API va goi tin LiveKit topic "session"
// -> moi nguoi trong phong cap nhat gio tu dong cung luc
public record LiveSessionTimeResponse(int durationMinutes, Instant autoEndAt) {
}
