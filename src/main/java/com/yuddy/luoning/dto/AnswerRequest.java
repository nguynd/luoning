package com.yuddy.luoning.dto;

import jakarta.validation.constraints.NotNull;

import java.util.List;

// { "selected": ["A", "C"] }; mang rong [] = bo chon het
public record AnswerRequest(@NotNull(message = "Thieu danh sach dap an") List<String> selected) {
}
