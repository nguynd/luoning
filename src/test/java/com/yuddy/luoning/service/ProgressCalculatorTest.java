package com.yuddy.luoning.service;

import com.yuddy.luoning.dto.CourseProgressResponse;
import com.yuddy.luoning.entity.Lesson;
import com.yuddy.luoning.entity.LessonProgress;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

// Unit test thuan: khong DB, khong khoi dong Spring -> chay trong vai mili giay.
// ProgressCalculator chi nhan du lieu vao, tra ket qua ra -> test duoc de dang nhu vay.
class ProgressCalculatorTest {

    // Khoa 4 bai: 300 + 300 + 100 + 200 = 900 giay (giong kich ban test API P1b)
    private final Lesson l1 = lesson(1L, 1, 300);
    private final Lesson l2 = lesson(2L, 2, 300);
    private final Lesson l3 = lesson(3L, 3, 100);
    private final Lesson l4 = lesson(4L, 4, 200);
    private final List<Lesson> lessons = List.of(l1, l2, l3, l4);

    // Moc thoi gian co dinh: "phut thu n" -> biet chac dong nao moi nhat
    private static final Instant T0 = Instant.parse("2026-11-19T08:00:00Z");

    private static Lesson lesson(Long id, int order, Integer duration) {
        Lesson lesson = new Lesson("Bai " + order, order, null, duration, null);
        // id do DB sinh, entity khong co setter -> gan bang reflection (chi dung trong test)
        ReflectionTestUtils.setField(lesson, "id", id);
        return lesson;
    }

    private static LessonProgress progress(Lesson lesson, int position, int watched, boolean completed, int minute) {
        LessonProgress row = new LessonProgress(null, lesson);
        row.setLastPositionSeconds(position);
        row.setWatchedSeconds(watched);
        if (completed) {
            row.markCompleted();
        }
        row.setUpdatedAt(T0.plusSeconds(minute * 60L));
        return row;
    }

    @Test
    void chuaHocBaiNao_hocTiepBai1TuDau() {
        CourseProgressResponse result = ProgressCalculator.calculate(lessons, List.of());

        assertEquals(0, result.percent());
        assertEquals(0, result.completedLessons());
        assertEquals(900, result.totalDurationSeconds());
        assertFalse(result.courseCompleted());
        assertEquals(1L, result.resume().lessonId());
        assertEquals(0, result.resume().positionSeconds());
    }

    @Test
    void baiGanNhatDangDo_moLaiDungGiayDangXem() {
        List<LessonProgress> rows = List.of(
                progress(l1, 300, 300, true, 1),
                progress(l2, 50, 50, false, 2));

        CourseProgressResponse result = ProgressCalculator.calculate(lessons, rows);

        assertEquals(38, result.percent()); // (300 + 50) / 900 = 38.8% -> lam tron xuong 38
        assertEquals(350, result.watchedSeconds());
        assertEquals(2L, result.resume().lessonId());
        assertEquals(50, result.resume().positionSeconds());
    }

    @Test
    void baiGanNhatDaXong_moBaiKeTiep_khongQuayLaiBaiBoDo() {
        // Bai 2 xem do, sau do nhay sang bai 3 va xem xong -> hoc tiep bai 4 (cach 1 da chon)
        List<LessonProgress> rows = List.of(
                progress(l1, 300, 300, true, 1),
                progress(l2, 50, 50, false, 2),
                progress(l3, 100, 90, true, 3));

        CourseProgressResponse result = ProgressCalculator.calculate(lessons, rows);

        assertEquals(4L, result.resume().lessonId());
        assertEquals(0, result.resume().positionSeconds());
    }

    @Test
    void xongBaiCuoi_vongLaiBaiConDo() {
        List<LessonProgress> rows = List.of(
                progress(l1, 300, 300, true, 1),
                progress(l2, 50, 50, false, 2),
                progress(l3, 100, 90, true, 3),
                progress(l4, 200, 180, true, 4));

        CourseProgressResponse result = ProgressCalculator.calculate(lessons, rows);

        assertEquals(2L, result.resume().lessonId());
        assertEquals(50, result.resume().positionSeconds()); // giu vi tri dang do, khong ve 0
        assertEquals(72, result.percent()); // (300 + 50 + 100 + 200) / 900
    }

