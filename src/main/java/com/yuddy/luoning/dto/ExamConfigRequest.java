package com.yuddy.luoning.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

// Validation dat thang tren thanh phan cua record, @Valid van hoat dong nhu class thuong
public record ExamConfigRequest(
        @Min(value = 0, message = "Số câu không được âm") @Max(value = 200, message = "Tối đa 200 câu mỗi mức") int level1Count,
        @Min(value = 0, message = "Số câu không được âm") @Max(value = 200, message = "Tối đa 200 câu mỗi mức") int level2Count,
        @Min(value = 0, message = "Số câu không được âm") @Max(value = 200, message = "Tối đa 200 câu mỗi mức") int level3Count,
        @Min(value = 1, message = "Thời gian tối thiểu 1 phút") @Max(value = 300, message = "Thời gian tối đa 300 phút") int durationMinutes,
        boolean open,
        @Min(value = 0, message = "Tiến độ tối thiểu từ 0 đến 100%") @Max(value = 100, message = "Tiến độ tối thiểu từ 0 đến 100%") int minProgressPercent) {
}
