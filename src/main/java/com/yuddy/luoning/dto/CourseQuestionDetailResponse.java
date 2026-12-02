package com.yuddy.luoning.dto;

import java.util.List;

// Mo 1 cau hoi: noi dung + toan bo tra loi (cu truoc, moi sau)
public record CourseQuestionDetailResponse(CourseQuestionResponse question, List<CourseAnswerResponse> answers) {
}
