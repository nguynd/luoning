package com.yuddy.luoning.service;

import java.time.Duration;
import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.yuddy.luoning.dto.AdminDashboardResponse;
import com.yuddy.luoning.dto.AdminDashboardResponse.Learning;
import com.yuddy.luoning.dto.AdminDashboardResponse.TopCourse;
import com.yuddy.luoning.dto.AdminDashboardResponse.TopInstructor;
import com.yuddy.luoning.dto.AdminDashboardResponse.Users;
import com.yuddy.luoning.dto.InstructorDashboardResponse.MonthlyRevenue;
import com.yuddy.luoning.entity.CourseStatus;
import com.yuddy.luoning.entity.Role;
import com.yuddy.luoning.repository.AdminDashboardRepository;
import com.yuddy.luoning.repository.AdminDashboardRepository.RoleCountView;
import com.yuddy.luoning.repository.InstructorDashboardRepository.MonthlyView;

// Dashboard admin (AD1): nguoi dung, khoa hoc, luot hoc, tien theo thang, top khoa / giang vien.
// Khoang 10 cau SQL dem / GROUP BY, khong tai tung dong len -> nhanh du cho moi lan mo trang
@Service
public class AdminDashboardService {

    private static final ZoneId VIETNAM = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final int MONTHS = 12;
    private static final int TOP = 5;

    private final AdminDashboardRepository repository;

    public AdminDashboardService(AdminDashboardRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public AdminDashboardResponse getDashboard() {
        Instant now = Instant.now();
        Instant days30 = now.minus(Duration.ofDays(30));

        Map<Role, Long> byRole = new EnumMap<>(Role.class);
        for (Role role : Role.values()) {
            byRole.put(role, 0L);
        }
        long locked = 0;
        for (RoleCountView row : repository.countUsersByRole()) {
            byRole.put(row.getRole(), row.getTotal());
            locked += row.getLocked() == null ? 0 : row.getLocked();
        }
        long totalUsers = byRole.values().stream().mapToLong(Long::longValue).sum();
        Users users = new Users(byRole, totalUsers, locked,
                repository.countActiveSince(now.minus(Duration.ofHours(24))), repository.countCreatedSince(days30));

        Map<CourseStatus, Long> courses = new EnumMap<>(CourseStatus.class);
        for (CourseStatus status : CourseStatus.values()) {
            courses.put(status, 0L);
        }
        repository.countCoursesByStatus().forEach(row -> courses.put(row.getStatus(), row.getTotal()));

        Learning learning = new Learning(repository.countEnrollments(), repository.countEnrollmentsSince(days30),
                repository.totalRevenue());

        List<TopCourse> topCourses = repository.topCourses(PageRequest.of(0, TOP)).stream()
                .map(c -> new TopCourse(c.getCourseId(), c.getTitle(), c.getInstructorName(), c.getStudents(),
                        c.getRevenue()))
                .toList();
        List<TopInstructor> topInstructors = repository.topInstructors(PageRequest.of(0, TOP)).stream()
                .map(i -> new TopInstructor(i.getInstructorId(), i.getFullName(),
                        i.getAvatarFileName() == null ? null
                                : "/api/users/" + i.getInstructorId() + "/avatar?v=" + i.getAvatarFileName(),
                        i.getRevenue(), i.getStudents(), i.getCourses()))
                .toList();

        return new AdminDashboardResponse(users, courses, learning, monthly(), topCourses, topInstructors);
    }

    // Du 12 thang (thang trong = 0), giong dashboard giang vien
    private List<MonthlyRevenue> monthly() {
        YearMonth current = YearMonth.now(VIETNAM);
        YearMonth first = current.minusMonths(MONTHS - 1);
        Map<String, MonthlyView> rows = repository.monthlyRevenue(first.atDay(1).atStartOfDay(VIETNAM).toInstant())
                .stream().collect(Collectors.toMap(MonthlyView::getMonth, Function.identity()));
        List<MonthlyRevenue> result = new ArrayList<>(MONTHS);
        for (YearMonth month = first; !month.isAfter(current); month = month.plusMonths(1)) {
            MonthlyView row = rows.get(month.toString());
            result.add(row == null ? new MonthlyRevenue(month.toString(), 0, 0)
                    : new MonthlyRevenue(month.toString(), row.getRevenue(), row.getEnrollments()));
        }
        return result;
    }
}
