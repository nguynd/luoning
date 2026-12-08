package com.yuddy.luoning.service;

import java.time.Duration;
import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.yuddy.luoning.dto.InstructorDashboardResponse;
import com.yuddy.luoning.dto.InstructorDashboardResponse.CourseRow;
import com.yuddy.luoning.dto.InstructorDashboardResponse.MonthlyRevenue;
import com.yuddy.luoning.dto.InstructorDashboardResponse.Summary;
import com.yuddy.luoning.entity.CourseStatus;
import com.yuddy.luoning.repository.CourseReviewRepository;
import com.yuddy.luoning.repository.CourseReviewRepository.RatingView;
import com.yuddy.luoning.repository.InstructorDashboardRepository;
import com.yuddy.luoning.repository.InstructorDashboardRepository.CourseStatsView;
import com.yuddy.luoning.repository.InstructorDashboardRepository.MonthlyView;

// Dashboard giang vien (D1). Tong cong 5 cau SQL, khong phu thuoc so khoa / so hoc vien
@Service
public class InstructorDashboardService {

    private static final ZoneId VIETNAM = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final int MONTHS = 12;

    private final InstructorDashboardRepository dashboardRepository;
    private final CourseReviewRepository reviewRepository;

    public InstructorDashboardService(InstructorDashboardRepository dashboardRepository,
            CourseReviewRepository reviewRepository) {
        this.dashboardRepository = dashboardRepository;
        this.reviewRepository = reviewRepository;
    }

    @Transactional(readOnly = true)
    public InstructorDashboardResponse getDashboard(Long instructorId) {
        List<CourseStatsView> stats = dashboardRepository.courseStats(instructorId);
        // Dung lai cau GROUP BY danh gia cua trang chu (R3)
        Map<Long, RatingView> ratings = stats.isEmpty() ? Map.of()
                : reviewRepository.ratingByCourseIds(stats.stream().map(CourseStatsView::getCourseId).toList())
                        .stream().collect(Collectors.toMap(RatingView::getCourseId, Function.identity()));

        List<CourseRow> courses = stats.stream().map(s -> {
            RatingView rating = ratings.get(s.getCourseId());
            return new CourseRow(s.getCourseId(), s.getTitle(), s.getStatus(), s.getStudents(), s.getRevenue(),
                    rating == null ? null : rating.getAverage(), rating == null ? 0 : rating.getReviewCount());
        }).toList();

        return new InstructorDashboardResponse(summary(instructorId, courses), monthly(instructorId), courses);
    }

    private Summary summary(Long instructorId, List<CourseRow> courses) {
        long enrollments = courses.stream().mapToLong(CourseRow::students).sum();
        double revenue = courses.stream().mapToDouble(CourseRow::revenue).sum();
        long reviewCount = courses.stream().mapToLong(CourseRow::reviewCount).sum();
        // Trung binh CO TRONG SO: khoa 100 danh gia nang hon khoa 1 danh gia
        // (trung binh cong 2 diem trung binh se sai: 5.0 (1 dg) va 3.0 (100 dg) -> 4.0, thuc te ~3.02)
        Double averageRating = reviewCount == 0 ? null
                : courses.stream().filter(c -> c.averageRating() != null)
                        .mapToDouble(c -> c.averageRating() * c.reviewCount()).sum() / reviewCount;
        long published = courses.stream().filter(c -> c.status() == CourseStatus.PUBLISHED).count();
        long recent = dashboardRepository.countEnrollmentsSince(instructorId, Instant.now().minus(Duration.ofDays(30)));
        return new Summary(dashboardRepository.countDistinctStudents(instructorId), enrollments, recent, revenue,
                averageRating, reviewCount, published, courses.size());
    }

    // 12 thang gan nhat (tinh ca thang nay), DU 12 cot: thang khong ai dang ky = 0 (bieu do khong bi "mat" thang)
    private List<MonthlyRevenue> monthly(Long instructorId) {
        YearMonth current = YearMonth.now(VIETNAM);
        YearMonth first = current.minusMonths(MONTHS - 1);
        Instant from = first.atDay(1).atStartOfDay(VIETNAM).toInstant();
        Map<String, MonthlyView> rows = dashboardRepository.monthlyRevenue(instructorId, from).stream()
                .collect(Collectors.toMap(MonthlyView::getMonth, Function.identity()));

        List<MonthlyRevenue> result = new ArrayList<>(MONTHS);
        for (YearMonth month = first; !month.isAfter(current); month = month.plusMonths(1)) {
            MonthlyView row = rows.get(month.toString()); // YearMonth.toString() = "2026-12", khop to_char 'YYYY-MM'
            result.add(row == null ? new MonthlyRevenue(month.toString(), 0, 0)
                    : new MonthlyRevenue(month.toString(), row.getRevenue(), row.getEnrollments()));
        }
        return result;
    }
}
