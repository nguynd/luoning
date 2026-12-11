# Ghi chú dự án Luoning

Tài liệu ghi lại những điểm cần lưu ý khi phát triển, những phần đã đưa ra ngoài phạm vi, và các đánh đổi nên trình bày trong báo cáo.

Cập nhật lần cuối: 19/11/2026.

---

## 1. Lưu ý kỹ thuật

### 1.1. Quy trình làm việc
- **Không chạy `./mvnw clean`** khi backend đang chạy ở cổng 8080, vì lệnh này xóa thư mục `target` mà bản đang chạy đang dùng. Muốn thử code mới thì chạy một bản tạm ở **cổng 8081**, thử xong thì tắt.
- **Chạy `npm run build` trước khi commit frontend.** Lint (oxlint) **không bắt được** import sai đường dẫn hay biến chưa khai báo, còn build thì có.
- Commit theo từng bước nhỏ, mỗi commit là một tính năng rõ ràng, để dễ quay lại khi có lỗi.
- Kiểm tra file đã tồn tại chưa **trước khi tạo file mới**, tránh ghi đè mất code cũ (đã xảy ra với `utils/errors.js` và đã được khôi phục từ git).

### 1.2. Database và JPA
- **Xóa bản ghi cha phải xóa hết bảng con trước (lỗi phát hiện ngày 22/11).** `deleteCourse` chỉ xóa bài giảng, quên xóa câu hỏi, cấu hình đề thi, buổi live và tin nhắn. Khóa đã import câu hỏi thì xóa sẽ vi phạm khóa ngoại, người dùng nhận 409 "dữ liệu không hợp lệ" rất khó hiểu. Mỗi khi thêm entity mới có `@ManyToOne Course`, phải sửa luôn `deleteCourse`.
- **JPQL bulk delete không cho nối bảng ngầm** kiểu `m.session.course.id`, nên phải dùng truy vấn con `where m.session.id in (select s.id ...)`.
- **`ddl-auto: update` chỉ thêm, không bao giờ sửa hay xóa:**
  - Không xóa cột hay ràng buộc unique cũ. Ví dụ ở bước 5.7b phải tự xóa unique `(enrollment_id, exam_type)` bằng SQL.
  - **Không cập nhật CHECK constraint của enum.** Hibernate 6 tạo `CHECK (category IN (...))`. Thêm giá trị mới vào enum mà không sửa constraint thì mọi INSERT/UPDATE với giá trị mới đều bị 409. Constraint hiện có: `courses_category_check`, `courses_status_check`. Ngày 07/12 đã sửa tay `notifications_type_check` để thêm `COURSE_SUBMITTED` (drop rồi add lại constraint với đủ 6 giá trị). Khi deploy lên máy mới thì bảng được tạo mới nên đã có sẵn giá trị này.
  - Thêm cột `NOT NULL` vào bảng đã có dữ liệu thì **bắt buộc** có `@ColumnDefault`. Thiếu nó thì PostgreSQL từ chối thêm cột, Hibernate chỉ ghi cảnh báo, và app lỗi khi truy vấn bảng đó.
  - Cách chuẩn trong dự án thật là dùng **Flyway** (hướng phát triển).
- **Enum luôn dùng `EnumType.STRING`**, không dùng `ORDINAL`. Chèn một giá trị vào giữa enum sẽ làm dữ liệu cũ **sai nghĩa mà không báo lỗi gì**.
- **Đổi tên hoặc xóa một giá trị enum** thì phải chuyển dữ liệu cũ trước. Nếu không, Hibernate lỗi khi đọc các dòng đó. Thứ tự: thêm giá trị mới → chuyển dữ liệu (SQL, trong một transaction) → xóa giá trị cũ.
- **N+1 query:** dấu hiệu nhận biết là số câu SQL **tăng theo số dòng kết quả**. Cách sửa:
  - `@EntityGraph(attributePaths = {...})`, có thể đi lồng nhau như `"course.instructor"`.
  - Hoặc `@Query ... GROUP BY` với interface projection.

  Số câu thừa **phụ thuộc vào dữ liệu**, nhờ bộ nhớ đệm cấp 1 (persistence context). Dữ liệu test thường chỉ có một giảng viên nên lỗi hay bị che.
- **`open-in-view: false`:** truy cập quan hệ LAZY ngoài transaction sẽ gây `LazyInitializationException`, tức lỗi 500. Cần `@Transactional` hoặc `@EntityGraph`.
- **`IN ()` rỗng không phải SQL hợp lệ.** Kiểm tra danh sách rỗng trước khi truy vấn (ví dụ `loadStats`).
- **`map.get()` có thể trả `null`.** Gán sẵn giá trị mặc định (`CourseStats.EMPTY`) hoặc dùng `getOrDefault`.
- **Phân trang bắt buộc có `ORDER BY`** ổn định (ví dụ `id DESC`). Không có thì một dòng có thể xuất hiện ở hai trang, hoặc không xuất hiện ở trang nào.
- `@Transactional(readOnly = true)` cho API chỉ đọc: Hibernate bỏ qua bước dirty checking.
- `@Modifying @Query("delete ...")` xóa nhiều dòng bằng **một câu SQL**, không tải từng dòng lên rồi xóa.

- **Đánh giá khóa học (R1, ngày 29/11):** bảng `course_reviews` có unique `(course_id, user_id)`, tức mỗi học viên chỉ một đánh giá cho mỗi khóa. Gửi đánh giá bằng `PUT /reviews/me` theo kiểu **upsert** (chưa có thì tạo, có rồi thì sửa), nên gọi nhiều lần vẫn chỉ có một bản ghi (lũy đẳng, đúng nghĩa của PUT). Thời điểm sửa do `@PreUpdate` tự cập nhật.
  - Thống kê bằng **một câu `GROUP BY rating`**: từ số lượng của từng mức sao tính ra điểm trung bình, tổng số và biểu đồ phân bố, không cần thêm câu `AVG` hay `COUNT` riêng.
  - `GET /reviews/me` trả **204** khi chưa đánh giá. "Chưa có" không phải lỗi, nên không dùng 404 (404 dành cho khóa học không tồn tại).
  - Danh sách công khai chỉ hiện **tên**, không hiện email người viết.
  - Thêm bảng `course_reviews` thì phải sửa luôn `deleteCourse` (đúng bài học ở câu 113).

- **Lỗi 500 khi test M1 (ngày 01/12): `TransientPropertyValueException`.** Trong `deleteLesson`, code **tải các entity `LessonMaterial`** lên để lấy tên file, nên chúng nằm trong persistence context ở trạng thái đang được quản lý. Sau đó code xóa chúng bằng **câu `delete` hàng loạt của JPQL**, câu này đi thẳng xuống DB mà không báo cho persistence context. Lúc xóa bài, Hibernate flush, thấy các entity "vẫn còn sống" trỏ tới bài vừa bị xóa, nên báo lỗi.
  - **Cách sửa:** chỉ truy vấn **tên file** (`select m.fileName ...`), không tải entity.
  - **Quy tắc:** đừng trộn entity đã tải với `@Modifying` delete trên cùng các dòng đó. Nếu bắt buộc phải trộn thì dùng `@Modifying(clearAutomatically = true)`.
- **Tài liệu PDF (M1):** kiểm tra 5 byte đầu tiên là `%PDF-` (magic bytes), không tin đuôi file. Tối đa 20 MB một file và 10 file một bài. File lưu với tên UUID; tên gốc lưu trong DB và trả về qua `Content-Disposition: inline; filename*=UTF-8''...`, để giữ dấu tiếng Việt và cho trình duyệt **mở xem** thay vì bắt tải về. Quyền tải giống quyền xem bài, riêng bài xem thử thì khách **không** được tải tài liệu. Xóa bài hoặc xóa khóa thì xóa cả tài liệu và file (sau commit).

- **Khóa tiêu biểu cho trang chủ (H1, ngày 02/12):** `GET /api/courses/featured?type=top-rated|popular|newest&limit=` (công khai, `limit` kẹp trong khoảng 1–20).
  - **Hai bước:** (1) một câu `GROUP BY` **chỉ lấy id** đã xếp hạng; (2) `findByIdIn` có `@EntityGraph("instructor")` nạp khóa học kèm giảng viên, rồi **sắp lại đúng thứ tự** của bước 1, vì `IN (...)` không giữ thứ tự. Lý do tách: nếu `GROUP BY` mà còn `JOIN FETCH` giảng viên thì phải gom theo cả các cột của giảng viên, rất dễ lỗi. Tổng cộng vẫn chỉ vài câu SQL cho cả hàng (cộng thêm `loadStats`).
  - **Đánh giá cao:** chỉ xếp các khóa có **từ 3 đánh giá trở lên** (`app.featured.min-reviews`, cấu hình được), xếp theo điểm trung bình, rồi số lượt đánh giá, rồi khóa mới hơn. Một khóa có 1 đánh giá 5 sao không được vượt khóa có 40 đánh giá 4,8 sao. **Phổ biến:** theo số enrollment. **Mới:** theo id giảm dần.
  - `Pageable` trong phương thức trả `List` chỉ dùng để **giới hạn số dòng** (LIMIT), không tạo câu đếm tổng.
  - Test thứ tự bằng cách chạy riêng với `--app.featured.min-reviews=1`: điểm 5,0 đứng đầu, rồi 4,0 với 2 đánh giá đứng trên 4,0 với 1 đánh giá.

