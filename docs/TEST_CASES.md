# Bộ test case kiểm thử thủ công – Luoning

Tài liệu này dùng cho hai việc: (1) chạy kiểm thử trước khi deploy, (2) làm phụ lục và số liệu cho **chương Kiểm thử** của báo cáo.

## 0. Cách dùng

**Môi trường**
- Backend `http://localhost:8080`, frontend `npm run dev` (hoặc bản build). Docker LiveKit bật khi test nhóm LIVE.
- VNPay cần ngrok đang chạy (xem ghi chú VNPay + ngrok).
- Trình duyệt: Chrome. Mở **cửa sổ thường** cho một vai trò và **cửa sổ ẩn danh** cho vai trò còn lại khi cần hai người.

**Tài khoản test** (mật khẩu `123456`, trừ admin)
| Vai trò | Tài khoản | Ghi chú |
|---|---|---|
| Học viên | `hv-test32b@example.com` | Đã đăng ký «Java Spring Boot thực chiến», «Mạng máy tính cơ bản», «Khoa test 3.2» |
| Học viên | `hv-test32a@example.com` | Đã đăng ký «Khoa test 3.2» |
| Học viên mới | tự tạo ở AUTH-01, ví dụ `hv-tc01@example.com` | Dùng cho các test mua khóa, đăng ký mới |
| Giảng viên | `gv-test32@example.com` (GV Test 3.2) | Sở hữu hầu hết khóa học |
| Giảng viên khác | `gv3@example.com` (Giang Vien Ba) | Dùng để thử truy cập khóa **không phải của mình** |
| Admin | lấy trong `.env` (`ADMIN_EMAIL`) | |

**Khóa học dùng để test**
- «Java Spring Boot thực chiến»: có bài giảng, tài liệu PDF, đề thi, hỏi đáp, cập nhật, đánh giá.
- «Mạng máy tính cơ bản»: có lịch sử buổi live.
- «Linux cho lập trình viên»: khóa **miễn phí**.
- «Flutter cho người mới bắt đầu» (449.000 ₫): khóa **có phí** chưa ai mua, dùng cho VNPay.
- **Khóa nháp mới «TC – khóa thử nghiệm»**: giảng viên tự tạo ở INS-01, dùng cho mọi thao tác xóa/sửa/gửi duyệt/gỡ. **Không** gỡ hay xóa các khóa thật ở trên.

**Cột kết quả**: ghi `✅` (đạt), `❌` + mô tả ngắn (lỗi), hoặc `⏭` (bỏ qua, ghi lý do).
**Ưu tiên**: `P1` = bắt buộc chạy trước deploy; `P2` = chạy nếu còn thời gian / chạy lại sau deploy.

---

## 1. Tài khoản và xác thực (AUTH)

