# Ghi chú cho báo cáo đồ án

File này chỉ ghi **những thứ phải đưa vào báo cáo**: ghi nguồn, giấy phép, tài liệu tham khảo, bằng chứng kiểm thử, ảnh chụp cần có. Ghi chú kỹ thuật, hướng phát triển và các đánh đổi thiết kế thì nằm trong `docs/NOTES.md`.

> **Cách dùng:** mỗi khi thêm thư viện, dịch vụ bên ngoài, hoặc làm xong một đợt kiểm thử quan trọng, ghi thêm một dòng vào đây. Khi viết báo cáo, mục 1 và 2 đưa vào phần **Tài liệu tham khảo / Lời cảm ơn**, mục 3 đưa vào **Chương kiểm thử**.

---

## 1. Ghi nguồn bắt buộc (attribution)

| Thành phần | Dùng để làm gì | Giấy phép | Yêu cầu khi dùng |
|---|---|---|---|
| **Montserrat** (`@fontsource/montserrat` 5.3.0) | Font logo, tiêu đề, nút | **SIL OFL 1.1** | Ghi tên font và giấy phép OFL trong phần tài liệu tham khảo. Font đóng gói sẵn (npm), không tải từ Google lúc chạy |
| **Be Vietnam Pro** (`@fontsource/be-vietnam-pro` 5.3.0) | Font nội dung | **SIL OFL 1.1** | Như trên |
| **Font Awesome Free 7.3.1**, bộ icon Solid (`@fortawesome/free-solid-svg-icons`) | Toàn bộ icon giao diện (`frontend/src/components/Icon.jsx`) | Icon: **CC BY 4.0**; code: **MIT** | **Bắt buộc ghi nguồn**: "Icons by Font Awesome (https://fontawesome.com), licensed under CC BY 4.0 (https://fontawesome.com/license/free)". Gói npm đã giữ sẵn chú thích bản quyền trong code; báo cáo vẫn phải ghi thêm dòng này. |

## 2. Thư viện và dịch vụ sử dụng (đưa vào phần Công nghệ / Tài liệu tham khảo)

### 2.1. Backend
| Thư viện | Phiên bản | Giấy phép | Vai trò |
|---|---|---|---|
| Spring Boot (Web MVC, Data JPA, Security, OAuth2 Resource Server, Validation, Mail) | 4.1.2 | Apache-2.0 | Khung ứng dụng backend, REST API, JWT |
| PostgreSQL JDBC driver | (theo Spring Boot) | BSD-2-Clause | Kết nối CSDL PostgreSQL |
| Apache POI (`poi-ooxml`) | (theo pom.xml) | Apache-2.0 | Đọc file Excel ngân hàng câu hỏi |

### 2.2. Frontend
| Thư viện | Phiên bản | Giấy phép | Vai trò |
|---|---|---|---|
| React, React DOM | 19.x | MIT | Giao diện |
| React Router | 7.x | MIT | Điều hướng trang |
| Vite | (devDependency) | MIT | Công cụ build, máy chủ dev |
| Tailwind CSS | 4.x | MIT | CSS |
| axios | 1.x | MIT | Gọi API |
| livekit-client | **2.24.0** (ghim cố định) | Apache-2.0 | Kết nối phòng học trực tuyến (WebRTC) |
| Font Awesome Free (icon Solid) | **7.3.1** (ghim cố định) | CC BY 4.0 / MIT | Icon, xem mục 1 |
| oxlint | (devDependency) | MIT | Kiểm tra lỗi code |
| @fontsource/montserrat, @fontsource/be-vietnam-pro | **5.3.0** (ghim cố định) | OFL-1.1 | Font chữ, xem mục 1 |

### 2.3. Dịch vụ và hạ tầng
| Thành phần | Phiên bản | Ghi chú |
|---|---|---|
| LiveKit Server (`livekit/livekit-server`, Docker) | v1.13.11 | Apache-2.0. Máy chủ SFU cho lớp học trực tuyến |
| PostgreSQL | | Cơ sở dữ liệu |
| VNPay Sandbox | API "Thanh toán PAY" v2.1.0 | Môi trường thử nghiệm của cổng thanh toán VNPay |
| ngrok | 3.3.1 | Tạo địa chỉ công khai để VNPay gọi IPN về máy phát triển |
| Gmail SMTP (`smtp.gmail.com:587`, STARTTLS) | | Gửi email mã đặt lại mật khẩu, đăng nhập bằng App Password (cần bật xác minh 2 bước). Giới hạn của Gmail cá nhân khoảng 500 email/ngày, đủ cho demo |
| Docker, Docker Compose | | Đóng gói toàn hệ thống: PostgreSQL 18, backend, Nginx (phục vụ frontend + reverse proxy `/api`), LiveKit, ngrok |
| FFmpeg (bản build của Gyan, cài qua winget) | 9.1 | LGPL/GPL. Chỉ dùng để sinh video bài giảng dạng slide chữ cho dữ liệu demo (`demo/make_videos.py`), không nằm trong ứng dụng |
| Font Segoe UI (có sẵn trong Windows) | | Dùng trong video demo tự sinh |

