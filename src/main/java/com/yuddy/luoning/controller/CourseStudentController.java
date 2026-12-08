package com.yuddy.luoning.controller;

import com.yuddy.luoning.dto.CourseStudentResponse;
import com.yuddy.luoning.dto.PageResponse;
import com.yuddy.luoning.security.CurrentUser;
import com.yuddy.luoning.service.CourseStudentService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CourseStudentController {

    private final CourseStudentService courseStudentService;

    public CourseStudentController(CourseStudentService courseStudentService) {
        this.courseStudentService = courseStudentService;
    }

    // GET /api/courses/6/students?q=an&page=0&size=20 (chi giang vien cua khoa; q tim theo ten / email)
    @GetMapping("/api/courses/{courseId}/students")
    public PageResponse<CourseStudentResponse> getStudents(@PathVariable Long courseId,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @AuthenticationPrincipal Jwt jwt) {
        return courseStudentService.getStudents(courseId, q, page, size, CurrentUser.id(jwt));
    }
}