| ID | Chức năng | Các bước | Kết quả mong đợi | Ưu tiên | Kết quả |
|---|---|---|---|---|---|
| AUTH-01 | Đăng ký | Khách vào Đăng ký, nhập họ tên, email mới `hv-tc01@example.com`, mật khẩu `123456` | Tạo tài khoản, đăng nhập luôn với vai trò Học viên, về trang chủ | P1 | |
| AUTH-02 | Đăng ký trùng email | Đăng ký lại với `hv-test32b@example.com` | Báo lỗi email đã tồn tại, không tạo tài khoản | P1 | |
| AUTH-03 | Mật khẩu ngắn | Đăng ký với mật khẩu `123` | Báo lỗi mật khẩu từ 6 ký tự | P2 | |
| AUTH-04 | Đăng nhập theo vai trò | Đăng nhập lần lượt học viên, giảng viên, admin | Học viên về `/`, giảng viên về `/instructor`, admin về `/admin` | P1 | |
| AUTH-05 | Sai mật khẩu | Đăng nhập `hv-test32b` với mật khẩu sai | Báo sai email hoặc mật khẩu (không nói rõ cái nào sai) | P1 | |
| AUTH-06 | Quay lại trang đang mở | Khi chưa đăng nhập, mở thẳng `/my-courses` → bị chuyển sang đăng nhập → đăng nhập | Quay lại đúng `/my-courses`, không về trang mặc định theo vai trò | P2 | |
| AUTH-07 | Đăng xuất | Menu avatar → Đăng xuất | Về trạng thái khách; mở `/my-courses` thì bị yêu cầu đăng nhập | P1 | |
| AUTH-08 | Đổi mật khẩu | `hv-tc01` vào Thông tin tài khoản → đổi mật khẩu (nhập sai mật khẩu hiện tại trước, rồi đúng) | Sai mật khẩu hiện tại: báo lỗi. Đúng: đổi được; đăng nhập lại bằng mật khẩu mới | P1 | |
| AUTH-09 | Đổi mật khẩu thu hồi phiên cũ | Đăng nhập `hv-tc01` ở 2 cửa sổ; đổi mật khẩu ở cửa sổ 1; thao tác ở cửa sổ 2 | Cửa sổ 2 bị đăng xuất (token cũ hết hiệu lực) | P2 | |
| AUTH-10 | Quên mật khẩu | Trang đăng nhập → Quên mật khẩu → nhập email thật (`nexusgaming2603@gmail.com`) → nhận mã → nhập mã + mật khẩu mới | Nhận mail có mã 6 số; đặt lại thành công; đăng nhập được bằng mật khẩu mới | P1 | |
| AUTH-11 | Quên mật khẩu – email không tồn tại | Nhập `khongtontai@example.com` | Vẫn hiện cùng thông báo như email có thật (không lộ email nào đã đăng ký) | P2 | |
| AUTH-12 | Quên mật khẩu – gửi lại mã | Ở bước nhập mã, bấm "Gửi lại mã" | Nút bị khóa và đếm ngược 60 giây | P2 | |
| AUTH-13 | Quên mật khẩu – sai mã nhiều lần | Nhập sai mã 5 lần, rồi nhập mã đúng | Sau 5 lần sai, mã bị vô hiệu, phải xin mã mới | P2 | |
| AUTH-14 | Cập nhật hồ sơ | Đổi họ tên, ngày sinh; giảng viên sửa phần giới thiệu (bio) | Lưu được; tên mới hiện ở header | P2 | |
| AUTH-15 | Ảnh đại diện | Tải ảnh đại diện (cắt vuông) → xóa ảnh (hộp xác nhận) | Ảnh hiện ở header và hồ sơ; xóa xong hiện chữ cái đầu | P2 | |
| AUTH-16 | Ảnh quá lớn | Tải ảnh > 5 MB, hoặc file không phải ảnh đổi đuôi `.jpg` | Báo lỗi, không lưu | P2 | |

## 2. Khách: khám phá khóa học (PUB)

| ID | Chức năng | Các bước | Kết quả mong đợi | Ưu tiên | Kết quả |
|---|---|---|---|---|---|
| PUB-01 | Trang chủ | Mở `/` khi chưa đăng nhập | Hiện các mục khóa nổi bật / phổ biến / mới; ảnh bìa, giá, sao | P1 | |
| PUB-02 | Menu Khám phá | Rê chuột "Khám phá" → chọn một lĩnh vực | Chuyển sang danh sách khóa đã lọc lĩnh vực đó, URL có tham số lọc | P1 | |
| PUB-03 | Tìm kiếm | Tìm "java" ở trang Tất cả khóa học | Chỉ hiện khóa có "java" trong tên; không có kết quả thì hiện thông báo rỗng | P1 | |
| PUB-04 | Phân trang + URL | Sang trang 2, bấm F5, bấm Back | Giữ đúng trang sau F5; Back về trang trước | P2 | |
| PUB-05 | Chi tiết khóa học | Mở «Java Spring Boot thực chiến» | Hiện mô tả, bạn sẽ học được gì, danh sách bài, giảng viên + bio, đánh giá | P1 | |
| PUB-06 | Học thử | Ở trang chi tiết, bấm bài có biểu tượng học thử | Xem được video không cần đăng nhập | P1 | |
| PUB-07 | Bài không cho học thử | Mở thẳng URL một bài không học thử khi chưa đăng nhập | Yêu cầu đăng nhập / không phát video | P1 | |
| PUB-08 | Khóa nháp bị ẩn | Mở URL của khóa nháp «TC – khóa thử nghiệm» bằng cửa sổ khách | Trang 404 | P1 | |
| PUB-09 | URL sai | Mở `/courses/abc` và `/khong-ton-tai` | Trang 404 thân thiện, có link về trang chủ | P2 | |

