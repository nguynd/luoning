package com.yuddy.luoning.service;

import java.io.UnsupportedEncodingException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;

// Gui email qua SMTP (Gmail). @Async: chay tren luong rieng -> API tra loi ngay, khong doi Gmail 1-3 giay.
// Quan trong voi "quen mat khau": neu gui DONG BO thi email CO tai khoan tra loi cham hon email KHONG co
// -> do thoi gian la biet email nao da dang ky (timing attack). Loi gui chi ghi log, khong nem ra ngoai
@Service
public class MailService {

    private static final Logger log = LoggerFactory.getLogger(MailService.class);

    private final JavaMailSender mailSender;
    private final String from;

    public MailService(JavaMailSender mailSender, @Value("${spring.mail.username:}") String from) {
        this.mailSender = mailSender;
        this.from = from;
    }

    @Async
    public void sendPasswordResetCode(String to, String fullName, String code, long ttlMinutes) {
        String text = """
                Xin chào %s,

                Mã đặt lại mật khẩu Luoning của bạn là:

                    %s

                Mã có hiệu lực trong %d phút và chỉ dùng được một lần.
                Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này. Mật khẩu hiện tại vẫn giữ nguyên.

                Luoning
                """.formatted(fullName, code, ttlMinutes);
        send(to, "Mã đặt lại mật khẩu Luoning: " + code, text);
    }

    private void send(String to, String subject, String text) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            // UTF-8: tieu de / noi dung tieng Viet co dau khong bi loi font
            MimeMessageHelper helper = new MimeMessageHelper(message, "UTF-8");
            helper.setFrom(from, "Luoning");
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(text);
            mailSender.send(message);
            log.info("Da gui email \"{}\" toi {}", subject.replaceAll("\\d{6}", "******"), to);
        } catch (MailException | MessagingException | UnsupportedEncodingException e) {
            log.error("Gui email toi {} that bai: {}", to, e.getMessage());
        }
    }
}
