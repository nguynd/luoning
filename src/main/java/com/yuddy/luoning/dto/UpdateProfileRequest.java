package com.yuddy.luoning.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// Sua ho so (A1). Gioi han trung luc dang ky (RegisterRequest: fullName toi da 100)
public record UpdateProfileRequest(
        @NotBlank(message = "Ho ten khong duoc de trong")
        @Size(max = 100, message = "Ho ten toi da 100 ky tu")
        String fullName) {
}
