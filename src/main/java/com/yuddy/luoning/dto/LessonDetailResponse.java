package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.Lesson;

// Co them videoUrl, chi tra cho hoc vien da dang ky hoac giang vien cua khoa hoc
public class LessonDetailResponse extends LessonResponse {

    private final String videoUrl;
    // true = nguoi xem duoc hoc CA khoa (giang vien / hoc vien da dang ky).
    // false = dang xem thu -> frontend khoa cac bai khong phai preview
    private final boolean fullAccess;

    // videoUrl do service tinh: link phat video co token, hoac link ngoai cu
    public LessonDetailResponse(Lesson lesson, String videoUrl, boolean fullAccess) {
        super(lesson);
        this.videoUrl = videoUrl;
        this.fullAccess = fullAccess;
    }

    public boolean isFullAccess() {
        return fullAccess;
    }

    public String getVideoUrl() {
        return videoUrl;
    }
}
