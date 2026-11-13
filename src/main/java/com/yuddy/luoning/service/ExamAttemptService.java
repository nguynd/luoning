package com.yuddy.luoning.service;

import com.yuddy.luoning.dto.ExamAttemptResponse;
import com.yuddy.luoning.entity.AttemptQuestion;
import com.yuddy.luoning.entity.Enrollment;
import com.yuddy.luoning.entity.ExamAttempt;
import com.yuddy.luoning.entity.ExamConfig;
import com.yuddy.luoning.entity.ExamType;
import com.yuddy.luoning.entity.Question;
import com.yuddy.luoning.exception.ApiException;
import com.yuddy.luoning.repository.AttemptQuestionRepository;
import com.yuddy.luoning.repository.EnrollmentRepository;
import com.yuddy.luoning.repository.ExamAttemptRepository;
import com.yuddy.luoning.repository.ExamConfigRepository;
import com.yuddy.luoning.repository.QuestionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

// Hoc vien lam bai thi: bat dau (sinh de), nop bai va xem ket qua o cac buoc sau
@Service
public class ExamAttemptService {

    private static final int LEVELS = 3;

    private final ExamAttemptRepository examAttemptRepository;
    private final AttemptQuestionRepository attemptQuestionRepository;
    private final ExamConfigRepository examConfigRepository;
    private final QuestionRepository questionRepository;
    private final EnrollmentRepository enrollmentRepository;

    public ExamAttemptService(ExamAttemptRepository examAttemptRepository,
            AttemptQuestionRepository attemptQuestionRepository,
            ExamConfigRepository examConfigRepository,
            QuestionRepository questionRepository,
            EnrollmentRepository enrollmentRepository) {
        this.examAttemptRepository = examAttemptRepository;
        this.attemptQuestionRepository = attemptQuestionRepository;
        this.examConfigRepository = examConfigRepository;
        this.questionRepository = questionRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    // Goi lai nhieu lan (F5, mat mang) van tra ve cung mot luot thi dang lam -> idempotent
    @Transactional
    public ExamAttemptResponse startExam(Long courseId, ExamType examType, Long userId) {
        if (examType == ExamType.BOTH) {
            throw ApiException.badRequest("Loai de chi duoc la MIDTERM hoac FINAL");
        }

        // Lay enrollment theo chinh nguoi goi (tu token) -> khong the thi ho nguoi khac
        Enrollment enrollment = enrollmentRepository.findByUserIdAndCourseId(userId, courseId)
                .orElseThrow(() -> ApiException.forbidden("Ban chua dang ky khoa hoc nay"));

        // Kiem tra luot cu TRUOC khi kiem tra de mo: giang vien dong de giua chung
        // thi hoc vien dang lam van vao lai duoc
        Optional<ExamAttempt> existing = examAttemptRepository
                .findByEnrollmentIdAndExamType(enrollment.getId(), examType);
        if (existing.isPresent()) {
            ExamAttempt attempt = existing.get();
            if (attempt.isSubmitted() || attempt.isExpired()) {
                throw ApiException.conflict("Ban da thi de nay");
            }
            return new ExamAttemptResponse(attempt,
                    attemptQuestionRepository.findByAttemptIdOrderByPositionAsc(attempt.getId()));
        }

        ExamConfig config = examConfigRepository.findByCourseIdAndExamType(courseId, examType)
                .filter(ExamConfig::isOpen)
                .orElseThrow(() -> ApiException.conflict("De thi chua mo"));

        List<Question> picked = pickQuestions(courseId, examType, config);

        ExamAttempt attempt = examAttemptRepository.save(
                new ExamAttempt(enrollment, examType, config.getDurationMinutes(), picked.size()));

        // Chup lai tung cau theo thu tu da tron; position bat dau tu 1
        List<AttemptQuestion> snapshot = new ArrayList<>();
        for (int i = 0; i < picked.size(); i++) {
            snapshot.add(new AttemptQuestion(attempt, i + 1, picked.get(i)));
        }
        attemptQuestionRepository.saveAll(snapshot);

        return new ExamAttemptResponse(attempt, snapshot);
    }

    // Moi muc do: lay het cau phu hop, tron, cat lay du so cau. Sau do tron ca de mot lan nua.
    private List<Question> pickQuestions(Long courseId, ExamType examType, ExamConfig config) {
        List<ExamType> types = List.of(examType, ExamType.BOTH);
        List<Question> picked = new ArrayList<>();

        for (int level = 1; level <= LEVELS; level++) {
            int need = config.getCount(level);
            if (need == 0) {
                continue;
            }
            // Copy sang ArrayList: list repository tra ve co the khong cho sua (shuffle se loi)
            List<Question> pool = new ArrayList<>(
                    questionRepository.findByCourseIdAndDifficultyAndExamTypeIn(courseId, level, types));

            // Giang vien co the da xoa cau hoi sau khi luu cau hinh -> kiem tra lai luc sinh de
            if (pool.size() < need) {
                throw ApiException.conflict("Ngan hang khong du cau hoi muc do " + level
                        + ", vui long lien he giang vien");
            }
            Collections.shuffle(pool);
            picked.addAll(pool.subList(0, need));
        }

        // Neu khong tron lan nua, de luon la: het cau muc 1, roi muc 2, roi muc 3
        Collections.shuffle(picked);
        return picked;
    }
}
