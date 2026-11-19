package com.yuddy.luoning.service;

import java.io.IOException;
import java.io.RandomAccessFile;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;

// Doc thoi luong video tu chinh file mp4 -> giang vien khong phai nhap tay (nhap tay thi se nhap sai).
//
// File mp4 la chuoi cac "hop" (box) noi tiep nhau, moi hop: [4 byte kich thuoc][4 byte ten][noi dung]
//   ftyp  <- luon dung dau: "day la file mp4"
//   moov  <- thong tin video (co the nam o DAU hoac CUOI file, tuy phan mem xuat video)
//     mvhd  <- "movie header": timescale (so tick / giay) + duration (so tick)
//   mdat  <- du lieu hinh/tieng (rat lon, chi nhay qua, khong doc)
// Thoi luong (giay) = duration / timescale. Vd: 187000 / 1000 = 187
//
// Khong can ffmpeg: chi doc vai chuc byte, nhay qua phan con lai bang seek.
public final class Mp4Duration {

    private Mp4Duration() {
    }

    // null = khong phai mp4 hop le / khong co thong tin thoi luong
    public static Integer readSeconds(Path file) throws IOException {
        try (RandomAccessFile in = new RandomAccessFile(file.toFile(), "r")) {
            long length = in.length();

            // Hop dau tien phai la ftyp: chan file doi duoi .mp4 / doi Content-Type (client tu khai, khong tin)
            long[] ftyp = findBox(in, 0, length, "ftyp");
            if (ftyp == null || ftyp[0] != 8 && ftyp[0] != 16) {
                return null;
            }

            long[] moov = findBox(in, 0, length, "moov");
            if (moov == null) {
                return null;
            }
            long[] mvhd = findBox(in, moov[0], moov[1], "mvhd");
            if (mvhd == null) {
                return null;
            }

            in.seek(mvhd[0]);
            int version = in.readUnsignedByte();
            in.skipBytes(3); // flags
            long timescale;
            long duration;
            if (version == 1) {
                // Ban 64-bit (video rat dai): creation 8 + modification 8 byte
                in.skipBytes(16);
                timescale = readUInt32(in);
                duration = in.readLong();
            } else {
                in.skipBytes(8); // creation 4 + modification 4 byte
                timescale = readUInt32(in);
                duration = readUInt32(in);
            }
            // duration toan bit 1 = "khong ro" (vd video dang ghi do)
            if (timescale == 0 || duration <= 0 || duration == 0xFFFFFFFFL) {
                return null;
            }
            return (int) Math.round((double) duration / timescale);
        }
    }

    // Tim hop ten "type" trong khoang [start, end). Tra ve {vi tri noi dung, vi tri ket thuc hop} hoac null
    private static long[] findBox(RandomAccessFile in, long start, long end, String type) throws IOException {
        long pos = start;
        byte[] name = new byte[4];
        while (end - pos >= 8) {
            in.seek(pos);
            long size = readUInt32(in);
            in.readFully(name);
            int header = 8;
            if (size == 1) {
                size = in.readLong(); // hop > 4GB (thuong la mdat): kich thuoc that nam o 8 byte tiep theo
                header = 16;
            } else if (size == 0) {
                size = end - pos; // 0 = hop keo dai toi het file
            }
            // Kich thuoc vo ly -> file hong, dung lai (tranh lap vo han khi size = 0..7)
            if (size < header || pos + size > end) {
                return null;
            }
            if (type.equals(new String(name, StandardCharsets.US_ASCII))) {
                return new long[] { pos + header, pos + size };
            }
            pos += size;
        }
        return null;
    }

    // Java khong co so nguyen khong dau: int 4 byte co the am -> doi sang long
    private static long readUInt32(RandomAccessFile in) throws IOException {
        return in.readInt() & 0xFFFFFFFFL;
    }
}
