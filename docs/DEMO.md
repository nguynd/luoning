# Dữ liệu demo và kịch bản trình diễn

Tài liệu dùng khi chuẩn bị và trình diễn Luoning trước hội đồng.
Dữ liệu demo do script `demo/seed.py` tạo, chạy lại lúc nào cũng ra cùng một bộ dữ liệu.

## 1. Khởi động và nạp dữ liệu

Yêu cầu: Docker Desktop đang chạy, Python 3, ffmpeg (`winget install Gyan.FFmpeg`, chỉ cần khi sinh video lần đầu).

```powershell
docker compose --profile ngrok down -v   # xóa CSDL Docker cũ (nếu có); --profile ngrok để tắt cả ngrok
Remove-Item -Recurse -Force uploads-docker -ErrorAction SilentlyContinue
docker compose up -d --build         # ngrok tự bật nếu .env có COMPOSE_PROFILES=ngrok (cần cho VNPay)
python demo/seed.py                  # khoảng 1 phút (lần đầu thêm ~5 phút sinh video)
```

Mở **http://localhost**.

> **Seed lại vào hôm trước buổi bảo vệ.** Một số dữ liệu tính theo ngày chạy seed: buổi live hẹn "2 ngày sau" và "5 ngày sau",
> số người "hoạt động trong 24 giờ" trên trang admin. Seed quá sớm thì buổi live đã quá giờ và tự kết thúc.

### Chạy trên một máy khác

1. **Cài:** Docker Desktop (bật lên, chờ báo "Engine running"), Git, Python 3. Không cần Java, Node hay PostgreSQL vì Docker build hết.
2. **Lấy code:** `git clone <repo>` (hoặc chép cả thư mục). Thư mục `demo/out` (video đã sinh) không có trong git: chép kèm thư mục này để khỏi cài ffmpeg và khỏi chờ ~5 phút sinh video.
3. **Tạo `.env`:** file này **không có trong git** (chứa mật khẩu, key VNPay). Chép từ máy cũ qua USB, hoặc copy `.env.example` thành `.env` rồi điền. Không gửi `.env` qua chat hay email.
4. **Chạy** các lệnh ở trên (mục 1). Lần đầu `up -d --build` tải image và build backend mất khoảng 5–10 phút, cần mạng.
5. Mở **http://localhost**, đăng nhập thử.

Lưu ý:
- **Cổng 80 bị chiếm** (lỗi `port is already allocated`): thêm vào `.env` hai dòng `WEB_PORT=8080` và `PUBLIC_URL=http://localhost:8080`, rồi mở http://localhost:8080.
- **ngrok (thanh toán VNPay):** tài khoản ngrok miễn phí chỉ cho **một nơi** mở tunnel cùng lúc. Tắt ngrok ở máy cũ trước. Domain và IPN URL đã đăng ký với VNPay giữ nguyên, không phải sửa gì.
- **Camera lớp live:** trình duyệt chỉ cho bật camera trên `localhost` (hoặc HTTPS). Hãy trình diễn ngay trên máy chạy Docker. Máy khác mở bằng IP LAN (`http://192.168...`) thì xem được trang nhưng không bật được camera.

## 2. Tài khoản

Mật khẩu chung của mọi tài khoản demo: **`Demo@2026`**

| Vai trò | Email | Dùng để |
|---|---|---|
| Quản trị | `ADMIN_EMAIL` trong `.env` (mật khẩu `ADMIN_PASSWORD`) | Duyệt khóa, quản lý người dùng, thống kê |
| Giảng viên | `minh.tran@luoning.demo` (Trần Quang Minh) | Java, Spring Boot, Git, Docker (nháp) |
| Giảng viên | `lan.nguyen@luoning.demo` (Nguyễn Thị Lan) | Python, Pandas, SQL, Machine Learning |
| Giảng viên | `huy.le@luoning.demo` (Lê Đức Huy) | React, Flutter, Figma, Bảo mật web (chờ duyệt) |
| **Học viên demo** | **`an.nguyen@luoning.demo` (Nguyễn Văn An)** | Tài khoản chính khi trình diễn, trạng thái cố định (bên dưới) |
| Học viên khác | `ten.ho@luoning.demo`, ví dụ `binh.tran`, `mai.mai`, `thang.ha` | 29 học viên có hoạt động ngẫu nhiên |

Trạng thái của **Nguyễn Văn An** (cố định qua mọi lần seed):

| Khóa | Trạng thái | Dùng để trình diễn |
|---|---|---|
| Python cơ bản cho người mới bắt đầu (miễn phí) | Hoàn thành 100%, đã đánh giá 5 sao | Tiến độ, đánh giá |
| SQL từ cơ bản đến nâng cao (299k, đã thanh toán) | Học 4/6 bài | **Đề giữa kỳ đã mở**, đề cuối kỳ còn khóa (cần 80%) |
| Git và GitHub cho người mới bắt đầu (miễn phí) | Đang học dở bài 2 | Nút "Học tiếp" |
| Lập trình Java từ cơ bản đến nâng cao (399k) | **Chưa mua** | Thanh toán VNPay |

## 3. Dữ liệu có sẵn

- 3 giảng viên, 30 học viên, 12 khóa học (10 đã xuất bản, 1 chờ duyệt, 1 bản nháp), 54 bài giảng có video.
- Khoảng 138 lượt ghi danh rải từ tháng 9 đến nay, doanh thu khoảng 44 triệu đồng, vài giao dịch thất bại.
- Khoảng 90 đánh giá, 10 câu hỏi trong mục Hỏi đáp (có câu chưa được trả lời), 5 thông báo.
- Khóa **Java** và **SQL** có ngân hàng 18 câu hỏi, đề giữa kỳ (9 câu, 15 phút) và cuối kỳ (12 câu, 20 phút), kèm vài chục bài thi đã chấm.
- 2 buổi live đã lên lịch: Java (20:00, 2 ngày sau ngày seed) và SQL (19:00, 5 ngày sau).
- Video bài giảng là slide chữ tự sinh. Muốn thay bằng video thật, đặt file `demo/videos/<khóa>-<số bài>.mp4`
  (ví dụ `demo/videos/java-1.mp4`) rồi seed lại.

