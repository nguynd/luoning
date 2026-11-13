package com.yuddy.luoning.repository;

import com.yuddy.luoning.entity.AttemptQuestion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AttemptQuestionRepository extends JpaRepository<AttemptQuestion, Long> {

    List<AttemptQuestion> findByAttemptIdOrderByPositionAsc(Long attemptId);

    // Kem attemptId: chi sua duoc cau thuoc luot thi cua chinh minh
    Optional<AttemptQuestion> findByIdAndAttemptId(Long id, Long attemptId);
}