Dữ liệu demo (tài khoản, khóa học, kịch bản trình diễn): xem `docs/DEMO.md`. Nội dung khóa học, tên người dùng, đánh giá trong dữ liệu demo đều là dữ liệu giả lập do nhóm tự soạn.

### 2.4. Nhận diện thương hiệu (tự làm)
- **Tên "Luoning":** chơi chữ từ "Learning", đọc giống "lươn-ninh", nên lấy **con lươn làm linh vật**.
- **Linh vật con lươn đội mũ tốt nghiệp** (`frontend/src/assets/mascot/eel.svg`, bản gốc `eel.source.svg`): phác thảo dáng (dấu hỏi / số "2", cuộn một vòng ở dưới, mặt nhìn chính diện) do tác giả vẽ tay; hình **tạo bằng công cụ AI**, rồi **chuyển sang vector SVG**. Hình tạo và chuyển sang vector bằng **Recraft** (https://www.recraft.ai). Báo cáo phải ghi rõ: *"Linh vật được tạo với sự hỗ trợ của công cụ AI Recraft, dựa trên phác thảo của tác giả"*. Kiểm tra lại **điều khoản sử dụng hình của Recraft** ứng với gói tài khoản đã dùng (gói miễn phí và gói trả phí có thể khác nhau về quyền sở hữu và sử dụng thương mại). Nếu các bản nháp 3D trước đó được tạo bằng công cụ khác thì ghi thêm tên công cụ đó.
  - Xử lý trong đồ án: đo khung bao bằng trình duyệt, cắt khung sát hình (sửa `viewBox`), làm tròn tọa độ (giảm 17% dung lượng), tạo favicon SVG cùng bản PNG dự phòng 32 px và icon 180 px cho iPhone (`frontend/public/`).
  - Các phiên bản SVG vẽ tay trước đó (chữ L, 3D cuộn tròn) đã được thay thế; có thể nhắc tới trong báo cáo như quá trình thiết kế nhận diện.
- **Màu chủ đạo teal:** màu nước, gắn với con lươn; khai báo một lần bằng biến `brand` trong `@theme` của Tailwind.

## 3. Tài liệu tham khảo (đã dùng khi làm)
- VNPay, *Tài liệu tích hợp Thanh toán PAY*: https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html
- VNPay, *Thông tin thẻ test và demo*: https://sandbox.vnpayment.vn/apis/vnpay-demo/
- Font Awesome, *Free License*: https://fontawesome.com/license/free
- ISO/IEC 14496-12 (ISO Base Media File Format): đọc thời lượng video mp4 từ hộp `moov/mvhd` (`Mp4Duration.java`)

## 4. Bằng chứng kiểm thử (Chương kiểm thử)

### 4.1. Unit test (chạy bằng `./mvnw test`)
| Lớp test | Số test | Kiểm tra gì |
|---|---|---|
| `ProgressCalculatorTest` | 15 | Tính % tiến độ, nút "Học tiếp", bài mở khóa bài kiểm tra |
| `Mp4DurationTest` | 10 | Đọc thời lượng mp4 (moov ở đầu/cuối file, mvhd bản 64-bit, file hỏng, kích thước vô lý) |
| `VnPaySignerTest` | 6 | Ký HMAC-SHA512, **đối chiếu với thư viện `hmac` của Python**, sửa số tiền thì chữ ký sai |

### 4.2. Kiểm thử thủ công trên trình duyệt
- **Bộ test case đầy đủ** (từ 09/12/2026): `docs/TEST_CASES.md`, 107 test case chia 11 nhóm (63 test ưu tiên P1), có cột kết quả và bảng tổng hợp lỗi. Dùng làm phụ lục và số liệu cho chương kiểm thử.
- **Kiểm thử API tự động** (09/12/2026, bản Docker + dữ liệu demo): `python demo/check_api.py`, **28/28 đạt**. Phủ phần quy tắc backend của 23 test case: đăng ký trùng email, thông báo lỗi đăng nhập không lộ email tồn tại, đổi mật khẩu thu hồi token cũ, khóa nháp/bị gỡ ẩn với khách, bài không học thử trả 401/403 và không lộ link video, khóa có phí không đăng ký thẳng (402), không mua lại khóa đã mua (409), khóa đề theo tiến độ, chưa đăng ký không đánh giá được, gửi duyệt khóa rỗng (409), gỡ khóa bắt buộc lý do, giảng viên không tự xuất bản lại khóa bị gỡ, khóa tài khoản chặn token đang dùng, phân quyền học viên/giảng viên/admin (401/403). Ghi chú cho báo cáo: một ca ban đầu báo lỗi do **chính ca test** đếm cứng số khóa trong khi script tự tạo thêm khóa thử; sửa điều kiện kiểm tra, không phải lỗi của hệ thống.
- **Kiểm thử trên trình duyệt theo TEST_CASES** (09/12/2026, bản Docker + dữ liệu demo):
  - **63/63 ca P1 đạt** (hoàn tất 10/12/2026), 0 lỗi còn tồn tại. Có 3 ca lần đầu báo lỗi; lỗi đã được sửa và kiểm tra lại đạt.
  - **Lỗi phát hiện và đã sửa:** câu báo lỗi của backend viết không dấu (AUTH-02, AUTH-05, PUB-07). Sửa 228 chuỗi trong 47 file.
  - **Sự cố môi trường, không phải lỗi code:** lần mua đầu (PAY-02) treo ở "chờ xác nhận" vì chưa bật ngrok, nên IPN của VNPay không về được máy. Bật ngrok rồi mua lại thì đạt (đơn PAID mã 00); ca hủy (PAY-03) cho đơn FAILED mã 24.
  - Đối chiếu trong CSDL: đơn thanh toán, khóa thử được duyệt và xuất bản, buổi live chuyển ENDED, lượt thi đã nộp, tài khoản bị khóa rồi mở lại.
- Ngày 29/11/2026: 5 nhóm kịch bản (học và mở khóa bài thi, làm bài thi, xem lại bài, lớp trực tuyến, chức năng giảng viên), **đạt hết**. Chi tiết trong `NOTES.md` mục 1.10.

### 4.3. Thanh toán VNPay thật (sandbox), ngày 02/12/2026
- **Thành công:** mua «CI/CD với GitHub Actions» (349.000 ₫) bằng thẻ NCB test. VNPay gọi IPN thật (`User-Agent: VNPAY GATEWAY/2.0`) qua ngrok, với `vnp_ResponseCode=00`, `vnp_TransactionNo=15756553`. Hệ thống trả `RspCode 00` và mở khóa học.
- **Hủy:** «MongoDB và cơ sở dữ liệu NoSQL» (299.000 ₫), IPN về với `vnp_ResponseCode=24`. Đơn chuyển FAILED, khóa học không được mở.
- **IPN giả lập** (ký bằng khóa thật): 7 trường hợp, gồm sai chữ ký (97), không có đơn (01), sai số tiền (04), gửi lặp (02), và **2 IPN đến cùng lúc** (00 và 02).

## 5. Ảnh chụp nên có trong báo cáo (chụp trước khi bảo vệ)
- [ ] Trang chủ (chế độ sáng), trang chi tiết khóa học có đánh giá sao
- [ ] Trang học: video, tài liệu PDF, bài kiểm tra chèn trong danh sách bài
- [ ] Làm bài thi (đồng hồ, danh sách câu) và trang xem lại bài (tô xanh và đỏ)
- [ ] Lớp học trực tuyến: camera, chia sẻ màn hình, chat, cảnh báo sắp hết giờ
- [ ] Luồng VNPay: nút Mua → trang VNPay → trang kết quả → lịch sử thanh toán
- [ ] **Trang theo dõi ngrok `http://127.0.0.1:4040`** hiện request IPN thật từ VNPay (bằng chứng server-to-server)
- [ ] Trang giảng viên (quản lý bài giảng, ngân hàng câu hỏi, đề thi, học viên) và trang admin (duyệt khóa học, người dùng)

## 6. Các mục lấy từ NOTES.md
- **Đánh đổi thiết kế:** `NOTES.md` mục 4, đưa vào chương Thiết kế hoặc Thảo luận.
- **Hướng phát triển:** `NOTES.md` mục 3, đưa vào chương Kết luận.
- **Câu hỏi ôn tập** (dùng để tập trả lời phản biện): `docs/QUIZ.md` (chỉ lưu trên máy).