## 3. Đăng ký học và thanh toán (PAY)

| ID | Chức năng | Các bước | Kết quả mong đợi | Ưu tiên | Kết quả |
|---|---|---|---|---|---|
| PAY-01 | Đăng ký khóa miễn phí | `hv-tc01` mở «Linux cho lập trình viên» → Đăng ký học | Vào học ngay; khóa hiện trong Khóa học của tôi | P1 | |
| PAY-02 | Mua khóa có phí (VNPay) | `hv-tc01` mở «Flutter cho người mới bắt đầu» → Mua → thanh toán thẻ NCB test | Về trang kết quả "Thành công"; khóa được mở; Lịch sử thanh toán có đơn SUCCESS | P1 | |
| PAY-03 | Hủy thanh toán | Mua một khóa có phí khác → ở trang VNPay bấm Hủy | Trang kết quả báo không thành công; khóa **không** được mở; đơn FAILED | P1 | |
| PAY-04 | Đã mua thì không mua lại | Mở lại «Flutter cho người mới bắt đầu» | Không còn nút Mua, chỉ có Vào học | P1 | |
| PAY-05 | Giảng viên không mua khóa của mình | `gv-test32` mở khóa của chính mình | Không có nút Mua/Đăng ký; có nút quản lý / xem như học viên | P2 | |
| PAY-06 | IPN là nguồn sự thật | Sau PAY-02, xem log/ngrok `127.0.0.1:4040` | Có request IPN từ VNPay, hệ thống trả `RspCode 00` | P2 | |

## 4. Học tập (LEARN)

| ID | Chức năng | Các bước | Kết quả mong đợi | Ưu tiên | Kết quả |
|---|---|---|---|---|---|
| LEARN-01 | Khóa học của tôi | `hv-test32b` mở Khóa học của tôi | Thấy các khóa đã đăng ký kèm % tiến độ và nút Học tiếp | P1 | |
| LEARN-02 | Xem video + lưu tiến độ | Xem một bài khoảng 1 phút, đóng tab, mở lại bài | Video phát tiếp từ chỗ đã dừng | P1 | |
| LEARN-03 | Hoàn thành bài | Tua tới gần cuối bài (≥ 90%) | Bài được đánh dấu hoàn thành, % khóa tăng | P1 | |
| LEARN-04 | Học tiếp | Bấm Học tiếp ở Khóa học của tôi | Mở đúng bài đang học dở | P2 | |
| LEARN-05 | Tài liệu PDF | Ở bài có tài liệu, bấm Xem và Tải về | Mở PDF ở tab mới; tải được file | P2 | |
| LEARN-06 | Bài kiểm tra chèn trong danh sách | Ở «Java Spring Boot thực chiến», xem danh sách bài | Ô bài kiểm tra nằm sau bài mở khóa; chưa đủ tiến độ thì có khóa | P2 | |
| LEARN-07 | Đặt câu hỏi | Tab Hỏi đáp → Đặt câu hỏi mới (gắn với bài hiện tại) | Câu hỏi hiện đầu danh sách; giảng viên nhận thông báo chuông | P1 | |
| LEARN-08 | Nhận câu trả lời | Giảng viên trả lời câu hỏi ở LEARN-07 | Học viên nhận thông báo chuông; bấm vào mở đúng câu hỏi; câu trả lời có nhãn Giảng viên | P1 | |
| LEARN-09 | Xóa câu hỏi của mình | Học viên xóa câu hỏi (hộp xác nhận) | Hộp xác nhận nút đỏ, focus ở Hủy; xác nhận thì câu hỏi biến mất | P2 | |
| LEARN-10 | Tab Cập nhật | Mở tab Cập nhật của khóa | Thấy các thông báo của giảng viên, mới nhất ở trên | P2 | |

## 5. Bài thi (EXAM)

