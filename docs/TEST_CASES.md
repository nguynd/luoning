# Bộ test case kiểm thử thủ công – Luoning

Tài liệu này dùng cho hai việc: (1) chạy kiểm thử trước khi deploy, (2) làm phụ lục và số liệu cho **chương Kiểm thử** của báo cáo.

## 0. Cách dùng

**Môi trường**
- Chạy trên **bản Docker** với **dữ liệu demo** (xem `docs/DEMO.md`): `docker compose --profile ngrok up -d --build` rồi `python demo/seed.py`. Mở http://localhost.
- VNPay cần profile ngrok (lệnh trên đã bật).
- Kiểm thử làm thay đổi dữ liệu demo (mua khóa, làm bài thi, gỡ khóa...). **Chạy xong thì seed lại** trước khi trình diễn.
- Trình duyệt: Chrome. Mở **cửa sổ thường** cho một vai trò và **cửa sổ ẩn danh** cho vai trò còn lại khi cần hai người.

**Tài khoản test** (mật khẩu `Demo@2026`, trừ admin và tài khoản tự tạo)
| Vai trò | Tài khoản | Ghi chú |
|---|---|---|
| Học viên | `an.nguyen@luoning.demo` (Nguyễn Văn An) | Học viên demo: xong «Python cơ bản cho người mới bắt đầu», học 65% «SQL từ cơ bản đến nâng cao» (chưa thi), dở bài 2 «Git và GitHub cho người mới bắt đầu». Chưa mua «Lập trình Java từ cơ bản đến nâng cao» |
| Học viên | `son.kieu@luoning.demo` (Kiều Văn Sơn) | Đã đăng ký «Lập trình Java từ cơ bản đến nâng cao» |
| Học viên mới | tự tạo ở AUTH-01, ví dụ `hv-tc01@example.com` (mật khẩu `123456`) | Dùng cho các test mua khóa, đăng ký mới |
| Giảng viên | `minh.tran@luoning.demo` (Trần Quang Minh) | Sở hữu «Lập trình Java từ cơ bản đến nâng cao», «Xây dựng REST API với Spring Boot», «Git và GitHub cho người mới bắt đầu» |
| Giảng viên khác | `huy.le@luoning.demo` (Lê Đức Huy) | Dùng để thử truy cập khóa **không phải của mình** |
| Admin | lấy trong `.env` (`ADMIN_EMAIL`) | |

**Khóa học dùng để test**
- «Lập trình Java từ cơ bản đến nâng cao»: có bài giảng, ngân hàng câu hỏi, đề thi, hỏi đáp (có câu chưa trả lời), thông báo, đánh giá, một buổi live đã lên lịch. Chưa có tài liệu PDF: thêm ở INS-05 trước khi chạy LEARN-05.
- «Git và GitHub cho người mới bắt đầu»: khóa **miễn phí**.
- «Lập trình ứng dụng di động với Flutter» (499.000 ₫): khóa **có phí**, dùng cho VNPay.
- **Khóa nháp mới «TC – khóa thử nghiệm»**: giảng viên tự tạo ở INS-01, dùng cho mọi thao tác xóa/sửa/gửi duyệt/gỡ. **Không** gỡ hay xóa các khóa demo ở trên.

**Cột kết quả**: ghi `✅` (đạt), `❌` + mô tả ngắn (lỗi), hoặc `⏭` (bỏ qua, ghi lý do).
`✅ API` = quy tắc ở backend đã đạt khi chạy `python demo/check_api.py` (28 kiểm tra tự động); phần giao diện của ca đó (chuyển trang, nút bấm, hộp thoại) vẫn cần xem trên trình duyệt.
**Ưu tiên**: `P1` = bắt buộc chạy trước deploy; `P2` = chạy nếu còn thời gian / chạy lại sau deploy.

**Đánh dấu việc cần làm** (trong cột Kết quả):
- `⬜ cần test`: ca P1 chưa ai chạy, phải test trên trình duyệt (**41 ca**).
- `✅ API 09/12 · ⬜ xem giao diện`: backend đã đạt, chỉ cần xem nhanh giao diện (**20 ca**). 2 ca còn lại (SEC-03, SEC-04) đã kiểm đủ qua API.
- `🔧 đã sửa, xem lại`: ca từng `❌`, lỗi đã sửa; chạy lại rồi ghi `✅` nếu đạt.
- Test xong thì thay ô `⬜` bằng `✅` hoặc `❌ + mô tả`. Ca P2 để trống: làm nếu còn thời gian.

---

## Thứ tự chạy gợi ý (P1)

Chia theo **phiên đăng nhập** để ít phải đổi tài khoản. Cửa sổ 1 = trình duyệt thường, cửa sổ 2 = ẩn danh.

**Chuẩn bị**: `docker compose --profile ngrok up -d --build` → `python demo/seed.py` → mở http://localhost.

