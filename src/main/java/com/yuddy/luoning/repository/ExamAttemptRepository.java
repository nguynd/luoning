package com.yuddy.luoning.repository;

import com.yuddy.luoning.entity.ExamAttempt;
import com.yuddy.luoning.entity.ExamType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ExamAttemptRepository extends JpaRepository<ExamAttempt, Long> {

    // Luot thi moi nhat (Top = LIMIT 1, sap theo so lan giam dan)
    Optional<ExamAttempt> findTopByEnrollmentIdAndExamTypeOrderByAttemptNumberDesc(Long enrollmentId, ExamType examType);

    long countByEnrollmentIdAndExamType(Long enrollmentId, ExamType examType);
}
