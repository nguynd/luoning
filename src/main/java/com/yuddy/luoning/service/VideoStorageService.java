package com.yuddy.luoning.service;

import com.yuddy.luoning.exception.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

// Luu file video tren o dia cua server, ngoai thu muc cong khai
@Service
public class VideoStorageService {

    // Chi nhan mp4: server tu doc duoc thoi luong (Mp4Duration). webm luu thoi luong kieu khac (EBML),
    // video quay bang trinh duyet thuong con KHONG CO thoi luong -> bo, giang vien doi sang mp4
    private static final String MP4 = "video/mp4";

    // Ten file da luu + thoi luong doc tu chinh file
    public record StoredVideo(String fileName, int durationSeconds) {
    }

    private final Path videoDir;

    public VideoStorageService(@Value("${app.storage.video-dir}") String videoDir) {
        this.videoDir = Path.of(videoDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.videoDir);
        } catch (IOException e) {
            throw new UncheckedIOException("Không tạo được thư mục video: " + this.videoDir, e);
        }
    }

    // Ten file la UUID nen khong trung va khong doan duoc
    public StoredVideo store(MultipartFile file) {
        if (file.isEmpty()) {
            throw ApiException.badRequest("File video rong");
        }
        if (!MP4.equals(file.getContentType())) {
            throw ApiException.badRequest("Chỉ chấp nhận video mp4");
        }

        String fileName = UUID.randomUUID() + ".mp4";
        Path target = videoDir.resolve(fileName);
        Integer duration;
        try {
            file.transferTo(target);
            // Content-Type do client tu khai -> doc that ben trong file: vua kiem tra la mp4, vua lay thoi luong
            duration = Mp4Duration.readSeconds(target);
        } catch (IOException e) {
            delete(fileName);
            throw new UncheckedIOException("Không lưu được file video", e);
        }
        if (duration == null) {
            delete(fileName); // file khong hop le thi khong de rac lai tren o dia
            throw ApiException.badRequest("File không phải video mp4 hợp lệ hoặc không đọc được thời lượng");
        }
        return new StoredVideo(fileName, duration);
    }

    public Resource load(String fileName) {
        Resource resource = new FileSystemResource(videoDir.resolve(fileName));
        if (!resource.exists()) {
            throw ApiException.notFound("Không tìm thấy file video");
        }
        return resource;
    }

    // Chi xoa file sau khi transaction commit thanh cong.
    // Neu DB rollback ma file da bi xoa thi bai giang se tro toi file khong con ton tai.
    public void deleteAfterCommit(String fileName) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                delete(fileName);
            }
        });
    }

    public void delete(String fileName) {
        try {
            Files.deleteIfExists(videoDir.resolve(fileName));
        } catch (IOException e) {
            throw new UncheckedIOException("Không xóa được file video", e);
        }
    }
}
