package com.yuddy.luoning.dto;

// Tong quan danh gia cua 1 khoa: diem trung binh (lam tron 1 chu so), tong so,
// va so danh gia theo tung muc sao. counts[0] = so danh gia 1 sao ... counts[4] = 5 sao
public record ReviewSummaryResponse(double average, long total, long[] counts) {
}