| ID | Chức năng | Các bước | Kết quả mong đợi | Ưu tiên | Kết quả |
|---|---|---|---|---|---|
| EXAM-01 | Khóa bài thi theo tiến độ | Học viên chưa đủ % mở đề giữa kỳ | Thấy thông báo cần học xong X%, không bắt đầu được | P1 | |
| EXAM-02 | Bắt đầu bài thi | Đủ tiến độ → mở đề → màn hình xác nhận → Bắt đầu | Đồng hồ chỉ chạy sau khi bấm Bắt đầu; số câu và thời gian đúng cấu hình | P1 | |
| EXAM-03 | Lưu từng câu | Chọn đáp án, bấm Lưu câu trả lời; F5 trang | Câu đã lưu vẫn còn; câu chọn mà chưa lưu được tô vàng và trình duyệt hỏi trước khi rời trang | P1 | |
| EXAM-04 | Nộp bài còn câu chưa lưu | Để vài câu chưa lưu → Nộp bài | Hộp xác nhận (nền đỏ) báo số câu chưa lưu sẽ không được tính | P1 | |
| EXAM-05 | Nộp bài và xem điểm | Nộp bài | Hiện điểm ngay; Xem chi tiết đáp án: tô xanh/đỏ đúng; lọc Câu sai / Bỏ trống đúng | P1 | |
| EXAM-06 | Hết giờ tự nộp | Đề thời gian ngắn (giảng viên tạm đặt 1 phút) → để hết giờ | Tự động nộp bài, câu đã lưu được tính | P2 | |
| EXAM-07 | Làm lại giữ điểm cao nhất | Làm lại lần 2 với điểm thấp hơn | Điểm hiển thị cho học viên và giảng viên vẫn là điểm cao nhất | P2 | |
| EXAM-08 | Đề đang đóng | Giảng viên tắt công tắc đề → học viên mở đề | Không bắt đầu lượt mới được | P2 | |
| EXAM-09 | Ngân hàng không đủ câu | Ở khóa «oi» (đề cần 3 câu Dễ, ngân hàng có 0), học viên bấm Bắt đầu | Báo lỗi rõ ràng, không tạo lượt thi; trang Đề thi của giảng viên hiện cảnh báo vàng | P2 | |

## 6. Đánh giá khóa học (REV)

| ID | Chức năng | Các bước | Kết quả mong đợi | Ưu tiên | Kết quả |
|---|---|---|---|---|---|
| REV-01 | Viết đánh giá | `hv-tc01` (đã học «Linux cho lập trình viên») chọn 4 sao + nhận xét | Đánh giá hiện trong danh sách; điểm trung bình và số lượt cập nhật | P1 | |
| REV-02 | Sửa / xóa đánh giá | Sửa thành 5 sao; rồi xóa (hộp xác nhận) | Sửa: điểm đổi theo. Xóa: biến mất, viết lại được | P2 | |
| REV-03 | Chưa đăng ký thì không đánh giá | `hv-tc01` mở một khóa chưa đăng ký | Không có form đánh giá | P1 | |
| REV-04 | Sao trên thẻ khóa học | Về danh sách khóa | Thẻ khóa hiện "4,x ★ (n)" đúng | P2 | |

## 7. Lớp học trực tuyến (LIVE) – cần 2 cửa sổ

