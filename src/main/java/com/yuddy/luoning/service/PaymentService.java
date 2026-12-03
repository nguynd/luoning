package com.yuddy.luoning.service;

import com.yuddy.luoning.dto.CreatePaymentResponse;
import com.yuddy.luoning.dto.PageResponse;
import com.yuddy.luoning.dto.PaymentResponse;
import com.yuddy.luoning.entity.Course;
import com.yuddy.luoning.entity.CourseStatus;
import com.yuddy.luoning.entity.Enrollment;
import com.yuddy.luoning.entity.Payment;
import com.yuddy.luoning.entity.PaymentStatus;
import com.yuddy.luoning.exception.ApiException;
import com.yuddy.luoning.repository.EnrollmentRepository;
import com.yuddy.luoning.repository.PaymentRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.Map;

// Thanh toan khoa hoc qua VNPay (V1: tao don + link thanh toan co chu ky)
@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    // Ket qua tra cho VNPay trong IPN: {"RspCode": "00", "Message": "Confirm Success"}
    public record IpnResult(String rspCode, String message) {
        static final IpnResult SUCCESS = new IpnResult("00", "Confirm Success");
        static final IpnResult NOT_FOUND = new IpnResult("01", "Order not found");
        static final IpnResult ALREADY_CONFIRMED = new IpnResult("02", "Order already confirmed");
        static final IpnResult INVALID_AMOUNT = new IpnResult("04", "Invalid amount");
        static final IpnResult INVALID_SIGNATURE = new IpnResult("97", "Invalid signature");
        public static final IpnResult UNKNOWN_ERROR = new IpnResult("99", "Unknown error");
    }

    // VNPay dung gio Viet Nam (GMT+7) cho vnp_CreateDate / vnp_ExpireDate
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter VNP_DATE = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");
    private static final DateTimeFormatter TXN_PREFIX = DateTimeFormatter.ofPattern("yyMMddHHmmss");
    private static final SecureRandom RANDOM = new SecureRandom();

    private final PaymentRepository paymentRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CourseService courseService;
    private final UserService userService;
    private final NotificationService notificationService;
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
            @Value("${app.vnpay.expire-minutes:15}") long expireMinutes,
            NotificationService notificationService) {
        this.paymentRepository = paymentRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.courseService = courseService;
        this.userService = userService;
        this.notificationService = notificationService;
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
                .map(payment -> new PaymentResponse(payment, expiredBefore()))
                .orElseThrow(() -> ApiException.notFound("Khong tim thay giao dich"));
    }

    // Lich su thanh toan cua hoc vien (V4), moi nhat len dau
    @Transactional(readOnly = true)
    public PageResponse<PaymentResponse> getMyPayments(Long userId, int page, int size) {
        Instant expiredBefore = expiredBefore();
        return new PageResponse<>(paymentRepository.findByUserId(userId,
                        PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, 50), Sort.by(Sort.Direction.DESC, "id")))
                .map(payment -> new PaymentResponse(payment, expiredBefore)));
    }

    // Don PENDING tao truoc moc nay = link VNPay da het han (vnp_ExpireDate = luc tao + expire-minutes)
    private Instant expiredBefore() {
        return Instant.now().minus(expireAfter);
    }

    // ---------- IPN (V2): NOI DUY NHAT chuyen don sang PAID va mo khoa hoc ----------
    // Thu tu kiem tra theo tai lieu VNPay: chu ky -> don ton tai -> so tien -> don con PENDING
    @Transactional
    public IpnResult handleIpn(Map<String, String> params) {
        // 1. Chu ky: chung minh goi tin do VNPay gui va khong bi sua (ai cung goi duoc URL nay)
        if (!VnPaySigner.verify(params, hashSecret)) {
            log.warn("IPN sai chu ky, TxnRef={}", params.get("vnp_TxnRef"));
            return IpnResult.INVALID_SIGNATURE;
        }
        // 2. Don ton tai (khoa dong lai: IPN gui trung cung luc phai xep hang)
        Payment payment = paymentRepository.findByTxnRefForUpdate(params.get("vnp_TxnRef")).orElse(null);
        if (payment == null) {
            return IpnResult.NOT_FOUND;
        }
        // 3. So tien: so voi gia CHOT LUC TAO DON (cau 147). VNPay gui so tien x 100
        if (!String.valueOf(payment.getAmount() * 100).equals(params.get("vnp_Amount"))) {
            log.warn("IPN sai so tien, TxnRef={}, don={}, VNPay={}", payment.getTxnRef(),
                    payment.getAmount() * 100, params.get("vnp_Amount"));
            return IpnResult.INVALID_AMOUNT;
        }
        // 4. Luy dang: VNPay co the gui lai IPN nhieu lan -> lan 2 tro di khong lam gi them
        if (payment.getStatus() != PaymentStatus.PENDING) {
            return IpnResult.ALREADY_CONFIRMED;
        }

        String responseCode = params.get("vnp_ResponseCode");
        boolean success = "00".equals(responseCode) && "00".equals(params.get("vnp_TransactionStatus"));
        if (!success) {
            // Huy, sai OTP, khong du tien... -> FAILED. Van tra "00": da GHI NHAN ket qua (du la that bai)
            payment.markFailed(responseCode);
            return IpnResult.SUCCESS;
        }

        payment.markPaid(params.get("vnp_TransactionNo"), params.get("vnp_BankCode"), responseCode);
        // Da dang ky roi (vd tra tien 2 lan tu 2 tab): khong tao trung (unique user+course),
        // ghi log de doi soat / hoan tien
        if (enrollmentRepository.existsByUserIdAndCourseId(payment.getUser().getId(), payment.getCourse().getId())) {
            log.warn("Thanh toan trung: user {} da co khoa {}, TxnRef={} can hoan tien", payment.getUser().getId(),
                    payment.getCourse().getId(), payment.getTxnRef());
        } else {
            enrollmentRepository.save(new Enrollment(payment.getUser(), payment.getCourse(), payment.getAmount()));
            // Cung transaction voi IPN: IPN loi (rollback) -> khong bao "co hoc vien moi" sai
            notificationService.notifyNewEnrollment(payment.getCourse());
        }
        return IpnResult.SUCCESS;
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
