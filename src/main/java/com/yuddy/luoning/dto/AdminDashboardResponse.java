package com.yuddy.luoning.dto;

import java.util.List;
import java.util.Map;

import com.yuddy.luoning.dto.InstructorDashboardResponse.MonthlyRevenue;
import com.yuddy.luoning.entity.CourseStatus;
import com.yuddy.luoning.entity.Role;

// Dashboard admin (AD1). Map theo enum: du moi vai tro / trang thai (khong co ai thi 0), FE khoi phai doan
public record AdminDashboardResponse(
        Users users,
        Map<CourseStatus, Long> courses,
        Learning learning,
        List<MonthlyRevenue> monthly,
        List<TopCourse> topCourses,
        List<TopInstructor> topInstructors) {

    public record Users(Map<Role, Long> byRole, long total, long locked, long active24h, long new30Days) {
    }

    // revenue: tong tien hoc vien da tra cho cac khoa (khoa mien phi = 0)
    public record Learning(long enrollments, long newEnrollments30Days, double revenue) {
    }

    public record TopCourse(Long courseId, String title, String instructorName, long students, double revenue) {
    }

    public record TopInstructor(Long instructorId, String fullName, String avatarUrl, double revenue, long students,
            long courses) {
    }
}
