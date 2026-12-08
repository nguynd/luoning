package com.yuddy.luoning.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

// Sua ho so (A1 + P1). PUT = gui DAY DU ho so: dateOfBirth null nghia la "xoa ngay sinh"
// Gioi han ho ten trung luc dang ky (RegisterRequest: fullName toi da 100)
public record UpdateProfileRequest(
        @NotBlank(message = "Ho ten khong duoc de trong")
        @Size(max = 100, message = "Ho ten toi da 100 ky tu")
        String fullName,
        // JSON "2003-05-20" -> LocalDate (Jackson tu doi). @Past: khong cho ngay hom nay / tuong lai
        @Past(message = "Ngay sinh phai truoc hom nay")
        LocalDate dateOfBirth,
        // Chi giang vien dung (service bo qua voi vai tro khac). Rong / null = xoa
        @Size(max = 1000, message = "Gioi thieu toi da 1000 ky tu")
        String bio) {
}
