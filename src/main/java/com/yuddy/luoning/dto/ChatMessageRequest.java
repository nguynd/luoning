package com.yuddy.luoning.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChatMessageRequest(
        @NotBlank(message = "Tin nhan khong duoc de trong") @Size(max = 500, message = "Tin nhan toi da 500 ky tu") String content) {
}