### 1.3. Transaction
- **Propagation mặc định là `REQUIRED`:** method gọi method thì chạy **chung một transaction**, lỗi ở đâu cũng rollback cả hai.
- **`@Transactional` không có tác dụng khi:**
  - Method là `private` (proxy là class con nên không override được).
  - Gọi qua `this` trong cùng class (self-invocation, không đi qua proxy).
- **Ném `RuntimeException` (kể cả `ApiException`) thì mọi thay đổi bị rollback.** Muốn vừa lưu vừa báo lỗi thì trả kết quả bình thường. Ví dụ: tách API `submit` riêng thay vì chấm bài rồi ném lỗi "hết giờ".
- **Transaction không bao gồm ổ đĩa.** Ghi file xong mà commit DB thất bại thì file vẫn nằm trên ổ đĩa (file mồ côi, không phải mất file). Xóa file cũ phải để **sau khi commit** (`deleteAfterCommit`). Gọi API bên ngoài (ví dụ LiveKit `DeleteRoom`) cũng phải để `afterCommit`.
- **Check-then-act** ("kiểm tra rồi mới làm") không an toàn khi có nhiều request đến cùng lúc. Lớp bảo vệ thật sự là **ràng buộc unique trong DB**. Vi phạm ràng buộc sinh ra `DataIntegrityViolationException`, và handler trả 409.

### 1.4. Bảo mật
- **401** nghĩa là chưa xưng danh (không có token, hoặc token sai). **403** nghĩa là đã xưng danh nhưng không có quyền.
- **SecurityConfig áp dụng quy tắc đầu tiên khớp.** Quy tắc riêng phải đặt **trước** quy tắc chung. Ví dụ `GET/PUT .../progress` chỉ cho STUDENT phải đứng trước `GET /api/courses/**` (cho tất cả) và `PUT /api/courses/**` (chỉ giảng viên).
- **API công khai mà controller gọi `CurrentUser.id(jwt)` thì khách gây NullPointerException, tức lỗi 500.** Lỗi 500 trong log thường là dấu hiệu của một lỗ hổng phân quyền. API công khai phải dùng `CurrentUser.idOrNull`.
- **IDOR:** luôn kiểm tra tài nguyên con có thuộc tài nguyên cha trên URL không (`findByIdAndCourseId`) và người gọi có phải chủ sở hữu không (`findOwnedCourse`).
- **Không tin dữ liệu do client tự khai.** `userId`, vai trò, tên người gửi chat đều lấy từ token phía server. Tiến độ xem video thì server tự kẹp giá trị và giới hạn theo thời gian thực.
- **Không trả entity ra ngoài, luôn qua DTO.** Không để lộ `password` hay đáp án đúng (`correctAnswers`) trong JSON, vì học viên đọc được qua DevTools → Network.
- **JWT là stateless:** không thu hồi được trước khi hết hạn. Tài khoản bị khóa được chặn bằng cách kiểm tra DB trong converter.
- **Mỗi mục đích dùng một secret riêng** (JWT đăng nhập, token video, LiveKit). Lộ một secret thì không ảnh hưởng các phần khác.
- **Token video là bearer token:** ai cầm link thì xem được trong 2 giờ. Đây là đánh đổi đã chấp nhận.
- **User enumeration:** đăng nhập sai email hay sai mật khẩu đều trả **cùng một** thông báo.
- **File upload:** kiểm tra **magic bytes** (JPEG `FF D8 FF`, PNG `89 PNG`, WEBP `RIFF....WEBP`), không tin đuôi file. **Không cho SVG** vì có thể chứa script (XSS).
- **Kiểm duyệt khóa học (thêm ngày 21/11):**
  - Giảng viên không tự xuất bản được. Luồng là `DRAFT → PENDING_REVIEW` (gửi duyệt, phải có ít nhất 1 bài). Admin duyệt thì thành `PUBLISHED`; từ chối thì khóa về `DRAFT` kèm `rejectionReason`.
  - Các bước chuyển mà giảng viên được phép nằm trong **bảng `INSTRUCTOR_TRANSITIONS`** (Map trạng thái → tập trạng thái đích). Dùng bảng thì dễ đọc và dễ kiểm tra hơn một chuỗi `if`.
  - Duyệt hoặc từ chối một khóa không ở trạng thái chờ duyệt thì trả 409. Trường hợp này xảy ra khi hai admin cùng bấm, hoặc giảng viên vừa rút lại.
  - Admin phải **xem được** khóa chưa xuất bản và mọi bài trong khóa để duyệt, nên `findVisibleCourse` và `hasFullAccess` có thêm `isAdmin`. Hàm này tốn thêm một câu SQL, nhưng chỉ chạy ở nhánh hiếm gặp.
  - Tài khoản giảng viên do admin tạo, trang đăng ký công khai chỉ tạo học viên. Đây là lớp kiểm soát thứ nhất; kiểm duyệt khóa học là lớp thứ hai.
  - Đã sửa `courses_status_check` bằng tay để thêm `PENDING_REVIEW`.
  - **Admin gỡ khóa vi phạm:** `PUT /api/admin/courses/{id}/takedown` kèm lý do. Khóa chuyển `PUBLISHED → ARCHIVED`; học viên đã trả tiền vẫn học được, nhưng không ai đăng ký mới được.
  - **Khóa bị admin gỡ (ARCHIVED và có lý do) thì giảng viên không tự mở lại được**, chỉ được gửi duyệt lại (`allowedTransitions`). Nếu không chặn, giảng viên bấm "Xuất bản lại" là việc gỡ coi như vô tác dụng. Khóa giảng viên tự gỡ thì không có lý do, nên vẫn tự mở lại được.
  - `rejectionReason` dùng chung cho hai trường hợp "từ chối duyệt" và "bị gỡ". Trạng thái (`DRAFT` hay `ARCHIVED`) cho biết đó là trường hợp nào.

### 1.4b. Thanh toán VNPay
- **Hai đường báo kết quả:** **IPN** (server VNPay gọi thẳng server mình) là **nguồn sự thật duy nhất**, chỉ ở đây mới chuyển sang PAID và tạo enrollment. **Return URL** (trình duyệt được chuyển về) chỉ để hiển thị; trang kết quả hỏi lại server bằng `GET /api/payments/{id}` (câu 146).
- **Ký (V1, `VnPaySigner`):** sắp xếp tham số theo tên từ a đến z, bỏ tham số rỗng, mã hóa giá trị bằng `URLEncoder` với **US_ASCII** (dấu cách thành `+`, giống hệt code mẫu của VNPay), nối `ten=gia_tri` bằng `&`, rồi tính **HMAC-SHA512** với `vnp_HashSecret` và đổi sang dạng hex. Khi kiểm tra chữ ký phải **bỏ `vnp_SecureHash` và `vnp_SecureHashType`** ra khỏi chuỗi trước khi ký lại. So sánh bằng `MessageDigest.isEqual` (thời gian hằng số). Có 6 unit test, trong đó một test **đối chiếu với thư viện `hmac` của Python**.
- `vnp_Amount` = số tiền **× 100**. `vnp_CreateDate` và `vnp_ExpireDate` theo **giờ Việt Nam**, định dạng `yyyyMMddHHmmss`. `vnp_OrderInfo` viết không dấu. `vnp_IpAddr`: chạy local thì IPv6 `0:0:0:0:0:0:0:1` được đổi thành `127.0.0.1`; đi qua proxy thì lấy từ `X-Forwarded-For`.
- **Chốt giá lúc tạo đơn** (`payments.amount`), vì IPN phải đối chiếu với số này chứ không với giá khóa học hiện tại (câu 147).
- Đăng ký thẳng một khóa có phí giờ trả **402 Payment Required**. Khóa miễn phí vẫn đăng ký thẳng như cũ.
- `vnp_ReturnUrl` có kèm `?paymentId=...`, để trang kết quả biết phải hỏi server về đơn nào.
- **Kiểm tra trên sandbox thật (02/12):** link đúng chữ ký thì VNPay trả **302 sang `PaymentMethod.html`**; chữ ký sai thì chuyển sang trang lỗi **mã 70**.
- **IPN (V2, `GET /api/payments/vnpay/ipn`, công khai):** API này được bảo vệ bằng **chữ ký**, không phải bằng đăng nhập. Thứ tự kiểm tra: chữ ký (sai thì `97`) → tìm đơn theo `vnp_TxnRef` (không thấy thì `01`) → số tiền ×100 khớp đơn (sai thì `04`) → đơn còn PENDING (không còn thì `02`, lũy đẳng). Thành công khi `vnp_ResponseCode = 00` **và** `vnp_TransactionStatus = 00`, khi đó chuyển PAID và tạo enrollment. Thất bại (ví dụ `24` là khách bấm hủy) thì chuyển FAILED, nhưng **vẫn trả `00`**, vì `00` nghĩa là "đã ghi nhận kết quả". Lỗi bất ngờ thì trả `99` để VNPay gửi lại. API **luôn trả HTTP 200 kèm JSON**.
  - **Khóa dòng `SELECT ... FOR UPDATE`** (`@Lock(PESSIMISTIC_WRITE)`): hai IPN đến cùng lúc thì request thứ hai phải chờ, rồi thấy đơn đã xử lý. Đã test bằng hai luồng chạy song song, kết quả là `00` và `02`.
  - Học viên đã có khóa (ví dụ trả tiền hai lần từ hai tab) thì chỉ chuyển PAID, không tạo enrollment trùng, và **ghi log để hoàn tiền**.
  - Test bằng IPN giả lập, ký bằng khóa thật đọc từ `.env`. Học viên test `hv-p1` giờ đã có khóa «An toàn thông tin cơ bản» (id 49) qua thanh toán giả lập.
