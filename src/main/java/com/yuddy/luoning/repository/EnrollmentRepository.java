package com.yuddy.luoning.repository;

import com.yuddy.luoning.entity.Enrollment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {

    boolean existsByUserIdAndCourseId(Long userId, Long courseId);

    Optional<Enrollment> findByUserIdAndCourseId(Long userId, Long courseId);

    List<Enrollment> findByUserId(Long userId);

    boolean existsByCourseId(Long courseId);

    // JOIN san user de lay ten/email ma khong bi N+1
    @EntityGraph(attributePaths = "user")
    Page<Enrollment> findByCourseId(Long courseId, Pageable pageable);
}
