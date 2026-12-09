package com.yuddy.luoning.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

// Gia han buoi hoc dang dien ra: moi lan 15-60 phut (giao dien co nut +15, +30)
public record ExtendSessionRequest(
        @Min(value = 15, message = "Gia hạn tối thiểu 15 phút") @Max(value = 60, message = "Mỗi lần gia hạn tối đa 60 phút") int minutes) {
}