| ID | Chức năng | Các bước | Kết quả mong đợi | Ưu tiên | Kết quả |
|---|---|---|---|---|---|
| LIVE-01 | Lên lịch | Giảng viên, tab Lớp trực tuyến của «Mạng máy tính cơ bản» → Lên lịch buổi học | Buổi mới nằm ở Sắp tới, có ô lịch và "Còn x giờ"; học viên đã đăng ký nhận thông báo chuông | P1 | |
| LIVE-02 | Sửa / xóa buổi | Sửa giờ; xóa buổi (hộp xác nhận) | Sửa: cập nhật. Xóa: biến mất | P2 | |
| LIVE-03 | Bắt đầu và vào lớp | Giảng viên bấm Bắt đầu → Vào lớp; bật camera + mic | Thẻ đỏ "Đang diễn ra"; phòng tối kiểu Teams; thấy hình của mình | P1 | |
| LIVE-04 | Học viên vào lớp | `hv-test32b` (ẩn danh) mở trang khóa → Vào lớp | Thấy hình và nghe tiếng giảng viên; đồng hồ tính từ lúc bắt đầu thật | P1 | |
| LIVE-05 | Chat | Hai bên gửi tin nhắn | Tin hiện ngay ở cả hai bên, dạng bong bóng | P1 | |
| LIVE-06 | Chia sẻ màn hình | Giảng viên bấm chia sẻ màn hình → dừng bằng thanh của Chrome | Học viên thấy màn hình, camera nằm góc; dừng thì quay lại camera | P1 | |
| LIVE-07 | Danh sách người tham gia | Mở bảng người tham gia ở cả hai bên | Thấy đúng số người; học viên rời lớp thì số giảm | P2 | |
| LIVE-08 | Cửa sổ nổi, toàn màn hình | Học viên bấm Cửa sổ nổi, rồi Toàn màn hình, thoát bằng Esc | Video nổi khi chuyển tab; toàn màn hình giữ cả chat; nút đổi trạng thái đúng sau Esc | P2 | |
| LIVE-09 | Vào bằng tab thứ hai | Học viên mở thêm một tab vào cùng lớp | Tab cũ báo đã vào ở nơi khác | P2 | |
| LIVE-10 | Giảng viên đóng tab rồi vào lại | Giảng viên đóng tab phòng, mở lại | Học viên thấy giảng viên rời rồi quay lại; buổi học không bị kết thúc | P2 | |
| LIVE-11 | Gia hạn | Tạm đặt `auto-end-grace-minutes: 0`, buổi 15 phút → chờ cảnh báo → bấm +15 | Hiện cảnh báo sắp hết giờ; gia hạn xong giờ kết thúc mới cập nhật cho cả học viên | P2 | |
| LIVE-12 | Kết thúc | Giảng viên bấm Kết thúc (hộp xác nhận) | Mọi người bị ngắt kết nối và thấy thông báo buổi học đã kết thúc; buổi chuyển sang Đã kết thúc | P1 | |

## 8. Giảng viên: quản lý khóa học (INS)

| ID | Chức năng | Các bước | Kết quả mong đợi | Ưu tiên | Kết quả |
|---|---|---|---|---|---|
| INS-01 | Tạo khóa | `gv-test32` → Khóa học của tôi → Tạo khóa, tên «TC – khóa thử nghiệm» | Khóa Nháp mới, mở thẳng trang sửa | P1 | |
| INS-02 | Sửa thông tin | Sửa phụ đề, mô tả, thêm 2 dòng "Bạn sẽ học được gì" | Thanh Lưu hiện khi có thay đổi; Hoàn tác trả lại nội dung cũ; Lưu xong thanh biến mất | P1 | |
| INS-03 | Ảnh bìa | Tải ảnh bìa | Ảnh hiện ở trang sửa và thẻ khóa | P2 | |
| INS-04 | Bài giảng | Thêm 2 bài, tải video cho 1 bài, đổi thứ tự, đánh dấu học thử | Thứ tự đổi đúng; thời lượng video tự đọc ra; checklist cập nhật | P1 | |
| INS-05 | Tài liệu PDF | Thêm 1 PDF cho bài; thử file không phải PDF | PDF thêm được; file sai định dạng bị từ chối | P2 | |
| INS-06 | Xóa bài | Xóa 1 bài (hộp xác nhận) | Bài biến mất cùng video, tài liệu | P2 | |
| INS-07 | Gửi duyệt khi chưa có bài | Ở một khóa mới chưa có bài giảng, bấm Gửi duyệt | Báo cần ít nhất 1 bài giảng | P1 | |
| INS-08 | Gửi duyệt | «TC – khóa thử nghiệm» (đã có bài) → Gửi duyệt | Trạng thái Chờ duyệt; admin nhận thông báo chuông | P1 | |
| INS-09 | Nhập câu hỏi từ Excel | Tab Ngân hàng câu hỏi → tải file mẫu → nhập file mẫu; thử thêm file có dòng lỗi | File đúng: câu hỏi hiện ra kèm số đếm theo đề/mức độ. File lỗi: báo dòng lỗi, không lưu câu nào | P1 | |
| INS-10 | Sửa câu hỏi | Sửa 1 câu: đổi đáp án đúng, thêm 1 lựa chọn | Lưu xong câu đó mở sẵn, thấy đáp án mới | P1 | |
| INS-11 | Tìm và lọc câu hỏi | Tìm "spring", lọc theo đề và mức độ | Kết quả đúng; tìm không dấu vẫn ra ("spring boot" ~ "Spring Boot") | P2 | |
| INS-12 | Xóa toàn bộ ngân hàng | Ở «TC – khóa thử nghiệm», bấm Xóa tất cả | Phải gõ đúng `XOA` thì nút Xóa mới bấm được | P2 | |
| INS-13 | Cấu hình đề | Tab Đề thi: đổi số câu, gạt công tắc, nhập vượt số câu có sẵn | Vượt: ô viền đỏ. Lưu chỉ bấm được khi có thay đổi; có Hoàn tác; trạng thái "Đang mở" chỉ đổi sau khi Lưu | P1 | |
| INS-14 | Bảng học viên | Tab Học viên của «Khoa test 3.2», tìm "32a" | Chỉ còn hv-test32a; tiến độ và điểm hiện đúng, điểm < 5 màu đỏ | P1 | |
| INS-15 | Lọc hỏi đáp | Tab Hỏi đáp của «Java Spring Boot thực chiến» → lọc "Chưa có trả lời" | Chỉ hiện câu chưa ai trả lời | P2 | |
| INS-16 | Đăng cập nhật | Tab Cập nhật → Đăng cập nhật mới; sửa; xóa | Học viên nhận thông báo chuông; sửa hiện "(đã sửa)"; xóa có hộp xác nhận | P1 | |
| INS-17 | Dashboard giảng viên | Mở `/instructor` | Số học viên, doanh thu, đánh giá và biểu đồ theo tháng khớp với dữ liệu | P2 | |

