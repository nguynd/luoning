package com.yuddy.luoning.repository;

import java.time.Instant;
import java.util.List;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import com.yuddy.luoning.entity.CourseStatus;
import com.yuddy.luoning.entity.Enrollment;

// Thong ke cho dashboard giang vien (D1). Chi DOC, moi phan 1 cau GROUP BY -> DB tu cong, khong tai tung dong len.
// Doanh thu lay tu enrollments.price_paid: khoa mien phi = 0, khoa tra phi chi co enrollment khi VNPay bao PAID (IPN)
// -> 1 nguon su that duy nhat, khong phai cong rieng bang payments
public interface InstructorDashboardRepository extends Repository<Enrollment, Long> {

    // Moi khoa cua giang vien (ke ca khoa chua ai dang ky: LEFT JOIN -> 0 hoc vien, 0 dong)
    @Query("select c.id as courseId, c.title as title, c.status as status, count(e.id) as students, "
            + "coalesce(sum(e.pricePaid), 0) as revenue "
            + "from Course c left join Enrollment e on e.course = c "
            + "where c.instructor.id = :instructorId "
            + "group by c.id, c.title, c.status order by count(e.id) desc, c.id desc")
    List<CourseStatsView> courseStats(@Param("instructorId") Long instructorId);

    // 1 hoc vien hoc 3 khoa cua giang vien -> tinh 1 nguoi (khac tong luot dang ky)
    @Query("select count(distinct e.user.id) from Enrollment e where e.course.instructor.id = :instructorId")
    long countDistinctStudents(@Param("instructorId") Long instructorId);

    // Doanh thu + luot dang ky theo THANG GIO VIET NAM (dang ky 23h ngay 31/1 gio VN = 16h UTC -> van tinh thang 1).
    // SQL thuan (native) vi JPQL khong co date_trunc / at time zone. Thang khong co dong nao -> service tu dien 0
    @Query(value = "select to_char(date_trunc('month', e.enrolled_at at time zone 'Asia/Ho_Chi_Minh'), 'YYYY-MM') as month, "
            + "coalesce(sum(e.price_paid), 0) as revenue, count(*) as enrollments "
            + "from enrollments e join courses c on c.id = e.course_id "
            + "where c.instructor_id = :instructorId and e.enrolled_at >= :from "
            + "group by 1 order by 1", nativeQuery = true)
    List<MonthlyView> monthlyRevenue(@Param("instructorId") Long instructorId, @Param("from") Instant from);

    // Hoc vien moi trong N ngay gan day (the "+12 trong 30 ngay")
    @Query("select count(e) from Enrollment e where e.course.instructor.id = :instructorId and e.enrolledAt >= :from")
    long countEnrollmentsSince(@Param("instructorId") Long instructorId, @Param("from") Instant from);

    interface CourseStatsView {
        Long getCourseId();

        String getTitle();

        CourseStatus getStatus();

        Long getStudents();

        Double getRevenue();
    }

    interface MonthlyView {
        String getMonth();

        Double getRevenue();

        Long getEnrollments();
    }
}
