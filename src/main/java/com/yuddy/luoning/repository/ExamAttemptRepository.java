package com.yuddy.luoning.repository;

import com.yuddy.luoning.entity.ExamAttempt;
import com.yuddy.luoning.entity.ExamType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ExamAttemptRepository extends JpaRepository<ExamAttempt, Long> {

    Optional<ExamAttempt> findByEnrollmentIdAndExamType(Long enrollmentId, ExamType examType);
}
