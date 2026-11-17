package com.yuddy.luoning.service;

import com.yuddy.luoning.exception.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.util.unit.DataSize;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

// Luu anh (anh bia khoa hoc) tren o dia server
@Service
public class ImageStorageService {

    private final Path imageDir;
    private final DataSize maxSize;

    // DataSize: Spring tu doi chuoi "5MB" trong yaml thanh so byte
    public ImageStorageService(@Value("${app.storage.image-dir}") String imageDir,
            @Value("${app.storage.image-max-size}") DataSize maxSize) {
        this.imageDir = Path.of(imageDir).toAbsolutePath().normalize();
        this.maxSize = maxSize;
        try {
            Files.createDirectories(this.imageDir);
        } catch (IOException e) {
            throw new UncheckedIOException("Khong tao duoc thu muc anh: " + this.imageDir, e);
        }
    }

    public String store(MultipartFile file) {
        if (file.isEmpty()) {
            throw ApiException.badRequest("File anh rong");
        }
        if (file.getSize() > maxSize.toBytes()) {
            throw ApiException.badRequest("Anh toi da " + maxSize.toMegabytes() + " MB");
        }

        // KHONG tin Content-Type (do client tu khai, sua duoc).
        // Doc vai byte dau cua file ("magic bytes") de biet that su la loai gi.
        String extension = detectExtension(file);
        if (extension == null) {
            throw ApiException.badRequest("Chi chap nhan anh JPG, PNG hoac WEBP");
        }

        String fileName = UUID.randomUUID() + extension;
        try {
            file.transferTo(imageDir.resolve(fileName));
        } catch (IOException e) {
            throw new UncheckedIOException("Khong luu duoc file anh", e);
        }
        return fileName;
    }

    private static String detectExtension(MultipartFile file) {
        byte[] head;
        try (InputStream in = file.getInputStream()) {
            head = in.readNBytes(12);
        } catch (IOException e) {
            throw new UncheckedIOException("Khong doc duoc file anh", e);
        }
        // JPEG: FF D8 FF
        if (head.length >= 3 && (head[0] & 0xFF) == 0xFF && (head[1] & 0xFF) == 0xD8 && (head[2] & 0xFF) == 0xFF) {
            return ".jpg";
        }
        // PNG: 89 'P' 'N' 'G'
        if (head.length >= 4 && (head[0] & 0xFF) == 0x89 && head[1] == 'P' && head[2] == 'N' && head[3] == 'G') {
            return ".png";
        }
        // WEBP: "RIFF" + 4 byte kich thuoc + "WEBP"
        if (head.length >= 12 && head[0] == 'R' && head[1] == 'I' && head[2] == 'F' && head[3] == 'F'
                && head[8] == 'W' && head[9] == 'E' && head[10] == 'B' && head[11] == 'P') {
            return ".webp";
        }
        return null;
    }

    public Resource load(String fileName) {
        Resource resource = new FileSystemResource(imageDir.resolve(fileName));
        if (!resource.exists()) {
            throw ApiException.notFound("Khong tim thay anh");
        }
        return resource;
    }

    // Giong video: chi xoa file khi DB da commit thanh cong
    public void deleteAfterCommit(String fileName) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                try {
                    Files.deleteIfExists(imageDir.resolve(fileName));
                } catch (IOException e) {
                    throw new UncheckedIOException("Khong xoa duoc file anh", e);
                }
            }
        });
    }
}