    @Test
    void xongHet_100PhanTram_khongCoHocTiep() {
        // Moi bai chi xem 90% van tinh du bai -> ca khoa 100%
        List<LessonProgress> rows = List.of(
                progress(l1, 300, 270, true, 1),
                progress(l2, 300, 270, true, 2),
                progress(l3, 100, 90, true, 3),
                progress(l4, 200, 180, true, 4));

        CourseProgressResponse result = ProgressCalculator.calculate(lessons, rows);

        assertTrue(result.courseCompleted());
        assertEquals(100, result.percent());
        assertEquals(810, result.watchedSeconds()); // thoi gian xem THAT van la 810, khong phai 900
        assertNull(result.resume());
    }

    @Test
    void chuaXongHet_khongBaoGioHien100() {
        // Bai dai gan het khoa da xong, con 1 bai 1 giay chua xem -> 99%, khong phai 100%
        Lesson big = lesson(10L, 1, 1000);
        Lesson tiny = lesson(11L, 2, 1);
        List<LessonProgress> rows = List.of(progress(big, 1000, 1000, true, 1));

        CourseProgressResponse result = ProgressCalculator.calculate(List.of(big, tiny), rows);

        assertEquals(99, result.percent());
        assertFalse(result.courseCompleted());
    }

    @Test
    void watchedVuotThoiLuong_biKepLai() {
        // Du lieu cu/loi: watched lon hon thoi luong bai -> khong duoc tinh qua thoi luong
        List<LessonProgress> rows = List.of(progress(l3, 100, 5000, false, 1));

        CourseProgressResponse result = ProgressCalculator.calculate(lessons, rows);

        assertEquals(100, result.watchedSeconds());
    }

    @Test
    void khoaKhongCoThoiLuong_tinhTheoSoBai() {
        Lesson a = lesson(20L, 1, null);
        Lesson b = lesson(21L, 2, 0);
        List<LessonProgress> rows = List.of(progress(a, 0, 0, true, 1));

        CourseProgressResponse result = ProgressCalculator.calculate(List.of(a, b), rows);

        assertEquals(50, result.percent()); // 1 / 2 bai
        assertEquals(21L, result.resume().lessonId());
    }

    @Test
    void khoaChuaCoBai_khongLoi() {
        CourseProgressResponse result = ProgressCalculator.calculate(List.of(), List.of());

        assertEquals(0, result.percent());
        assertFalse(result.courseCompleted());
        assertNull(result.resume());
    }

    // ===== Bai mo khoa bai kiem tra (hoc lan luot) =====
    // Cong don: l1 300 = 33%, l2 600 = 66%, l3 700 = 77%, l4 900 = 100%

    @Test
    void moKhoa_50PhanTram_sauBai2() {
        assertEquals(2L, ProgressCalculator.unlockLessonId(lessons, 50)); // 33% < 50 <= 66%
    }

    @Test
    void moKhoa_dungMoc33_sauBai1_vaMoc34_sauBai2() {
        assertEquals(1L, ProgressCalculator.unlockLessonId(lessons, 33));
        assertEquals(2L, ProgressCalculator.unlockLessonId(lessons, 34));
    }

    @Test
    void moKhoa_100PhanTram_phaiXongBaiCuoi() {
        assertEquals(4L, ProgressCalculator.unlockLessonId(lessons, 100));
    }

    @Test
    void moKhoa_99PhanTram_vanPhaiXongBaiCuoi_viChuaXongHetToiDa99() {
        // l3 xong = 77%; bai cuoi moi dat 100 -> 99% cung chi mo sau bai 4
        assertEquals(4L, ProgressCalculator.unlockLessonId(lessons, 99));
    }

    @Test
    void moKhoa_khongYeuCau_hoacKhoaRong_null() {
        assertNull(ProgressCalculator.unlockLessonId(lessons, 0));
        assertNull(ProgressCalculator.unlockLessonId(List.of(), 50));
    }

    @Test
    void moKhoa_khoaChuaCoThoiLuong_tinhTheoSoBai() {
        List<Lesson> noDuration = List.of(lesson(1L, 1, null), lesson(2L, 2, null), lesson(3L, 3, null), lesson(4L, 4, null));
        assertEquals(2L, ProgressCalculator.unlockLessonId(noDuration, 50)); // 2/4 bai = 50%
    }
}
