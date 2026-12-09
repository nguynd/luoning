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
import com.yuddy.luoning.repository.LessonRepository;
import com.yuddy.luoning.entity.NotificationType;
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
    private final LessonRepository lessonRepository;
    private final CourseService courseService;
    private final UserService userService;
    private final NotificationService notificationService;

    public CourseQuestionService(CourseQuestionRepository questionRepository,
            CourseAnswerRepository answerRepository,
            LessonRepository lessonRepository,
            CourseService courseService,
            UserService userService,
            NotificationService notificationService) {
        this.questionRepository = questionRepository;
        this.answerRepository = answerRepository;
        this.lessonRepository = lessonRepository;
        this.courseService = courseService;
        this.userService = userService;
        this.notificationService = notificationService;
    }

    // GET /qna?lessonId=19&q=jwt&status=unanswered&page=0&size=10 - moi nhat truoc
    // status: null = tat ca, "unresolved" = chua giai dap, "unanswered" = chua co tra loi nao
    @Transactional(readOnly = true)
    public PageResponse<CourseQuestionResponse> getQuestions(Long courseId, Long lessonId, String keyword,
            String status, int page, int size, Long userId) {
        Course course = courseService.requireMember(courseId, userId);
        String trimmed = keyword == null ? "" : keyword.trim().toLowerCase(Locale.ROOT);
        // Tu khoa co san % hoac _ (ky tu dac biet cua LIKE) chi lam ket qua rong hon, khong nguy hiem:
        // tham so van duoc bind (khong noi chuoi SQL) -> khong SQL injection (cau 164)
        String pattern = "%" + trimmed + "%";
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, 50),
                Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "id")));
        Long instructorId = course.getInstructor().getId();
        return new PageResponse<>(questionRepository.search(courseId, lessonId, pattern,
                "unresolved".equals(status), "unanswered".equals(status), pageable)
                .map(q -> new CourseQuestionResponse(q, instructorId)));
    }

    @Transactional
    public CourseQuestionResponse askQuestion(Long courseId, CourseQuestionRequest request, Long userId) {
        Course course = courseService.requireMember(courseId, userId);
        Lesson lesson = null;
        if (request.lessonId() != null) {
            // Bai phai thuoc dung khoa nay (khong gan cau hoi vao bai cua khoa khac)
            lesson = lessonRepository.findByIdAndCourseId(request.lessonId(), courseId)
                    .orElseThrow(() -> ApiException.badRequest("Bài giảng không thuộc khóa học này"));
        }
        CourseQuestion question = questionRepository.save(new CourseQuestion(course, lesson,
                userService.getById(userId), request.title().trim(), request.body().trim()));
        Long instructorId = course.getInstructor().getId();
        // Bao giang vien co cau hoi moi (giang vien tu hoi thi thoi)
        if (!NotificationService.isSelf(userId, instructorId)) {
            notificationService.notifyUser(instructorId, NotificationType.NEW_QUESTION, course,
                    question.getAuthor().getFullName() + " đã đặt câu hỏi mới trong «" + course.getTitle() + "»: "
                            + question.getTitle(),
                    NotificationService.instructorLink(course, "/qna?question=" + question.getId()));
        }
        return new CourseQuestionResponse(question, instructorId);
    }

    // Mo 1 cau hoi: noi dung + moi tra loi (cu truoc, moi sau)
    @Transactional(readOnly = true)
    public CourseQuestionDetailResponse getQuestion(Long courseId, Long questionId, Long userId) {
        Course course = courseService.requireMember(courseId, userId);
        CourseQuestion question = findQuestion(courseId, questionId);
        Long instructorId = course.getInstructor().getId();
        return new CourseQuestionDetailResponse(new CourseQuestionResponse(question, instructorId),
                answerRepository.findByQuestionIdOrderByCreatedAtAscIdAsc(questionId).stream()
                        .map(a -> new CourseAnswerResponse(a, instructorId)).toList());
    }

    // Ai trong lop cung tra loi duoc (hoc vien giup nhau, giong Udemy), khong chi giang vien
    @Transactional
    public CourseAnswerResponse answer(Long courseId, Long questionId, CourseAnswerRequest request, Long userId) {
        Course course = courseService.requireMember(courseId, userId);
        CourseQuestion question = findQuestion(courseId, questionId);
        CourseAnswer answer = answerRepository.save(
                new CourseAnswer(question, userService.getById(userId), request.body().trim()));
        questionRepository.addAnswerCount(questionId, 1);
        Long instructorId = course.getInstructor().getId();
        Long askerId = question.getAuthor().getId();
        // Bao nguoi hoi (tu tra loi cau cua minh thi thoi). Giang vien tra loi -> ghi ro "(Giang vien)"
        if (!NotificationService.isSelf(userId, askerId)) {
            String who = answer.getAuthor().getFullName()
                    + (NotificationService.isSelf(userId, instructorId) ? " (Giảng viên)" : "");
            notificationService.notifyUser(askerId, NotificationType.QUESTION_ANSWERED, course,
                    who + " đã trả lời câu hỏi của bạn: " + question.getTitle(),
                    NotificationService.learnLink(course, "tab=qna&question=" + questionId));
        }
        return new CourseAnswerResponse(answer, instructorId);
    }

    // Danh dau "da giai dap": nguoi hoi (biet minh het vuong chua) hoac giang vien / admin
    @Transactional
    public CourseQuestionResponse setResolved(Long courseId, Long questionId, boolean resolved, Long userId) {
        Course course = courseService.requireMember(courseId, userId);
        CourseQuestion question = findQuestion(courseId, questionId);
        if (!question.getAuthor().getId().equals(userId) && !courseService.isModerator(course, userId)) {
            throw ApiException.forbidden("Chỉ người hỏi hoặc giảng viên mới đánh dấu được");
        }
        question.setResolved(resolved); // dirty checking -> UPDATE khi commit
        return new CourseQuestionResponse(question, course.getInstructor().getId());
    }

    // Xoa cau hoi (kem moi tra loi): nguoi hoi, hoac giang vien / admin don cau sai lech, loi thoi (cau 165)
    @Transactional
    public void deleteQuestion(Long courseId, Long questionId, Long userId) {
        Course course = courseService.requireMember(courseId, userId);
        CourseQuestion question = findQuestion(courseId, questionId);
        if (!question.getAuthor().getId().equals(userId) && !courseService.isModerator(course, userId)) {
            throw ApiException.forbidden("Bạn không có quyền xóa câu hỏi này");
        }
        answerRepository.deleteByQuestionId(questionId); // con truoc, cha sau (khoa ngoai)
        questionRepository.delete(question);
    }

    @Transactional
    public void deleteAnswer(Long courseId, Long questionId, Long answerId, Long userId) {
        Course course = courseService.requireMember(courseId, userId);
        findQuestion(courseId, questionId);
        CourseAnswer answer = answerRepository.findByIdAndQuestionId(answerId, questionId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy câu trả lời"));
        if (!answer.getAuthor().getId().equals(userId) && !courseService.isModerator(course, userId)) {
            throw ApiException.forbidden("Bạn không có quyền xóa câu trả lời này");
        }
        answerRepository.delete(answer);
        questionRepository.addAnswerCount(questionId, -1);
    }

    // Cau hoi phai thuoc dung khoa tren URL -> doan id cau hoi cua khoa khac nhan 404
    private CourseQuestion findQuestion(Long courseId, Long questionId) {
        return questionRepository.findByIdAndCourseId(questionId, courseId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy câu hỏi"));
    }
}
