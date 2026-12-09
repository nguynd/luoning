package com.yuddy.luoning.service;

import com.yuddy.luoning.dto.ExamAttemptResponse;
import com.yuddy.luoning.dto.ExamOverviewResponse;
import com.yuddy.luoning.dto.ExamQuestionResponse;
import com.yuddy.luoning.dto.ExamResultResponse;
import com.yuddy.luoning.dto.ExamReviewResponse;
import com.yuddy.luoning.entity.AttemptQuestion;
import com.yuddy.luoning.entity.Enrollment;
import com.yuddy.luoning.entity.ExamAttempt;
import com.yuddy.luoning.entity.ExamConfig;
import com.yuddy.luoning.entity.ExamType;
import com.yuddy.luoning.entity.Lesson;
import com.yuddy.luoning.entity.LessonProgress;
import com.yuddy.luoning.entity.Question;
import com.yuddy.luoning.exception.ApiException;
import com.yuddy.luoning.repository.AttemptQuestionRepository;
import com.yuddy.luoning.repository.EnrollmentRepository;
import com.yuddy.luoning.repository.ExamAttemptRepository;
import com.yuddy.luoning.repository.ExamConfigRepository;
import com.yuddy.luoning.repository.LessonProgressRepository;
import com.yuddy.luoning.repository.LessonRepository;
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
    private final LessonRepository lessonRepository;
    private final LessonProgressRepository progressRepository;

    public ExamAttemptService(ExamAttemptRepository examAttemptRepository,
            AttemptQuestionRepository attemptQuestionRepository,
            ExamConfigRepository examConfigRepository,
            QuestionRepository questionRepository,
            EnrollmentRepository enrollmentRepository,
            LessonRepository lessonRepository,
            LessonProgressRepository progressRepository) {
        this.examAttemptRepository = examAttemptRepository;
        this.attemptQuestionRepository = attemptQuestionRepository;
        this.examConfigRepository = examConfigRepository;
        this.questionRepository = questionRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.lessonRepository = lessonRepository;
        this.progressRepository = progressRepository;
    }

    // Luot dang lam -> tra lai luot do (F5, mat mang). Luot cu da xong -> mo luot moi (lam lai).
    @Transactional
    public ExamAttemptResponse startExam(Long courseId, ExamType examType, Long userId) {
        if (examType == ExamType.BOTH) {
            throw ApiException.badRequest("Loại đề chỉ được là MIDTERM hoặc FINAL");
        }

        // Lay enrollment theo chinh nguoi goi (tu token) -> khong the thi ho nguoi khac
        Enrollment enrollment = enrollmentRepository.findByUserIdAndCourseId(userId, courseId)
                .orElseThrow(() -> ApiException.forbidden("Bạn chưa đăng ký khóa học này"));

        // Kiem tra luot cu TRUOC khi kiem tra de mo: giang vien dong de giua chung
        // thi hoc vien dang lam van vao lai duoc
        Optional<ExamAttempt> latest = findLatest(enrollment.getId(), examType);
        if (latest.isPresent() && !latest.get().isSubmitted()) {
            ExamAttempt attempt = latest.get();
            if (!attempt.isExpired()) {
                return new ExamAttemptResponse(attempt,
                        attemptQuestionRepository.findByAttemptIdOrderByPositionAsc(attempt.getId()));
            }
            // Luot cu het gio ma chua nop: cham theo dap an da luu roi moi mo luot moi.
            // Khong nem exception sau buoc nay nen diem duoc commit.
            grade(attempt);
        }

        ExamConfig config = examConfigRepository.findByCourseIdAndExamType(courseId, examType)
                .filter(ExamConfig::isOpen)
                .orElseThrow(() -> ApiException.conflict("Đề thi chưa mở"));

        // Dieu kien tien do: chi chan luot MOI. Luot dang lam do da tra ve o tren (tien do chi tang,
        // va giang vien tang yeu cau giua chung cung khong duoc lam mat bai dang lam)
        int progress = progressPercent(enrollment);
        if (progress < config.getMinProgressPercent()) {
            throw ApiException.conflict("Bạn cần học tối thiểu " + config.getMinProgressPercent()
                    + "% khóa học để làm đề này (hiện tại " + progress + "%)");
        }

        List<Question> picked = pickQuestions(courseId, examType, config);

        // Hai request cung luc deu tinh ra cung so -> request sau vi pham unique -> 409
        int nextNumber = latest.map(a -> a.getAttemptNumber() + 1).orElse(1);
        ExamAttempt attempt = examAttemptRepository.save(
                new ExamAttempt(enrollment, examType, nextNumber, config.getDurationMinutes(), picked.size()));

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
            throw ApiException.conflict("Bài thi đã nộp, không thể sửa đáp án");
        }
        if (Instant.now().isAfter(attempt.getDeadline().plusSeconds(GRACE_SECONDS))) {
            throw ApiException.conflict("Đã hết giờ làm bài");
        }

        AttemptQuestion question = attemptQuestionRepository.findByIdAndAttemptId(questionId, attempt.getId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy câu hỏi trong bài thi"));
        question.setSelectedAnswers(normalize(selected, question)); // dirty checking tu UPDATE
        return new ExamQuestionResponse(question);
    }

    // Nop bai. Het gio van nop duoc: cham theo cac dap an da luu (khong nhan dap an moi)
    @Transactional
    public ExamResultResponse submit(Long courseId, ExamType examType, Long userId) {
        ExamAttempt attempt = findMyAttempt(courseId, examType, userId);
        if (attempt.isSubmitted()) {
            throw ApiException.conflict("Bạn đã nộp bài đề này");
        }
        grade(attempt);
        return new ExamResultResponse(attempt);
    }

    // Xem lai bai da nop: diem + tung cau (da chon gi, dung/sai, dap an dung).
    // Chi tra ve SAU KHI nop: dang lam ma lo dap an thi bai thi vo nghia.
    @Transactional
    public ExamReviewResponse getResult(Long courseId, ExamType examType, Long userId) {
        ExamAttempt attempt = findMyAttempt(courseId, examType, userId);
        if (!attempt.isSubmitted()) {
            if (!attempt.isExpired()) {
                throw ApiException.conflict("Bạn chưa nộp bài");
            }
            // Het gio ma khong nop (dong trinh duyet...): cham luon theo cac dap an da luu
            grade(attempt);
        }
        return new ExamReviewResponse(attempt,
                attemptQuestionRepository.findByAttemptIdOrderByPositionAsc(attempt.getId()));
    }

    // Trang thai ca 2 de cua hoc vien trong khoa; khong tao luot thi nao
    @Transactional
    public List<ExamOverviewResponse> getMyExams(Long courseId, Long userId) {
        Enrollment enrollment = enrollmentRepository.findByUserIdAndCourseId(userId, courseId)
                .orElseThrow(() -> ApiException.forbidden("Bạn chưa đăng ký khóa học này"));

        // Doc danh sach bai 1 lan, dung chung cho ca 2 de (tien do + bai mo khoa)
        List<Lesson> lessons = lessonRepository.findByCourseIdOrderByOrderIndexAsc(courseId);
        int progress = progressPercent(enrollment, lessons);
        List<ExamOverviewResponse> result = new ArrayList<>();
        for (ExamType type : List.of(ExamType.MIDTERM, ExamType.FINAL)) {
            ExamConfig config = examConfigRepository.findByCourseIdAndExamType(courseId, type).orElse(null);
            ExamAttempt attempt = findLatest(enrollment.getId(), type).orElse(null);
            if (attempt != null && !attempt.isSubmitted() && attempt.isExpired()) {
                grade(attempt);
            }
            int attemptCount = (int) examAttemptRepository.countByEnrollmentIdAndExamType(enrollment.getId(), type);
            result.add(ExamOverviewResponse.of(type, config, attempt, attemptCount, enrollment.getScore(type), progress,
                    config != null ? ProgressCalculator.unlockLessonId(lessons, config.getMinProgressPercent()) : null));
        }
        return result;
    }

    // Cham cac luot het gio ma chua nop cua ca khoa (dung khi giang vien xem bang diem).
    // Khong co @Transactional rieng: chay trong transaction cua noi goi.
    public void gradeExpiredAttempts(Long courseId) {
        for (ExamAttempt attempt : examAttemptRepository
                .findByEnrollmentCourseIdAndSubmittedAtIsNullAndDeadlineBefore(courseId, Instant.now())) {
            grade(attempt);
        }
    }

    // Luot MOI NHAT cua (nguoi goi tu token, khoa, loai de) -> URL khong co attemptId, khong the IDOR
    private ExamAttempt findMyAttempt(Long courseId, ExamType examType, Long userId) {
        Enrollment enrollment = enrollmentRepository.findByUserIdAndCourseId(userId, courseId)
                .orElseThrow(() -> ApiException.forbidden("Bạn chưa đăng ký khóa học này"));
        return findLatest(enrollment.getId(), examType)
                .orElseThrow(() -> ApiException.notFound("Bạn chưa bắt đầu đề thi này"));
    }

    private Optional<ExamAttempt> findLatest(Long enrollmentId, ExamType examType) {
        return examAttemptRepository.findTopByEnrollmentIdAndExamTypeOrderByAttemptNumberDesc(enrollmentId, examType);
    }

    // ["c", "A"] -> "AC"; [] -> null (bo trong). Chu cai phai co trong cau; cau 1 dap an chi chon 1.
    private String normalize(List<String> selected, AttemptQuestion question) {
        int optionCount = question.getOptions().size();
        TreeSet<Character> letters = new TreeSet<>();
        for (String value : selected) {
            if (value == null || value.trim().length() != 1) {
                throw ApiException.badRequest("Mỗi đáp án là một chữ cái, ví dụ A");
            }
            char letter = Character.toUpperCase(value.trim().charAt(0));
            int index = LETTERS.indexOf(letter);
            if (index < 0 || index >= optionCount) {
                throw ApiException.badRequest("Đáp án " + letter + " không tồn tại trong câu này");
            }
            letters.add(letter);
        }
        if (!question.isMultipleChoice() && letters.size() > 1) {
            throw ApiException.badRequest("Câu này chỉ được chọn 1 đáp án");
        }
        if (letters.isEmpty()) {
            return null;
        }
        StringBuilder sb = new StringBuilder();
        letters.forEach(sb::append);
        return sb.toString();
    }

    // % tien do hoc cua hoc vien, tinh GIONG HET trang "Khoa hoc cua toi" (ProgressCalculator)
    private int progressPercent(Enrollment enrollment) {
        return progressPercent(enrollment,
                lessonRepository.findByCourseIdOrderByOrderIndexAsc(enrollment.getCourse().getId()));
    }

    private int progressPercent(Enrollment enrollment, List<Lesson> lessons) {
        List<LessonProgress> rows = progressRepository.findByEnrollmentId(enrollment.getId());
        return ProgressCalculator.calculate(lessons, rows).percent();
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

        // Enrollment giu DIEM CAO NHAT qua cac lan lam (bang diem buoc 5.8)
        Enrollment enrollment = attempt.getEnrollment();
        Double best = enrollment.getScore(attempt.getExamType());
        if (best == null || score > best) {
            enrollment.setScore(attempt.getExamType(), score);
        }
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
                throw ApiException.conflict("Ngân hàng không đủ câu hỏi mức độ " + level
                        + ", vui lòng liên hệ giảng viên");
            }
            Collections.shuffle(pool);
            picked.addAll(pool.subList(0, need));
        }

        // Neu khong tron lan nua, de luon la: het cau muc 1, roi muc 2, roi muc 3
        Collections.shuffle(picked);
        return picked;
    }
}