- **Giao diện thanh toán (V3):** khóa có phí hiện nút **"Mua khóa học"**, gọi `POST /payments` rồi chuyển hẳn sang VNPay bằng `window.location.href`. VNPay là một trang **bên ngoài** ứng dụng, nên không dùng `navigate` của React Router. Trang `/payment/result?paymentId=...` **hỏi lại server mỗi 2 giây** (tối đa khoảng 30 giây) cho tới khi đơn hết PENDING, vì IPN có thể về **chậm hơn** trình duyệt vài giây. Tham số `vnp_ResponseCode` trên URL **chỉ dùng để chọn câu giải thích** (ví dụ 24 là "Bạn đã hủy giao dịch"), không dùng để quyết định kết quả.
- **Test thanh toán thật từ đầu đến cuối (02/12, 14:54):** học viên `hv-test32b` mua khóa «CI/CD với GitHub Actions» (349.000 ₫) bằng thẻ NCB test. VNPay thật gọi IPN (`User-Agent: VNPAY GATEWAY/2.0`, IP `58.187.148.92`) qua ngrok về 8080, với `vnp_ResponseCode=00`, `vnp_TransactionStatus=00`, `vnp_TransactionNo=15756553`. Backend trả `{"RspCode":"00","Message":"Confirm Success"}`, tạo enrollment với `pricePaid = 349000`, và xem tiến độ khóa đó trả 200.
  - **Trường hợp hủy (15:01):** khóa «MongoDB và cơ sở dữ liệu NoSQL» (299.000 ₫), khách bấm hủy trên VNPay. IPN thật về với `vnp_ResponseCode=24`, `vnp_TransactionStatus=02`. Backend trả `00`, chuyển đơn sang FAILED, và **không** tạo enrollment (xem tiến độ trả 403).
  - **Xem lịch sử request đi qua ngrok:** mở `http://127.0.0.1:4040` (trang theo dõi của ngrok), hoặc gọi API `http://127.0.0.1:4040/api/requests/http`. Ở đó xem được đầy đủ tham số VNPay gửi và nội dung server trả về, tiện để đối soát khi có khiếu nại.
- **Lịch sử thanh toán và đơn treo (V4):** API `GET /api/payments/me` và trang `/my-payments` (header có link "Lịch sử thanh toán"). Đơn PENDING quá 15 phút (link VNPay đã hết hạn) được trả kèm **`expired: true` tính lúc đọc**, thay vì thêm trạng thái `EXPIRED` vào enum, để khỏi phải sửa CHECK constraint bằng tay (bẫy `courses_status_check`). Đơn thất bại hoặc hết hạn thì có link "Mua lại", tức **tạo đơn mới**, không dùng lại đơn cũ, vì `vnp_TxnRef` và thời hạn đã gắn với đơn cũ. Trang kết quả gặp đơn hết hạn thì thôi không hỏi lại server nữa.
- Mỗi lần test, nhớ bật cả backend lẫn `ngrok http --domain=sprig-sulfate-karaoke.ngrok-free.dev 8080` (bản ngrok 3.3.1 cài qua winget dùng `--domain`, không có `--url`).
- **Chạy bằng Docker:** ngrok **không tự bật** với `docker compose up -d`, phải thêm `--profile ngrok` (container ngrok trỏ vào `web:80`, Nginx chuyển `/api` sang backend). Quên bật thì VNPay vẫn thanh toán xong và chuyển trình duyệt về, nhưng IPN không vào được máy. Trang kết quả cứ "chờ xác nhận" khoảng 30 giây rồi dừng, đơn nằm PENDING. Đây không phải lỗi code (gặp lại ở PAY-02, 09/12).
- **`vnp_OrderInfo` phải không dấu** ("Thanh toan khoa hoc 49"): VNPay yêu cầu nội dung đơn hàng không có dấu tiếng Việt và không có ký tự đặc biệt. Vì vậy, khi thêm dấu cho các câu báo lỗi của backend (09/12), chuỗi này được giữ nguyên.

### 1.5. Bài thi
- **Snapshot đề thi:** câu hỏi và đáp án được **sao chép** vào lượt thi lúc bắt đầu. Sửa hoặc xóa câu trong ngân hàng không ảnh hưởng bài đã thi. Mặt trái là sửa đáp án sai trong ngân hàng thì **điểm cũ không đổi**; muốn sửa điểm phải có tính năng chấm lại (hướng phát triển).
- **Dùng `Double` (có thể null) cho điểm:** `null` là chưa thi, khác với 0 điểm.
- `GRACE_SECONDS = 30` khi nộp bài: chấp nhận cho thêm khoảng 1% thời gian, đổi lại không ai mất bài vì mạng chậm.
- Ngân hàng câu hỏi nên có **gấp 2–3 lần** số câu cần cho mỗi mức độ, để đề đa dạng khi làm lại.
- `orElseGet(() -> ...)` chỉ tạo object khi cần. `orElse(new ...)` thì **luôn** tạo, kể cả khi đã có giá trị.
- **Giao diện làm bài (F4a):**
  - `POST /attempts` làm **đồng hồ bắt đầu chạy**, và nếu lượt trước đã nộp thì **mở luôn lượt mới**. Vì vậy trang làm bài **không tự gọi POST khi vừa mở trang**: nó đọc tổng quan (GET) trước, chỉ tự vào lại khi `status = IN_PROGRESS`; các trường hợp còn lại phải chờ học viên bấm "Bắt đầu". Nếu không làm vậy, học viên F5 trang kết quả là bị mở lượt mới ngoài ý muốn.
  - Đồng hồ tính `endAt = Date.now() + remainingSeconds` của **server**, nên không phụ thuộc giờ trên máy học viên. Đồng hồ là một component riêng, mỗi giây chỉ component đó render lại.
  - Phân biệt câu **đã chọn nhưng chưa lưu** (màu vàng) với câu **đã lưu** (màu teal). Khi hết giờ, hệ thống cố lưu nốt các câu chưa lưu (server còn nhận thêm 30 giây) rồi mới tự nộp. Còn câu chưa lưu mà đóng tab thì trình duyệt hỏi lại (`beforeunload`).
- **Yêu cầu tiến độ tối thiểu trước khi làm bài** (thêm ngày 26/11 theo yêu cầu của bạn):
  - `ExamConfig.minProgressPercent` (0–100, 0 là không yêu cầu). Cột dùng kiểu **`Integer` cho phép null**, vì `ddl-auto` thêm cột vào bảng đã có dữ liệu; cột `int` NOT NULL sẽ báo lỗi (cùng bài học với `watched_seconds`). Getter trả null thành 0.
  - Tiến độ được tính bằng **`ProgressCalculator`**, nên giống hệt con số học viên thấy ở "Khóa học của tôi". Nếu viết công thức riêng thì sẽ có lúc học viên thấy 80% mà vẫn bị báo "chưa đủ 80%".
  - **Chỉ chặn khi mở lượt mới.** Lượt đang làm dở đã được trả về từ trước, nên giảng viên tăng yêu cầu giữa chừng cũng không làm mất bài đang làm.
  - Kiểm tra tiến độ nằm **sau** kiểm tra đề có mở không: đề đang đóng thì báo "Đề chưa mở" trước, rõ ràng hơn.
  - **Mặc định:** giữa kỳ 50%, cuối kỳ 100% (`DEFAULT_MIDTERM_MIN_PROGRESS`, `DEFAULT_FINAL_MIN_PROGRESS`). Giá trị null trong DB (đề cũ, hoặc đề chưa cấu hình) được hiểu là mặc định theo loại đề; đề đã lưu một giá trị cụ thể thì giữ nguyên giá trị đó.
  - **Chèn bài kiểm tra vào danh sách bài trên trang học, giống Udemy:** `ProgressCalculator.unlockLessonId(lessons, min)` giả sử học viên học lần lượt từ bài 1, và tìm **bài đầu tiên mà học xong thì đạt mức yêu cầu**. Hàm dùng đúng công thức của `calculate`, kể cả phần chặn 99% khi chưa xong hết, nên yêu cầu 99% hay 100% đều chỉ mở sau bài cuối. Có 6 unit test. Backend trả `unlockLessonId` trong phần tổng quan bài thi, và frontend **không tự tính lại**.
  - Trang học tải lại tổng quan bài thi mỗi khi số bài đã xong tăng lên, nên vừa xem xong bài mở khóa là mục bài kiểm tra tự chuyển từ 🔒 sang "Làm bài". Đang ở đúng bài mở khóa và đã đủ điều kiện thì dưới video hiện thêm nút "Làm bài kiểm tra".
  - Lưu ý: vị trí chèn là ước tính theo thứ tự học. Học viên học nhảy cóc thì có thể đủ điều kiện ở chỗ khác; điều kiện thật do `startExam` kiểm tra.

  - **Hiển thị cả đề trên một trang** (theo yêu cầu của bạn ngày 26/11), chia trang 20 câu mỗi trang. Bấm số ở danh sách câu thì cuộn tới câu đó. Nếu câu nằm ở **trang khác**: ghi id vào ref, đổi trang, rồi effect `[page]` mới cuộn, vì lúc bấm thì thẻ của câu đó chưa có trên trang. `scroll-mt-24` giúp thanh đồng hồ dính ở trên không che mất đầu câu.

