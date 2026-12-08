package com.yuddy.luoning.controller;

import com.yuddy.luoning.dto.CourseResponse;
import com.yuddy.luoning.dto.InstructorDashboardResponse;
import com.yuddy.luoning.security.CurrentUser;
import com.yuddy.luoning.service.CourseService;
import com.yuddy.luoning.service.InstructorDashboardService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// API chi danh cho giang vien, duoc chan theo role trong SecurityConfig
@RestController
@RequestMapping("/api/instructor")
public class InstructorController {

    private final CourseService courseService;
    private final InstructorDashboardService dashboardService;

    public InstructorController(CourseService courseService, InstructorDashboardService dashboardService) {
        this.courseService = courseService;
        this.dashboardService = dashboardService;
    }

    // Trang dau tien cua giang vien (D1): so lieu cua CHINH MINH (id lay tu token, khong nhan tham so)
    @GetMapping("/dashboard")
    public InstructorDashboardResponse getDashboard(@AuthenticationPrincipal Jwt jwt) {
        return dashboardService.getDashboard(CurrentUser.id(jwt));
    }

    @GetMapping("/courses")
    public List<CourseResponse> getMyCourses(@AuthenticationPrincipal Jwt jwt) {
        return courseService.getMyCourses(CurrentUser.id(jwt));
    }
}
