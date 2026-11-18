package com.yuddy.luoning.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

// Frontend gui khoang 15 giay 1 lan (va khi pause, het video, roi trang):
// { "positionSeconds": 312, "watchedDelta": 15 }
public class ProgressRequest {

    // Vi tri hien tai cua video (giay)
    @NotNull
    @PositiveOrZero
    private Integer positionSeconds;

    // So giay THUC SU xem them tu lan gui truoc. Frontend chi cong cac buoc nhay < 2 giay
    // (phat binh thuong), tua thi khong cong.
    // Max 60: gui 15 giay 1 lan thi khong the xem them qua 60 giay -> chan so ao gui bang Postman
    @NotNull
    @PositiveOrZero
    @Max(60)
    private Integer watchedDelta;

    public Integer getPositionSeconds() {
        return positionSeconds;
    }

    public void setPositionSeconds(Integer positionSeconds) {
        this.positionSeconds = positionSeconds;
    }

    public Integer getWatchedDelta() {
        return watchedDelta;
    }

    public void setWatchedDelta(Integer watchedDelta) {
        this.watchedDelta = watchedDelta;
    }
}