## 9. Admin (ADM)

| ID | Chức năng | Các bước | Kết quả mong đợi | Ưu tiên | Kết quả |
|---|---|---|---|---|---|
| ADM-01 | Dashboard | Admin đăng nhập → `/admin` | Số người dùng theo vai trò, hoạt động 24h, khóa chờ duyệt (bấm được), biểu đồ lượt đăng ký; **không** hiện tiền | P1 | |
| ADM-02 | Thông báo khóa chờ duyệt | Sau INS-08, xem chuông | Có thông báo; bấm vào mở trang Duyệt khóa học | P1 | |
| ADM-03 | Xem nội dung khóa chờ duyệt | Duyệt khóa học → Xem nội dung | Xem được mọi bài và video, không cần mua | P1 | |
| ADM-04 | Từ chối | Từ chối «TC – khóa thử nghiệm» với lý do | Khóa về Nháp kèm lý do; giảng viên nhận thông báo và thấy lý do ở trang sửa | P1 | |
| ADM-05 | Duyệt | Giảng viên gửi duyệt lại → admin Duyệt | Khóa Đã xuất bản, hiện công khai; giảng viên nhận thông báo; thông báo chờ duyệt của admin thành đã đọc | P1 | |
| ADM-06 | Quản lý khóa học | `/admin/courses`: lọc từng trạng thái, tìm "java", tìm "GV Test" | Lọc đúng; tìm theo tên khóa và theo tên/email giảng viên đều ra | P1 | |
| ADM-07 | Gỡ khóa vi phạm | Gỡ «TC – khóa thử nghiệm» với lý do | Hộp thoại bắt buộc lý do; khóa thành Đã gỡ, ẩn khỏi trang công khai; giảng viên nhận thông báo | P1 | |
| ADM-08 | Khóa bị gỡ không tự mở lại | Giảng viên mở «TC – khóa thử nghiệm» | Chỉ có thể sửa và gửi duyệt lại, không tự xuất bản được | P1 | |
| ADM-09 | Tìm và lọc người dùng | `/admin/users`: lọc Giảng viên, tìm "hv-test" | Kết quả đúng; F5 giữ nguyên bộ lọc | P2 | |
| ADM-10 | Khóa tài khoản | Khóa `hv-tc01` (hộp xác nhận) trong khi `hv-tc01` đang đăng nhập ở cửa sổ khác | Cửa sổ kia bị đăng xuất ngay ở thao tác tiếp theo; đăng nhập lại bị từ chối. Mở khóa thì đăng nhập lại được | P1 | |
| ADM-11 | Tạo giảng viên | Tạo giảng viên mới | Tài khoản mới hiện trong lọc Giảng viên; đăng nhập được, vào `/instructor` | P2 | |

