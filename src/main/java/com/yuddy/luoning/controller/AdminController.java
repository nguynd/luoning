package com.yuddy.luoning.controller;

import com.yuddy.luoning.dto.AdminDashboardResponse;
import com.yuddy.luoning.dto.CourseResponse;
import com.yuddy.luoning.dto.PageResponse;
import com.yuddy.luoning.dto.RejectCourseRequest;
import com.yuddy.luoning.dto.RegisterRequest;
import com.yuddy.luoning.dto.UserResponse;
import com.yuddy.luoning.entity.CourseStatus;
import com.yuddy.luoning.entity.Role;
import com.yuddy.luoning.service.AdminDashboardService;
import com.yuddy.luoning.service.CourseService;
import com.yuddy.luoning.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

// API chi danh cho admin, duoc chan theo role trong SecurityConfig
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final UserService userService;
    private final CourseService courseService;

    private final AdminDashboardService adminDashboardService;

    public AdminController(UserService userService, CourseService courseService,
            AdminDashboardService adminDashboardService) {
        this.adminDashboardService = adminDashboardService;
        this.userService = userService;
        this.courseService = courseService;
    }

    // Trang tong quan admin: nguoi dung theo vai tro, hoat dong 24h, khoa theo trang thai, luot hoc, tien
    @GetMapping("/dashboard")
    public AdminDashboardResponse getDashboard() {
        return adminDashboardService.getDashboard();
    }

    @PostMapping("/instructors")
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse createInstructor(@Valid @RequestBody RegisterRequest request) {
        return userService.createInstructor(request);
    }

    // GET /api/admin/users, ?role=INSTRUCTOR, ?q=nguyen (tim theo ten hoac email), co the ket hop
    @GetMapping("/users")
    public PageResponse<UserResponse> getUsers(@RequestParam(required = false) Role role,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        return userService.getUsers(role, q, page, size);
    }

    @PutMapping("/users/{id}/lock")
    public UserResponse lockUser(@PathVariable Long id) {
        return userService.setLocked(id, true);
    }

    @PutMapping("/users/{id}/unlock")
    public UserResponse unlockUser(@PathVariable Long id) {
        return userService.setLocked(id, false);
    }

    // ===== Kiem duyet khoa hoc =====

    // GET /api/admin/courses?status=PUBLISHED&q=java&page=0&size=20 - moi khoa hoc (moi trang thai)
    @GetMapping("/courses")
    public PageResponse<CourseResponse> getCourses(@RequestParam(required = false) CourseStatus status,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return courseService.getAllCoursesForAdmin(status, q, page, size);
    }

    // Hang cho duyet, gui truoc hien truoc
    @GetMapping("/courses/pending")
    public PageResponse<CourseResponse> getPendingCourses(@RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return courseService.getPendingCourses(page, size);
    }

    @PutMapping("/courses/{id}/approve")
    public CourseResponse approveCourse(@PathVariable Long id) {
        return courseService.approveCourse(id);
    }

    @PutMapping("/courses/{id}/reject")
    public CourseResponse rejectCourse(@PathVariable Long id, @Valid @RequestBody RejectCourseRequest request) {
        return courseService.rejectCourse(id, request.getReason());
    }

    // Go khoa vi pham dang xuat ban. Body giong tu choi: { "reason": "..." }
    @PutMapping("/courses/{id}/takedown")
    public CourseResponse takeDownCourse(@PathVariable Long id, @Valid @RequestBody RejectCourseRequest request) {
        return courseService.takeDownCourse(id, request.getReason());
    }
}