### 1.6. Lớp học trực tuyến (LiveKit)
- **Token LiveKit chỉ được kiểm tra lúc kết nối.** Muốn đá mọi người ra thì gọi `DeleteRoom`.
- Kết thúc buổi học: cập nhật DB trước, rồi `afterCommit` mới gọi `DeleteRoom`, để DB và LiveKit không lệch nhau.
- Buổi học quá giờ được tác vụ `@Scheduled` tự kết thúc. Thao tác này idempotent, nên chạy trùng ở 2 bản backend vẫn an toàn.
- `canPublishData = false`: mọi tin chat bắt buộc đi qua Spring, để không giả mạo được giảng viên và không spam được.
- **Muốn xem trên điện thoại**, cần làm đủ 4 việc:
  1. Dùng `--node-ip` là IP LAN.
  2. Thêm địa chỉ đó vào CORS.
  3. Mở firewall cho cổng 7880, 7881, 7882/UDP.
  4. Dùng **HTTPS** nếu cần bật camera hoặc mic.
- **Frontend live (L2):**
  - **Trình duyệt chặn tự phát âm thanh** khi người dùng chưa bấm gì trên trang. Phải theo dõi `room.canPlaybackAudio`, hiện nút "Bật âm thanh", rồi gọi `room.startAudio()` **trong sự kiện click**.
  - `DisconnectReason.UNKNOWN_REASON` có giá trị là **0**, tức là falsy. Phải kiểm tra bằng `endReason !== null`, không dùng `if (endReason)`.
  - **Mỗi sự kiện, đọc lại toàn bộ trạng thái phòng** (`takeSnapshot`) thay vì cộng trừ từng track. Cách này đơn giản hơn và không bị lệch trạng thái.
  - Khi rời trang, **gỡ listener trước rồi mới `disconnect()`**. Nếu làm ngược lại, việc tự ngắt kết nối sẽ bị báo nhầm là "buổi học đã kết thúc".
  - Cùng một người mở hai tab thì tab cũ bị ngắt (`DUPLICATE_IDENTITY`), vì identity trong token là `user-{id}`.
  - `livekit-client` rất nặng (khoảng 550 kB). Dùng `React.lazy` để chỉ tải khi vào lớp.
  - Kiểm tra nhanh token có hợp lệ không: `GET http://localhost:7880/rtc/validate?access_token=...` trả về `success`.
- **Chat trong lớp (L3):**
  - Một tin có thể đến **2 lần**: từ response của POST (người gửi) và từ gói tin LiveKit (cả phòng). Lịch sử tải về cũng có thể trùng với tin vừa đến. Vì vậy **gộp theo `id`**, rồi sắp xếp theo `id`.
  - **Tải lại lịch sử mỗi lần (kết nối lại)** để bù những tin bị lỡ trong lúc mất mạng. Việc gộp theo `id` giúp tải lại bao nhiêu lần cũng không bị trùng.
  - Bỏ qua gói tin có `participant`: token đặt `canPublishData=false` nên **chỉ server gửi được**. Gói tin đến từ một người trong phòng là bất thường.
  - Callback `onChat` để trong `useRef`. Nếu đặt vào danh sách phụ thuộc của effect, mỗi lần render effect sẽ **ngắt kết nối rồi vào lại phòng**.
  - Khi người dùng đang cuộn lên đọc tin cũ thì **không tự cuộn xuống** lúc có tin mới; tự gửi tin thì luôn cuộn xuống.
  - Khung chat cao bằng cột video: bọc trong `relative` và `absolute inset-0`, để danh sách tin dài **không kéo giãn** cả hàng lưới.
  - `SendData` chạy **đồng bộ** trong request POST. Phòng LiveKit chưa có ai (test bằng script) thì chờ khoảng 3 giây rồi trả 503. Trong thực tế người gửi luôn ở trong phòng nên rất nhanh. Nếu muốn chắc chắn hơn, có thể chuyển sang `@Async` (xem hướng phát triển).
- **Chia sẻ màn hình (L4):**
  - Màn hình chia sẻ là **một track riêng** (`Track.Source.ScreenShare`), nằm song song với camera. Token của giảng viên phải cho phép nguồn `screen_share` và `screen_share_audio`.
  - **Không bao giờ lật màn hình chia sẻ.** Nếu lật, chữ trên slide bị ngược. Chỉ lật camera của giảng viên.
  - Bấm "Hủy" ở hộp chọn màn hình sẽ ném ra `NotAllowedError`. Đây không phải lỗi, nên không hiện thông báo.
  - Giảng viên bấm "Dừng chia sẻ" trên thanh của trình duyệt thì LiveKit tự gỡ track (`LocalTrackUnpublished`), giao diện tự cập nhật.
  - Trình duyệt trên điện thoại không có `getDisplayMedia`, nên ẩn nút chia sẻ.
  - Chia sẻ **chính tab đang mở lớp học** sẽ tạo hiệu ứng "gương trong gương". Nên chia sẻ cửa sổ hoặc tab khác.
- **Tình huống biên của live (L5):**
  - Học viên phân biệt được "giảng viên **vắng mặt**" (chưa vào lớp, rớt mạng, đóng tab) với "giảng viên **tắt camera**", bằng cách kiểm tra có người nào trong phòng có `permissions.canPublish` hay không, vì chỉ giảng viên có quyền phát.
  - Cảnh báo **10 phút trước khi phòng tự đóng**. API token trả thêm `autoEndAt` (thời điểm bắt đầu + thời lượng + 30 phút), do backend tính; frontend **không tự viết lại** con số 30 phút.
  - Đồng hồ đếm ngược nằm trong một **component nhỏ riêng**, nên mỗi 15 giây chỉ component đó render lại, không phải cả trang video.
  - Token LiveKit có hạn 6 giờ, nhưng khi đang kết nối thì **LiveKit server tự cấp lại token** cho client. Hết hạn chỉ thành vấn đề khi phải vào lại từ đầu, và lúc đó nút "Vào lại lớp" đã xin token mới.
  - **Gia hạn (L5b):** `POST /extend { minutes }` cho phép 15–60 phút mỗi lần, tổng thời lượng không quá 480 phút (`LiveSession.MAX_DURATION_MINUTES`, dùng chung với `@Max` của form tạo buổi). Sau khi commit, server phát gói tin topic `"session"` `{ durationMinutes, autoEndAt }`, nên **cảnh báo của cả lớp biến mất ngay**. Nếu không phát, học viên vẫn giữ `autoEndAt` cũ trong token và tiếp tục thấy cảnh báo sai.
  - Giảng viên thấy cảnh báo từ mốc **15 phút**, kèm nút +15 / +30. Học viên thấy từ mốc 10 phút. Nút nào làm tổng thời lượng vượt 480 phút thì bị ẩn.
  - **Chưa xử lý:** gọi `DeleteRoom` thất bại (LiveKit tạm lỗi) thì DB đã ghi buổi học kết thúc, nhưng người trong phòng vẫn xem tiếp được. Chat lúc đó trả 409.

### 1.7. Frontend (React)
- **Trạng thái tìm kiếm lưu trên URL** (`q`, `category`, `page`): F5, nút Back và gửi link đều giữ đúng.
- Khi đổi bộ lọc hoặc từ khóa thì **xóa `page`** (về trang đầu).
- Hàm `updateParams` tạo bản sao `new URLSearchParams(prev)` rồi mới sửa, không sửa thẳng state cũ.
- **Cờ `ignore` trong effect** bỏ qua kết quả của request cũ về muộn (race condition).
- **Mọi quyết định dựa trên state phải chắc state đó thuộc về URL hiện tại.** Ví dụ phải kiểm tra `course.id !== courseId`; thiếu nó thì `<Navigate>` đẩy người dùng về khóa cũ mãi.
- **Không dùng `useEffect` để "đồng bộ state theo prop"** nếu tính ra được giá trị đó. Ví dụ dùng `failedSrc === src` thay vì reset `failed`.
- `RequireRole` phải chờ `loading`: "chưa biết" khác với "chưa đăng nhập".
- **Phân quyền ở frontend chỉ để hiển thị.** Backend mới là nơi chặn thật.
- **Ảnh đầu trang dùng `loading="eager"`**, ảnh trong danh sách dùng `lazy`.
- **Cache ảnh 1 năm** chỉ an toàn khi URL đổi theo nội dung (`?v=<tên file>`).
- `sessionStorage` riêng cho từng tab, mất khi đóng tab; dùng để nhớ trang danh sách. `localStorage` dùng chung mọi tab và còn sau khi đóng trình duyệt; dùng cho cài đặt như chế độ sáng/tối. Luôn bọc `try/catch`.
- **URL khóa học dạng `/courses/22-mang-may-tinh-co-ban`:** chỉ số ở đầu là thật. Slug sai hoặc cũ sẽ tự chuyển về URL đúng (`replace`). URL sai định dạng thì hiện trang 404.
- `slugify`: `normalize('NFD')` tách dấu ra rồi xóa, riêng **"đ"/"Đ" phải đổi thủ công**.
- **Lỗi 400/404 khi tải trang theo URL thì hiện trang 404.** 401 và 403 **không** phải 404 (bài học có thật, chỉ là chưa có quyền xem).
- **Không lồng `<a>` trong `<a>`.** Thẻ khóa học đã là một link nên phần bên trong dùng `<p>`.
- `key` trong danh sách phải **duy nhất**. Dùng chính nội dung làm key sẽ lỗi khi có hai mục trùng nhau.
- **Tailwind: hai class cùng thuộc tính** (ví dụ `mt-1.5` và `mt-0`) thì class nào **sinh sau trong file CSS** sẽ thắng, không phụ thuộc thứ tự viết trong `className`. Muốn ghi đè thì bỏ hẳn class cũ (`inputClass.replace('mt-1.5 ', '')`).
- **Input chọn file:** sau khi đọc file thì đặt `event.target.value = ''`. Nếu không, chọn lại **đúng file đó** sẽ không kích hoạt `onChange`.
- **Upload file lớn:** dùng `onUploadProgress` của axios để hiện %. Nếu không, giảng viên tưởng trang bị treo và bấm lại.
- **Thứ tự kế hoạch (lỗi ngày 21/11):** luồng duyệt bắt buộc khóa phải có ít nhất 1 bài, nhưng giao diện thêm bài (F2c) lại xếp sau. Khi thêm một ràng buộc, phải kiểm tra người dùng đã có cách đáp ứng nó chưa.
- **API sửa bài học:** `videoUrl` và `durationSeconds` nếu là `null` thì giữ nguyên. Trước đây gán thẳng nên đổi tên bài là mất link video (cùng loại lỗi với `description` của khóa học).
- **Ô nhập số:** lưu giá trị trong state dạng **chuỗi**, chỉ đổi sang số khi gửi đi. Nếu lưu dạng số thì xóa trắng ô để gõ lại sẽ bị ép ngay thành `0`.
- **Cấu hình đề thi có thể "hỏng" sau khi lưu:** giảng viên xóa bớt câu hỏi thì cấu hình cũ cần nhiều câu hơn số ngân hàng còn lại, và học viên bấm "Bắt đầu" sẽ gặp 409. Trang đề thi so sánh cấu hình đã lưu với số câu khả dụng và cảnh báo trước.
- **Ô `datetime-local` không có múi giờ:** giá trị kiểu `"2026-11-25T20:00"` được hiểu là **giờ địa phương**. Khi gửi lên server thì dùng `new Date(value).toISOString()` để đổi sang UTC. Khi điền ngược vào ô thì **không dùng `toISOString().slice(0, 16)`**, vì cách đó ra giờ UTC và ô sẽ lệch 7 tiếng. Phải tự ghép chuỗi từ `getHours()` và các hàm tương tự (`toLocalInputValue`).
- **API trả 403 chưa chắc đã chặn đúng người:** `GET /live/sessions` cho cả học viên đã đăng ký gọi, nên trang quản lý buổi học phải tự kiểm tra `course.instructorId === user.id`. Khác với trang câu hỏi và đề thi, nơi API đã trả 403 cho mọi người không phải chủ khóa.