## 10. Phân quyền và bảo mật (SEC)

| ID | Chức năng | Các bước | Kết quả mong đợi | Ưu tiên | Kết quả |
|---|---|---|---|---|---|
| SEC-01 | Học viên vào trang giảng viên/admin | `hv-test32b` mở `/instructor` và `/admin` | Không vào được (chuyển hướng hoặc trang 404) | P1 | |
| SEC-02 | Giảng viên vào khóa của người khác | `gv3` mở `/instructor/courses/<id «Java Spring Boot thực chiến»>` và các tab con | Trang 404, không lộ dữ liệu | P1 | |
| SEC-03 | Gọi API admin bằng token học viên | DevTools/Postman: `GET /api/admin/users` với token học viên | 403 | P1 | |
| SEC-04 | Xem bài chưa mua qua API | Token `hv-tc01` gọi chi tiết một bài không học thử của khóa chưa mua | 403, không trả link video | P1 | |
| SEC-05 | Nội dung có HTML/script | Đặt câu hỏi với nội dung `<script>alert(1)</script>` và `<b>đậm</b>` | Hiện nguyên văn dạng chữ, không chạy script, không in đậm | P1 | |
| SEC-06 | Token hết hạn / sai | Sửa token trong localStorage thành chuỗi bất kỳ rồi F5 | Bị coi như chưa đăng nhập, không lỗi trắng trang | P2 | |
| SEC-07 | Sửa số tiền thanh toán | (Đã test 02/12 bằng IPN giả lập) – chạy lại sau deploy nếu đổi cấu hình VNPay | Sai chữ ký: 97; sai số tiền: 04; gửi lặp: 02 | P2 | |

## 11. Giao diện chung (UI)

| ID | Chức năng | Các bước | Kết quả mong đợi | Ưu tiên | Kết quả |
|---|---|---|---|---|---|
| UI-01 | Chế độ sáng/tối | Bấm công tắc ở header, F5 | Đổi toàn trang; F5 vẫn giữ lựa chọn | P1 | |
| UI-02 | Chuông thông báo | Mở chuông khi có thông báo mới; bấm một thông báo; Đánh dấu tất cả đã đọc | Số đỏ giảm đúng; bấm vào mở đúng trang | P1 | |
| UI-03 | Menu tài khoản | Rê vào avatar ở header; chọn từng mục; bấm Back | Menu mở khi rê, kéo chuột xuống không bị đóng; mục theo vai trò đúng; đổi trang thì menu đóng | P2 | |
| UI-04 | Điện thoại | DevTools chế độ điện thoại (360px): trang chủ, chi tiết khóa, trang học, trang thi, trang quản lý khóa, admin | Không cuộn ngang; header gọn; bảng cuộn trong khung | P1 | |
| UI-05 | Hộp xác nhận | Mở bất kỳ hộp xác nhận nào → bấm Esc; bấm ra nền tối | Cả hai đều coi như Hủy | P2 | |
| UI-06 | Footer | Kiểm tra link ở footer với khách và từng vai trò | Link đúng vai trò, không có link chết | P2 | |

---

## 12. Tổng hợp kết quả (điền sau khi chạy)

| Nhóm | Số test | P1 | Đạt | Lỗi | Bỏ qua |
|---|---|---|---|---|---|
| AUTH | 16 | 7 | | | |
| PUB | 9 | 7 | | | |
| PAY | 6 | 4 | | | |
| LEARN | 10 | 5 | | | |
| EXAM | 9 | 5 | | | |
| REV | 4 | 2 | | | |
| LIVE | 12 | 6 | | | |
| INS | 17 | 10 | | | |
| ADM | 11 | 9 | | | |
| SEC | 7 | 5 | | | |
| UI | 6 | 3 | | | |
| **Tổng** | **107** | **63** | | | |

**Lỗi phát hiện** (ghi mỗi lỗi một dòng: ID test, mô tả, mức độ, đã sửa chưa)

| ID test | Mô tả lỗi | Mức độ | Trạng thái |
|---|---|---|---|
| | | | |
