package com.yuddy.luoning.service;

import com.yuddy.luoning.dto.CourseAnswerRequest;
import com.yuddy.luoning.dto.CourseAnswerResponse;
import com.yuddy.luoning.dto.CourseQuestionDetailResponse;
import com.yuddy.luoning.dto.CourseQuestionRequest;
import com.yuddy.luoning.dto.CourseQuestionResponse;
import com.yuddy.luoning.dto.PageResponse;
import com.yuddy.luoning.entity.Course;
import com.yuddy.luoning.entity.CourseAnswer;
import com.yuddy.luoning.entity.CourseQuestion;
import com.yuddy.luoning.entity.Lesson;
import com.yuddy.luoning.exception.ApiException;
import com.yuddy.luoning.repository.CourseAnswerRepository;
import com.yuddy.luoning.repository.CourseQuestionRepository;
import com.yuddy.luoning.repository.EnrollmentRepository;
import com.yuddy.luoning.repository.LessonRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

// Hoi dap cua khoa hoc (Q1). Chi "nguoi trong lop" moi xem / hoi / tra loi:
// hoc vien da dang ky, giang vien cua khoa, admin (giong quyen xem day du bai hoc).
// Khac danh gia (cong khai): hoi dap la noi dung ben trong khoa hoc, chi danh cho nguoi da mua
@Service
public class CourseQuestionService {

    private final CourseQuestionRepository questionRepository;
    private final CourseAnswerRepository answerRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final LessonRepository lessonRepository;
    private final CourseService courseService;
    private final UserService userService;

    public CourseQuestionService(CourseQuestionRepository questionRepository,
            CourseAnswerRepository answerRepository,
            EnrollmentRepository enrollmentRepository,
            LessonRepository lessonRepository,
            CourseService courseService,
            UserService userService) {
        this.questionRepository = questionRepository;
        this.answerRepository = answerRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.lessonRepository = lessonRepository;
        this.courseService = courseService;
        this.userService = userService;
    }