- **Chế độ sáng/tối (ngày 02/12):** mặc định, Tailwind bật các lớp `dark:` theo **cài đặt của hệ điều hành** (`prefers-color-scheme`), nên máy để chế độ tối thì trang tối theo, và máy hội đồng có thể thấy giao diện khác máy bạn. Đã đổi sang **bật theo class** bằng `@custom-variant dark (&:where(.dark, .dark *))`, mặc định là **sáng** giống Coursera và Udemy. Nút 🌙/☀️ trên header thêm hoặc bỏ class `.dark` trên thẻ `<html>`, và lưu lựa chọn vào `localStorage`.
  - **Chống nháy màu:** một đoạn script nhỏ trong `index.html` đặt class `.dark` **trước khi React chạy**; nếu đợi React mới đặt thì trang chớp trắng rồi mới tối.
  - `color-scheme: dark` giúp thanh cuộn, ô chọn ngày giờ và checkbox của trình duyệt đổi màu theo.

- **Cài hoặc gỡ gói npm trong lúc `npm run dev` đang chạy** (lỗi ngày 02/12, khi đổi từ lucide-react sang Font Awesome): Vite đóng gói sẵn thư viện vào `node_modules/.vite/deps` và không tự dọn gói cũ, nên trang báo `Failed to resolve import`, `504 Outdated Optimize Dep`, hoặc trắng trang, trong khi `npm run build` vẫn sạch. **Cách sửa:** dừng dev server rồi chạy `npm run dev -- --force` (xóa bộ nhớ đệm và đóng gói lại), sau đó bấm Ctrl+F5. Tốt nhất là **dừng dev server trước khi cài hoặc gỡ gói**.

- **Trang chủ mới (H2, ngày 03/12):** `/` là trang giới thiệu (phần đầu trang có ô tìm kiếm và linh vật, hàng "Tiếp tục học" cho học viên, các hàng khóa tiêu biểu trượt ngang; hàng rỗng thì ẩn). Danh sách đầy đủ chuyển sang **`/courses`**; mặc định của "quay lại danh sách" cũng đổi thành `/courses`.
  - **`CourseCarousel` không dùng thư viện:** `overflow-x-auto` cùng **`snap-x snap-mandatory`** (cuộn hay vuốt đều dừng đúng mép một thẻ). Nút ‹ › cuộn khoảng 90% khung (`scrollBy` có `behavior: 'smooth'`) và **tự ẩn khi đã tới đầu hoặc cuối**, tính theo `scrollLeft`, `clientWidth`, `scrollWidth`, có trừ 1px vì trình duyệt làm tròn số lẻ. `ResizeObserver` tính lại khi đổi cỡ cửa sổ. Thanh cuộn ẩn bằng `@utility no-scrollbar` tự khai báo, vì Tailwind 4 không có sẵn, nhưng **vẫn cuộn được** bằng chuột, bàn phím và vuốt.
  - Thẻ khóa học dùng chung: `CourseSummaryCard` (cho trang danh sách và các hàng trượt).
  - **Các hàng khám phá bỏ những khóa học viên đã đăng ký** (quyết định ngày 03/12), vì các khóa đó đã có ở hàng "Khóa học của bạn". Trang `/courses` thì **vẫn hiện**, nhưng thay dòng giá bằng nhãn **"✓ Đã đăng ký"**, để khỏi tưởng phải trả tiền lần nữa. Danh sách khóa đã đăng ký lấy qua hook dùng chung `useMyEnrollments`: dữ liệu gắn với `userId`, nên đổi tài khoản thì không bị dùng nhầm dữ liệu cũ. Lọc ngay trên trình duyệt bằng danh sách enrollment đã tải sẵn, xin dư 20 khóa rồi cắt còn 12. Chỉ vẽ các hàng khi đã biết **ai đang xem** và **danh sách đã đăng ký**, để thẻ không hiện ra rồi biến mất.

- **Cập nhật cùng ngày 03/12:** bạn thấy mỗi lĩnh vực một màu **quá sặc sỡ**, nên toàn bộ (ảnh bìa dự phòng, menu Khám phá, nút lọc) chuyển về **một màu thương hiệu** (teal của logo). Lĩnh vực vẫn phân biệt được nhờ **icon** (`categoryIcon` trong `utils/categories.js`). Bẫy Tailwind ghi bên dưới vẫn đáng nhớ.
- **Ảnh bìa dự phòng theo lĩnh vực (H3a, ngày 03/12):** khóa chưa có ảnh bìa hiện **màu chuyển và icon riêng của lĩnh vực** (`utils/categories.js`), thay cho chữ viết tắt trên cùng một màu. ⚠️ **Bẫy Tailwind:** Tailwind chỉ tạo CSS cho những class nó **đọc thấy nguyên văn** trong code, nên bảng màu phải viết đầy đủ `'from-indigo-500 to-indigo-800'`. Ghép chuỗi `` `from-${color}-500` `` thì class không có CSS, và ảnh bìa trắng trơn.
  - Nhãn "Sắp ra mắt" chuyển thành **huy hiệu ở góc ảnh bìa** (prop `badge` của `CourseCard`). Dòng số bài và thời lượng có icon.
  - **Các thẻ trong hàng trượt cao đều nhau:** ô bọc thẻ là `flex` cộng `[&>*]:flex-1`, nên thẻ bên trong kéo cao bằng ô.
  - Tổng thời lượng dưới 1 phút hiện **"dưới 1 phút"**, không làm tròn thành "0 phút".
- **Nút "Khám phá" trên header (ngày 03/12, thay cho các ô lĩnh vực cuối trang chủ, theo kiểu Udemy):** `ExploreMenu` mở khi **rê chuột vào** hoặc khi **bấm** (cho bàn phím và màn hình cảm ứng); đóng khi rời chuột, nhấn Esc, bấm ra ngoài, hoặc chọn một mục. Bảng xổ xuống dùng **`pt-2` thay vì `mt-2`**, để khoảng trống giữa nút và bảng **vẫn thuộc vùng rê chuột**; dùng `mt-2` thì chuột đi qua khe hở là menu tự đóng. Chỉ đăng ký listener `mousedown`/`keydown` trên `document` khi menu đang mở. Có `aria-expanded` và `aria-haspopup`.
- **H3b (ngày 03/12):** ô "Khám phá theo lĩnh vực" trên trang chủ (danh sách lấy từ API lĩnh vực, bấm vào sang `/courses?category=...`); trang `/courses` dùng khung 4 cột, nút lọc lĩnh vực có icon và **xuống dòng** (`flex-wrap`) thay vì cuộn ngang; thêm **chân trang** có dòng ghi nguồn Font Awesome (CC BY 4.0). Toàn bộ ứng dụng được bọc trong `flex min-h-screen flex-col`, phần giữa `flex-1`, để trang ngắn thì chân trang vẫn nằm sát đáy. Lint báo `new Date()` trong lúc render là **không thuần** (react purity), nên năm được tính một lần khi nạp file.

