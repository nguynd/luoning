package com.yuddy.luoning.service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Map;
import java.util.StringJoiner;
import java.util.TreeMap;

// Ky va kiem tra chu ky VNPay (phien ban 2.1.0). Ham thuan, khong phu thuoc Spring -> unit test duoc.
// Quy tac theo tai lieu VNPay:
//   1. Sap xep tham so theo TEN (a -> z)      2. Bo tham so rong
//   3. "ten=URLEncode(gia tri)" noi bang "&"  4. HMAC-SHA512(hashSecret, chuoi do), dang hex
public final class VnPaySigner {

    public static final String SECURE_HASH = "vnp_SecureHash";
    public static final String SECURE_HASH_TYPE = "vnp_SecureHashType";

    private VnPaySigner() {
    }

    // Chuoi dung de ky = chuoi query (tham so cua VNPay chi co chu cai/so/_ nen encode ten khong doi gi)
    public static String canonicalQuery(Map<String, String> params) {
        StringJoiner joiner = new StringJoiner("&");
        // TreeMap: tu sap xep theo ten. Khong ky 2 truong chu ky (ca khi kiem tra lai goi tin VNPay gui ve)
        for (Map.Entry<String, String> entry : new TreeMap<>(params).entrySet()) {
            String name = entry.getKey();
            String value = entry.getValue();
            if (value == null || value.isEmpty() || SECURE_HASH.equals(name) || SECURE_HASH_TYPE.equals(name)) {
                continue;
            }
            // VNPay ky tren gia tri da encode (US_ASCII, dau cach -> "+") -> phai encode GIONG HET ho
            joiner.add(URLEncoder.encode(name, StandardCharsets.US_ASCII) + "="
                    + URLEncoder.encode(value, StandardCharsets.US_ASCII));
        }
        return joiner.toString();
    }

    public static String hmacSha512(String secret, String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA512");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA512"));
            return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Không tạo được HMAC-SHA512", e);
        }
    }

    // Query day du de dan vao URL thanh toan: tham so + &vnp_SecureHash=...
    public static String signedQuery(Map<String, String> params, String secret) {
        String query = canonicalQuery(params);
        return query + "&" + SECURE_HASH + "=" + hmacSha512(secret, query);
    }

    // Kiem tra goi tin VNPay gui ve (IPN / Return URL): ky lai cac tham so roi so voi vnp_SecureHash.
    // MessageDigest.isEqual: so sanh thoi gian HANG SO -> khong lo dan tung ky tu dung qua thoi gian phan hoi
    public static boolean verify(Map<String, String> params, String secret) {
        String received = params.get(SECURE_HASH);
        if (received == null || received.isEmpty()) {
            return false;
        }
        String expected = hmacSha512(secret, canonicalQuery(params));
        return MessageDigest.isEqual(expected.getBytes(StandardCharsets.US_ASCII),
                received.toLowerCase().getBytes(StandardCharsets.US_ASCII));
    }
}
