package com.yuddy.luoning.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

// Tu "lap rap" file mp4 gia (chi co cac hop can thiet) -> test khong can file video that
class Mp4DurationTest {

    @TempDir
    Path dir;

    // Hop = [4 byte kich thuoc][4 byte ten][noi dung]
    private static byte[] box(String type, byte[]... children) {
        int size = 8;
        for (byte[] child : children) {
            size += child.length;
        }
        ByteBuffer buf = ByteBuffer.allocate(size);
        buf.putInt(size).put(type.getBytes(StandardCharsets.US_ASCII));
        for (byte[] child : children) {
            buf.put(child);
        }
        return buf.array();
    }

    private static byte[] ftyp() {
        return box("ftyp", "isom".getBytes(StandardCharsets.US_ASCII), new byte[4]);
    }

    // mvhd ban 0: version+flags 4, creation 4, modification 4, timescale 4, duration 4
    private static byte[] mvhdV0(int timescale, int duration) {
        return box("mvhd", ByteBuffer.allocate(20).putInt(0).putInt(0).putInt(0)
                .putInt(timescale).putInt(duration).array());
    }

    // mvhd ban 1: version+flags 4, creation 8, modification 8, timescale 4, duration 8
    private static byte[] mvhdV1(int timescale, long duration) {
        return box("mvhd", ByteBuffer.allocate(32).putInt(1 << 24).putLong(0).putLong(0)
                .putInt(timescale).putLong(duration).array());
    }

    private Integer read(byte[]... parts) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        for (byte[] part : parts) {
            out.write(part);
        }
        Path file = dir.resolve("v.mp4");
        Files.write(file, out.toByteArray());
        return Mp4Duration.readSeconds(file);
    }

    @Test
    void moovODau() throws IOException {
        // 187000 tick, 1000 tick/giay -> 187 giay
        assertEquals(187, read(ftyp(), box("moov", mvhdV0(1000, 187000)), box("mdat", new byte[100])));
    }

    @Test
    void moovOCuoiFile_vanTimDuoc() throws IOException {
        // Nhieu phan mem xuat video ghi moov SAU mdat -> phai nhay qua mdat
        assertEquals(187, read(ftyp(), box("mdat", new byte[5000]), box("moov", mvhdV0(1000, 187000))));
    }

    @Test
    void mvhdKhongPhaiHopDauTienTrongMoov() throws IOException {
        assertEquals(60, read(ftyp(), box("moov", box("iods", new byte[4]), mvhdV0(600, 36000))));
    }

    @Test
    void lamTronGiay() throws IOException {
        // 186.6 giay -> 187 (lam tron, khong cat): neu cat thanh 186 thi xem toi giay 186.9 van chua "het"
        assertEquals(187, read(ftyp(), box("moov", mvhdV0(1000, 186600))));
    }

    @Test
    void mvhdBan1_64bit() throws IOException {
        assertEquals(7200, read(ftyp(), box("moov", mvhdV1(90000, 90000L * 7200))));
    }

    @Test
    void khongCoFtyp_khongPhaiMp4() throws IOException {
        // File doi duoi .mp4 / Content-Type gia -> tu choi
        assertNull(read(box("moov", mvhdV0(1000, 187000))));
    }

    @Test
    void fileRac() throws IOException {
        assertNull(read("day khong phai video".getBytes(StandardCharsets.UTF_8)));
    }

    @Test
    void thieuMoov() throws IOException {
        assertNull(read(ftyp(), box("mdat", new byte[100])));
    }

    @Test
    void kichThuocHopVoLy_khongLapVoHan() throws IOException {
        // Hop khai kich thuoc 3 (< 8 byte header) -> neu khong kiem tra se dung yen 1 cho mai mai
        byte[] broken = ByteBuffer.allocate(8).putInt(3).put("free".getBytes(StandardCharsets.US_ASCII)).array();
        assertNull(read(ftyp(), broken, box("moov", mvhdV0(1000, 187000))));
    }

    @Test
    void timescaleBang0() throws IOException {
        assertNull(read(ftyp(), box("moov", mvhdV0(0, 187000))));
    }
}
