package com.yuddy.luoning.dto;

import jakarta.validation.constraints.NotNull;

// Danh dau / bo danh dau "da giai dap". Boolean (khong phai boolean): thieu truong -> null -> 400,
// thay vi am tham thanh false (cau 1 trong NOTES: Double vs double)
public record QuestionResolvedRequest(@NotNull(message = "Thieu truong resolved") Boolean resolved) {
}