| Phiên | Tài khoản | Các ca (theo thứ tự) | Ghi chú |
|---|---|---|---|
| 1. Khách | chưa đăng nhập | PUB-01, PUB-02, PUB-03, PUB-05, PUB-06, PUB-07, PUB-08 | PUB-08: dùng khóa nháp «Docker thực chiến cho lập trình viên» (`/courses/4`) thay cho «TC – khóa thử nghiệm» chưa tạo |
| 2. Học viên mới | `hv-tc01` (tự tạo) | AUTH-01, AUTH-02, AUTH-05, AUTH-08, AUTH-07, PAY-01, LEARN-02, LEARN-03, REV-01, REV-03, PAY-02, PAY-04, PAY-03, SEC-05 | PAY-02/03 cần ngrok. SEC-05 đặt câu hỏi ở khóa Git. **Chưa** làm ADM-10 (khóa tài khoản này) |
| 3. Học viên demo | `an.nguyen` | AUTH-04 (phần học viên), LEARN-01, EXAM-01, EXAM-02, EXAM-03, EXAM-04, EXAM-05, LEARN-07, SEC-01, UI-01, UI-02 | Đề thi: đề giữa kỳ khóa SQL. LEARN-07: đặt câu hỏi ở khóa Git (của Minh) |
| 4. Giảng viên | `minh.tran` | AUTH-04 (phần giảng viên), LEARN-08, INS-01, INS-02, INS-04, INS-07, INS-08, INS-09, INS-10, INS-13, INS-14, INS-16 | LEARN-08: trả lời câu hỏi An vừa đặt, rồi xem chuông ở cửa sổ của An. INS-09/10/13 làm trên «TC – khóa thử nghiệm» |
| 5. Live | cửa sổ 1 `minh.tran`, cửa sổ 2 `son.kieu` | LIVE-01, LIVE-03, LIVE-04, LIVE-05, LIVE-06, LIVE-12 | Khóa Java. Cho phép camera và micro |
| 6. Quản trị | admin (cửa sổ 1), `minh.tran` (cửa sổ 2) | AUTH-04 (phần admin), ADM-01, ADM-02, ADM-03, ADM-04, ADM-05, ADM-06, ADM-07, ADM-08 | ADM-04 → Minh sửa và gửi duyệt lại → ADM-05 → ADM-07 gỡ → ADM-08 Minh xem |
| 7. Khóa tài khoản | admin (cửa sổ 1), `hv-tc01` (cửa sổ 2) | ADM-10 | Làm sau cùng vì `hv-tc01` sẽ bị khóa |
| 8. Giảng viên khác | `huy.le` | SEC-02 | Lấy id khóa Java từ URL ở phiên 4 |
| 9. Còn lại | | UI-04, AUTH-10 | UI-04: DevTools chế độ điện thoại. AUTH-10: CSDL Docker chưa có email thật của bạn, **đăng ký một tài khoản bằng email thật trước** rồi mới thử Quên mật khẩu |

**Xong**: điền bảng tổng hợp và bảng lỗi ở cuối file, rồi **seed lại** để dọn dữ liệu thử trước khi trình diễn.

---

## 1. Tài khoản và xác thực (AUTH)

