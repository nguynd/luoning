package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.ExamType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

// Sua 1 cau trong ngan hang (PUT = gui DAY DU cau hoi). Ma cau (code) KHONG sua duoc:
// import xlsx dung ma de nhan ra "cau cu -> cap nhat", doi ma se tao cau trung lap khi nhap lai file.
// Cac luat giong file xlsx; luat phu thuoc nhau (dap an dung phai nam trong so dap an...) kiem o service
public record QuestionRequest(
        @NotBlank(message = "Nội dung câu hỏi không được để trống")
        @Size(max = 2000, message = "Nội dung câu hỏi tối đa 2000 ký tự")
        String content,
        // ["dap an A", "dap an B", ...]: 2 den 6 phan tu, vi tri trong list = chu cai
        @NotNull(message = "Thiếu danh sách đáp án")
        @Size(min = 2, max = 6, message = "Cần từ 2 đến 6 đáp án")
        List<String> options,
        boolean multipleChoice,
        // Vi du "AC"; service chuan hoa (viet hoa, sap xep)
        @NotBlank(message = "Thiếu đáp án đúng")
        String correctAnswers,
        @Min(value = 1, message = "Mức độ từ 1 đến 3")
        @Max(value = 3, message = "Mức độ từ 1 đến 3")
        int difficulty,
        @NotNull(message = "Thiếu loại đề")
        ExamType examType) {
}
