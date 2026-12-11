# Luoning – Nền tảng học trực tuyến

Đồ án tốt nghiệp: website học trực tuyến cho học viên, giảng viên và quản trị viên.

- **Học viên:** tìm khóa học, học video, làm bài thi giữa kỳ và cuối kỳ, hỏi đáp, đánh giá khóa học, mua khóa qua VNPay, vào lớp học trực tuyến.
- **Giảng viên:** tạo khóa học và bài giảng, nhập ngân hàng câu hỏi từ Excel, cấu hình đề thi, mở lớp trực tuyến.
- **Quản trị viên:** duyệt khóa học, quản lý người dùng, xem thống kê.

| Phần | Công nghệ |
|---|---|
| Backend | Spring Boot 4 (Java 21), Spring Security + JWT, JPA |
| Frontend | React 19, Vite, Tailwind CSS |
| Cơ sở dữ liệu | PostgreSQL 18 |
| Lớp học trực tuyến | LiveKit (WebRTC) |
| Thanh toán | VNPay sandbox |
| Triển khai | Docker Compose, Nginx |

---

## 1. Khởi động nhanh bằng Docker (khuyên dùng)

Toàn bộ hệ thống chạy trong Docker. Máy chỉ cần cài sẵn:

- [Docker Desktop](https://www.docker.com/products/docker-desktop/): mở lên và chờ báo *Engine running*.
- [Python 3](https://www.python.org/downloads/): để nạp dữ liệu demo.
- Git.

Không cần cài Java, Node.js hay PostgreSQL.

### Bước 1: Tạo file `.env`

```powershell
Copy-Item .env.example .env
```

Mở `.env` và điền giá trị. Mỗi biến có chú thích ngay trong file.

| Biến | Bắt buộc | Ghi chú |
|---|---|---|
| `DB_PASSWORD` | Có | Đặt tùy ý |
| `JWT_SECRET` | Có | Chuỗi ngẫu nhiên, tối thiểu 32 ký tự |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Có | Tài khoản admin được tạo ở lần khởi động đầu tiên |
| `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | Có | Đặt tùy ý; secret tối thiểu 32 ký tự |
| `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET` | Khi cần thanh toán | Đăng ký tại [sandbox.vnpayment.vn](https://sandbox.vnpayment.vn/devreg/) |
| `MAIL_USERNAME`, `MAIL_PASSWORD` | Không | Gmail + App Password, dùng cho chức năng quên mật khẩu. Để trống thì app vẫn chạy |
| `NGROK_AUTHTOKEN`, `NGROK_DOMAIN` | Khi cần thanh toán | Lấy miễn phí tại [dashboard.ngrok.com](https://dashboard.ngrok.com) |

> Không commit file `.env` (đã có trong `.gitignore`), vì file chứa mật khẩu và key.

### Bước 2: Khởi động

```powershell
docker compose up -d --build
```

Lần đầu mất khoảng 5–10 phút để tải image và build. Những lần sau chỉ mất vài giây. Backend cần thêm khoảng 20 giây để khởi động xong; trong lúc đó trang có thể báo `502 Bad Gateway`, chờ một chút rồi tải lại.

Mở trình duyệt: **http://localhost**

### Bước 3: Nạp dữ liệu demo (tùy chọn)

```powershell
python demo/seed.py
```

Lệnh này tạo 3 giảng viên, 30 học viên, 12 khóa học kèm video, đánh giá, hỏi đáp, đề thi và lịch học trực tuyến, mất khoảng 1 phút.

- Lần đầu chạy, script sinh video bằng **ffmpeg** (`winget install Gyan.FFmpeg`) và mất thêm khoảng 5 phút. Nếu đã có sẵn thư mục `demo/out` thì không cần ffmpeg.
- Mật khẩu chung của mọi tài khoản demo là `Demo@2026`. Ví dụ học viên `an.nguyen@luoning.demo`, giảng viên `minh.tran@luoning.demo`.
- Danh sách tài khoản đầy đủ và kịch bản trình diễn nằm trong [docs/DEMO.md](docs/DEMO.md).

### Bật thanh toán VNPay

VNPay cần gọi về máy qua Internet để báo kết quả thanh toán (IPN), nên phải chạy kèm ngrok. Cách tiện nhất là thêm dòng sau vào `.env`:

```
COMPOSE_PROFILES=ngrok
```

Từ đó `docker compose up -d` tự bật ngrok, `docker compose down` tự tắt ngrok. Nếu không muốn sửa `.env`, mỗi lần chạy thêm `--profile ngrok`: `docker compose --profile ngrok up -d`.

Trên trang quản trị VNPay sandbox, khai báo IPN URL là `https://<NGROK_DOMAIN>/api/payments/vnpay/ipn`. Có thể theo dõi request mà VNPay gửi về tại http://localhost:4040.

Thẻ test: ngân hàng **NCB**, số thẻ `9704198526191432198`, tên `NGUYEN VAN A`, ngày phát hành `07/15`, OTP `123456`.

### Dừng và làm mới

| Việc cần làm | Lệnh |
|---|---|
| Dừng (giữ dữ liệu) | `docker compose --profile ngrok down` |
| Xem log backend | `docker compose logs -f backend` |
| Xóa sạch dữ liệu rồi seed lại | Xem bên dưới |

```powershell
docker compose --profile ngrok down -v
Remove-Item -Recurse -Force uploads-docker -ErrorAction SilentlyContinue
docker compose up -d
python demo/seed.py
```

Dữ liệu được lưu ở hai nơi:
- Cơ sở dữ liệu nằm trong Docker volume `luoning_db-data`, bị xóa khi chạy `down -v`.
- Video, ảnh và PDF nằm trong thư mục `uploads-docker/`.

---

## 2. Chạy ở chế độ phát triển (khi sửa code)

Cần cài: **JDK 21**, **Node.js 20+**, **PostgreSQL** (cổng 5432, tạo sẵn database `luoning`) và Docker (chỉ để chạy LiveKit).

```powershell
# 1. LiveKit (lớp học trực tuyến)
docker compose up -d livekit

# 2. Backend: http://localhost:8080, đọc biến từ file .env
./mvnw spring-boot:run

# 3. Frontend (cửa sổ terminal khác): http://localhost:5173
cd frontend
npm install
npm run dev
```

Vite tự chuyển các request `/api` sang backend ở cổng 8080. Khi test VNPay ở chế độ này, chạy `ngrok http --domain=<NGROK_DOMAIN> 8080`.

Chạy unit test: `./mvnw test`.

---

## 3. Lỗi thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| `port is already allocated` ở cổng 80 | Thêm `WEB_PORT=8080` và `PUBLIC_URL=http://localhost:8080` vào `.env`, rồi mở http://localhost:8080 |
| Trang báo `502 Bad Gateway` ngay sau khi khởi động | Backend chưa khởi động xong, chờ khoảng 20 giây |
| Thanh toán xong nhưng kẹt ở "Đang chờ VNPay xác nhận..." rồi báo "Chưa nhận được xác nhận" | Chưa bật ngrok, nên IPN của VNPay không về được máy. Thêm `COMPOSE_PROFILES=ngrok` vào `.env`, chạy `docker compose up -d`, rồi **mua lại** (VNPay sandbox không gửi lại IPN cho đơn cũ; đơn cũ tự hết hạn sau 15 phút) |
| `down` báo `Network luoning_default Resource is still in use` | Container ngrok vẫn đang chạy. Dùng `docker compose --profile ngrok down` |
| Không bật được camera trong lớp trực tuyến | Trình duyệt chỉ cho bật camera trên `localhost` hoặc HTTPS. Hãy mở trang ngay trên máy chạy Docker |
| `seed.py` báo CSDL đã có dữ liệu demo | Xóa sạch dữ liệu rồi seed lại (mục *Dừng và làm mới*) |

---

## 4. Tài liệu

- [docs/DEMO.md](docs/DEMO.md): tài khoản demo và kịch bản trình diễn.
- [docs/TEST_CASES.md](docs/TEST_CASES.md): bộ test case và kết quả kiểm thử.
- [docs/NOTES.md](docs/NOTES.md): ghi chú kỹ thuật và hướng phát triển.
