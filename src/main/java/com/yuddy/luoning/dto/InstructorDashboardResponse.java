package com.yuddy.luoning.dto;

import java.util.List;

import com.yuddy.luoning.entity.CourseStatus;

// Dashboard giang vien (D1): 4 the so lieu + doanh thu 12 thang + bang tung khoa
public record InstructorDashboardResponse(
        Summary summary,
        List<MonthlyRevenue> monthly,
        List<CourseRow> courses) {

    // averageRating null = chua co danh gia nao (FE hien "Chua co" thay vi 0 sao)
    public record Summary(
            long totalStudents,
            long totalEnrollments,
            long newEnrollments30Days,
            double totalRevenue,
            Double averageRating,
            long reviewCount,
            long publishedCourses,
            long totalCourses) {
    }

    // month: "2026-12" (FE tu doi thanh "T12/2026")
    public record MonthlyRevenue(String month, double revenue, long enrollments) {
    }

    public record CourseRow(
            Long id,
            String title,
            CourseStatus status,
            long students,
            double revenue,
            Double averageRating,
            long reviewCount) {
    }
}
