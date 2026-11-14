package com.yuddy.luoning.repository;

import com.yuddy.luoning.entity.ExamAttempt;
import com.yuddy.luoning.entity.ExamType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ExamAttemptRepository extends JpaRepository<ExamAttempt, Long> {

    // Luot thi moi nhat (Top = LIMIT 1, sap theo so lan giam dan)
    Optional<ExamAttempt> findTopByEnrollmentIdAndExamTypeOrderByAttemptNumberDesc(Long enrollmentId, ExamType examType);

    long countByEnrollmentIdAndExamType(Long enrollmentId, ExamType examType);

    // Cac luot het gio ma chua nop cua mot khoa (di qua enrollment -> course)
    List<ExamAttempt> findByEnrollmentCourseIdAndSubmittedAtIsNullAndDeadlineBefore(Long courseId, Instant now);

    // Mot dong ket qua cua cau GROUP BY ben duoi; Spring tu map theo ten alias (as ...)
    interface AttemptCountView {
        Long getEnrollmentId();

        ExamType getExamType();

        Long getTotal();
    }

    // JPQL: viet theo ten entity/thuoc tinh Java, khong phai ten bang/cot
    @Query("""
            select a.enrollment.id as enrollmentId, a.examType as examType, count(a) as total
            from ExamAttempt a
            where a.enrollment.id in :ids
            group by a.enrollment.id, a.examType
            """)
    List<AttemptCountView> countByEnrollmentIds(@Param("ids") Collection<Long> ids);
}