### 1.8. Tiến độ học
- **Một dòng `lesson_progress` cho mỗi cặp (enrollment, bài).**
  - Bài được tính là hoàn thành khi xem `≥ ceil(thời lượng × 0.9)`. Đã hoàn thành thì giữ nguyên.
  - Bài không có thời lượng thì mở ra là tính hoàn thành.
- **Đổi thiết kế ngày 19/11: tua cũng tính là tiến độ**, giống nhiều nền tảng. Học viên đã biết nội dung thì tua qua.
  - Client chỉ gửi `{ positionSeconds }`.
  - Server lưu `watchedSeconds = max(cũ, position)`, tức điểm xa nhất đã tới. Tua lùi để xem lại không làm giảm tiến độ.
  - Vị trí được kẹp về tối đa bằng thời lượng bài.
  - Giữ tên cột `watched_seconds`. Nếu đổi tên, `ddl-auto` sẽ tạo cột mới, còn cột cũ NOT NULL sẽ làm INSERT lỗi.
  - Hạn chế: kéo thanh video tới cuối là xong bài, nên % chỉ đo mức độ học viên đã đi qua bài.
- **Thiết kế cũ (đã bỏ, các câu 88 và 91 nói về nó):** client gửi `watchedDelta`, server giới hạn theo thời gian thực × 2.
- Lỗi khi lưu tiến độ **không hiện cho người dùng**, vì đây là việc chạy ngầm và lần gửi sau sẽ tự cập nhật lại.
- **Lỗi gặp khi test ngày 20/11: xem hết video nhưng không có ✓.**
  - Video thật dài 187 giây, nhưng `durationSeconds` nhập tay là 300. Mốc hoàn thành là 270, nên không bao giờ đạt.
  - **Thời lượng không được để giảng viên nhập tay.** Đã sửa bằng cách B: server tự đọc thời lượng từ file mp4 khi upload (`Mp4Duration`).
- **Server đọc thời lượng mp4 (`Mp4Duration`, có 10 unit test):**
  - File mp4 là chuỗi các hộp (box), mỗi hộp gồm `[4 byte kích thước][4 byte tên][nội dung]`.
  - Thời lượng nằm ở `moov` → `mvhd`, tính bằng `duration / timescale`.
  - `moov` có thể nằm **ở cuối file** (sau `mdat`), nên phải nhảy qua `mdat` bằng `seek`, không đọc nội dung của nó.
  - Kích thước hộp bằng `1` nghĩa là kích thước thật nằm trong 8 byte tiếp theo (file > 4 GB). Kích thước bằng `0` nghĩa là hộp kéo tới hết file. Kích thước nhỏ hơn header thì coi là file hỏng và dừng lại, nếu không sẽ **lặp vô hạn**.
  - Java không có số nguyên không dấu, nên đọc `uint32` bằng `readInt() & 0xFFFFFFFFL`.
  - Đọc được thời lượng cũng là **kiểm tra file có thật là mp4 không**, vì Content-Type do client tự khai. File không hợp lệ thì xóa ngay, trả 400.
  - Bỏ hỗ trợ webm: thời lượng của webm lưu theo kiểu khác (EBML), và video webm quay bằng trình duyệt thường không có thời lượng.
  - Bài đã upload video thì `PUT` gửi `durationSeconds` sẽ bị bỏ qua. Chỉ bài dùng link ngoài (`videoUrl`) mới nhận số nhập tay.
  - Video thật đọc ra 188 giây, trong khi trình phát hiện 3:07, vì trình phát cắt bỏ phần lẻ còn server làm tròn.
- **Lỗi gặp khi test: bài không có video vẫn gửi `positionSeconds: 0`** lúc rời trang, ghi đè vị trí đang xem dở. Sửa bằng `playedRef`: chỉ gửi sau khi đã có sự kiện `play` hoặc `seeked`. Không dựa vào `timeupdate`, vì một số trình duyệt bắn sự kiện này ngay khi tải video.
- **Phần trăm tính theo thời lượng:**
  - Bài đã xong tính đủ 100% thời lượng của bài.
  - Chưa xong hết thì tối đa 99%.
  - Khóa không có thời lượng thì tính theo số bài.
- **"Học tiếp":**
  1. Bài gần nhất còn dở: mở bài đó, tua tới đúng giây đang xem.
  2. Bài gần nhất đã xong: mở bài chưa xong **kế tiếp**, hết khóa thì vòng lại từ đầu.
  3. Xong hết: không có bài để học tiếp.
- **Xóa bài giảng** phải xóa tiến độ của bài đó trước, vì khóa ngoại sẽ chặn.

### 1.9. Dữ liệu test
- Giảng viên: `gv-test32@example.com` / `123456`, sở hữu các khóa 7–24, 26, 27, 31, 33, 44–49.
- Học viên: `hv-test32b@example.com` / `123456` (đã đăng ký khóa 6, 11, 14, 22, 23, 24) và `hv-p1@example.com` / `123456` (khóa 22, đã xong 100%).
- Khóa 22: bài 6 là bài xem thử, có video giả 2 KB; cần upload một file mp4 thật.
- 29 khóa đang bán, đã gán lĩnh vực CNTT. Các khóa 44–49 chưa có bài giảng và ảnh bìa.
- Khóa 11 "Java Spring Boot thực chiến" (ngày 26/11): 5 bài, id 19–23, đều có video thật. Thời lượng 1:37, 9:48, 0:24, 0:13, 0:17. Bài 1 là bài xem thử. File gốc nằm ở `seed-videos/1.mp4` đến `5.mp4` (đã đưa vào `.gitignore`).
- **Giới hạn dung lượng video upload (ngày 26/11):**
  - Trước đây là **500 MB** (`spring.servlet.multipart.max-file-size` và `max-request-size` trong `application.yaml`). Video bài 2 khóa 11 nặng **723 MB** nên bị từ chối. Đã **nâng lên 2 GB** theo yêu cầu của bạn.
  - Phải sửa **cả hai** thuộc tính: `max-request-size` là giới hạn của cả request, nhỏ hơn file thì vẫn bị chặn.
  - Spring ghi file upload tạm xuống **ổ đĩa**, không giữ trong RAM, nên file lớn không làm tốn bộ nhớ. `transferTo` chỉ chuyển file sang thư mục `uploads/videos/`.
  - Đổi cấu hình thì phải **khởi động lại backend**. File vượt giới hạn bị chặn ngay ở Tomcat, trước khi vào tới controller.
  - **Khi deploy, nhớ kiểm tra:** Nginx mặc định `client_max_body_size 1m`, phải đặt `2g`, nếu không mọi video đều bị lỗi **413** dù Spring cho phép; tăng thêm `proxy_read_timeout` để upload file lớn qua mạng chậm không bị cắt giữa chừng; và đảm bảo ổ đĩa server còn đủ chỗ.
  - Video quá nặng thì học viên mạng yếu xem bị giật. Hướng phát triển: nén hoặc chuyển mã khi upload (ffmpeg, HLS với nhiều mức chất lượng).


### 1.10. Kiểm thử thủ công trên trình duyệt (tư liệu cho chương kiểm thử)
- **Ngày 29/11/2026:** bạn chạy kịch bản 5 nhóm trên Chrome, với giảng viên ở cửa sổ thường và học viên ở cửa sổ ẩn danh. Kết quả: **đạt hết**.
  1. **Học và mở khóa bài thi** (khóa 11): ô bài kiểm tra nằm đúng sau bài mở khóa và tự mở khi đủ tiến độ; đổi mức tiến độ thì ô chuyển vị trí; video ngắn hiện số giây.
  2. **Làm bài thi:** màn hình xác nhận (đồng hồ chưa chạy); chia trang 20 câu; bấm số câu ở trang khác thì tự chuyển trang và cuộn tới; câu chưa lưu có màu vàng và F5 thì trình duyệt hỏi lại; vào lại đúng lượt đang làm; F5 sau khi nộp không mở lượt mới.
  3. **Xem lại bài:** tô xanh và đỏ đúng; bộ lọc "Câu sai" và "Bỏ trống" đúng.
  4. **Live:** học viên vào trước giảng viên; hình và tiếng; chia sẻ màn hình (camera ở góc, chữ không bị ngược); dừng chia sẻ bằng thanh của Chrome; chat dạng bong bóng; giảng viên đóng tab rồi vào lại; kết thúc buổi học.
  5. **Giảng viên:** bảng học viên (tiến độ và điểm); mặc định 50% / 100%; xóa ngân hàng câu hỏi phải gõ XOA.
- Trước đó: L2 và L3 (hình, tiếng, chat) đã test bằng hai trình duyệt ngày 26/11.
- **Chưa test bằng trình duyệt:** cảnh báo tự đóng và nút gia hạn (L5b; API đã test). Cách test nhanh là tạm đặt `auto-end-grace-minutes: 0`.

---

## 2. Câu hỏi ôn tập

Đã chuyển sang `docs/QUIZ.md` (chỉ lưu trên máy, không commit).

---

## 3. Hướng phát triển (ngoài phạm vi đồ án)

**Tài khoản và bảo mật**
- Refresh token, đăng xuất thu hồi token.
- Sửa timing attack khi đăng nhập (chạy BCrypt với hash giả khi không có email).
- Rate limit cho đăng nhập, đăng ký và chat.
- Thông báo và email (nhắc lịch học, kết quả thi).
- **Tạo tài khoản giảng viên qua email** (ý tưởng ngày 24/11, có thể làm sau 8/12 nếu còn thời gian dự phòng, khoảng 8–10 giờ):
  - Admin chỉ nhập họ tên và email.
  - Hệ thống gửi **link đặt mật khẩu dùng một lần**: token ngẫu nhiên, lưu bản băm, hết hạn sau 24 giờ.
  - **Không gửi mật khẩu nguyên văn**, vì ai đọc được hộp thư là vào được tài khoản.
  - Dùng chung cơ chế với **quên mật khẩu**; làm kèm API và trang **đổi mật khẩu** (hiện chưa có).
