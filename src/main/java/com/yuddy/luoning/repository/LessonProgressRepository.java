package com.yuddy.luoning.repository;

import com.yuddy.luoning.entity.LessonProgress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface LessonProgressRepository extends JpaRepository<LessonProgress, Long> {

    Optional<LessonProgress> findByEnrollmentIdAndLessonId(Long enrollmentId, Long lessonId);

    // Toan bo tien do cua 1 hoc vien trong 1 khoa (1 cau SQL)
    List<LessonProgress> findByEnrollmentId(Long enrollmentId);

    // Tien do cua NHIEU enrollment trong 1 cau SQL
    List<LessonProgress> findByEnrollmentIdIn(Collection<Long> enrollmentIds);

    // Xoa bai giang -> xoa tien do cua bai do truoc (neu khong khoa ngoai chan xoa bai).
    // 1 cau DELETE cho tat ca hoc vien, khong tai tung dong len roi xoa
    @Modifying
    @Query("delete from LessonProgress p where p.lesson.id = :lessonId")
    int deleteByLessonId(@Param("lessonId") Long lessonId);
}
