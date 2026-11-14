package com.yuddy.luoning.entity;

// SCHEDULED -> LIVE -> ENDED (chi di mot chieu)
public enum LiveSessionStatus {
    SCHEDULED, // da len lich, giang vien con sua/xoa duoc
    LIVE, // dang day: hoc vien lay duoc token vao phong
    ENDED // da ket thuc
}