- **Quên mật khẩu** (ý tưởng ngày 24/11, làm chung với mục trên; cả hai khoảng 10–12 giờ):
  - Gửi **mã 6 số hoặc link** qua email, hết hạn sau 15 phút, dùng một lần, lưu bản băm. Người dùng nhập mã cùng mật khẩu mới trên trang đặt lại mật khẩu.
  - **Không thay mật khẩu cũ** bằng mật khẩu một lần. Nếu thay, bất kỳ ai nhập email của nạn nhân là khóa được nạn nhân ra ngoài. Mật khẩu cũ vẫn dùng được cho đến khi đặt mật khẩu mới.
  - Luôn trả về cùng một câu thông báo, dù email có tồn tại hay không, để chống dò email đã đăng ký.
  - Giới hạn số lần gửi theo email; chỉ cho nhập sai mã khoảng 5 lần.
  - Đặt lại thành công thì nên thu hồi các phiên đăng nhập cũ (cần refresh token, đã có trong backlog).
  - Gửi mail qua `spring-boot-starter-mail` và Gmail SMTP, App Password để trong `.env`.
  - Cần xử lý trường hợp gửi mail thất bại (gửi lại link).

**Khóa học**
- Giỏ hàng, mã giảm giá.
- Chia chương (section) cho bài giảng.
- Tìm kiếm không dấu (`unaccent` của PostgreSQL), tìm kiếm full-text.
- Giới thiệu giảng viên (bio), khóa học liên quan.
- Chứng chỉ hoàn thành khóa học.
- Duyệt lại khi giảng viên sửa khóa đã xuất bản. Cần lưu nhiều phiên bản khóa học: học viên thấy bản đã duyệt, admin xem bản nháp mới.
- Xác minh danh tính và hồ sơ năng lực khi cấp tài khoản giảng viên. Danh sách tiêu chí duyệt (checklist) và lịch sử duyệt.
- **Lĩnh vực:**
  - Lĩnh vực con hoặc **tag** (một khóa có nhiều tag).
  - Bảng danh mục để admin tự thêm, sửa, xóa.
  - Hiện số khóa trên từng lĩnh vực.
- **AI lọc và gợi ý khóa học** theo sở thích và lịch sử học.
- **URL slug thuần** kiểu Udemy (`/course/mang-may-tinh-co-ban`): cột `slug` unique, giữ nguyên khi đổi tên.
- **Video:**
  - Nén ảnh bìa nhiều kích cỡ.
  - Phát video theo đoạn (HLS) và DRM chống tải lậu.

**Bài thi**
- Chấm lại (regrade) khi giảng viên sửa đáp án sai.
- Chống gian lận khi thi (theo dõi chuyển tab, giới hạn IP).
- **Đảo thứ tự phương án A–D theo từng lượt làm** (ý tưởng ngày 26/11, khoảng 30 phút). Hiện tại chỉ thứ tự **câu hỏi** được đảo; phương án giữ đúng thứ tự trong ngân hàng, nên làm lại vài lần là nhớ được "câu này chọn A".
  - **Làm ở backend, đúng lúc chép câu hỏi vào `AttemptQuestion`:** đảo các phương án, rồi tính lại chữ cái của đáp án đúng theo thứ tự mới (ví dụ ngân hàng đúng là A, sau khi đảo thành C). Lưu đáp án, chấm điểm, xem lại bài và chấm từng phần đều dùng chữ cái **của bản chép**, nên không phải sửa gì thêm. Frontend cũng không phải sửa. Thứ tự cố định trong một lượt (F5 không nhảy), mỗi lần làm lại thì có thứ tự mới.
  - **Không làm ở frontend:** mỗi lần F5 lại ra thứ tự khác, trang xem lại bài phải đổi chữ cái thêm một lần, và logic chấm điểm với logic hiển thị dễ lệch nhau.
  - **Bẫy:** những phương án như "Cả A và B đều đúng" hay "Tất cả các đáp án trên" thì không đảo được. Đề xuất: câu nào có phương án chứa "cả A", "tất cả", "không có đáp án nào"... thì **giữ nguyên thứ tự** của câu đó. Cách khác là thêm cột "Không đảo" vào file Excel.
- **Đối soát thanh toán bằng querydr** (ý tưởng của bạn ngày 02/12): một tác vụ `@Scheduled` mỗi 5–10 phút quét các đơn PENDING quá 15 phút, gọi API truy vấn giao dịch của VNPay (`vnp_Command=querydr`, có ký giống lúc tạo link). VNPay báo đã thu tiền thì chuyển PAID và tạo enrollment, dùng chung logic với IPN. Còn lại thì chuyển FAILED. Cách này cứu được trường hợp IPN bị mất hẳn (server sập lâu, ngrok tắt quá thời gian VNPay gửi lại).
- **Phương án dự phòng: chấm điểm từng phần cho câu nhiều đáp án** (ghi ngày 26/11, chỉ làm **nếu thầy yêu cầu**, khoảng 1 giờ). Hiện tại câu nhiều đáp án được chấm **đúng hết mới có điểm**, bằng cách so sánh nguyên chuỗi `"AC".equals("AC")`.
  - **Luật mới:** nếu **mọi đáp án đã chọn đều đúng**, câu đó được `số đáp án chọn / số đáp án đúng`; **chọn sai dù chỉ một đáp án thì câu đó 0 điểm**. Câu một đáp án vẫn như cũ (0 hoặc 1).

    | Đáp án đúng | Học viên chọn | Điểm câu |
    |---|---|---|
    | AC | AC | 1 |
    | AC | A | 0,5 |
    | AC | AB | 0 (chọn sai B) |
    | AC | ABC | 0 (chọn sai B) |
    | AC | (bỏ trống) | 0 |
    | ACD | AD | 0,67 |

  - **Bước 1. Tạo hàm chấm một câu** (hàm thuần, dễ viết unit test, giống `ProgressCalculator`), file `service/ExamGrader.java`:
    ```java
    package com.yuddy.luoning.service;

    // Cham 1 cau theo luat "dung tung phan": chon sai 1 dap an -> 0 diem ca cau
    public final class ExamGrader {

        private ExamGrader() {
        }

        // correct: "AC" (dap an dung); selected: "A" hoac null (da chuan hoa: chu hoa, khong trung, sap xep).
        // Tra ve diem cua cau tu 0 den 1
        public static double credit(String correct, String selected) {
            if (selected == null || selected.isEmpty()) {
                return 0; // bo trong
            }
            for (char letter : selected.toCharArray()) {
                if (correct.indexOf(letter) < 0) {
                    return 0; // co chon 1 dap an sai -> ca cau 0 diem
                }
            }
            // Moi dap an da chon deu dung -> duoc ti le so dap an chon dung
            return (double) selected.length() / correct.length();
        }
    }
    ```
  - **Bước 2. Thêm cột điểm từng câu** vào `entity/AttemptQuestion.java`. Cột phải dùng `Double` (cho phép null), vì các bài cũ trong DB chưa có giá trị; `ddl-auto` sẽ tự thêm cột:
    ```java
    // Diem cua cau nay tu 0 den 1 (cham tung phan). null = bai nop truoc khi doi luat cham
    private Double earned;

    public Double getEarned() {
        return earned;
    }

    public void setEarned(Double earned) {
        this.earned = earned;
    }
    ```
  - **Bước 3. Thay hàm `grade()`** trong `service/ExamAttemptService.java`. Phần ghi thời điểm nộp và giữ điểm cao nhất không đổi:
    ```java
    // Cham tung phan: moi cau 0..1 diem (ExamGrader). Thang 10, lam tron 2 chu so.
    private void grade(ExamAttempt attempt) {
        List<AttemptQuestion> questions = attemptQuestionRepository.findByAttemptIdOrderByPositionAsc(attempt.getId());
        double total = 0;
        int fullyCorrect = 0; // so cau dung HOAN TOAN (hien "Dung 15/20 cau")
        for (AttemptQuestion q : questions) {
            double earned = ExamGrader.credit(q.getCorrectAnswers(), q.getSelectedAnswers());
            q.setEarned(earned);
            q.setCorrect(earned == 1.0); // so do dai bang nhau -> phep chia ra dung 1.0
            total += earned;
            if (earned == 1.0) {
                fullyCorrect++;
            }
        }
        double score = Math.round(total * 10.0 / attempt.getTotalQuestions() * 100) / 100.0;

        attempt.setCorrectCount(fullyCorrect);
        attempt.setScore(score);
        // Nop sau han thi ghi nhan thoi diem la han nop
        Instant now = Instant.now();
        attempt.setSubmittedAt(now.isAfter(attempt.getDeadline()) ? attempt.getDeadline() : now);

        // Enrollment giu DIEM CAO NHAT qua cac lan lam (bang diem buoc 5.8)
        Enrollment enrollment = attempt.getEnrollment();
        Double best = enrollment.getScore(attempt.getExamType());
        if (best == null || score > best) {
            enrollment.setScore(attempt.getExamType(), score);
        }
    }
    ```
    Ví dụ đề 3 câu, học viên được 1 + 0,5 + 0 = 1,5, thì điểm là 1,5 × 10 / 3 = **5,0**.
  - **Bước 4. Unit test** `src/test/java/com/yuddy/luoning/service/ExamGraderTest.java` (`junit-jupiter-params` đã có sẵn trong `spring-boot-starter-test`; ô trống trong `@CsvSource` được hiểu là `null`):
    ```java
    package com.yuddy.luoning.service;

    import org.junit.jupiter.params.ParameterizedTest;
    import org.junit.jupiter.params.provider.CsvSource;

    import static org.junit.jupiter.api.Assertions.assertEquals;

    class ExamGraderTest {

        @ParameterizedTest(name = "dung {0}, chon {1} -> {2}")
        @CsvSource({
                "AC,  AC,  1.0",
                "AC,  A,   0.5",
                "AC,  AB,  0.0",
                "AC,  ABC, 0.0",
                "AC,  ,    0.0",
                "B,   B,   1.0",
                "B,   A,   0.0",
                "ACD, AD,  0.6667",
        })
        void credit(String correct, String selected, double expected) {
            assertEquals(expected, ExamGrader.credit(correct, selected), 0.0001);
        }
    }
    ```
  - **Bước 5. Các chỗ đi kèm:**
    - `ReviewQuestionResponse` trả thêm `earned`, để trang xem lại bài hiện "đúng một phần (0,5)".
    - Frontend: sửa dòng nhắc trên câu nhiều đáp án thành "có thể có nhiều đáp án đúng; chọn sai một đáp án thì câu đó 0 điểm", và sửa màn hình luật trước khi làm bài.
    - Báo cáo: sửa phần mô tả luật chấm.
  - **Lưu ý:** các bài đã nộp trước khi đổi luật **không được chấm lại**, vì điểm đã lưu. Nếu cần chấm lại thì phải thêm một đoạn chấm lại hàng loạt các bài đã nộp, và tính lại điểm cao nhất trong `enrollments`.

