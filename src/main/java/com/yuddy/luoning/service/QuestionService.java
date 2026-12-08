package com.yuddy.luoning.service;

import com.yuddy.luoning.dto.QuestionRequest;
import com.yuddy.luoning.dto.QuestionResponse;
import com.yuddy.luoning.entity.Question;
import com.yuddy.luoning.exception.ApiException;
import com.yuddy.luoning.repository.QuestionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.TreeSet;

// Xem, sua, xoa cau hoi trong ngan hang; import nam o QuestionImportService
@Service
public class QuestionService {

    private static final String LETTERS = "ABCDEF";

    private final QuestionRepository questionRepository;
    private final CourseService courseService;

    public QuestionService(QuestionRepository questionRepository, CourseService courseService) {
        this.questionRepository = questionRepository;
        this.courseService = courseService;
    }

    @Transactional(readOnly = true)
    public List<QuestionResponse> getQuestions(Long courseId, Long userId) {
        courseService.findOwnedCourse(courseId, userId); // 404 / 403
        return questionRepository.findByCourseIdOrderByCodeAsc(courseId).stream()
                .map(QuestionResponse::new)
                .toList();
    }

    // Sua 1 cau (vd. hoc vien bao sai dap an). Bai thi DA NOP khong doi diem: AttemptQuestion la ban chup
    // luc lam bai -> sua o day chi anh huong cac de tao SAU nay
    @Transactional
    public QuestionResponse updateQuestion(Long courseId, Long questionId, QuestionRequest request, Long userId) {
        courseService.findOwnedCourse(courseId, userId);
        Question question = questionRepository.findByIdAndCourseId(questionId, courseId)
                .orElseThrow(() -> ApiException.notFound("Khong tim thay cau hoi"));

        List<String> options = new ArrayList<>();
        for (int i = 0; i < request.options().size(); i++) {
            String option = request.options().get(i) == null ? "" : request.options().get(i).trim();
            if (option.isEmpty()) {
                throw ApiException.badRequest("Dap an " + LETTERS.charAt(i) + " khong duoc de trong");
            }
            if (option.length() > 1000) {
                throw ApiException.badRequest("Dap an " + LETTERS.charAt(i) + " toi da 1000 ky tu");
            }
            options.add(option);
        }

        String answers = normalizeAnswers(request.correctAnswers(), options.size());
        if (!request.multipleChoice() && answers.length() != 1) {
            throw ApiException.badRequest("Cau mot dap an chi duoc co 1 dap an dung");
        }

        question.setContent(request.content().trim());
        question.setOptions(options);
        question.setMultipleChoice(request.multipleChoice());
        question.setCorrectAnswers(answers);
        question.setDifficulty(request.difficulty());
        question.setExamType(request.examType());
        return new QuestionResponse(question);
    }

    // "ca" -> "AC": chu A-F, khong lap, moi chu phai ung voi 1 dap an co that
    private String normalizeAnswers(String raw, int optionCount) {
        TreeSet<Character> letters = new TreeSet<>(); // tu sap xep A..F
        for (char c : raw.toUpperCase().replace(" ", "").toCharArray()) {
            int index = LETTERS.indexOf(c);
            if (index < 0 || index >= optionCount) {
                throw ApiException.badRequest("Dap an dung '" + c + "' khong ung voi dap an nao (chi co A-"
                        + LETTERS.charAt(optionCount - 1) + ")");
            }
            if (!letters.add(c)) {
                throw ApiException.badRequest("Dap an dung " + c + " bi lap");
            }
        }
        StringBuilder sb = new StringBuilder();
        letters.forEach(sb::append);
        return sb.toString();
    }

    // Bai thi luu ban chup cau hoi, nen xoa cau hoi khong lam hong bai thi cu
    @Transactional
    public void deleteQuestion(Long courseId, Long questionId, Long userId) {
        courseService.findOwnedCourse(courseId, userId);
        Question question = questionRepository.findByIdAndCourseId(questionId, courseId)
                .orElseThrow(() -> ApiException.notFound("Khong tim thay cau hoi"));
        questionRepository.delete(question);
    }

    // Xoa CA ngan hang cua khoa trong 1 cau DELETE (vd. nhap nham file, muon nhap lai tu dau).
    // Bai thi cu van con (ban chup). Tra ve so cau da xoa
    @Transactional
    public int deleteAllQuestions(Long courseId, Long userId) {
        courseService.findOwnedCourse(courseId, userId);
        return questionRepository.deleteByCourseId(courseId);
    }
}
