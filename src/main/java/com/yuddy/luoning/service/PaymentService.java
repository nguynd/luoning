package com.yuddy.luoning.service;

import com.yuddy.luoning.dto.CreatePaymentResponse;
import com.yuddy.luoning.dto.PaymentResponse;
import com.yuddy.luoning.entity.Course;
import com.yuddy.luoning.entity.CourseStatus;
import com.yuddy.luoning.entity.Payment;
import com.yuddy.luoning.exception.ApiException;
import com.yuddy.luoning.repository.EnrollmentRepository;
import com.yuddy.luoning.repository.PaymentRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.Map;

// Thanh toan khoa hoc qua VNPay (V1: tao don + link thanh toan co chu ky)
@Service
public class PaymentService {

    // VNPay dung gio Viet Nam (GMT+7) cho vnp_CreateDate / vnp_ExpireDate
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter VNP_DATE = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");
    private static final DateTimeFormatter TXN_PREFIX = DateTimeFormatter.ofPattern("yyMMddHHmmss");
    private static final SecureRandom RANDOM = new SecureRandom();

    private final PaymentRepository paymentRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CourseService courseService;
    private final UserService userService;
    private final String tmnCode;
    private final String hashSecret;
    private final String payUrl;
    private final String returnUrl;
    private final Duration expireAfter;

    public PaymentService(PaymentRepository paymentRepository,
            EnrollmentRepository enrollmentRepository,
            CourseService courseService,
            UserService userService,
            @Value("${app.vnpay.tmn-code}") String tmnCode,
            @Value("${app.vnpay.hash-secret}") String hashSecret,
            @Value("${app.vnpay.pay-url}") String payUrl,
            @Value("${app.vnpay.return-url}") String returnUrl,
            @Value("${app.vnpay.expire-minutes:15}") long expireMinutes) {
        this.paymentRepository = paymentRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.courseService = courseService;
        this.userService = userService;
        this.tmnCode = tmnCode;
        this.hashSecret = hashSecret;
        this.payUrl = payUrl;
        this.returnUrl = returnUrl;
        this.expireAfter = Duration.ofMinutes(expireMinutes);
    }

    @Transactional
    public CreatePaymentResponse createPayment(Long courseId, Long userId, String clientIp) {
        Course course = courseService.findCourse(courseId);
        if (course.getStatus() != CourseStatus.PUBLISHED) {
            throw ApiException.notFound("Khong tim thay khoa hoc");
        }
        if (course.getPrice() <= 0) {
            throw ApiException.badRequest("Khoa hoc mien phi, hay dang ky truc tiep");
        }
        if (enrollmentRepository.existsByUserIdAndCourseId(userId, courseId)) {
            throw ApiException.conflict("Ban da dang ky khoa hoc nay");
        }

        // Chot gia LUC TAO DON: IPN doi chieu voi so nay (giang vien doi gia giua chung khong anh huong)
        long amount = Math.round(course.getPrice());
        Payment payment = paymentRepository.save(
                new Payment(newTxnRef(), userService.getById(userId), course, amount));
        return new CreatePaymentResponse(payment.getId(), buildPaymentUrl(payment, clientIp));
    }

    @Transactional(readOnly = true)
    public PaymentResponse getMyPayment(Long paymentId, Long userId) {
        // Don cua nguoi khac -> 404 (khong cho biet don do co ton tai)
        return paymentRepository.findByIdAndUserId(paymentId, userId)
                .map(PaymentResponse::new)
                .orElseThrow(() -> ApiException.notFound("Khong tim thay giao dich"));
    }

    // Tham so theo tai lieu VNPay "Thanh toan PAY" phien ban 2.1.0
    private String buildPaymentUrl(Payment payment, String clientIp) {
        ZonedDateTime now = ZonedDateTime.now(VN_ZONE);
        Map<String, String> params = new HashMap<>();
        params.put("vnp_Version", "2.1.0");
        params.put("vnp_Command", "pay");
        params.put("vnp_TmnCode", tmnCode);
        params.put("vnp_Amount", String.valueOf(payment.getAmount() * 100)); // VNPay tinh theo 1/100 dong
        params.put("vnp_CurrCode", "VND");
        params.put("vnp_TxnRef", payment.getTxnRef());
        // Khong dau, khong ky tu dac biet (VNPay khuyen nghi)
        params.put("vnp_OrderInfo", "Thanh toan khoa hoc " + payment.getCourse().getId());
        params.put("vnp_OrderType", "other");
        params.put("vnp_Locale", "vn");
        // Them ?paymentId de trang ket qua biet hoi server don nao (VNPay giu nguyen query nay)
        params.put("vnp_ReturnUrl", returnUrl + "?paymentId=" + payment.getId());
        params.put("vnp_IpAddr", clientIp);
        params.put("vnp_CreateDate", now.format(VNP_DATE));
        params.put("vnp_ExpireDate", now.plus(expireAfter).format(VNP_DATE));
        return payUrl + "?" + VnPaySigner.signedQuery(params, hashSecret);
    }

    // "261202125930" + 4 so ngau nhien: de doc (biet tao luc nao), cot unique chan trung
    private static String newTxnRef() {
        return ZonedDateTime.now(VN_ZONE).format(TXN_PREFIX) + String.format("%04d", RANDOM.nextInt(10_000));
    }
}
