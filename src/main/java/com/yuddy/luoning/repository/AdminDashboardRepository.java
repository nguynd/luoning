package com.yuddy.luoning.repository;

import java.time.Instant;
import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import com.yuddy.luoning.entity.CourseStatus;
import com.yuddy.luoning.entity.Role;
import com.yuddy.luoning.entity.User;

// Thong ke toan he thong cho dashboard admin (AD1). Chi DOC, moi phan 1 cau GROUP BY / COUNT.
// Tien: cong enrollments.price_paid cua MOI khoa = tong doanh thu cua tat ca giang vien
// (cung nguon voi dashboard giang vien -> 2 trang luon khop nhau)
public interface AdminDashboardRepository extends Repository<User, Long> {

    // So tai khoan theo vai tro, kem so dang bi khoa
    @Query("select u.role as role, count(u) as total, sum(case when u.locked = true then 1 else 0 end) as locked "
            + "from User u group by u.role")
    List<RoleCountView> countUsersByRole();

    @Query("select count(u) from User u where u.lastActiveAt >= :from")
    long countActiveSince(@Param("from") Instant from);

    @Query("select count(u) from User u where u.createdAt >= :from")
    long countCreatedSince(@Param("from") Instant from);

    @Query("select c.status as status, count(c) as total from Course c group by c.status")
    List<StatusCountView> countCoursesByStatus();

    @Query("select count(e) from Enrollment e")
    long countEnrollments();

    @Query("select count(e) from Enrollment e where e.enrolledAt >= :from")
    long countEnrollmentsSince(@Param("from") Instant from);

    @Query("select coalesce(sum(e.pricePaid), 0) from Enrollment e")
    double totalRevenue();

    // Theo THANG GIO VIET NAM, giong dashboard giang vien nhung khong loc theo giang vien
    @Query(value = "select to_char(date_trunc('month', e.enrolled_at at time zone 'Asia/Ho_Chi_Minh'), 'YYYY-MM') as month, "
            + "coalesce(sum(e.price_paid), 0) as revenue, count(*) as enrollments "
            + "from enrollments e where e.enrolled_at >= :from group by 1 order by 1", nativeQuery = true)
    List<InstructorDashboardRepository.MonthlyView> monthlyRevenue(@Param("from") Instant from);

    // Top khoa theo so hoc vien (Pageable chi dung de LIMIT)
    @Query("select c.id as courseId, c.title as title, c.instructor.fullName as instructorName, "
            + "count(e.id) as students, coalesce(sum(e.pricePaid), 0) as revenue "
            + "from Enrollment e join e.course c "
            + "group by c.id, c.title, c.instructor.fullName order by count(e.id) desc, c.id desc")
    List<TopCourseView> topCourses(Pageable limit);

    // Top giang vien theo so hoc vien (khong trung), roi den doanh thu; kem so khoa co nguoi hoc
    @Query("select i.id as instructorId, i.fullName as fullName, i.avatarFileName as avatarFileName, "
            + "coalesce(sum(e.pricePaid), 0) as revenue, count(distinct e.user.id) as students, "
            + "count(distinct c.id) as courses "
            + "from Enrollment e join e.course c join c.instructor i "
            + "group by i.id, i.fullName, i.avatarFileName order by count(distinct e.user.id) desc, coalesce(sum(e.pricePaid), 0) desc")
    List<TopInstructorView> topInstructors(Pageable limit);

    interface RoleCountView {
        Role getRole();

        Long getTotal();

        Long getLocked();
    }

    interface StatusCountView {
        CourseStatus getStatus();

        Long getTotal();
    }

    interface TopCourseView {
        Long getCourseId();

        String getTitle();

        String getInstructorName();

        Long getStudents();

        Double getRevenue();
    }

    interface TopInstructorView {
        Long getInstructorId();

        String getFullName();

        String getAvatarFileName();

        Double getRevenue();

        Long getStudents();

        Long getCourses();
    }
}