| ID | Chức năng | Các bước | Kết quả mong đợi | Ưu tiên | Kết quả |
|---|---|---|---|---|---|
| AUTH-01 | Đăng ký | Khách vào Đăng ký, nhập họ tên, email mới `hv-tc01@example.com`, mật khẩu `123456` | Tạo tài khoản, đăng nhập luôn với vai trò Học viên, về trang chủ | P1 | ✅ API + giao diện 09/12 |
| AUTH-02 | Đăng ký trùng email | Đăng ký lại với `an.nguyen@luoning.demo` | Báo lỗi email đã tồn tại, không tạo tài khoản | P1 | ✅ API 09/12 · 🔧 đã sửa, xem lại giao diện | Lỗi cũ: câu báo lỗi thiếu dấu (xem bảng Lỗi phát hiện ở cuối)
| AUTH-03 | Mật khẩu ngắn | Đăng ký với mật khẩu `123` | Báo lỗi mật khẩu từ 6 ký tự | P2 | |
| AUTH-04 | Đăng nhập theo vai trò | Đăng nhập lần lượt học viên, giảng viên, admin | Học viên về `/`, giảng viên về `/instructor`, admin về `/admin` | P1 | ✅ 09/12 |
| AUTH-05 | Sai mật khẩu | Đăng nhập `an.nguyen` với mật khẩu sai | Báo sai email hoặc mật khẩu (không nói rõ cái nào sai) | P1 | ✅ API 09/12 · 🔧 đã sửa, xem lại giao diện | Lỗi cũ: câu báo lỗi thiếu dấu (xem bảng Lỗi phát hiện ở cuối)
| AUTH-06 | Quay lại trang đang mở | Khi chưa đăng nhập, mở thẳng `/my-courses` → bị chuyển sang đăng nhập → đăng nhập | Quay lại đúng `/my-courses`, không về trang mặc định theo vai trò | P2 | |
| AUTH-07 | Đăng xuất | Menu avatar → Đăng xuất | Về trạng thái khách; mở `/my-courses` thì bị yêu cầu đăng nhập | P1 | ✅ 09/12 |
| AUTH-08 | Đổi mật khẩu | `hv-tc01` vào Thông tin tài khoản → đổi mật khẩu (nhập sai mật khẩu hiện tại trước, rồi đúng) | Sai mật khẩu hiện tại: báo lỗi. Đúng: đổi được; đăng nhập lại bằng mật khẩu mới | P1 | ✅ API + giao diện 09/12 |
| AUTH-09 | Đổi mật khẩu thu hồi phiên cũ | Đăng nhập `hv-tc01` ở 2 cửa sổ; đổi mật khẩu ở cửa sổ 1; thao tác ở cửa sổ 2 | Cửa sổ 2 bị đăng xuất (token cũ hết hiệu lực) | P2 | ✅ API 09/12 |
| AUTH-10 | Quên mật khẩu | Trang đăng nhập → Quên mật khẩu → nhập email thật (`nexusgaming2603@gmail.com`) → nhận mã → nhập mã + mật khẩu mới | Nhận mail có mã 6 số; đặt lại thành công; đăng nhập được bằng mật khẩu mới | P1 | ✅ 09/12 |
| AUTH-11 | Quên mật khẩu – email không tồn tại | Nhập `khongtontai@example.com` | Vẫn hiện cùng thông báo như email có thật (không lộ email nào đã đăng ký) | P2 | |
| AUTH-12 | Quên mật khẩu – gửi lại mã | Ở bước nhập mã, bấm "Gửi lại mã" | Nút bị khóa và đếm ngược 60 giây | P2 | |
| AUTH-13 | Quên mật khẩu – sai mã nhiều lần | Nhập sai mã 5 lần, rồi nhập mã đúng | Sau 5 lần sai, mã bị vô hiệu, phải xin mã mới | P2 | |
| AUTH-14 | Cập nhật hồ sơ | Đổi họ tên, ngày sinh; giảng viên sửa phần giới thiệu (bio) | Lưu được; tên mới hiện ở header | P2 | |
| AUTH-15 | Ảnh đại diện | Tải ảnh đại diện (cắt vuông) → xóa ảnh (hộp xác nhận) | Ảnh hiện ở header và hồ sơ; xóa xong hiện chữ cái đầu | P2 | |
| AUTH-16 | Ảnh quá lớn | Tải ảnh > 5 MB, hoặc file không phải ảnh đổi đuôi `.jpg` | Báo lỗi, không lưu | P2 | |

## 2. Khách: khám phá khóa học (PUB)

| ID | Chức năng | Các bước | Kết quả mong đợi | Ưu tiên | Kết quả |
|---|---|---|---|---|---|
| PUB-01 | Trang chủ | Mở `/` khi chưa đăng nhập | Hiện các mục khóa nổi bật / phổ biến / mới; ảnh bìa, giá, sao | P1 | ✅ 09/12 |
| PUB-02 | Menu Khám phá | Rê chuột "Khám phá" → chọn một lĩnh vực | Chuyển sang danh sách khóa đã lọc lĩnh vực đó, URL có tham số lọc | P1 | ✅ cần test | 10 khóa là đúng: seed có 12 khóa, «Docker» là Nháp và «Bảo mật» Chờ duyệt nên không công khai. Còn phải kiểm tra phần lọc lĩnh vực
| PUB-03 | Tìm kiếm | Tìm "java" ở trang Tất cả khóa học | Chỉ hiện khóa có "java" trong tên; không có kết quả thì hiện thông báo rỗng | P1 | ✅ API + giao diện 09/12 |
| PUB-04 | Phân trang + URL | Sang trang 2, bấm F5, bấm Back | Giữ đúng trang sau F5; Back về trang trước | P2 | |
| PUB-05 | Chi tiết khóa học | Mở «Lập trình Java từ cơ bản đến nâng cao» | Hiện mô tả, bạn sẽ học được gì, danh sách bài, giảng viên + bio, đánh giá | P1 | ✅ 09/12 |
| PUB-06 | Học thử | Ở trang chi tiết, bấm bài có biểu tượng học thử | Xem được video không cần đăng nhập | P1 | ✅ API + giao diện 09/12 |
| PUB-07 | Bài không cho học thử | Mở thẳng URL một bài không học thử khi chưa đăng nhập | Yêu cầu đăng nhập / không phát video | P1 | ✅ API 09/12 · 🔧 đã sửa, xem lại giao diện | Lỗi cũ: câu báo lỗi thiếu dấu (xem bảng Lỗi phát hiện ở cuối)
| PUB-08 | Khóa nháp bị ẩn | Mở URL của khóa nháp «TC – khóa thử nghiệm» bằng cửa sổ khách | Trang 404 | P1 | ✅ API 09/12 · ✅ xem giao diện | Khách mở /courses/4 (khóa nháp) → API trả 404. Lần trước bị đẩy sang đăng nhập có lẽ do mở link /instructor/... (trang chỉ cho giảng viên)
| PUB-09 | URL sai | Mở `/courses/abc` và `/khong-ton-tai` | Trang 404 thân thiện, có link về trang chủ | P2 | |

