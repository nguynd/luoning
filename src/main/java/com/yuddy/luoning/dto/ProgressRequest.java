package com.yuddy.luoning.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

// Frontend gui khoang 15 giay 1 lan (va khi pause, tua, het video, roi trang):
// { "positionSeconds": 312 }
// Tua cung tinh la tien do (giong nhieu nen tang): chi can vi tri hien tai,
// server tu nho "diem xa nhat da toi" -> khong can gui so giay xem them nhu ban dau.
public class ProgressRequest {

    // Vi tri hien tai cua video (giay)
    @NotNull
    @PositiveOrZero
    private Integer positionSeconds;

    public Integer getPositionSeconds() {
        return positionSeconds;
    }

    public void setPositionSeconds(Integer positionSeconds) {
        this.positionSeconds = positionSeconds;
    }
}
