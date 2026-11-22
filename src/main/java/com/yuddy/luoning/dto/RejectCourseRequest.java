package com.yuddy.luoning.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// Body: { "reason": "Video bai 2 khong co tieng" }. Bat buoc co ly do: giang vien can biet phai sua gi
public class RejectCourseRequest {

    @NotBlank(message = "Phai nhap ly do tu choi")
    @Size(max = 500)
    private String reason;

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }
}