## 3. Đăng ký học và thanh toán (PAY)

| ID | Chức năng | Các bước | Kết quả mong đợi | Ưu tiên | Kết quả |
|---|---|---|---|---|---|
| PAY-01 | Đăng ký khóa miễn phí | `hv-tc01` mở «Git và GitHub cho người mới bắt đầu» → Đăng ký học | Vào học ngay; khóa hiện trong Khóa học của tôi | P1 | ✅ API + giao diện 09/12 |
| PAY-02 | Mua khóa có phí (VNPay) | `hv-tc01` mở «Lập trình ứng dụng di động với Flutter» → Mua → thanh toán thẻ NCB test | Về trang kết quả "Thành công"; khóa được mở; Lịch sử thanh toán có đơn SUCCESS | P1 | ✅ 09/12 | Lần 1 kẹt "chờ xác nhận" do chưa bật ngrok. Lần 2 (có ngrok) đạt: đơn #99 PAID, mã 00
| PAY-03 | Hủy thanh toán | Mua một khóa có phí khác → ở trang VNPay bấm Hủy | Trang kết quả báo không thành công; khóa **không** được mở; đơn FAILED | P1 | ✅ 09/12 | Đơn #100 FAILED, mã 24 (khóa UI/UX), khóa không được mở
| PAY-04 | Đã mua thì không mua lại | Mở lại «Lập trình ứng dụng di động với Flutter» | Không còn nút Mua, chỉ có Vào học | P1 | ✅ API + giao diện 09/12 |
| PAY-05 | Giảng viên không mua khóa của mình | `minh.tran` mở khóa của chính mình | Không có nút Mua/Đăng ký; có nút quản lý / xem như học viên | P2 | |
| PAY-06 | IPN là nguồn sự thật | Sau PAY-02, xem log/ngrok `127.0.0.1:4040` | Có request IPN từ VNPay, hệ thống trả `RspCode 00` | P2 | |

## 4. Học tập (LEARN)

| ID | Chức năng | Các bước | Kết quả mong đợi | Ưu tiên | Kết quả |
|---|---|---|---|---|---|
| LEARN-01 | Khóa học của tôi | `an.nguyen` mở Khóa học của tôi | Thấy các khóa đã đăng ký kèm % tiến độ và nút Học tiếp | P1 | ✅ 09/12 |
| LEARN-02 | Xem video + lưu tiến độ | Xem một bài khoảng 1 phút, đóng tab, mở lại bài | Video phát tiếp từ chỗ đã dừng | P1 | ✅ 09/12 |
| LEARN-03 | Hoàn thành bài | Tua tới gần cuối bài (≥ 90%) | Bài được đánh dấu hoàn thành, % khóa tăng | P1 | ✅ 09/12 |
| LEARN-04 | Học tiếp | Bấm Học tiếp ở Khóa học của tôi | Mở đúng bài đang học dở | P2 | |
| LEARN-05 | Tài liệu PDF | Ở bài có tài liệu, bấm Xem và Tải về | Mở PDF ở tab mới; tải được file | P2 | |
| LEARN-06 | Bài kiểm tra chèn trong danh sách | Ở «Lập trình Java từ cơ bản đến nâng cao», xem danh sách bài | Ô bài kiểm tra nằm sau bài mở khóa; chưa đủ tiến độ thì có khóa | P2 | |
| LEARN-07 | Đặt câu hỏi | Tab Hỏi đáp → Đặt câu hỏi mới (gắn với bài hiện tại) | Câu hỏi hiện đầu danh sách; giảng viên nhận thông báo chuông | P1 | ✅ 09/12 |
| LEARN-08 | Nhận câu trả lời | Giảng viên trả lời câu hỏi ở LEARN-07 | Học viên nhận thông báo chuông; bấm vào mở đúng câu hỏi; câu trả lời có nhãn Giảng viên | P1 | ✅ 09/12 |
| LEARN-09 | Xóa câu hỏi của mình | Học viên xóa câu hỏi (hộp xác nhận) | Hộp xác nhận nút đỏ, focus ở Hủy; xác nhận thì câu hỏi biến mất | P2 | |
| LEARN-10 | Tab Cập nhật | Mở tab Cập nhật của khóa | Thấy các thông báo của giảng viên, mới nhất ở trên | P2 | |

## 5. Bài thi (EXAM)

