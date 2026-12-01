package com.yuddy.luoning.repository;

import com.yuddy.luoning.entity.CourseReview;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface CourseReviewRepository extends JpaRepository<CourseReview, Long> {

    // Danh sach cong khai: JOIN san nguoi viet de lay ten -> khong N+1
    @EntityGraph(attributePaths = "user")
    Page<CourseReview> findByCourseId(Long courseId, Pageable pageable);

    Optional<CourseReview> findByCourseIdAndUserId(Long courseId, Long userId);

    // So danh gia theo tung muc sao trong 1 cau SQL: [[5, 12], [4, 3], ...]
    // -> tinh duoc ca diem trung binh, tong so va bieu do phan bo
    @Query("select r.rating, count(r) from CourseReview r where r.course.id = :courseId group by r.rating")
    List<Object[]> countByRating(@Param("courseId") Long courseId);

    interface RatingView {
        Long getCourseId();

        Double getAverage();

        Long getReviewCount();
    }

    // Trang chu: diem trung binh + so danh gia cua CA TRANG khoa hoc trong 1 cau SQL (giong dem hoc vien)
    @Query("select r.course.id as courseId, avg(r.rating) as average, count(r) as reviewCount "
            + "from CourseReview r where r.course.id in :courseIds group by r.course.id")
    List<RatingView> ratingByCourseIds(@Param("courseIds") Collection<Long> courseIds);

    // Xoa khoa hoc: xoa ca danh gia (cau 113 - them bang con cua Course thi phai sua deleteCourse)
    @Modifying
    @Query("delete from CourseReview r where r.course.id = :courseId")
    int deleteByCourseId(@Param("courseId") Long courseId);
}
