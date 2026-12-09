package com.yuddy.luoning.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// Dat lai mat khau bang ma 6 so trong email. Do dai mat khau moi trung luc dang ky (6-100)
public record ResetPasswordRequest(
        @NotBlank(message = "Nhap email")
        @Email(message = "Email không hợp lệ")
        String email,
        @NotBlank(message = "Nhập mã xác nhận")
        @Pattern(regexp = "\\d{6}", message = "Mã xác nhận gồm 6 chữ số")
        String code,
        @NotBlank(message = "Nhập mật khẩu mới")
        @Size(min = 6, max = 100, message = "Mật khẩu mới từ 6 đến 100 ký tự")
        String newPassword) {
}