| ID | Chức năng | Các bước | Kết quả mong đợi | Ưu tiên | Kết quả |
|---|---|---|---|---|---|
| EXAM-01 | Khóa bài thi theo tiến độ | Học viên chưa đủ % mở đề giữa kỳ | Thấy thông báo cần học xong X%, không bắt đầu được | P1 | ✅ API + giao diện 09/12 |
| EXAM-02 | Bắt đầu bài thi | Đủ tiến độ → mở đề → màn hình xác nhận → Bắt đầu | Đồng hồ chỉ chạy sau khi bấm Bắt đầu; số câu và thời gian đúng cấu hình | P1 | ✅ 09/12 |
| EXAM-03 | Lưu từng câu | Chọn đáp án, bấm Lưu câu trả lời; F5 trang | Câu đã lưu vẫn còn; câu chọn mà chưa lưu được tô vàng và trình duyệt hỏi trước khi rời trang | P1 | ✅ 09/12 |
| EXAM-04 | Nộp bài còn câu chưa lưu | Để vài câu chưa lưu → Nộp bài | Hộp xác nhận (nền đỏ) báo số câu chưa lưu sẽ không được tính | P1 | ✅ 09/12 |
| EXAM-05 | Nộp bài và xem điểm | Nộp bài | Hiện điểm ngay; Xem chi tiết đáp án: tô xanh/đỏ đúng; lọc Câu sai / Bỏ trống đúng | P1 | ✅ 09/12 |
| EXAM-06 | Hết giờ tự nộp | Đề thời gian ngắn (giảng viên tạm đặt 1 phút) → để hết giờ | Tự động nộp bài, câu đã lưu được tính | P2 | |
| EXAM-07 | Làm lại giữ điểm cao nhất | Làm lại lần 2 với điểm thấp hơn | Điểm hiển thị cho học viên và giảng viên vẫn là điểm cao nhất | P2 | |
| EXAM-08 | Đề đang đóng | Giảng viên tắt công tắc đề → học viên mở đề | Không bắt đầu lượt mới được | P2 | |
| EXAM-09 | Ngân hàng không đủ câu | Giảng viên đặt đề giữa kỳ «Lập trình Java từ cơ bản đến nâng cao» cần 10 câu Khó (ngân hàng chỉ có 3) → `son.kieu` bấm Bắt đầu. Xong thì trả về 2 câu Khó | Báo lỗi rõ ràng, không tạo lượt thi; trang Đề thi của giảng viên hiện cảnh báo vàng | P2 | |

## 6. Đánh giá khóa học (REV)

| ID | Chức năng | Các bước | Kết quả mong đợi | Ưu tiên | Kết quả |
|---|---|---|---|---|---|
| REV-01 | Viết đánh giá | `hv-tc01` (đã học «Git và GitHub cho người mới bắt đầu») chọn 4 sao + nhận xét | Đánh giá hiện trong danh sách; điểm trung bình và số lượt cập nhật | P1 | ✅ 09/12 |
| REV-02 | Sửa / xóa đánh giá | Sửa thành 5 sao; rồi xóa (hộp xác nhận) | Sửa: điểm đổi theo. Xóa: biến mất, viết lại được | P2 | |
| REV-03 | Chưa đăng ký thì không đánh giá | `hv-tc01` mở một khóa chưa đăng ký | Không có form đánh giá | P1 | ✅ API + giao diện 09/12 |
| REV-04 | Sao trên thẻ khóa học | Về danh sách khóa | Thẻ khóa hiện "4,x ★ (n)" đúng | P2 | |

## 7. Lớp học trực tuyến (LIVE) – cần 2 cửa sổ

