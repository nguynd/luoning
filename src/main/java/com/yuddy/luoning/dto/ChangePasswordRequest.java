package com.yuddy.luoning.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// Doi mat khau (A2): bat nhap mat khau HIEN TAI -> ai mo duoc may dang dang nhap san cung khong doi duoc.
// Do dai mat khau moi trung luc dang ky (6-100)
public record ChangePasswordRequest(
        @NotBlank(message = "Nhap mat khau hien tai")
        String currentPassword,
        @NotBlank(message = "Nhap mat khau moi")
        @Size(min = 6, max = 100, message = "Mat khau moi tu 6 den 100 ky tu")
        String newPassword) {
}
