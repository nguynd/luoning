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
        @NotBlank(message = "Noi dung cau hoi khong duoc de trong")
        @Size(max = 2000, message = "Noi dung cau hoi toi da 2000 ky tu")
        String content,
        // ["dap an A", "dap an B", ...]: 2 den 6 phan tu, vi tri trong list = chu cai
        @NotNull(message = "Thieu danh sach dap an")
        @Size(min = 2, max = 6, message = "Can tu 2 den 6 dap an")
        List<String> options,
        boolean multipleChoice,
        // Vi du "AC"; service chuan hoa (viet hoa, sap xep)
        @NotBlank(message = "Thieu dap an dung")
        String correctAnswers,
        @Min(value = 1, message = "Muc do tu 1 den 3")
        @Max(value = 3, message = "Muc do tu 1 den 3")
        int difficulty,
        @NotNull(message = "Thieu loai de")
        ExamType examType) {
}