| ID | Chức năng | Các bước | Kết quả mong đợi | Ưu tiên | Kết quả |
|---|---|---|---|---|---|
| LIVE-01 | Lên lịch | Giảng viên, tab Lớp trực tuyến của «Lập trình Java từ cơ bản đến nâng cao» → Lên lịch buổi học | Buổi mới nằm ở Sắp tới, có ô lịch và "Còn x giờ"; học viên đã đăng ký nhận thông báo chuông | P1 | ✅ 09/12 |
| LIVE-02 | Sửa / xóa buổi | Sửa giờ; xóa buổi (hộp xác nhận) | Sửa: cập nhật. Xóa: biến mất | P2 | |
| LIVE-03 | Bắt đầu và vào lớp | Giảng viên bấm Bắt đầu → Vào lớp; bật camera + mic | Thẻ đỏ "Đang diễn ra"; phòng tối kiểu Teams; thấy hình của mình | P1 | ✅ 09/12 |
| LIVE-04 | Học viên vào lớp | `son.kieu` (ẩn danh) mở trang khóa → Vào lớp | Thấy hình và nghe tiếng giảng viên; đồng hồ tính từ lúc bắt đầu thật | P1 | ✅ 09/12 |
| LIVE-05 | Chat | Hai bên gửi tin nhắn | Tin hiện ngay ở cả hai bên, dạng bong bóng | P1 | ✅ 09/12 |
| LIVE-06 | Chia sẻ màn hình | Giảng viên bấm chia sẻ màn hình → dừng bằng thanh của Chrome | Học viên thấy màn hình, camera nằm góc; dừng thì quay lại camera | P1 | ✅ 09/12 |
| LIVE-07 | Danh sách người tham gia | Mở bảng người tham gia ở cả hai bên | Thấy đúng số người; học viên rời lớp thì số giảm | P2 | |
| LIVE-08 | Cửa sổ nổi, toàn màn hình | Học viên bấm Cửa sổ nổi, rồi Toàn màn hình, thoát bằng Esc | Video nổi khi chuyển tab; toàn màn hình giữ cả chat; nút đổi trạng thái đúng sau Esc | P2 | |
| LIVE-09 | Vào bằng tab thứ hai | Học viên mở thêm một tab vào cùng lớp | Tab cũ báo đã vào ở nơi khác | P2 | |
| LIVE-10 | Giảng viên đóng tab rồi vào lại | Giảng viên đóng tab phòng, mở lại | Học viên thấy giảng viên rời rồi quay lại; buổi học không bị kết thúc | P2 | |
| LIVE-11 | Gia hạn | Tạm đặt `auto-end-grace-minutes: 0`, buổi 15 phút → chờ cảnh báo → bấm +15 | Hiện cảnh báo sắp hết giờ; gia hạn xong giờ kết thúc mới cập nhật cho cả học viên | P2 | |
| LIVE-12 | Kết thúc | Giảng viên bấm Kết thúc (hộp xác nhận) | Mọi người bị ngắt kết nối và thấy thông báo buổi học đã kết thúc; buổi chuyển sang Đã kết thúc | P1 | ✅ 09/12 | Buổi «gg» 15:55–16:03, chuyển ENDED

## 8. Giảng viên: quản lý khóa học (INS)

| ID | Chức năng | Các bước | Kết quả mong đợi | Ưu tiên | Kết quả |
|---|---|---|---|---|---|
| INS-01 | Tạo khóa | `minh.tran` → Khóa học của tôi → Tạo khóa, tên «TC – khóa thử nghiệm» | Khóa Nháp mới, mở thẳng trang sửa | P1 | ✅ 09/12 | Khóa thử đặt tên «df» thay cho «TC – khóa thử nghiệm»
| INS-02 | Sửa thông tin | Sửa phụ đề, mô tả, thêm 2 dòng "Bạn sẽ học được gì" | Thanh Lưu hiện khi có thay đổi; Hoàn tác trả lại nội dung cũ; Lưu xong thanh biến mất | P1 | ✅ 09/12 |
| INS-03 | Ảnh bìa | Tải ảnh bìa | Ảnh hiện ở trang sửa và thẻ khóa | P2 | |
| INS-04 | Bài giảng | Thêm 2 bài, tải video cho 1 bài, đổi thứ tự, đánh dấu học thử | Thứ tự đổi đúng; thời lượng video tự đọc ra; checklist cập nhật | P1 | ✅ 09/12 |
| INS-05 | Tài liệu PDF | Thêm 1 PDF cho bài; thử file không phải PDF | PDF thêm được; file sai định dạng bị từ chối | P2 | |
| INS-06 | Xóa bài | Xóa 1 bài (hộp xác nhận) | Bài biến mất cùng video, tài liệu | P2 | |
| INS-07 | Gửi duyệt khi chưa có bài | Ở một khóa mới chưa có bài giảng, bấm Gửi duyệt | Báo cần ít nhất 1 bài giảng | P1 | ✅ API + giao diện 09/12 |
| INS-08 | Gửi duyệt | «TC – khóa thử nghiệm» (đã có bài) → Gửi duyệt | Trạng thái Chờ duyệt; admin nhận thông báo chuông | P1 | ✅ 09/12 |
| INS-09 | Nhập câu hỏi từ Excel | Tab Ngân hàng câu hỏi → tải file mẫu → nhập file mẫu; thử thêm file có dòng lỗi | File đúng: câu hỏi hiện ra kèm số đếm theo đề/mức độ. File lỗi: báo dòng lỗi, không lưu câu nào | P1 | ✅ 09/12 |
| INS-10 | Sửa câu hỏi | Sửa 1 câu: đổi đáp án đúng, thêm 1 lựa chọn | Lưu xong câu đó mở sẵn, thấy đáp án mới | P1 | ✅ 09/12 |
| INS-11 | Tìm và lọc câu hỏi | Tìm "spring", lọc theo đề và mức độ | Kết quả đúng; tìm không dấu vẫn ra ("spring boot" ~ "Spring Boot") | P2 | |
| INS-12 | Xóa toàn bộ ngân hàng | Ở «TC – khóa thử nghiệm», bấm Xóa tất cả | Phải gõ đúng `XOA` thì nút Xóa mới bấm được | P2 | |
| INS-13 | Cấu hình đề | Tab Đề thi: đổi số câu, gạt công tắc, nhập vượt số câu có sẵn | Vượt: ô viền đỏ. Lưu chỉ bấm được khi có thay đổi; có Hoàn tác; trạng thái "Đang mở" chỉ đổi sau khi Lưu | P1 | ✅ 09/12 |
| INS-14 | Bảng học viên | Tab Học viên của «Lập trình Java từ cơ bản đến nâng cao», tìm "Sơn" | Chỉ còn Kiều Văn Sơn; tiến độ và điểm hiện đúng; trong bảng đầy đủ, điểm < 5 (nếu có) màu đỏ | P1 | ✅ API + giao diện 09/12 |
| INS-15 | Lọc hỏi đáp | Tab Hỏi đáp của «Lập trình Java từ cơ bản đến nâng cao» → lọc "Chưa có trả lời" | Chỉ hiện câu chưa ai trả lời | P2 | |
| INS-16 | Đăng cập nhật | Tab Cập nhật → Đăng cập nhật mới; sửa; xóa | Học viên nhận thông báo chuông; sửa hiện "(đã sửa)"; xóa có hộp xác nhận | P1 | ✅ 09/12 |
| INS-17 | Dashboard giảng viên | Mở `/instructor` | Số học viên, doanh thu, đánh giá và biểu đồ theo tháng khớp với dữ liệu | P2 | |

