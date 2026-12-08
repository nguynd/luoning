package com.yuddy.luoning.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.yuddy.luoning.entity.Category;
import com.yuddy.luoning.entity.Course;
import com.yuddy.luoning.entity.CourseStatus;

public interface CourseRepository extends JpaRepository<Course, Long> {

    List<Course> findByInstructorIdOrderByIdDesc(Long instructorId);

    // title LIKE %keyword% (khong phan biet hoa thuong);
    @EntityGraph(attributePaths = "instructor")
    Page<Course> findByStatusAndTitleContainingIgnoreCase(CourseStatus status, String keyword, Pageable pageable);

    // Nhu tren + loc theo linh vuc
    @EntityGraph(attributePaths = "instructor")
    Page<Course> findByStatusAndCategoryAndTitleContainingIgnoreCase(
            CourseStatus status, Category category, String keyword, Pageable pageable);

    // ===== Khoa tieu bieu cho trang chu (H1) =====
    // Chi lay ID da xep hang: GROUP BY + nap kem giang vien (JOIN FETCH) trong CUNG cau thi phai GROUP BY ca
    // moi cot cua giang vien -> de loi. Tach 2 buoc: lay ID o day, nap day du bang findByIdIn ben duoi.
    // Pageable o day chi dung de gioi han so dong (LIMIT), khong dem tong.

    // Danh gia cao: chi xep khoa co du so danh gia toi thieu (1 danh gia 5 sao khong duoc vuot 40 danh gia 4,8).
    // Bang diem -> nhieu danh gia hon dung truoc -> khoa moi hon dung truoc
    @Query("select r.course.id from CourseReview r where r.course.status = :status "
            + "group by r.course.id having count(r) >= :minReviews "
            + "order by avg(r.rating) desc, count(r) desc, r.course.id desc")
    List<Long> findTopRatedIds(@Param("status") CourseStatus status, @Param("minReviews") long minReviews,
            Pageable limit);

    // Nhieu hoc vien nhat
    @Query("select e.course.id from Enrollment e where e.course.status = :status "
            + "group by e.course.id order by count(e) desc, e.course.id desc")
    List<Long> findMostPopularIds(@Param("status") CourseStatus status, Pageable limit);

    // Moi ra mat (id tang dan theo thoi gian tao)
    @Query("select c.id from Course c where c.status = :status order by c.id desc")
    List<Long> findNewestIds(@Param("status") CourseStatus status, Pageable limit);

    // Buoc 2: nap cac khoa theo danh sach ID, JOIN san giang vien -> khong N+1 (thu tu tra ve KHONG dam bao)
    @EntityGraph(attributePaths = "instructor")
    List<Course> findByIdIn(Collection<Long> ids);

    // Hang cho duyet cua admin: gui truoc hien truoc
    @EntityGraph(attributePaths = "instructor")
    Page<Course> findByStatusOrderBySubmittedAtAsc(CourseStatus status, Pageable pageable);

    // ===== Admin quan ly moi khoa hoc =====
    // status null = moi trang thai. pattern "%...%" da chu thuong + escape "!" o service.
    // Tim theo ten khoa HOAC ten / email giang vien: admin thuong nho ten nguoi day hon ten khoa
    @EntityGraph(attributePaths = "instructor")
    @Query("""
            select c from Course c
            where (:status is null or c.status = :status)
              and (lower(c.title) like :pattern escape '!'
                   or lower(c.instructor.fullName) like :pattern escape '!'
                   or lower(c.instructor.email) like :pattern escape '!')
            """)
    Page<Course> adminSearch(@Param("status") CourseStatus status, @Param("pattern") String pattern, Pageable pageable);
}
