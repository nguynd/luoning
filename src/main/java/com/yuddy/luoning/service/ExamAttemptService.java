package com.yuddy.luoning.service;

import com.yuddy.luoning.dto.ExamAttemptResponse;
import com.yuddy.luoning.dto.ExamQuestionResponse;
import com.yuddy.luoning.dto.ExamResultResponse;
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

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.TreeSet;

// Hoc vien lam bai thi: bat dau (sinh de), nop bai va xem ket qua o cac buoc sau
@Service
public class ExamAttemptService {

    private static final int LEVELS = 3;
    private static final String LETTERS = "ABCDEF";
    // Cho phep tre vai giay khi luu dap an (mang cham), tranh mat cau tra loi cuoi cung
    private static final long GRACE_SECONDS = 30;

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
            if (attempt.isSubmitted()) {
                throw ApiException.conflict("Ban da nop bai de nay");
            }
            if (attempt.isExpired()) {
                throw ApiException.conflict("Da het gio lam bai, hay nop bai de xem ket qua");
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

    // Luu dap an tung cau trong luc lam bai: F5 hay mat mang cung khong mat bai
    @Transactional
    public ExamQuestionResponse saveAnswer(Long courseId, ExamType examType, Long questionId,
            List<String> selected, Long userId) {
        ExamAttempt attempt = findMyAttempt(courseId, examType, userId);
        if (attempt.isSubmitted()) {
            throw ApiException.conflict("Bai thi da nop, khong the sua dap an");
        }
        if (Instant.now().isAfter(attempt.getDeadline().plusSeconds(GRACE_SECONDS))) {
            throw ApiException.conflict("Da het gio lam bai");
        }

        AttemptQuestion question = attemptQuestionRepository.findByIdAndAttemptId(questionId, attempt.getId())
                .orElseThrow(() -> ApiException.notFound("Khong tim thay cau hoi trong bai thi"));
        question.setSelectedAnswers(normalize(selected, question)); // dirty checking tu UPDATE
        return new ExamQuestionResponse(question);
    }

    // Nop bai. Het gio van nop duoc: cham theo cac dap an da luu (khong nhan dap an moi)
    @Transactional
    public ExamResultResponse submit(Long courseId, ExamType examType, Long userId) {
        ExamAttempt attempt = findMyAttempt(courseId, examType, userId);
        if (attempt.isSubmitted()) {
            throw ApiException.conflict("Ban da nop bai de nay");
        }
        grade(attempt);
        return new ExamResultResponse(attempt);
    }

    // Tim luot thi theo (nguoi goi tu token, khoa, loai de) -> URL khong co attemptId, khong the IDOR
    private ExamAttempt findMyAttempt(Long courseId, ExamType examType, Long userId) {
        Enrollment enrollment = enrollmentRepository.findByUserIdAndCourseId(userId, courseId)
                .orElseThrow(() -> ApiException.forbidden("Ban chua dang ky khoa hoc nay"));
        return examAttemptRepository.findByEnrollmentIdAndExamType(enrollment.getId(), examType)
                .orElseThrow(() -> ApiException.notFound("Ban chua bat dau de thi nay"));
    }

    // ["c", "A"] -> "AC"; [] -> null (bo trong). Chu cai phai co trong cau; cau 1 dap an chi chon 1.
    private String normalize(List<String> selected, AttemptQuestion question) {
        int optionCount = question.getOptions().size();
        TreeSet<Character> letters = new TreeSet<>();
        for (String value : selected) {
            if (value == null || value.trim().length() != 1) {
                throw ApiException.badRequest("Moi dap an la mot chu cai, vi du A");
            }
            char letter = Character.toUpperCase(value.trim().charAt(0));
            int index = LETTERS.indexOf(letter);
            if (index < 0 || index >= optionCount) {
                throw ApiException.badRequest("Dap an " + letter + " khong ton tai trong cau nay");
            }
            letters.add(letter);
        }
        if (!question.isMultipleChoice() && letters.size() > 1) {
            throw ApiException.badRequest("Cau nay chi duoc chon 1 dap an");
        }
        if (letters.isEmpty()) {
            return null;
        }
        StringBuilder sb = new StringBuilder();
        letters.forEach(sb::append);
        return sb.toString();
    }

    // Dung het moi duoc diem: so sanh nguyen chuoi "AC" voi "AC". Thang 10, lam tron 2 chu so.
    private void grade(ExamAttempt attempt) {
        List<AttemptQuestion> questions = attemptQuestionRepository.findByAttemptIdOrderByPositionAsc(attempt.getId());
        int correct = 0;
        for (AttemptQuestion q : questions) {
            boolean ok = q.getCorrectAnswers().equals(q.getSelectedAnswers()); // bo trong (null) -> sai
            q.setCorrect(ok);
            if (ok) {
                correct++;
            }
        }
        double score = Math.round(correct * 10.0 / attempt.getTotalQuestions() * 100) / 100.0;

        attempt.setCorrectCount(correct);
        attempt.setScore(score);
        // Nop sau han thi ghi nhan thoi diem la han nop
        Instant now = Instant.now();
        attempt.setSubmittedAt(now.isAfter(attempt.getDeadline()) ? attempt.getDeadline() : now);

        // Ghi diem vao enrollment de giang vien xem bang diem (buoc 5.8)
        attempt.getEnrollment().setScore(attempt.getExamType(), score);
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