    // GET /qna?lessonId=19&q=jwt&page=0&size=10 - moi nhat truoc
    @Transactional(readOnly = true)
    public PageResponse<CourseQuestionResponse> getQuestions(Long courseId, Long lessonId, String keyword,
            int page, int size, Long userId) {
        Course course = requireMember(courseId, userId);
        String trimmed = keyword == null ? "" : keyword.trim().toLowerCase(Locale.ROOT);
        // Tu khoa co san % hoac _ (ky tu dac biet cua LIKE) chi lam ket qua rong hon, khong nguy hiem:
        // tham so van duoc bind (khong noi chuoi SQL) -> khong SQL injection (cau 164)
        String pattern = "%" + trimmed + "%";
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, 50),
                Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "id")));
        Long instructorId = course.getInstructor().getId();
        return new PageResponse<>(questionRepository.search(courseId, lessonId, pattern, pageable)
                .map(q -> new CourseQuestionResponse(q, instructorId)));
    }

    @Transactional
    public CourseQuestionResponse askQuestion(Long courseId, CourseQuestionRequest request, Long userId) {
        Course course = requireMember(courseId, userId);
        Lesson lesson = null;
        if (request.lessonId() != null) {
            // Bai phai thuoc dung khoa nay (khong gan cau hoi vao bai cua khoa khac)
            lesson = lessonRepository.findByIdAndCourseId(request.lessonId(), courseId)
                    .orElseThrow(() -> ApiException.badRequest("Bai giang khong thuoc khoa hoc nay"));
        }
        CourseQuestion question = new CourseQuestion(course, lesson, userService.getById(userId),
                request.title().trim(), request.body().trim());
        return new CourseQuestionResponse(questionRepository.save(question), course.getInstructor().getId());
    }

    // Mo 1 cau hoi: noi dung + moi tra loi (cu truoc, moi sau)
    @Transactional(readOnly = true)
    public CourseQuestionDetailResponse getQuestion(Long courseId, Long questionId, Long userId) {
        Course course = requireMember(courseId, userId);
        CourseQuestion question = findQuestion(courseId, questionId);
        Long instructorId = course.getInstructor().getId();
        return new CourseQuestionDetailResponse(new CourseQuestionResponse(question, instructorId),
                answerRepository.findByQuestionIdOrderByCreatedAtAscIdAsc(questionId).stream()
                        .map(a -> new CourseAnswerResponse(a, instructorId)).toList());
    }

    // Ai trong lop cung tra loi duoc (hoc vien giup nhau, giong Udemy), khong chi giang vien
    @Transactional
    public CourseAnswerResponse answer(Long courseId, Long questionId, CourseAnswerRequest request, Long userId) {
        Course course = requireMember(courseId, userId);
        CourseQuestion question = findQuestion(courseId, questionId);
        CourseAnswer answer = answerRepository.save(
                new CourseAnswer(question, userService.getById(userId), request.body().trim()));
        questionRepository.addAnswerCount(questionId, 1);
        return new CourseAnswerResponse(answer, course.getInstructor().getId());
    }

    // Danh dau "da giai dap": nguoi hoi (biet minh het vuong chua) hoac giang vien / admin
    @Transactional
    public CourseQuestionResponse setResolved(Long courseId, Long questionId, boolean resolved, Long userId) {
        Course course = requireMember(courseId, userId);
        CourseQuestion question = findQuestion(courseId, questionId);
        if (!question.getAuthor().getId().equals(userId) && !isModerator(course, userId)) {
            throw ApiException.forbidden("Chi nguoi hoi hoac giang vien moi danh dau duoc");
        }
        question.setResolved(resolved); // dirty checking -> UPDATE khi commit
        return new CourseQuestionResponse(question, course.getInstructor().getId());
    }

    // Xoa cau hoi (kem moi tra loi): nguoi hoi, hoac giang vien / admin don cau sai lech, loi thoi (cau 165)
    @Transactional
    public void deleteQuestion(Long courseId, Long questionId, Long userId) {
        Course course = requireMember(courseId, userId);
        CourseQuestion question = findQuestion(courseId, questionId);
        if (!question.getAuthor().getId().equals(userId) && !isModerator(course, userId)) {
            throw ApiException.forbidden("Ban khong co quyen xoa cau hoi nay");
        }
        answerRepository.deleteByQuestionId(questionId); // con truoc, cha sau (khoa ngoai)
        questionRepository.delete(question);
    }

    @Transactional
    public void deleteAnswer(Long courseId, Long questionId, Long answerId, Long userId) {
        Course course = requireMember(courseId, userId);
        findQuestion(courseId, questionId);
        CourseAnswer answer = answerRepository.findByIdAndQuestionId(answerId, questionId)
                .orElseThrow(() -> ApiException.notFound("Khong tim thay cau tra loi"));
        if (!answer.getAuthor().getId().equals(userId) && !isModerator(course, userId)) {
            throw ApiException.forbidden("Ban khong co quyen xoa cau tra loi nay");
        }
        answerRepository.delete(answer);
        questionRepository.addAnswerCount(questionId, -1);
    }

    // Cau hoi phai thuoc dung khoa tren URL -> doan id cau hoi cua khoa khac nhan 404
    private CourseQuestion findQuestion(Long courseId, Long questionId) {
        return questionRepository.findByIdAndCourseId(questionId, courseId)
                .orElseThrow(() -> ApiException.notFound("Khong tim thay cau hoi"));
    }

    // Giang vien cua khoa hoac admin: duoc don dep moi noi dung trong hoi dap
    private boolean isModerator(Course course, Long userId) {
        return course.getInstructor().getId().equals(userId) || courseService.isAdmin(userId);
    }

    // Nguoi trong lop: giang vien cua khoa / admin / hoc vien da dang ky.
    // Khoa nhap ma khong phai chu -> 404 (findVisibleCourse), chua dang nhap -> 401, chua dang ky -> 403
    Course requireMember(Long courseId, Long userId) {
        Course course = courseService.findVisibleCourse(courseId, userId);
        if (userId == null) {
            throw ApiException.unauthorized("Dang nhap de xem hoi dap");
        }
        boolean member = course.getInstructor().getId().equals(userId)
                || courseService.isAdmin(userId)
                || enrollmentRepository.existsByUserIdAndCourseId(userId, courseId);
        if (!member) {
            throw ApiException.forbidden("Ban chua dang ky khoa hoc nay");
        }
        return course;
    }
}
