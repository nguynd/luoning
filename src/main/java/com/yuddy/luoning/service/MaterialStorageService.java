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
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.UUID;

// Luu tai lieu PDF cua bai giang tren o dia server (giong ImageStorageService)
@Service
public class MaterialStorageService {

    // Moi file PDF bat dau bang "%PDF-" (vd "%PDF-1.7")
    private static final byte[] PDF_MAGIC = "%PDF-".getBytes(StandardCharsets.US_ASCII);

    private final Path materialDir;
    private final DataSize maxSize;

    public MaterialStorageService(@Value("${app.storage.material-dir}") String materialDir,
            @Value("${app.storage.material-max-size}") DataSize maxSize) {
        this.materialDir = Path.of(materialDir).toAbsolutePath().normalize();
        this.maxSize = maxSize;
        try {
            Files.createDirectories(this.materialDir);
        } catch (IOException e) {
            throw new UncheckedIOException("Không tạo được thư mục tài liệu: " + this.materialDir, e);
        }
    }

    // Tra ve ten file tren o dia (<uuid>.pdf)
    public String store(MultipartFile file) {
        if (file.isEmpty()) {
            throw ApiException.badRequest("File rong");
        }
        if (file.getSize() > maxSize.toBytes()) {
            throw ApiException.badRequest("Tài liệu tối đa " + maxSize.toMegabytes() + " MB");
        }
        // KHONG tin duoi file / Content-Type (client tu khai): doc 5 byte dau
        if (!isPdf(file)) {
            throw ApiException.badRequest("Chỉ chấp nhận file PDF");
        }
        String fileName = UUID.randomUUID() + ".pdf";
        try {
            file.transferTo(materialDir.resolve(fileName));
        } catch (IOException e) {
            throw new UncheckedIOException("Không lưu được tài liệu", e);
        }
        return fileName;
    }

    private static boolean isPdf(MultipartFile file) {
        try (InputStream in = file.getInputStream()) {
            return Arrays.equals(in.readNBytes(PDF_MAGIC.length), PDF_MAGIC);
        } catch (IOException e) {
            throw new UncheckedIOException("Không đọc được file", e);
        }
    }

    public Resource load(String fileName) {
        Resource resource = new FileSystemResource(materialDir.resolve(fileName));
        if (!resource.exists()) {
            throw ApiException.notFound("Không tìm thấy file tài liệu");
        }
        return resource;
    }

    // Chi xoa file khi DB da commit: neu xoa truoc ma transaction loi -> DB con dong, file da mat
    public void deleteAfterCommit(String fileName) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                try {
                    Files.deleteIfExists(materialDir.resolve(fileName));
                } catch (IOException e) {
                    throw new UncheckedIOException("Không xóa được file tài liệu", e);
                }
            }
        });
    }
}