## 9. Admin (ADM)

| ID | Chức năng | Các bước | Kết quả mong đợi | Ưu tiên | Kết quả |
|---|---|---|---|---|---|
| ADM-01 | Dashboard | Admin đăng nhập → `/admin` | Số người dùng theo vai trò, hoạt động 24h, khóa chờ duyệt (bấm được), biểu đồ lượt đăng ký; **không** hiện tiền | P1 | ✅ 09/12 |
| ADM-02 | Thông báo khóa chờ duyệt | Sau INS-08, xem chuông | Có thông báo; bấm vào mở trang Duyệt khóa học | P1 | ✅ 09/12 |
| ADM-03 | Xem nội dung khóa chờ duyệt | Duyệt khóa học → Xem nội dung | Xem được mọi bài và video, không cần mua | P1 | ✅ 09/12 |
| ADM-04 | Từ chối | Từ chối «TC – khóa thử nghiệm» với lý do | Khóa về Nháp kèm lý do; giảng viên nhận thông báo và thấy lý do ở trang sửa | P1 | ✅ 09/12 |
| ADM-05 | Duyệt | Giảng viên gửi duyệt lại → admin Duyệt | Khóa Đã xuất bản, hiện công khai; giảng viên nhận thông báo; thông báo chờ duyệt của admin thành đã đọc | P1 | ✅ 09/12 |
| ADM-06 | Quản lý khóa học | `/admin/courses`: lọc từng trạng thái, tìm "java", tìm "GV Test" | Lọc đúng; tìm theo tên khóa và theo tên/email giảng viên đều ra | P1 | ✅ API + giao diện 09/12 |
| ADM-07 | Gỡ khóa vi phạm | Gỡ «TC – khóa thử nghiệm» với lý do | Hộp thoại bắt buộc lý do; khóa thành Đã gỡ, ẩn khỏi trang công khai; giảng viên nhận thông báo | P1 | ✅ API + giao diện 09/12 |
| ADM-08 | Khóa bị gỡ không tự mở lại | Giảng viên mở «TC – khóa thử nghiệm» | Chỉ có thể sửa và gửi duyệt lại, không tự xuất bản được | P1 | ✅ API + giao diện 09/12 |
| ADM-09 | Tìm và lọc người dùng | `/admin/users`: lọc Giảng viên, tìm "hv-test" | Kết quả đúng; F5 giữ nguyên bộ lọc | P2 | |
| ADM-10 | Khóa tài khoản | Khóa `hv-tc01` (hộp xác nhận) trong khi `hv-tc01` đang đăng nhập ở cửa sổ khác | Cửa sổ kia bị đăng xuất ngay ở thao tác tiếp theo; đăng nhập lại bị từ chối. Mở khóa thì đăng nhập lại được | P1 | ✅ API + giao diện 09/12 |
| ADM-11 | Tạo giảng viên | Tạo giảng viên mới | Tài khoản mới hiện trong lọc Giảng viên; đăng nhập được, vào `/instructor` | P2 | |

## 10. Phân quyền và bảo mật (SEC)

