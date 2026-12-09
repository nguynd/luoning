package com.yuddy.luoning.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// Doi mat khau (A2): bat nhap mat khau HIEN TAI -> ai mo duoc may dang dang nhap san cung khong doi duoc.
// Do dai mat khau moi trung luc dang ky (6-100)
public record ChangePasswordRequest(
        @NotBlank(message = "Nhập mật khẩu hiện tại")
        String currentPassword,
        @NotBlank(message = "Nhập mật khẩu mới")
        @Size(min = 6, max = 100, message = "Mật khẩu mới từ 6 đến 100 ký tự")
        String newPassword) {
}
