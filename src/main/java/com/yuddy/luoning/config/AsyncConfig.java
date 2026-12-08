package com.yuddy.luoning.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;

// Bat @Async: method danh dau @Async chay tren LUONG KHAC (pool applicationTaskExecutor cua Spring Boot),
// noi goi khong phai cho. Dung de gui email: SMTP Gmail mat 1-3 giay, khong bat nguoi dung doi
@Configuration
@EnableAsync
public class AsyncConfig {
}