| ID | Chức năng | Các bước | Kết quả mong đợi | Ưu tiên | Kết quả |
|---|---|---|---|---|---|
| SEC-01 | Học viên vào trang giảng viên/admin | `an.nguyen` mở `/instructor` và `/admin` | Không vào được (chuyển hướng hoặc trang 404) | P1 | ✅ API + giao diện 09/12 |
| SEC-02 | Giảng viên vào khóa của người khác | `huy.le` mở `/instructor/courses/<id «Lập trình Java từ cơ bản đến nâng cao»>` và các tab con | Trang 404, không lộ dữ liệu | P1 | ✅ API + giao diện 09/12 |
| SEC-03 | Gọi API admin bằng token học viên | DevTools/Postman: `GET /api/admin/users` với token học viên | 403 | P1 | ✅ API 09/12 |
| SEC-04 | Xem bài chưa mua qua API | Token `hv-tc01` gọi chi tiết một bài không học thử của khóa chưa mua | 403, không trả link video | P1 | ✅ API 09/12 |
| SEC-05 | Nội dung có HTML/script | Đặt câu hỏi với nội dung `<script>alert(1)</script>` và `<b>đậm</b>` | Hiện nguyên văn dạng chữ, không chạy script, không in đậm | P1 | ✅ 09/12 |
| SEC-06 | Token hết hạn / sai | Sửa token trong localStorage thành chuỗi bất kỳ rồi F5 | Bị coi như chưa đăng nhập, không lỗi trắng trang | P2 | |
| SEC-07 | Sửa số tiền thanh toán | (Đã test 02/12 bằng IPN giả lập) – chạy lại sau deploy nếu đổi cấu hình VNPay | Sai chữ ký: 97; sai số tiền: 04; gửi lặp: 02 | P2 | |

## 11. Giao diện chung (UI)

| ID | Chức năng | Các bước | Kết quả mong đợi | Ưu tiên | Kết quả |
|---|---|---|---|---|---|
| UI-01 | Chế độ sáng/tối | Bấm công tắc ở header, F5 | Đổi toàn trang; F5 vẫn giữ lựa chọn | P1 | ✅ 09/12 |
| UI-02 | Chuông thông báo | Mở chuông khi có thông báo mới; bấm một thông báo; Đánh dấu tất cả đã đọc | Số đỏ giảm đúng; bấm vào mở đúng trang | P1 | ✅ 09/12 |
| UI-03 | Menu tài khoản | Rê vào avatar ở header; chọn từng mục; bấm Back | Menu mở khi rê, kéo chuột xuống không bị đóng; mục theo vai trò đúng; đổi trang thì menu đóng | P2 | |
| UI-04 | Điện thoại | DevTools chế độ điện thoại (360px): trang chủ, chi tiết khóa, trang học, trang thi, trang quản lý khóa, admin | Không cuộn ngang; header gọn; bảng cuộn trong khung | P1 | ✅ 09/12 |
| UI-05 | Hộp xác nhận | Mở bất kỳ hộp xác nhận nào → bấm Esc; bấm ra nền tối | Cả hai đều coi như Hủy | P2 | |
| UI-06 | Footer | Kiểm tra link ở footer với khách và từng vai trò | Link đúng vai trò, không có link chết | P2 | |

---

## 12. Tổng hợp kết quả (điền sau khi chạy)

| Nhóm | Số test | P1 | Đạt | Lỗi | Bỏ qua |
|---|---|---|---|---|---|
| AUTH | 16 | 7 | 5 | 0 | 0 |
| PUB | 9 | 7 | 4 | 0 | 0 |
| PAY | 6 | 4 | 4 | 0 | 0 |
| LEARN | 10 | 5 | 5 | 0 | 0 |
| EXAM | 9 | 5 | 5 | 0 | 0 |
| REV | 4 | 2 | 2 | 0 | 0 |
| LIVE | 12 | 6 | 6 | 0 | 0 |
| INS | 17 | 10 | 10 | 0 | 0 |
| ADM | 11 | 9 | 9 | 0 | 0 |
| SEC | 7 | 5 | 5 | 0 | 0 |
| UI | 6 | 3 | 3 | 0 | 0 |
| **Tổng** | **107** | **63** | **58** | **0** | **0** |

Cập nhật 10/12: 58/63 ca P1 đạt. 5 ca còn chờ xem lại giao diện: AUTH-02, AUTH-05, PUB-07 (lỗi thiếu dấu đã sửa), PUB-02 (phần lọc lĩnh vực), PUB-08 (trang 404 khi khách mở khóa nháp). Phần backend của 5 ca này đã đạt qua API. Ca P2 chưa chạy.

**Lỗi phát hiện** (ghi mỗi lỗi một dòng: ID test, mô tả, mức độ, đã sửa chưa)

| ID test | Mô tả lỗi | Mức độ | Trạng thái |
|---|---|---|---|
| AUTH-02, AUTH-05, PUB-07 | Câu báo lỗi từ backend viết không dấu (vd "Email hoac mat khau khong dung"); sửa 228 chuỗi trong 47 file | Nhẹ (giao diện) | Đã sửa 09/12, chờ xem lại |
