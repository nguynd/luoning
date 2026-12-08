package com.yuddy.luoning.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// Dat lai mat khau bang ma 6 so trong email. Do dai mat khau moi trung luc dang ky (6-100)
public record ResetPasswordRequest(
        @NotBlank(message = "Nhap email")
        @Email(message = "Email khong hop le")
        String email,
        @NotBlank(message = "Nhap ma xac nhan")
        @Pattern(regexp = "\\d{6}", message = "Ma xac nhan gom 6 chu so")
        String code,
        @NotBlank(message = "Nhap mat khau moi")
        @Size(min = 6, max = 100, message = "Mat khau moi tu 6 den 100 ky tu")
        String newPassword) {
}
