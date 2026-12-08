package com.yuddy.luoning.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record ForgotPasswordRequest(
        @NotBlank(message = "Nhap email")
        @Email(message = "Email khong hop le")
        String email) {
}
