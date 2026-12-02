package com.yuddy.luoning.service;

import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class VnPaySignerTest {

    private static final String SECRET = "TESTSECRETKEY1234567890ABCDEFGHI"; // khoa GIA, chi de test

    private static Map<String, String> sample() {
        // Co tinh dua vao KHONG theo thu tu a-z: ham ky phai tu sap xep
        Map<String, String> params = new LinkedHashMap<>();
        params.put("vnp_TxnRef", "2612021230001");
        params.put("vnp_Amount", "39900000");
        params.put("vnp_OrderInfo", "Thanh toan khoa hoc 49");
        params.put("vnp_BankCode", ""); // rong -> bo qua
        params.put("vnp_Command", "pay");
        return params;
    }

    @Test
    void sapXepTheoTen_boThamSoRong_encodeDauCachThanhCong() {
        assertEquals("vnp_Amount=39900000&vnp_Command=pay&vnp_OrderInfo=Thanh+toan+khoa+hoc+49&vnp_TxnRef=2612021230001",
                VnPaySigner.canonicalQuery(sample()));
    }

    @Test
    void hmacSha512_khopVoiThuVienChuanCuaPython() {
        // Gia tri doi chieu tinh bang: hmac.new(SECRET, query, hashlib.sha512).hexdigest() (Python)
        String query = VnPaySigner.canonicalQuery(sample());
        assertEquals(PYTHON_HMAC, VnPaySigner.hmacSha512(SECRET, query));
    }

    @Test
    void kyRoiKiemTraLai_hopLe() {
        Map<String, String> received = parse(VnPaySigner.signedQuery(sample(), SECRET));
        assertTrue(VnPaySigner.verify(received, SECRET));
    }

    @Test
    void suaSoTien_chuKySai() {
        Map<String, String> received = parse(VnPaySigner.signedQuery(sample(), SECRET));
        received.put("vnp_Amount", "100000"); // ke gian ha gia
        assertFalse(VnPaySigner.verify(received, SECRET));
    }

    @Test
    void saiKhoa_hoacThieuChuKy_khongHopLe() {
        Map<String, String> received = parse(VnPaySigner.signedQuery(sample(), SECRET));
        assertFalse(VnPaySigner.verify(received, "KHOA_KHAC"));
        received.remove(VnPaySigner.SECURE_HASH);
        assertFalse(VnPaySigner.verify(received, SECRET));
    }

    @Test
    void chuKyChuHoa_vanHopLe() {
        Map<String, String> received = parse(VnPaySigner.signedQuery(sample(), SECRET));
        received.put(VnPaySigner.SECURE_HASH, received.get(VnPaySigner.SECURE_HASH).toUpperCase());
        assertTrue(VnPaySigner.verify(received, SECRET));
    }

    // "a=1&b=x+y" -> {a=1, b=x y} (giong Spring doc query cua IPN)
    private static Map<String, String> parse(String query) {
        Map<String, String> map = new HashMap<>();
        for (String pair : query.split("&")) {
            String[] kv = pair.split("=", 2);
            map.put(kv[0], java.net.URLDecoder.decode(kv[1], java.nio.charset.StandardCharsets.US_ASCII));
        }
        return map;
    }

    private static final String PYTHON_HMAC = "653020625b23a096e01052d06d1d874966fad6e45a91ae0da561c7ec55eff4fe34cde2d6c8d4a77232367c526ae4279dd7440bf7720960460f7b8c822c86b642";
}