**Lớp học trực tuyến**
- Nhiều camera, phát bằng OBS, ghi hình buổi học.
- Giơ tay phát biểu, cho học viên bật mic.
- Khóa phân tán (ShedLock) cho tác vụ định kỳ khi chạy nhiều bản backend.

**Tiến độ học**
- Chống gian lận tiến độ hoàn toàn phía server (DRM, kiểm tra luồng video thật).
- Cộng dồn phần lẻ thời gian khi client gửi tiến độ dày.

**Giao diện**
- **Giao diện điện thoại:** hiện chỉ đảm bảo "không vỡ" (bạn quyết định ngày 03/12 là chưa làm riêng). Hướng phát triển: menu thu gọn trên header, bố cục riêng cho màn hình nhỏ ở trang học, phòng học trực tuyến và bài thi.
- **Xếp hạng bằng trung bình Bayes** cho hàng "Được đánh giá cao nhất" (câu 156).
- **Hàng "Phù hợp với bạn" (gợi ý cá nhân hóa)**, ý tưởng ngày 03/12. Có thể làm theo từng mức:
  - (1) **Theo lĩnh vực:** lấy các khóa cùng lĩnh vực với khóa học viên đã đăng ký hoặc đánh giá cao, bỏ những khóa đã có.
  - (2) **Lọc cộng tác** ("học viên học khóa A cũng học khóa B"): đếm các cặp khóa cùng xuất hiện trong enrollment.
  - (3) **Theo nội dung** bằng embedding mô tả khóa học, hoặc dùng mô hình AI.
  - Khách chưa đăng nhập, hoặc học viên chưa có dữ liệu, thì quay về hàng "Phổ biến nhất" (bài toán khởi đầu lạnh, cold start).

**Hạ tầng**
- **Flyway** để quản lý thay đổi schema (thay cho `ddl-auto: update`).
- **Bản tiếng Anh (đa ngôn ngữ, i18n)**, ý tưởng ngày 03/12, bạn quyết định **gác lại**. Khối lượng đo thực tế: khoảng 655 dòng chữ tiếng Việt trong 56 file FE, khoảng 67 câu lỗi backend, ước tính 18–20 giờ. Cách làm: (1) FE dùng `react-i18next`, mỗi chữ thành một khóa trong `vi.json` / `en.json`, nút đổi ngôn ngữ trên header, lưu lựa chọn vào localStorage; (2) ngày giờ và tiền dùng `Intl` theo ngôn ngữ đang chọn; (3) backend trả **mã lỗi** (vd `COURSE_NOT_ENROLLED`) thay vì câu chữ, FE tự dịch; (4) nội dung do giảng viên nhập (tên khóa, mô tả, câu hỏi thi) **không dịch tự động**, muốn có thì cần thêm cột cho từng ngôn ngữ.
- **Thông báo lỗi backend đang là tiếng Việt không dấu** ("Ban chua dang ky khoa hoc nay") và hiển thị thẳng cho người dùng. Nên sửa thành có dấu trong đợt polish, dù có làm i18n hay không.
- **Tin nhắn riêng** giữa học viên và giảng viên: ngày 03/12 đổi lấy **Hỏi đáp + Cập nhật + chuông thông báo** (khoảng 14 giờ). Hỏi đáp công khai trong lớp đã thay được phần lớn nhu cầu hỏi giảng viên.
- **Bình luận dưới bản "Cập nhật"** (Udemy có), **gửi email** khi có cập nhật hoặc thông báo mới, và **đẩy thông báo tức thì** bằng SSE/WebSocket (hiện chuông hỏi lại server mỗi 30 giây).
- **Hồ sơ mở rộng** (quyết định ngày 03/12): **liên kết mạng xã hội** (Facebook, Instagram, X…), số điện thoại, giới tính **không làm**, vì chưa dùng vào việc gì và nên thu thập dữ liệu cá nhân tối thiểu (Nghị định 13/2023). **Đổi email** cần gửi mã xác minh tới email mới, làm sau khi đã có gửi mail (A3). **Trình cắt ảnh kéo thả** thay cho tự cắt vuông ở giữa.
- **Báo câu hỏi sai và chấm lại** (ý tưởng ngày 07/12, khi thêm nút Sửa câu hỏi). Hiện giảng viên đã sửa được từng câu, nhưng bài đã nộp **không chấm lại**, vì `AttemptQuestion` là bản chụp lúc làm bài. Hướng mở rộng: (1) nút "Báo câu này sai" ở trang kết quả bài thi, giảng viên thấy danh sách báo cáo theo câu; (2) nút "Chấm lại các bài đã nộp" sau khi sửa đáp án, tính lại điểm từ bản chụp kèm đáp án mới, ghi lịch sử điểm cũ/mới, có thông báo cho học viên. Ngày 07/12 đã quyết định **không làm** trong đồ án (ước tính khoảng 3 giờ cho phần báo lỗi): gửi báo cáo bằng thông báo chuông cho giảng viên, bấm vào thì mở thẳng hộp sửa câu hỏi đã có.
- Ứng dụng di động.
- Dọn file mồ côi định kỳ, tách `FileCleanupService` dùng chung.

**Cắt bớt nếu chậm tiến độ** (theo thứ tự): tin nhắn riêng, rồi tài liệu PDF. **Không cắt** live và VNPay.

---

## 4. Đánh đổi nên trình bày trong báo cáo

| Quyết định | Được | Mất |
|---|---|---|
| JWT stateless | nhanh, dễ mở rộng, dùng lại cho WebSocket | không thu hồi được token; phải kiểm tra tài khoản khóa bằng DB |
| Token video dạng bearer (2 giờ) | thẻ `<video>` phát được, không cần header | ai có link thì xem được trong 2 giờ |
| Snapshot đề thi | sửa ngân hàng không ảnh hưởng bài đã thi | đáp án sai cũng bị giữ, cần chấm lại |
| `GRACE_SECONDS = 30` khi nộp bài | không ai mất bài vì mạng chậm | dùng Postman có thể thêm khoảng 1% thời gian |
| Làm lại bài thi không giới hạn, giữ điểm cao nhất | học bằng cách làm lại | điểm không hẳn là năng lực thật; hiện thêm số lần làm |
| Chỉ duyệt khi xuất bản lần đầu | luồng đơn giản, không cần lưu nhiều phiên bản | khóa đã duyệt bị sửa nội dung thì không ai kiểm tra lại |
| Enum lưu `STRING` | thêm hoặc đổi thứ tự không hỏng dữ liệu | tốn vài byte; đổi tên phải chuyển dữ liệu và sửa CHECK constraint |
| Lĩnh vực là enum cố định, một cấp | đơn giản, kiểm tra ngay khi biên dịch | admin không tự thêm được |
| URL dạng id + slug | không cần DB, đổi tên không hỏng link | có số ở đầu URL |
| Id bài học trên URL (không dùng số thứ tự) | link luôn đúng bài khi sắp xếp lại | URL kém "đẹp" |
| Server tự đọc thời lượng mp4, không dùng ffmpeg | thời lượng luôn khớp file thật; kiểm tra luôn file có phải mp4; không cần cài thêm gì | chỉ hỗ trợ mp4, không chuyển đổi định dạng hoặc nén video |
| Tiến độ tính theo điểm xa nhất đã tới (tua cũng tính) | học viên đã biết nội dung không phải xem lại; code đơn giản | kéo thanh tới cuối là xong bài; % không chứng minh học viên đã xem thật |
| Ảnh cache 1 năm + `?v=` | tải nhanh, đổi ảnh vẫn cập nhật | mỗi lần đổi ảnh là một URL mới |
| `ddl-auto: update` | nhanh khi phát triển | không xóa hoặc sửa ràng buộc; phải sửa DB bằng tay |