## 4. Kịch bản trình diễn (khoảng 15 phút)

Chuẩn bị: một cửa sổ trình duyệt thường và một **cửa sổ ẩn danh** (để đăng nhập hai vai trò cùng lúc khi demo live).

### 4.1. Khách chưa đăng nhập (2 phút)
1. Trang chủ: các khóa nổi bật, được đánh giá cao, mới nhất.
2. Thanh tìm kiếm: gõ "java"; lọc theo lĩnh vực.
3. Mở **Lập trình Java từ cơ bản đến nâng cao**: mô tả, "bạn sẽ học được", danh sách bài, đánh giá, giảng viên.
4. Bấm **Học thử** bài 1: xem video không cần đăng nhập.

### 4.2. Học viên Nguyễn Văn An (5 phút)
1. Đăng nhập `an.nguyen@luoning.demo`. Vào **Khóa học của tôi**: ba khóa với ba mức tiến độ.
2. Mở **Git và GitHub**, bấm **Học tiếp**: video phát tiếp đúng vị trí đang xem dở.
3. Mở **SQL**, tab **Đề thi**: đề giữa kỳ đã mở, đề cuối kỳ khóa vì mới học 65%.
   Làm đề giữa kỳ: đồng hồ đếm ngược, chọn đáp án (có câu nhiều đáp án), nộp bài, xem kết quả và đáp án đúng.
4. Tab **Hỏi đáp**: đặt một câu hỏi về bài đang học.
5. Mở **Java**, bấm **Mua khóa học**: chuyển sang VNPay sandbox, thanh toán bằng thẻ test
   (NCB `9704198526191432198`, tên `NGUYEN VAN A`, ngày phát hành `07/15`, OTP `123456`).
   Quay về trang kết quả, khóa học đã vào **Khóa học của tôi**. **Lịch sử thanh toán** có giao dịch mới.

### 4.3. Giảng viên Trần Quang Minh (5 phút)
1. Cửa sổ ẩn danh, đăng nhập `minh.tran@luoning.demo`. **Tổng quan**: học viên, doanh thu, đánh giá, biểu đồ theo tháng.
2. Mở khóa **Java**:
   - **Học viên**: danh sách, tiến độ, điểm giữa kỳ / cuối kỳ, tìm theo tên.
   - **Ngân hàng câu hỏi**: import từ file Excel mẫu, cấu hình đề (số câu theo mức độ, thời gian, tiến độ tối thiểu).
   - **Hỏi đáp**: lọc câu chưa trả lời, trả lời câu "HashMap có giữ thứ tự thêm vào không?".
   - **Thông báo**: đăng thông báo mới. Học viên nhận được ở chuông thông báo.
3. **Live**: bắt đầu buổi "Hỏi đáp trực tiếp: Lập trình hướng đối tượng", bật camera.
   Ở cửa sổ của An (vừa mua khóa Java), vào buổi live và nhắn tin trong khung chat.
   Nếu bỏ qua phần thanh toán, dùng buổi live của khóa **SQL** với giảng viên `lan.nguyen@luoning.demo`.
4. Kết thúc buổi live.

### 4.4. Quản trị (3 phút)
1. Đăng nhập admin. **Tổng quan**: người dùng theo vai trò, hoạt động 24 giờ, khóa theo trạng thái, doanh thu theo tháng.
2. **Duyệt khóa học**: mở **Bảo mật ứng dụng web cơ bản** (của Lê Đức Huy). Xem nội dung rồi duyệt hoặc từ chối kèm lý do.
   Giảng viên nhận thông báo kết quả.
3. **Quản lý khóa học**: lọc theo trạng thái, tìm theo tên giảng viên, gỡ một khóa (bắt buộc ghi lý do).
4. **Người dùng**: tìm, khóa / mở khóa tài khoản.

## 5. Sự cố thường gặp

| Hiện tượng | Nguyên nhân và cách xử lý |
|---|---|
| Không đăng nhập được tài khoản demo | Đang mở bản dev (`localhost:5173`, CSDL khác) hoặc trình duyệt tự điền mật khẩu cũ. Dùng http://localhost |
| VNPay báo lỗi, hoặc kẹt ở "Chưa nhận được xác nhận" | Chưa chạy ngrok. Thêm `COMPOSE_PROFILES=ngrok` vào `.env` rồi chạy `docker compose up -d`, kiểm tra http://127.0.0.1:4040. Sau đó **mua lại** vì VNPay không gửi lại IPN cho đơn cũ |
| Không bật được camera khi live | Trình duyệt chỉ cho dùng camera trên `localhost` hoặc HTTPS. Truy cập bằng IP của máy khác sẽ bị chặn |
| Buổi live đã kết thúc / không còn | Seed đã lâu, buổi live quá giờ. Seed lại, hoặc tạo buổi mới trong tab Live |
| `seed.py` báo "CSDL đã có dữ liệu demo" | Chạy lại các lệnh ở mục 1 (có `down -v`) |
| `down` báo "Network luoning_default Resource is still in use" | Container ngrok (bật bằng `--profile ngrok`) vẫn chạy. Dùng `docker compose --profile ngrok down -v` |
| Lỗi 502 ngay sau khi khởi động | Backend đang khởi động (khoảng 20 giây). `seed.py` đã tự chờ; trên trình duyệt thì tải lại trang |
