package com.yuddy.luoning.repository;

import com.yuddy.luoning.entity.Lesson;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface LessonRepository extends JpaRepository<Lesson, Long> {

    // Gui duyet khoa hoc: phai co it nhat 1 bai
    boolean existsByCourseId(Long courseId);

    List<Lesson> findByCourseIdOrderByOrderIndexAsc(Long courseId);

    // Bai cua NHIEU khoa trong 1 cau SQL (trang "Khoa hoc cua toi"), van theo thu tu bai
    List<Lesson> findByCourseIdInOrderByOrderIndexAsc(Collection<Long> courseIds);

    Optional<Lesson> findTopByCourseIdOrderByOrderIndexDesc(Long courseId);

    Optional<Lesson> findByIdAndCourseId(Long id, Long courseId);

    interface LessonStatsView {
        Long getCourseId();

        Long getLessonCount();

        Long getTotalDurationSeconds();
    }

    // 1 cau SQL cho CA trang khoa hoc (thay vi moi khoa 1 cau -> N+1).
    // coalesce: bai chua co video thi durationSeconds = null, sum(null) = null -> doi thanh 0
    @Query("""
            select l.course.id as courseId,
                   count(l) as lessonCount,
                   coalesce(sum(l.durationSeconds), 0) as totalDurationSeconds
            from Lesson l
            where l.course.id in :courseIds
            group by l.course.id
            """)
    List<LessonStatsView> statsByCourseIds(@Param("courseIds") Collection<Long> courseIds);

}
