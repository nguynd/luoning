# Ghi chú dự án Luoning

Tài liệu ghi lại những điểm cần lưu ý khi phát triển, các câu hỏi ôn tập kèm đáp án, những phần đã đưa ra ngoài phạm vi, và các đánh đổi nên trình bày trong báo cáo.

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

Ký hiệu: ✅ đúng · ⚠️ đúng một phần · ❌ chưa đúng · ⏳ chưa trả lời

### Phần 1: Tài khoản, JWT, bảo mật

**1. Đổi tên `.env` thành `.env.bak` rồi chạy app thì sao? Vì sao không báo "không tìm thấy file"?**
- Bạn trả lời: `.env` là optional, khi deploy tùy vào hệ điều hành server.
- Đáp án: `optional:` chỉ có nghĩa là thiếu file thì không lỗi. App **vẫn không chạy**, vì `${DB_PASSWORD}` không có giá trị ở nguồn nào: `Could not resolve placeholder 'DB_PASSWORD'`. Trên server, giá trị này lấy từ biến môi trường. ⚠️

**2. Muốn token hết hạn sau 1 giờ thì sửa ở đâu?**
- Bạn trả lời: sửa `expiration-minutes` thành 60.
- Đáp án: đúng, chỉ sửa yaml, không phải sửa code. ✅

**3. Hai user cùng mật khẩu `123456`, cột `password` có giống nhau không?**
- Bạn trả lời: không, vì mỗi user có salt khác nhau.
- Đáp án: đúng. BCrypt sinh salt ngẫu nhiên cho mỗi lần hash. ✅

**4. Vì sao sai email và sai mật khẩu đều trả cùng một thông báo?**
- Bạn trả lời: để hacker không biết email nào tồn tại rồi brute force vào email đó.
- Đáp án: đúng, kiểu tấn công này gọi là **user enumeration**. Vẫn còn lộ qua API đăng ký (409 khi email trùng) và qua **timing attack** (BCrypt chỉ chạy khi email tồn tại). ✅

**5. Hacker sửa `role` trong payload JWT thành ADMIN thì sao?**
- Bạn trả lời: không sửa được, vì payload không khớp signature.
- Đáp án: đúng. Hacker sửa được payload nhưng **không tạo được chữ ký mới**, vì không biết `JWT_SECRET`, nên server trả 401. ✅

**6. Admin hạ quyền giảng viên xuống STUDENT, nhưng token cũ còn hạn 20 giờ. Họ có tạo được khóa học không?**
- Bạn trả lời: có, vì stateless nên không thu hồi được token.
- Đáp án: đúng. Đây là nhược điểm của JWT. Cách khác là session (stateful) hoặc refresh token. ✅

**7. Học viên có token gọi `POST /api/courses` nhận 401 hay 403? Người không có token thì sao?**
- Bạn trả lời: 403; không có token thì 401.
- Đáp án: đúng. 401 là "bạn là ai?", 403 là "biết bạn rồi nhưng không được phép". ✅

**8. Chuyển `.anyRequest().authenticated()` lên đầu danh sách luật thì API đăng ký thế nào?**
- Bạn trả lời: API đăng ký không chạy?
- Đáp án: đúng ý. Thực tế Spring Security mới **không cho app khởi động**: `Can't configure requestMatchers after anyRequest`. ⚠️

**9. Ném `new RuntimeException("Không tìm thấy khóa học")` thay vì `ApiException.notFound` thì client nhận gì?**
- Bạn trả lời: "Không tìm thấy khóa học", vì lỗi không được đẩy xuống ApiException.
- Đáp án: client nhận **500**, không có message. Không handler nào bắt `RuntimeException` thường, và Spring Boot giấu message của lỗi bất ngờ. ❌

**10. Học viên bị 403 khi gọi `POST /api/courses`, response có JSON `detail` không?**
- Bạn trả lời: không.
- Đáp án: đúng. Lỗi 403 sinh ra trong filter nên body rỗng. ✅

**11. `register` và `createUser` đều có `@Transactional`. Có mấy transaction?**
- Bạn trả lời: một (lý do: phân chia nhiệm vụ giữa hai service).
- Đáp án: một, nhưng lý do là **propagation `REQUIRED`**: đã có transaction thì tham gia vào nó. ⚠️

**12. Học viên gọi `POST /api/admin/instructors` bị chặn ở tầng nào, mã gì?**
- Bạn trả lời: SecurityConfig, 403.
- Đáp án: đúng, controller không được gọi tới. ✅

**13. `deleteLesson` gọi `this.renumber()` (cũng có `@Transactional`). Annotation của `renumber` có tác dụng không?**
- Bạn trả lời: có tác dụng, `renumber` lỗi thì rollback và bài không bị xóa.
- Đáp án: annotation của `renumber` **không có tác dụng** vì gọi qua `this` (self-invocation). Code vẫn đúng, vì `renumber` chạy trong transaction của `deleteLesson`. ❌

**14. `createUser` là `private` mà có `@Transactional` thì sao?**
- Bạn trả lời: không có tác dụng vì AuthService không override được.
- Đáp án: kết luận đúng, nhưng class override là **proxy do Spring sinh ra** (class con của `UserService`), không phải `AuthService`. Java không cho override method `private`. ⚠️

**15. Ai thực thi `findByEmail` khi bạn không viết code?**
- Bạn trả lời: proxy? thư viện có sẵn của Spring Boot?
- Đáp án: **Spring Data JPA** sinh proxy cho interface lúc khởi động. Method `findBy...` được dịch từ tên method thành câu truy vấn. ⚠️

**16. Bỏ `required = false` rồi gọi không có `?role=` thì sao, handler nào xử lý?**
- Bạn trả lời: 400, do handler vừa viết.
- Đáp án: 400 nhưng do handler **`MissingServletRequestParameterException`** (thiếu tham số). Handler mới bắt `MethodArgumentTypeMismatchException` (có gửi nhưng sai kiểu). ⚠️

**17. Trả 100.000 user một lần thì gặp vấn đề gì?**
- Bạn trả lời: quá tải, nên phân trang khoảng 200 dòng mỗi trang.
- Đáp án: đúng, nhưng giao diện thường dùng 10–50 dòng mỗi trang, với `Pageable` và `Page<T>`. ✅

**18. Trước khi có handler, `?role=abc` vẫn ra 400. Ai trả 400, và tự viết handler được gì?**
- Bạn trả lời: Spring trả; handler cho biết rõ sai ở tham số nào.
- Đáp án: đúng. Handler cho message rõ ràng và định dạng JSON thống nhất (ProblemDetail). ✅

**19. Vì sao token cũ vẫn dùng được khi tài khoản đã bị khóa?**
- Bạn trả lời: server không hỏi DB, chỉ kiểm tra token có hợp lệ không.
- Đáp án: đúng. `JwtDecoder` chỉ kiểm tra chữ ký và `exp`, tính hoàn toàn trong bộ nhớ. ✅

**20. Bỏ `@ColumnDefault("false")`, chỉ giữ `= false` thì sao?**
- Bạn trả lời: tất cả user đang có sẽ bị khóa.
- Đáp án: PostgreSQL **từ chối thêm cột** NOT NULL không có DEFAULT vào bảng có dữ liệu. Hibernate chỉ ghi cảnh báo, sau đó mọi truy vấn `users` lỗi. ❌

**21. Vì sao kiểm tra tài khoản khóa ở converter, không ở `JwtDecoder`? Sau đó còn cần kiểm tra `isLocked` trong `login` không?**
- Bạn trả lời: chưa biết.
- Đáp án:
  1. `JwtDecoder` là bean dùng chung, chỉ nên kiểm tra **token** (chữ ký, hạn, mục đích). Kiểm tra khóa cần **truy vấn DB theo user**, nên đặt ở converter, nơi biến token thành người dùng.
  2. **Vẫn cần** kiểm tra trong `login`: converter chặn token cũ, còn `login` chặn việc **cấp token mới** cho tài khoản bị khóa.

  ⏳

### Phần 2: Khóa học, tìm kiếm, phân trang

**22. Mặc định `status` trong DB và trong Java nên là gì?**
- Bạn trả lời: DB để PUBLISHED, Java để DRAFT.
- Đáp án: đúng. Khóa cũ giữ nguyên hành vi (đang bán), khóa mới tạo là nháp. ✅

**23. Dùng `ORDINAL` rồi chèn `REVIEWING` vào giữa `DRAFT` và `PUBLISHED`?**
- Bạn trả lời: PUBLISHED thành REVIEWING.
- Đáp án: đúng, và tệ hơn: **ARCHIVED thành PUBLISHED**, khóa đã gỡ lại hiện lên. Không có báo lỗi nào. ✅

**24. Quyền xem bài khi khóa ARCHIVED dựa vào `status` hay enrollment?**
- Bạn trả lời: enrollment; `status` chỉ để hiện trên trang chủ.
- Đáp án: đúng. `status` quyết định hiển thị và đăng ký mới. Xem bài dựa vào enrollment hoặc là chủ khóa. ✅

**25. Đảo thứ tự điều kiện `(đã đăng ký || là chủ) && viewerId != null` thì khách xem khóa DRAFT thế nào?**
- Bạn trả lời: không xem được.
- Đáp án: vẫn 404, nhưng **tốn thêm một câu SQL thừa**, và dễ gây NullPointerException nếu ai đó viết `viewerId.equals(...)`. `&&` và `||` dừng sớm từ trái sang phải. ⚠️

**26. Khóa chuyển ARCHIVED, "Khóa học của tôi" còn hiện khóa đó không?**
- Bạn trả lời: có.
- Đáp án: đúng. ✅

**27. `size=12` thì `GET /api/courses` chạy bao nhiêu câu SQL?**
- Bạn trả lời: 12 câu.
- Đáp án: **2 + số giảng viên khác nhau** (tối đa 14), vì instructor là LAZY. Đây là **N+1**, sửa bằng `@EntityGraph`, còn 2 câu. ❌

**28. Vì sao `ORDER BY id DESC` là bắt buộc khi phân trang?**
- Bạn trả lời: khóa mới lên đầu; không sắp xếp thì nhảy loạn.
- Đáp án: SQL không cam kết thứ tự. Không có `ORDER BY` thì một khóa có thể ở cả hai trang, hoặc không ở trang nào. ⚠️

**29. Vì sao không thấy câu `count(*)`?**
- Bạn trả lời: số lượng nhỏ hơn `size` nên không cần đếm.
- Đáp án: đúng. Ở trang đầu mà chưa đầy trang thì Spring Data biết đó là toàn bộ. ✅

**30. `getMyCourses` (cùng một giảng viên) có bị N+1 không?**
- Bạn trả lời: không, không cần `@EntityGraph`.
- Đáp án: đúng, chỉ 1 + 1 câu nhờ persistence context. ✅

### Phần 3: Ngân hàng câu hỏi và bài thi

**31. Câu một đáp án nhưng ghi `AB` thì nên tự sửa, bỏ qua hay báo lỗi?**
- Bạn trả lời: báo lỗi, vì không biết A hay B đúng.
- Đáp án: đúng. Báo lỗi rõ ràng (dòng mấy, sai gì) tốt hơn đoán mò. ✅

**32. Vì sao lưu `correctAnswers` trong một trường? Cần cẩn thận gì?**
- Bạn trả lời: chỉ cần che một trường thay vì 6.
- Đáp án: đúng. Thêm nữa, chấm điểm chỉ cần so sánh chuỗi và khớp với file Excel. **Không bao giờ để đáp án lọt vào JSON gửi học viên**: dùng DTO riêng và chấm trên server. ✅

**33. Để `RowError` bay ra ngoài vòng lặp thì giảng viên thấy mấy lỗi?**
- Bạn trả lời: 1 lỗi, có thể phải upload 6 lần.
- Đáp án: đúng. Đây là fail-fast so với collect-all; khi import nên gom hết lỗi. ✅

**34. `catch (Exception e)` ở cuối `readRows` có nhược điểm gì?**
- Bạn trả lời: không rõ.
- Đáp án: **che giấu bug của chính code**. Một NullPointerException trong code bị báo thành "file Excel hỏng", nên giảng viên bị chỉ sai hướng còn lập trình viên không thấy lỗi. ⏳

**35. Import lại `Q001` với loại khác thì DB lưu loại gì? Bài thi cũ có bị ảnh hưởng không?**
- Bạn trả lời: loại cuối kỳ; bài giữa kỳ cũ không nên bị ảnh hưởng.
- Đáp án: đúng. Đề đã sinh được lưu dạng **snapshot**. ✅

**36. Quên rule `/api/courses/*/questions/**`, khách gọi `GET .../questions` nhận gì?**
- Bạn trả lời: 401.
- Đáp án: **500**. Rule `GET /api/courses/**` cho qua, `CurrentUser.id(null)` gây NullPointerException. Lớp bảo vệ chính phải là SecurityConfig. ❌

**37. Giải thích IDOR.**
- Bạn trả lời: id cha của mình nhưng sửa được id con không phải của mình; cần đề phòng ở phần học viên của khóa.
- Đáp án: đúng ý. IDOR là truy cập tài nguyên bằng cách **đổi id trên URL** mà server không kiểm tra quyền sở hữu. ✅

**38. Đề cần 5 câu mức 1, giảng viên xóa 3 câu. Server có chặn không? Còn `orElse` so với `orElseGet`?**
- Bạn trả lời: chưa trả lời.
- Đáp án:
  1. Server **không chặn** việc xóa. Khi học viên bắt đầu thi, server phải báo lỗi rõ ràng "ngân hàng không đủ câu".
  2. `orElse(x)` **luôn** tính `x` (tạo object thừa), còn `orElseGet` chỉ tạo khi rỗng.

  ⏳

**39. Dùng `double score` thì học viên chưa nộp có điểm bao nhiêu?**
- Bạn trả lời: 0.
- Đáp án: đúng, `0.0`. Giảng viên không phân biệt được "chưa thi" với "0 điểm", vì vậy dùng `Double`. ✅

**40. F5 khi đang thi, server tạo lượt mới thì sao?**
- Bạn trả lời: không vào thi được vì enrollment đã ghi là đã bắt đầu.
- Đáp án: đúng hậu quả, nhưng chỗ chặn là unique trên **`exam_attempts`**. Cách xử lý: lượt đang làm dở thì **trả lại lượt đó**. ✅

**41. Ngân hàng đúng 5 câu, đề cần 5 câu: hai học viên có cùng bộ câu và thứ tự không?**
- Bạn trả lời: cùng bộ, khác thứ tự; nên chuẩn bị ngân hàng nhiều hơn.
- Đáp án: đúng. Nên có gấp 2–3 lần số câu cần. ✅

**42. Giảng viên xóa câu hỏi khi học viên đang thi?**
- Bạn trả lời: không ảnh hưởng vì đã chụp lại.
- Đáp án: đúng. `attempt_questions` không có khóa ngoại tới `questions`. ✅

**43. Gọi `grade()` rồi `throw` thì điểm có được lưu không?**
- Bạn trả lời: không, vì exception làm rollback.
- Đáp án: đúng. Cách đúng là tách thành API `submit` trả kết quả bình thường. ✅

**44. `GRACE_SECONDS = 30` có bị lợi dụng không?**
- Bạn trả lời: có nhưng không đáng kể.
- Đáp án: đúng. Chỉ khoảng 1% thời gian, và phải cố ý dùng Postman mới lợi dụng được. ✅

**45. `getMyExams` là GET nhưng ghi DB, vì sao vẫn an toàn? Đóng đề khi đang làm thì sao?**
- Bạn trả lời: chưa trả lời trực tiếp.
- Đáp án:
  1. Thao tác **idempotent**: gọi lần hai thì không có gì để chấm lại.
  2. Học viên đang làm dở **vẫn vào lại được**, vì `startExam` trả lại lượt cũ trước khi kiểm tra `open`. Học viên chưa bắt đầu thì bị chặn.

  ⏳

**46. `ddl-auto` không xóa unique cũ thì bấm "Làm lại" sẽ ra sao?**
- Bạn trả lời: kết quả làm lại không được lưu.
- Đáp án: nặng hơn thế: **không bắt đầu làm lại được**. INSERT bị unique cũ từ chối và trả 409. ⚠️

**47. Vừa cho làm lại vừa giữ unique chặn bấm trùng?**
- Bạn trả lời: kiểm tra thời điểm bắt đầu, chưa hết hạn thì không cho lượt mới.
- Đáp án: ý nghiệp vụ đúng nhưng kiểm tra bằng Java là **check-then-act**, không chặn được hai request đồng thời. Cách đúng là thêm cột số lần thi vào ràng buộc unique. ⚠️

**48. Lần 1 được 8.0, lần 2 được 6.0: `midterm_score` là bao nhiêu? Xem kết quả thấy lần nào?**
- Bạn trả lời: 8.0; thấy lần 2.
- Đáp án: đúng (giữ điểm cao nhất, xem lượt mới nhất). ✅

**49. Sửa đáp án sai trong ngân hàng, điểm đã nộp có đổi không?**
- Bạn trả lời: không, vì đã chụp lại.
- Đáp án: đúng. Mặt trái là đáp án sai cũng bị giữ, nên cần tính năng **chấm lại** (hướng phát triển). ✅

**50. Làm lại không giới hạn thì `bestScore` còn phản ánh năng lực không?**
- Bạn trả lời: không, giảng viên cần mở rộng ngân hàng.
- Đáp án: đúng. Bảng điểm hiện thêm **số lần làm** để giảng viên đánh giá. ✅

**51. Đếm lượt thi cho từng học viên (20 học viên) thì tốn bao nhiêu câu SQL?**
- Bạn trả lời: khoảng 21 câu.
- Đáp án: **khoảng 42 câu** (20 × 2 loại đề + 2), tức là 2N + 2, vẫn là N+1. ❌

**52. Vì sao `gradeExpiredAttempts` không có `@Transactional` mà vẫn ghi được DB?**
- Bạn trả lời: có `@Transactional` thì sẽ không lưu.
- Đáp án: nghĩ ngược. Nó được gọi **từ bên trong** `getStudents`, vốn đã có `@Transactional`, nên chạy chung transaction đó và được commit khi `getStudents` kết thúc. ❌

### Phần 4: Lớp học trực tuyến

**53. `--node-ip 127.0.0.1` thì điện thoại xem được không? 50 người × 1,5 Mbps?**
- Bạn trả lời: không, phải đổi sang IP LAN; 75 Mbps.
- Đáp án: đúng. Còn cần CORS, firewall và HTTPS cho camera. ✅

**54. Dùng chung `JWT_SECRET` cho LiveKit thì sao?**
- Bạn trả lời: có thể đăng nhập được?
- Đáp án: token LiveKit qua được bước kiểm tra chữ ký (gọi `/users/me` thì lỗi 500). Mối nguy thật là **lộ secret LiveKit** thì kẻ tấn công tự ký được token ADMIN. Mỗi mục đích một secret. ⚠️

**55. Phòng cố định cho mỗi khóa, vào lúc nào cũng được thì sửa thế nào?**
- Bạn trả lời: không cấp token trước giờ học.
- Đáp án: đúng hướng: lên lịch buổi học, chỉ cấp token khi buổi học ở trạng thái `LIVE`. ✅

**56. Giảng viên bấm End thì người đã ở trong phòng thế nào?**
- Bạn trả lời: không bị đá ra; nên thu hồi token.
- Đáp án: quan sát đúng, nhưng LiveKit chỉ kiểm tra token lúc kết nối, nên không thu hồi được. Phải gọi **`DeleteRoom`**. ⚠️

**57. Vì sao `LiveSession` có `start()`/`end()` mà không có `setStatus`?**
- Bạn trả lời: đang live mà status bị đặt thành end?
- Đáp án: `setStatus` cho phép chuyển trạng thái **sai thứ tự** (ví dụ ENDED quay về LIVE, hay SCHEDULED nhảy thẳng sang ENDED mà không có `startedAt`). Method nghiệp vụ tự kiểm tra trạng thái hợp lệ và điền thời gian. ⚠️

**58. Gọi `deleteRoom` ngay rồi transaction rollback thì sao?**
- Bạn trả lời: LiveKit đã kết thúc nhưng DB vẫn LIVE; học viên vào được phòng trống, giảng viên thì không.
- Đáp án: đúng ý chính. Thật ra **giảng viên cũng vào lại được**; giảng viên còn thấy lỗi 500, bấm lại thì lại lỗi. Vì vậy phải dùng `afterCommit`. ⚠️

**59. Giảng viên quên bấm End?**
- Bạn trả lời: giới hạn 3–4 tiếng.
- Đáp án: nên dựa vào `durationMinutes` của chính buổi học cộng thêm một khoảng dự phòng, và dùng `@Scheduled` để tự kết thúc. ⚠️

**60. Chạy 2 bản backend, `@Scheduled` chạy trùng có hỏng dữ liệu không?**
- Bạn trả lời: không, `DeleteRoom` lần hai trả 404.
- Đáp án: đúng, vì thao tác **idempotent**. Tác vụ không idempotent (ví dụ gửi email) thì cần khóa phân tán (ShedLock). ✅

**61. Vì sao `findByStatus(LIVE)` rồi lọc bằng Java lại chấp nhận được?**
- Bạn trả lời: không rõ.
- Đáp án: số buổi `LIVE` cùng lúc **rất nhỏ và không tăng theo dữ liệu**, nên lọc trong Java không tốn kém. Ở bước 5.8 số học viên có thể rất lớn, nên phải để DB tính. ⏳

**62. Quên đặt `canPublishData = false` thì sao?**
- Bạn trả lời: học viên gửi tin không qua Spring, gây spam.
- Đáp án: đúng, và tệ hơn: học viên **giả mạo được giảng viên** (`instructor: true`). ✅

**63. Chống spam bằng "tin gần nhất" có lỗ hổng check-then-act không?**
- Bạn trả lời: không; 10 request thì 10 tin, không nghiêm trọng.
- Đáp án: **có, cùng lỗ hổng** (cả 10 đều thấy hợp lệ). Mức độ thấp hơn lượt thi, nên chấp nhận được. ⚠️

### Phần 5: Frontend

**64. Bỏ `if (loading)` trong `RequireRole`, F5 ở `/instructor` thì sao?**
- Bạn trả lời: bị đẩy về login vì client không hỏi backend.
- Đáp án: kết quả đúng, nhưng client **vẫn hỏi** (trong AuthContext). `RequireRole` chỉ **không chờ** câu trả lời. ⚠️

**65. Học viên sửa `user.role` trong state React thì có tạo được khóa không?**
- Bạn trả lời: không, vì họ không có token.
- Đáp án: họ **có token**, nhưng token vẫn ghi `role: STUDENT`. Backend chỉ tin token, nên trả 403. ⚠️

**66. Bỏ cờ `ignore` thì khi nào sai dữ liệu?**
- Bạn trả lời: bấm trang nhanh, request trang 2 về muộn ghi đè trang 3.
- Đáp án: đúng. Lỗi chỉ xảy ra khi request **về không theo thứ tự**, nên lúc có lúc không. ✅

**67. Tìm kiếm mà giữ `page` cũ thì sao?**
- Bạn trả lời: chỉ hiện kết quả trên trang 4.
- Đáp án: 2 kết quả đều nằm ở trang 1, nên ở trang 4 sẽ thấy "Không tìm thấy", dù thật ra có kết quả. ⚠️

**68. `@EntityGraph("course")` thiếu `course.instructor`: 4 khóa cùng một giảng viên thì mấy câu? Khác giảng viên?**
- Bạn trả lời: 2 câu; 5 câu.
- Đáp án: đúng. ✅

**69. Bỏ `@Transactional` và `@EntityGraph` ở `getMyEnrollments`?**
- Bạn trả lời: có thể lỗi 500.
- Đáp án: **chắc chắn** lỗi 500 do `LazyInitializationException`. `getCourse().getId()` thì không lỗi, nhưng `getTitle()` thì có. ⚠️

**70. Bỏ gán sẵn `CourseStats.EMPTY` thì sao?**
- Bạn trả lời: lỗi 500.
- Đáp án: `map.get()` trả `null` rồi gọi `.lessonCount()` trên null, gây NullPointerException. ⚠️

**71. Vì sao cần `if (courseIds.isEmpty()) return`?**
- Bạn trả lời: tránh truy vấn thừa khi không có kết quả.
- Đáp án: đúng một nửa. Lý do chính là `IN ()` rỗng **không phải SQL hợp lệ**. ⚠️

**72. Cache ảnh 1 năm mà URL không có `?v=` thì sao?**
- Bạn trả lời: vẫn hiện ảnh cũ.
- Đáp án: đúng. Ai từng xem sẽ thấy ảnh cũ tới 1 năm. ✅

**73. Ghi file xong mà commit DB thất bại thì ổ đĩa còn gì?**
- Bạn trả lời: ảnh bị mất vì rollback.
- Đáp án: **ngược lại**. Transaction không bao gồm ổ đĩa, nên **file mới vẫn còn** (file mồ côi), không mất gì. Không nghiêm trọng; có thể dọn sau. ❌

**74. State `failed` có tự reset khi URL ảnh đổi không?**
- Bạn trả lời: không, cần reset khi URL đổi.
- Đáp án: đúng, và bạn đã tìm ra lỗi thật. Cách sửa: nhớ **URL nào** bị lỗi (`failedSrc === src`). ✅

**75. Vì sao `loading="lazy"` không làm chậm ảnh đầu trang?**
- Bạn trả lời: ảnh trong vùng nhìn thấy vẫn tải ngay.
- Đáp án: đúng. Ảnh chắc chắn hiện ngay (ảnh đầu trang chi tiết) thì dùng `eager`. ✅

**76. Giữ rule `.authenticated()` cho bài học thì khách mở bài xem thử nhận gì?**
- Bạn trả lời: 403, không tới LessonService.
- Đáp án: **401** (khách không có token), và đúng là không tới service. ⚠️

**77. A gửi link video cho B?**
- Bạn trả lời: bài xem thử thì được, bài thường thì không nếu B chưa đăng ký.
- Đáp án: **bài thường B cũng xem được trong 2 giờ**. Token video là bearer token, chỉ kiểm tra token chứ không kiểm tra người cầm. Đây là đánh đổi đã chấp nhận. ⚠️

**78. `key={item}` mà có hai mục giống hệt nhau?**
- Bạn trả lời: chưa trả lời.
- Đáp án: React cảnh báo trùng key và có thể render sai khi danh sách thay đổi. Backend hiện chưa chặn mục trùng. Nên sửa ở **backend** (loại mục trùng trong `joinLines`), và frontend có thể dùng `key={index}` vì danh sách chỉ để hiển thị. ⏳

**79. Vì sao đặt `<aside>` trước trong code rồi dùng `lg:order-2`?**
- Bạn trả lời: chưa trả lời.
- Đáp án: trình đọc màn hình và phím Tab đi theo **thứ tự trong code**, không theo thứ tự hiển thị. Trên điện thoại, thẻ giá và nút đăng ký đứng đầu là đúng thứ tự logic. Trên màn hình lớn chỉ đổi vị trí hiển thị. ⏳

**80. Sao không dùng `navigate(-1)` cho nút "Tất cả khóa học"?**
- Bạn trả lời: chưa trả lời.
- Đáp án: người mở link từ Zalo **không có trang trước trong app**. `navigate(-1)` sẽ đưa họ ra khỏi trang web, về lại Zalo hoặc tab trống. ⏳

**81. `localStorage` với hai tab ở trang 2 và trang 5?**
- Bạn trả lời: dùng chung vùng lưu trữ nên ghi đè nhau.
- Đáp án: đúng. Tab A sẽ bị đưa tới trang 5. ✅

**82. Chèn `DATA` vào giữa enum `ORDINAL`?**
- Bạn trả lời: thành DATA, không phải lỗi biên dịch nhưng hỏng dữ liệu.
- Đáp án: đúng. Lỗi âm thầm, không exception nào được ném ra. ✅

**83. Viết cứng danh sách lĩnh vực ở frontend?**
- Bạn trả lời: phải sửa cả backend và frontend, quên thì hai bên lệch nhau.
- Đáp án: đúng. Lấy danh sách qua API thì chỉ cần sửa `Category.java` (single source of truth). ✅

**84. Đổi lĩnh vực thì vì sao xóa `page`? `new URLSearchParams(prev)` so với sửa thẳng `prev`?**
- Bạn trả lời: chưa trả lời.
- Đáp án:
  1. Trang 3 của "Tất cả" có thể không tồn tại trong lĩnh vực mới. Đoạn code chuyển về trang cuối có cứu được, nhưng phải tốn **thêm một request** và màn hình nháy.
  2. Tạo bản sao an toàn hơn. React so sánh state cũ và mới để quyết định render, nên sửa thẳng object cũ có thể làm React không nhận ra thay đổi hoặc làm lệch dữ liệu ở chỗ khác.

  ⏳

**85. Vì sao `slugify` phải đổi riêng "đ"?**
- Bạn trả lời: NFD không tách "đ" thành d + dấu.
- Đáp án: đúng. Bỏ dòng đó thì "Đường đi ngắn nhất" thành `uong-di-ngan-nhat`. ⚠️ (thiếu vế sau)

**86. Bỏ điều kiện `course.id !== courseId` thì sao?**
- Bạn trả lời: dùng dữ liệu cũ của khóa 22.
- Đáp án: `<Navigate>` **đẩy về khóa 22 mãi**, không bao giờ vào được khóa 23. ⚠️

### Phần 6: Tiến độ học

**87. Hai tab cùng PUT tiến độ lần đầu?**
- Bạn trả lời: request thứ hai vi phạm unique; người dùng có thể thấy lỗi.
- Đáp án: đúng. Request đó bị 409, dữ liệu không hỏng, chỉ mất 15 giây xem. Frontend **không hiện** lỗi này. ✅

**88. Vì sao gửi `watchedDelta`, không gửi tổng?**
- Bạn trả lời: gửi tổng thì sửa được thành hàng nghìn giây.
- Đáp án: đúng. Gửi tổng thì `@Max(60)` vô tác dụng. Delta còn được giới hạn theo thời gian thực đã trôi qua. ✅

**89. Vì sao tính phần trăm theo thời lượng?**
- Bạn trả lời: bài 60 phút + bài 30 phút, xong bài 1 thì 50% so với 66%.
- Đáp án: đúng. ✅

**90. Bỏ dở bài 2 rồi xem xong bài 3, "Học tiếp" nên mở bài nào?**
- Bạn trả lời: bài 4 (theo mạch đang học).
- Đáp án: hợp lý và giống Udemy; bài 2 vẫn không có dấu ✓. ✅

**91. Frontend gửi mỗi 400ms thì được cộng bao nhiêu?**
- Bạn trả lời: không cộng giây nào.
- Đáp án: đúng. Sau 1 phút vẫn là 0, vì phần lẻ bị mất mỗi lần. Frontend phải gửi theo nhịp khoảng 15 giây. ✅

**92. Gọi `getCourseProgress` cho từng khóa trong vòng lặp, 10 khóa tốn bao nhiêu câu SQL?**
- Bạn trả lời: 11 câu, lỗi N+1.
- Đáp án: tên lỗi đúng. Số câu là khoảng **31**: 1 câu lấy enrollment, cộng 10 × 3 câu, vì mỗi lần gọi có 3 câu (tìm enrollment, lấy bài, lấy tiến độ). Gọi là "N+1" nhưng thực tế có thể là 2N+1 hoặc 3N+1. Bản gộp batch luôn là 4 câu. ⚠️
- **Rút kinh nghiệm:** khi đếm query, mở hàm được gọi và đếm từng câu repository trong đó, không mặc định mỗi lần gọi chỉ có 1 câu.

**93. Phân biệt "khóa chưa có bài" với "đã xong khóa"?**
- Bạn trả lời: `totalLessons = 0` chỉ có thể là chưa có bài, còn khóa đã xong thì phải có bài.
- Đáp án: đúng. Câu hỏi đặt sai: khóa đã xong có `totalLessons > 0` và `courseCompleted: true`, nên không giống khóa chưa có bài. Frontend dùng `totalLessons === 0` để hiện "Sắp có bài", `courseCompleted` để hiện "Đã hoàn thành", còn lại thì hiện "Học tiếp" và dùng `resumeLessonId`. ✅

**94. Dùng `furthest = position` thay vì `max(cũ, position)`: xem tới 250, tua lùi về 10, thoát. Tiến độ là bao nhiêu?**
- Bạn trả lời: giây 250.
- Đáp án: 250 là kết quả của code **hiện tại** (dùng `max`). Câu hỏi là về bản **không có** `max`: tiến độ tụt về **10 giây (khoảng 3%)**. Học viên bị "phạt" vì xem lại, mà xem lại là hành vi học tốt. `max` giữ điểm xa nhất, còn `lastPositionSeconds` vẫn lưu 10 để mở lại đúng chỗ. ❌ (đọc nhầm đề)

**95. Hội đồng hỏi "kéo thanh tới cuối là xong bài à?"**
- Bạn trả lời: phụ thuộc ý thức người học. Đếm giây thật thì vẫn treo máy được, và gây bất tiện cho người đã có kiến thức nền.
- Đáp án: đúng, lập luận tốt. Nên thêm ý: **tiến độ không phải là đánh giá**. Năng lực được đo bằng **bài thi giữa kỳ và cuối kỳ** (đề ngẫu nhiên từ ngân hàng câu hỏi). Tiến độ chỉ giúp học viên biết mình đang ở đâu. ✅

**96. `positionRef` dùng `useState` thay vì `useRef`: xem video 10 phút thì trang render lại bao nhiêu lần?**
- Bạn trả lời: 40 lần; thường không nhận ra vì render lại không có nghĩa là vẽ lại toàn bộ.
- Đáp án: `timeupdate` chạy khoảng 4 lần/giây, nên 600 × 4 = **khoảng 2400 lần**. Đúng là không thấy nhấp nháy (React chỉ cập nhật phần DOM thay đổi), nhưng tốn CPU và pin. Lỗi nặng hơn: `send` phụ thuộc state nên bị tạo mới mỗi 250ms. Effect chứa `setInterval` (deps `[send]`) vì vậy bị hủy và tạo lại liên tục: **nhịp 15 giây không bao giờ chạy**, và hàm dọn dẹp gửi PUT mỗi lần (khoảng 4 request/giây). ⚠️
- **Rút kinh nghiệm:** giá trị thay đổi liên tục mà không cần hiện lên giao diện thì dùng `useRef`.

**97. Khi đóng tab, vì sao dùng `fetch` + `keepalive` thay vì axios?**
- Bạn trả lời: trang đóng thì các request đang chờ bị hủy theo vòng đời trang. Axios không đảm bảo gửi xong, còn `keepalive` cho request sống tiếp sau khi trang unload, trong giới hạn trình duyệt hỗ trợ.
- Đáp án: đúng. Bổ sung:
  - Axios dựa trên XMLHttpRequest, không có tùy chọn keepalive.
  - Giới hạn của `keepalive` là tổng body khoảng **64 KB**. Body của mình chỉ khoảng 25 byte.
  - Phương án khác là `navigator.sendBeacon`, nhưng nó chỉ gửi POST và **không gắn được header `Authorization`**, nên không dùng được với JWT. ✅

**98. Thứ tự kiểm tra trong `learnAction`: đổi `courseCompleted` lên trước, hoặc bỏ hẳn kiểm tra `totalLessons === 0`?**
- Bạn trả lời: (chưa trả lời)
- Đáp án: đổi thứ tự thì không sao, vì backend chỉ đặt `courseCompleted = true` khi khóa có bài. Bỏ hẳn kiểm tra `totalLessons === 0` thì khóa 0 bài rơi xuống nhánh "Bắt đầu học" với link `/lessons/undefined` (vì `resumeLessonId = null`), bấm vào sẽ ra trang 404. ⏳

**99. Coi mọi lỗi của `GET /progress` là "chưa đăng ký": nếu bị lỗi mạng thì sao?**
- Bạn trả lời: (chưa trả lời)
- Đáp án: học viên đã đăng ký nhưng lại thấy nút "Đăng ký học". Bấm vào thì backend trả 409 (đã đăng ký rồi). Cách đúng là chỉ coi **403** là chưa đăng ký; lỗi khác thì hiện thông báo hoặc cho thử lại. ⏳

**100. Vì sao không dùng `file.getBytes()` để tìm `mvhd`?**
- Bạn trả lời: đọc cả file vào RAM; video 2 GB thì server phải giữ rất nhiều dữ liệu chỉ để lấy metadata.
- Đáp án: đúng. Bổ sung:
  - 10 người upload cùng lúc là khoảng 20 GB RAM, server sẽ bị `OutOfMemoryError`.
  - Mảng `byte[]` của Java tối đa khoảng 2^31 phần tử, nên file lớn hơn 2 GB **không thể** đọc vào một mảng.
  - `seek` chỉ đọc khoảng 100 byte, bất kể file to cỡ nào. ✅

**101. File `.exe` đổi đuôi thành `.mp4`, gửi kèm Content-Type `video/mp4`: trước và sau bước này?**
- Bạn trả lời: server phải kiểm tra nội dung thật theo cấu trúc box của ISO BMFF, không chỉ dựa vào tên file hay MIME type.
- Đáp án: nguyên tắc đúng, nhưng chưa trả lời ý "trước và sau".
  - **Trước:** server chỉ xem Content-Type, nên file `.exe` được **lưu lại**, gắn vào bài học, và được phát với kiểu `video/mp4`. Trình phát báo lỗi, còn file rác vẫn nằm trên ổ đĩa.
  - **Sau:** file không bắt đầu bằng hộp `ftyp` nên `readSeconds` trả `null`. Server xóa file và trả 400, bài học không bị đổi gì.
  - Giới hạn: đây chỉ là kiểm tra **cấu trúc**. Một file có `ftyp` và `moov` hợp lệ vẫn có thể chứa rác trong `mdat`. Như vậy vẫn chấp nhận được, vì file chỉ được trả về dưới dạng video, server không bao giờ chạy nó. ⚠️

**102. Vì sao từ chối thì khóa về `DRAFT`, không tạo thêm trạng thái `REJECTED`?**
- Bạn trả lời: cho giảng viên cơ hội sửa lại khóa.
- Đáp án: đó là mục đích, nhưng chưa trả lời "vì sao không cần `REJECTED`". `DRAFT` vốn đã có nghĩa là "đang sửa, chưa công khai", nên dùng lại là đủ. Thông tin "đã bị từ chối" nằm ở `rejectionReason != null`. Nếu thêm `REJECTED` thì phải:
  - thêm `PENDING_REVIEW → REJECTED` cho admin;
  - thêm `REJECTED → PENDING_REVIEW` (gửi lại) và có thể cả `REJECTED → DRAFT`;
  - sửa CHECK constraint, nhãn trạng thái và nút bấm ở frontend.

  Tức là nhiều trạng thái hơn mà không có thêm hành vi mới. ⚠️

**103. Khóa đã duyệt, giảng viên sửa mô tả thành quảng cáo hoặc lừa đảo: hệ thống có chặn được không?**
- Bạn trả lời: chưa chặn được; nên bắt admin duyệt lại mỗi lần sửa.
- Đáp án: đúng là chưa chặn được. Nhưng "sửa thì về chờ duyệt" **làm khóa biến mất với học viên đã trả tiền** trong lúc chờ. Làm đúng cách phải **lưu hai phiên bản**: học viên xem bản đã duyệt, admin duyệt bản nháp mới. Phần này quá lớn nên đưa vào hướng phát triển. Khi bảo vệ, trả lời theo 3 lớp:
  1. **Kiểm soát trước:** giảng viên do admin cấp tài khoản, và khóa xuất bản lần đầu phải qua duyệt.
  2. **Xử lý sau:** admin **gỡ khóa vi phạm** (kèm lý do) và **khóa tài khoản giảng viên**. YouTube và Udemy cũng xử lý nội dung sau khi xuất bản theo cách này.
  3. **Hướng phát triển:** duyệt lại theo phiên bản, và cho học viên báo cáo vi phạm. ⚠️

**104. Sắp xếp bài: vì sao gửi toàn bộ danh sách id, không gửi "bài 7 lên vị trí 1"?**
- Bạn trả lời: gửi kiểu "di chuyển" thì backend phải tự dịch các bài khác, trong khi thứ tự trong DB có thể đã bị tab khác đổi.
- Đáp án: đúng. Bổ sung:
  - Danh sách đầy đủ là **trạng thái cuối mong muốn**. Gửi lại bao nhiêu lần cũng ra cùng kết quả (idempotent), và không thể sinh ra hai bài trùng vị trí hay vị trí bị hổng.
  - Backend kiểm tra danh sách có **đúng tập bài hiện có** không. Nếu tab A vừa thêm hoặc xóa bài, tab B (dữ liệu cũ) gửi lên sẽ nhận **400** thay vì âm thầm làm sai thứ tự.
  - Nếu tab A chỉ đổi thứ tự thì tab B ghi đè ("lần lưu sau thắng"), nhưng thứ tự vẫn hợp lệ. ✅

**105. Vì sao đặt `event.target.value = ''` sau khi chọn file?**
- Bạn trả lời: để chọn lại cùng một file vẫn kích hoạt `onChange`, nhất là khi lần upload trước bị lỗi.
- Đáp án: đúng. Nếu bỏ dòng này, giảng viên chọn lại đúng file đó thì **không có gì xảy ra**: không gửi request, không báo lỗi. Họ sẽ tưởng nút bị hỏng. ✅

**106. `handleStatus` ghi đè form giống `handleSave` thì sao?**
- Bạn trả lời: chỉ nên cập nhật trạng thái, tránh mất dữ liệu đang sửa mà chưa lưu.
- Đáp án: đúng. ✅

**107. Backend gán thẳng `setLearningOutcomes(request.getLearningOutcomes())` thì lưu form F2a gây lỗi gì?**
- Bạn trả lời: lỗi `orphanRemoval` khi gán thẳng collection Hibernate.
- Đáp án: sai hướng. `learningOutcomes` **không phải collection hay quan hệ**, mà là một cột `text` nối các dòng bằng `\n`. Form F2a không gửi trường này nên nó là `null`, và gán thẳng thì **xóa sạch danh sách**. Lỗi giống hệt từng xảy ra 2 lần: test PUT làm mất `description` của khóa 22, và đổi tên bài làm mất `videoUrl`. Quy tắc: **trường không gửi (`null`) thì giữ nguyên**. ❌

**108. Gỡ khóa vi phạm: vì sao chuyển sang `ARCHIVED`, không về `DRAFT`?**
- Bạn trả lời: khóa đã ngừng hoạt động, không phải bản nháp.
- Đáp án: đúng về ý nghĩa, nhưng thiếu ý chính: **học viên đã trả tiền vẫn học được**. `ARCHIVED` nghĩa là ẩn khỏi trang chủ, không ai đăng ký mới, còn người cũ học tiếp. Học viên không bị phạt vì lỗi của giảng viên. ⚠️

**109. Trang duyệt: gặp 409 thì bỏ khóa khỏi danh sách, gặp 500 hay mất mạng thì giữ lại?**
- Bạn trả lời: 409 là trạng thái đã rõ (người khác xử lý rồi); 500 hay mất mạng thì chưa chắc thao tác thất bại, nên giữ lại để giao diện không lệch với backend.
- Đáp án: đúng, rất chính xác. ✅

**110. Bỏ `fillRect` nền trắng thì logo PNG nền trong suốt trông thế nào?**
- Bạn trả lời: có lẽ ra nền đen.
- Đáp án: đúng, nhưng thiếu phần giải thích. Mỗi điểm ảnh có 4 kênh RGBA. Canvas mới tạo toàn điểm `(0, 0, 0, 0)`, tức màu đen với độ trong suốt bằng 0. JPEG **không có kênh alpha**, nên khi xuất ra thì alpha bị bỏ, chỉ còn RGB `(0, 0, 0)`, tức màu đen. Tô trắng trước thì những chỗ trong suốt hiện ra màu trắng. ⚠️

**111. Đã thu nhỏ ảnh ở trình duyệt, vì sao server vẫn giới hạn 5 MB và kiểm tra magic bytes?**
- Bạn trả lời: client có thể bị bỏ qua (gửi thẳng bằng Postman hoặc script); giới hạn dung lượng để bảo vệ tài nguyên, magic bytes để xác thực định dạng thật.
- Đáp án: đúng. Kiểm tra ở frontend chỉ để **trải nghiệm tốt hơn** (nhanh, báo lỗi sớm); kiểm tra ở backend mới là để **bảo mật**. ✅

**112. Import xlsx: vì sao có 1 dòng lỗi thì không lưu dòng nào?**
- Bạn trả lời: nếu lưu một phần thì khi sửa file nhập lại, các câu cũ bị nhập thêm lần nữa; cần code lọc trùng nhưng tốn thời gian.
- Đáp án: sai tiền đề. Lọc trùng **đã có sẵn**: trùng mã thì cập nhật (test: nhập lại file mẫu ra "0 mới, 3 cập nhật"), nên lưu một phần cũng không bị nhân đôi. Lý do thật là **trạng thái rõ ràng**: "file vào hết hoặc không vào gì", giảng viên không phải dò xem dòng nào đã vào. Ngân hàng cũng không bao giờ ở trạng thái nửa vời, trong khi đề thi có thể đang mở và học viên đang bốc câu từ đó. Làm được rất rẻ: kiểm tra hết các dòng trước, rồi lưu trong một `@Transactional`. ❌

**113. Thêm bảng `course_reviews` mà quên sửa `deleteCourse` thì lỗi xuất hiện khi nào, vì sao lâu không ai phát hiện?**
- Bạn trả lời: khi xóa khóa có review thì review vẫn nằm lại trong database.
- Đáp án: chỉ đúng nếu bảng **không có khóa ngoại** (lưu `courseId` dạng số thường), khi đó review mồ côi nằm lại âm thầm. Với `@ManyToOne Course`, Hibernate tạo khóa ngoại, nên **lệnh xóa thất bại** (409) chứ không để lại rác. Lỗi chỉ xuất hiện khi xóa một khóa **đã có ít nhất 1 review**. Lúc phát triển ta thường tạo khóa test mới tinh rồi xóa ngay, nên lúc nào cũng chạy được; khóa có review là khóa thật, ít khi bị xóa. Lỗi câu hỏi ở F3a cũng y như vậy. ⚠️

**114. Vì sao mỗi đề thi có form và nút Lưu riêng, không gộp thành "Lưu tất cả"?**
- Bạn trả lời: gộp lại thì có lẽ sẽ báo lỗi, hoặc đề thi bị thiếu câu.
- Đáp án: đúng hướng nhưng còn mơ hồ. Nếu gộp vào **một request**, đề cuối kỳ thiếu câu sẽ kéo theo đề giữa kỳ (dù hợp lệ) **cũng không lưu được**. Nếu gộp thành **hai request**, có thể một đề lưu được còn đề kia thì không, và lỗi hiện ra không rõ của đề nào. Tách riêng thì mỗi đề có trạng thái, lỗi và chữ "Đã lưu" của riêng nó. ⚠️

**115. Học viên đang làm dở thì giảng viên đóng đề: cho làm tiếp hay chặn ngay?**
- Bạn trả lời: cho làm tiếp và nộp bài, vì lúc bấm "Bắt đầu" đã chụp snapshot đề rồi.
- Đáp án: đúng, và code đúng như vậy. `startExam` kiểm tra **lượt đang làm dở trước**, rồi mới kiểm tra đề có mở không. `saveAnswer` và `submit` chỉ kiểm tra hạn giờ của lượt đó. Đóng đề chỉ chặn **lượt mới**. Ngoài lý do có snapshot, còn một lý do khác: học viên không có lỗi gì mà mất bài đang làm thì rất bất công. ✅

**116. Vì sao `midtermScore` là `Double` mà không phải `double`?**
- Bạn trả lời: `Double` có thể là `null`, còn `double` thì không.
- Đáp án: đúng. `null` nghĩa là **chưa có điểm**. Nếu dùng `double` thì giá trị mặc định là `0.0`, và "chưa làm" sẽ trùng với "làm rồi, được 0 điểm". Cột trong DB cũng phải cho phép `NULL` vì cùng lý do đó. ✅

**117. Gọi `getCourseProgress` cho từng học viên thì một trang 20 người tốn bao nhiêu câu SQL?**
- Bạn trả lời: 21 câu?
- Đáp án: chưa đúng, vì mỗi lần gọi tốn **3 câu** (tìm enrollment, danh sách bài, các dòng tiến độ), không phải 1. Nên tổng là 20 × 3 = **60 câu**, cộng thêm khoảng 5 câu sẵn có, ra **khoảng 65 câu**. Cách hiện tại chỉ thêm **2 câu** dù trang có 20 hay 100 người. Muốn đếm số câu SQL thì phải đọc xem hàm được gọi bên trong làm gì, đừng coi mỗi lần gọi là 1 câu. ⚠️

**118. Kiểm tra tài khoản bị khóa ở mỗi request (tốn 1 câu SQL), hay để JWT tự hết hạn sau 24 giờ?**
- Bạn trả lời: kiểm tra mỗi request thì an toàn hơn, vì chặn được ngay ở request tiếp theo, nhưng thêm tải cho DB. Để token tự hết hạn thì nhanh hơn, nhưng token cũ vẫn dùng được tới khi hết hạn. Dự án chọn an toàn.
- Đáp án: đúng. Câu SQL đó là `exists` theo **khóa chính**, nên rất rẻ (đi thẳng vào index). Cách dung hòa mà các hệ thống lớn hay dùng là **access token ngắn hạn (5–15 phút) cộng refresh token**: chỉ kiểm tra khóa khi cấp lại token. Cách này nằm trong backlog. ✅

**119. Học viên đang xem video thì bị khóa tài khoản: còn xem tiếp được không, và trong bao lâu?**
- Bạn trả lời: vẫn xem được, vì video token riêng không kiểm tra trạng thái khóa, cho tới khi video token hết hạn.
- Đáp án: đúng. Con số cụ thể là **2 giờ** (`VideoTokenService.EXPIRATION`). `verify` chỉ kiểm tra chữ ký, hạn và `lessonId`, không hỏi DB. Đánh đổi này chấp nhận được, vì người đó chỉ xem tiếp được đúng một bài mà họ vốn đã có quyền xem, và không gọi được API nào khác. ✅

**120. Lưu `scheduledAt` theo UTC giúp gì cho học viên ở múi giờ khác?**
- Bạn trả lời: giúp hệ thống xử lý giờ dễ hơn, vì giờ sẽ được hiển thị theo khu vực của trình duyệt.
- Đáp án: đúng. `Instant` là **một thời điểm tuyệt đối, giống nhau ở mọi nơi**. Chỉ khi hiển thị, trình duyệt mới đổi sang giờ của người xem: 20:00 ở Việt Nam hiện là 22:00 ở Nhật. Nếu lưu `"20:00"` mà không kèm múi giờ, server không biết đó là 20:00 ở đâu. Quy tắc: **lưu và truyền bằng UTC, chỉ đổi sang giờ địa phương ở bước hiển thị.** ✅

**121. Có nên chặn giảng viên bắt đầu buổi học sớm hơn lịch không?**
- Bạn trả lời: không, vì bắt đầu sớm cho giảng viên thời gian chuẩn bị thiết bị và chờ học viên vào lớp.
- Đáp án: đúng. Bắt đầu sớm cũng **không làm buổi học bị cắt ngắn**: giờ tự kết thúc tính từ `startedAt` cộng thời lượng cộng 30 phút dự phòng, không tính từ `scheduledAt`. Nếu muốn chặt hơn, có thể chỉ cho bắt đầu sớm tối đa khoảng 30 phút, để tránh bấm nhầm một buổi của tuần sau. ✅

**122. Lịch học dùng polling 30 giây: có cách nào để server chủ động báo không, và vì sao polling vẫn ổn?**
- Bạn trả lời: dùng WebSocket để server đẩy thông báo; polling vẫn ổn vì không cần cập nhật tức thời, dễ làm, không phải giữ kết nối.
- Đáp án: đúng. Còn một lựa chọn nữa là **SSE (Server-Sent Events)**: một chiều từ server xuống, đơn giản hơn WebSocket. Về chi phí polling: 100 học viên mở trang thì khoảng 3 request mỗi giây, quá nhẹ. Chậm tối đa 30 giây trong một buổi học 60 phút là chấp nhận được. Khi đã vào phòng thì LiveKit giữ kết nối thời gian thực rồi. ✅

**123. Vì sao API lấy token LiveKit dùng POST mà không dùng GET?**
- Bạn trả lời: mỗi lần gọi tạo ra một token mới; GET chỉ nên dùng để đọc; tránh để token lộ trong URL, lịch sử trình duyệt hay log.
- Đáp án: đúng ý chính, nhưng ý về URL chưa chính xác. Token nằm trong **phần thân của response**, nên dùng GET cũng không làm token lộ trên URL. Lý do thật là **GET có thể bị cache hoặc tải trước** (trình duyệt, proxy, prefetch), dẫn tới nhận lại một token cũ đã hết hạn, hoặc tạo token mà không ai bấm. POST thì không bao giờ bị cache và luôn chạy lại trên server. ✅

**124. Vì sao camera chạy trên `http://localhost` nhưng bị chặn trên `http://<IP-server>`?**
- Bạn trả lời: `getUserMedia` chỉ chạy trong secure context (HTTPS). `localhost` được trình duyệt coi là an toàn nên được miễn; IP thường qua HTTP thì không. Cách khắc phục là deploy bằng HTTPS.
- Đáp án: đúng. Khi deploy, LiveKit cũng phải dùng `wss://` (WebSocket qua TLS), vì trang HTTPS không được gọi `ws://` (lỗi mixed content). ✅

**125. Nếu gọi `room.disconnect()` trước rồi mới gỡ listener, người dùng thấy gì khi chuyển trang?**
- Bạn trả lời: sự kiện ngắt kết nối vẫn chạy callback, cập nhật state và giao diện khi đang chuyển trang; gỡ trước thì tránh callback thừa, rò rỉ bộ nhớ và cập nhật component đã unmount.
- Đáp án: đúng về cơ chế, nhưng thiếu **hậu quả cụ thể**. Callback `Disconnected` sẽ đặt `endReason`, nên trang lóe lên màn hình **"Mất kết nối tới lớp học. [Vào lại lớp]"** trước khi chuyển đi, như thể bị lỗi. Ghi chú thêm: từ React 18, gọi setState trên component đã unmount không còn báo warning nữa; vấn đề thật ở đây là **hiện sai thông báo**. ⚠️

**126. Vì sao không cho học viên gửi chat thẳng qua LiveKit (`canPublishData=true`)?**
- Bạn trả lời: backend cần kiểm soát nội dung và quyền gửi. Gửi thẳng thì khó kiểm tra quyền, trạng thái đăng ký, khó lưu DB, khó kiểm duyệt và chống spam tập trung.
- Đáp án: đúng. Còn một ý quan trọng nữa là **giả mạo**: nội dung gói tin do trình duyệt tự tạo, nên học viên có thể tự ghi `senderName: "Giảng viên"` và `instructor: true`. Khi đi qua Spring, tên và vai trò được **lấy từ token và DB**, nên không giả được. Ngoài ra, tin không có `id` trong DB thì không gộp chống trùng được. ✅

**127. Nếu phát tin qua LiveKit trước khi commit, rồi commit lỗi, thì sao?**
- Bạn trả lời: cả lớp vẫn thấy tin dù chưa được lưu; F5 xong thì tin biến mất vì DB không có.
- Đáp án: đúng, đây gọi là **"tin ma"**. Người gửi còn nhận lỗi 500 và thường bấm gửi lại, nên cả lớp thấy tin đó **hai lần**. Quy tắc: **chỉ báo ra ngoài (gửi mail, phát sự kiện, gọi API khác) sau khi đã lưu chắc chắn**, bằng `TransactionSynchronization.afterCommit` hoặc `@TransactionalEventListener(phase = AFTER_COMMIT)`. ✅

**128. Vì sao camera và màn hình chia sẻ là hai track riêng, không ghép thành một hình trên máy giảng viên?**
- Bạn trả lời: tiết kiệm băng thông (học viên có thể chỉ xem slide); hiển thị linh hoạt (phóng to slide mà không ảnh hưởng camera, bố trí hai khung độc lập).
- Đáp án: đúng. Cụ thể trong dự án: nhờ `adaptiveStream`, ô camera nhỏ ở góc chỉ nhận **lớp chất lượng thấp** (simulcast), còn slide nhận chất lượng cao. Nếu ghép thành một hình thì cả hai buộc phải cùng chất lượng. Ghép hình còn tốn CPU của máy giảng viên, và mỗi loại nội dung không thể mã hóa theo cách phù hợp riêng (câu 129). Lưu ý: nút "ẩn camera" ở phía học viên **chưa làm**, chỉ là khả năng mà cách tách track cho phép. ✅

**129. Vì sao màn hình chia sẻ dùng độ phân giải cao nhưng ít khung hình, còn camera thì ngược lại?**
- Bạn trả lời: slide chủ yếu là chữ và hình tĩnh, cần sắc nét, không cần chuyển động liên tục; người thì chuyển động nhiều, cần mượt.
- Đáp án: đúng. Gốc của vấn đề là **cùng một lượng băng thông (bitrate)**: tăng độ phân giải thì phải giảm số khung hình, và ngược lại. Chữ nhỏ bị nhòe là không đọc được, còn người bị giật thì trông rất khó chịu. ✅

**130. Gia hạn mà server không phát gói tin `"session"` thì học viên đang ở trong phòng và học viên vào sau thấy gì?**
- Bạn trả lời: người đang ở trong phòng vẫn giữ giờ cũ, dễ hiểu nhầm là sắp hết giờ; người vào sau thì không sao, vì khi vào lớp sẽ lấy thông tin mới nhất từ backend.
- Đáp án: đúng. Cụ thể hơn: người vào sau nhận `autoEndAt` **trong token mới**, do backend tính lại. Người đang ở trong phòng thì cảnh báo vẫn đếm ngược tới giờ cũ rồi tự tắt, trong khi **phòng vẫn mở**. Chỉ hiện sai thông báo, không ai bị đẩy ra. Bài học: trạng thái mà client đã lưu lại cần có **kênh đẩy cập nhật**, nếu không sẽ bị cũ. ✅

**131. Hằng số 480 khai báo ở cả backend lẫn frontend: làm sao để chỉ một nơi, và lệch nhau thì sao?**
- Bạn trả lời: đưa vào cấu hình dùng chung, hoặc để frontend lấy từ API backend. Frontend nhỏ hơn thì giao diện chặn oan; frontend lớn hơn thì hiện nút nhưng backend từ chối.
- Đáp án: đúng. Cách gọn nhất trong dự án là trả thêm `maxDurationMinutes` trong `LiveTokenResponse`, giống `durationMinutes`. **Backend luôn là nguồn sự thật**: khi frontend lớn hơn, người dùng chỉ thấy lỗi 400 với thông báo rõ ràng, và giới hạn **không bao giờ bị vượt qua**. Frontend chỉ kiểm tra để có trải nghiệm tốt hơn (câu 111). ✅

**132. Máy học viên chạy nhanh 10 phút: đếm ngược theo `deadline` hay theo `remainingSeconds` của server?**
- Bạn trả lời: giờ thật là 10:00, hạn nộp 10:30, máy học viên chỉ 10:10. Tính theo `deadline` thì học viên mất 10 phút; tính theo `remainingSeconds` thì vẫn đủ 30 phút.
- Đáp án: đúng. `deadline - giờ máy` = 20 phút, nên đồng hồ báo sai và **tự nộp bài sớm 10 phút**. `remainingSeconds` là **khoảng thời gian** do server tính, không phụ thuộc giờ trên máy học viên. Ngược lại, nếu máy chạy chậm thì đồng hồ báo dư giờ, nhưng server vẫn chặn theo hạn thật (chỉ cho thêm 30 giây dự phòng). **Server luôn là nguồn sự thật về thời gian.** ✅

**133. Nếu trang làm bài luôn gọi `POST /attempts` khi vừa mở, học viên nộp xong bấm F5 thì sao?**
- Bạn trả lời: không rõ.
- Đáp án: POST thấy lượt mới nhất đã nộp nên **mở luôn một lượt mới**, bốc một đề ngẫu nhiên mới và **đồng hồ bắt đầu chạy**, dù học viên không hề bấm "Làm lại". Học viên rời trang thì lượt đó hết giờ và được chấm **0 điểm** (theo cách chấm lười). **Điểm cao nhất không bị giảm**, vì hệ thống giữ điểm cao nhất (câu hỏi lúc đầu của Claude nói "tệ hơn với điểm số" là chưa chính xác). Nhưng **số lần làm bị tăng ảo** trong bảng của giảng viên, và "bài gần nhất" là một bài trống. Quy tắc rút ra: **request có tác dụng phụ (POST) chỉ được gọi khi người dùng chủ động bấm**, không được gọi tự động khi tải trang. ❌

**134. `GET .../result` tự chấm điểm lượt đã hết giờ: có vi phạm "GET chỉ để đọc" không?**
- Bạn trả lời: có vi phạm về nguyên tắc, nhưng chấp nhận được vì việc chấm là lũy đẳng (gọi một hay nhiều lần sau khi hết giờ đều ra cùng kết quả), và xử lý được trường hợp học viên tắt trình duyệt hoặc rớt mạng đúng lúc hết giờ nên không gửi được POST /submit.
- Đáp án: đúng, rất chặt chẽ. Thêm một góc nhìn: khi đã quá hạn thì **kết quả đã được định đoạt**, vì đáp án không thể thay đổi nữa. GET chỉ **ghi lại một sự thật đã xảy ra** chứ không tạo ra thay đổi mới. Đây là **chấm lười** (lazy evaluation). Cách thay thế là một tác vụ định kỳ `@Scheduled` quét các lượt quá hạn (giống cách tự đóng buổi live), nhưng như vậy sẽ có độ trễ, và tốn công quét cả những lượt không ai xem. ✅

**135. Vì sao `correctAnswers` không có trong response lúc đang làm bài?**
- Bạn trả lời: mọi dữ liệu API trả về đều xem được trong tab Network của DevTools, dù giao diện không hiển thị. Gửi kèm đáp án thì học viên mở Network hoặc dùng script là biết 100% đáp án.
- Đáp án: đúng. Cách làm trong dự án: dùng **hai DTO riêng**, `ExamQuestionResponse` (không có trường đáp án) và `ReviewQuestionResponse` (có đáp án, chỉ dùng sau khi nộp), thay vì một DTO rồi bật tắt trường bằng `@JsonIgnore`. Với hai DTO, việc lộ đáp án bị **chặn ngay từ cấu trúc code**: trong DTO làm bài, trường đó **không tồn tại**, nên không thể lỡ tay trả về. ✅

**136. Service đã kiểm tra "mỗi học viên một đánh giá" rồi, sao vẫn cần ràng buộc unique trong DB?**
- Bạn trả lời: hai request đến gần như cùng lúc sẽ cùng lọt qua bước kiểm tra trong service, nên DB có hai đánh giá giống hệt nhau, và client hiển thị hai đánh giá trùng.
- Đáp án: đúng. Đây là **race condition kiểu "kiểm tra rồi mới làm"**: cả hai request cùng `SELECT`, cùng thấy chưa có, rồi cùng `INSERT`. Hậu quả còn tệ hơn hiển thị trùng: điểm trung bình bị lệch, và `findByCourseIdAndUserId` trả `Optional` nhưng tìm thấy **hai dòng**, nên ném lỗi. Từ đó trở đi, học viên đó mở trang, sửa hay xóa đánh giá đều nhận **500**. Có ràng buộc unique thì request thứ hai bị DB từ chối (409), dữ liệu luôn đúng. **Ràng buộc trong DB là chốt chặn cuối cùng**, giống `@Version` hoặc unique ở các chỗ khác. ✅

**137. Vì sao "chưa đánh giá" trả 204 mà không trả 404?**
- Bạn trả lời: 404 là tài nguyên được yêu cầu không tồn tại; 204 là tài nguyên có tồn tại nhưng phần thân rỗng.
- Đáp án: đúng. Ý nghĩa thực tế: frontend **phân biệt được** "khóa học không tồn tại" (404, hiện trang lỗi) với "bạn chưa viết đánh giá" (204, hiện form trống). Ngoài ra, trường hợp bình thường như "chưa đánh giá" không làm Console đỏ lên vì một request lỗi, và không bị axios ném vào `catch`. ✅

**138. Đã tải trang 1 (đánh giá 1–10), có người gửi đánh giá mới, rồi bấm "Xem thêm": đánh giá nào bị hiện hai lần?**
- Bạn trả lời: đánh giá cuối trang 1 sẽ hiện thêm một lần ở đầu trang 2.
- Đáp án: đúng. Đánh giá mới chen lên đầu, đẩy mọi thứ lùi một vị trí, nên đánh giá thứ 10 cũ trở thành phần tử đầu tiên của trang 2. Còn một nguyên nhân nữa: danh sách sắp theo **thời điểm sửa**, nên ai **sửa** đánh giá cũng làm đánh giá đó nhảy lên đầu. Vì vậy phải **lọc trùng theo `id`** khi nối thêm. Muốn chặt chẽ hơn thì dùng **phân trang theo con trỏ** (lấy những đánh giá cũ hơn đánh giá cuối cùng đã tải), thay cho phân trang theo số trang. ✅

**139. Vì sao `StarRating` hiện được sao lẻ, không làm tròn 4,3 thành 4 sao?**
- Bạn trả lời: làm tròn thì sai lệch khá nhiều (4,4 thành 4); và bên cạnh hàng sao có hiện con số 4,3, nếu sao chỉ hiện 4 thì không khớp.
- Đáp án: đúng. Thêm: làm tròn còn làm **mất khả năng so sánh**, vì 4,4 và 3,6 sẽ trông giống hệt nhau (đều 4 sao). Một cách trung gian là làm tròn tới **nửa sao** (kiểu Amazon). Kỹ thuật cắt theo chiều rộng thì hiện chính xác mà không cần ảnh SVG riêng cho từng mức. ✅

**140. Tính điểm trung bình bằng `AVG()` mỗi lần tải trang, hay lưu sẵn cột `averageRating` trong bảng `courses`?**
- Bạn trả lời: lưu sẵn phù hợp khi lượt đọc rất nhiều, và truy vấn tổng hợp trở thành nút thắt hiệu năng.
- Đáp án: đúng về **thời điểm chuyển**, nhưng thiếu phần so sánh.
  - **Tính lại mỗi lần:** luôn đúng, không bao giờ lệch, code đơn giản. Đổi lại, mỗi trang tốn thêm một câu `GROUP BY` (có index `course_id` nên vẫn nhanh).
  - **Lưu sẵn** (denormalize): đọc rất nhanh, sắp xếp theo điểm cũng dễ. Đổi lại, phải cập nhật ở **mọi chỗ** thêm, sửa hay xóa đánh giá; quên một chỗ là số liệu **lệch âm thầm**. Hai người đánh giá cùng lúc còn có thể ghi đè số của nhau, nên phải dùng câu `UPDATE` cộng dồn hoặc tính lại từ đầu trong cùng transaction.
  - Quy mô đồ án thì tính lại là hợp lý. ⚠️

**141. Vì sao khóa chưa có đánh giá thì ẩn dòng sao, không hiện "0 ★☆☆☆☆ (0)"?**
- Bạn trả lời: tránh hiểu nhầm khóa bị chấm 0 điểm; phân biệt "chưa có dữ liệu" với giá trị 0 thật; giao diện gọn hơn.
- Đáp án: đúng. Ở đây 0 còn là **giá trị không thể có**, vì đánh giá thấp nhất là 1 sao. Vậy nên hiện "0 sao" là hiện một con số sai, chứ không chỉ là dễ gây hiểu nhầm. Backend trả `averageRating = 0` cho tiện, còn frontend dựa vào `reviewCount > 0` để quyết định có hiện hay không. Cùng tinh thần với câu 116 (`null` khác `0`). ✅

**142. Vì sao tải tài liệu phải qua API kiểm tra quyền, không phục vụ thẳng thư mục `uploads/materials` như file tĩnh, dù tên file là UUID khó đoán?**
- Bạn trả lời: nếu phục vụ như file tĩnh thì ai biết URL cũng truy cập được mà không cần đăng nhập; UUID không thay thế được cơ chế phân quyền.
- Đáp án: đúng. "Khó đoán" khác với "bí mật": URL rất dễ **bị lộ**, qua việc học viên gửi link cho bạn bè, qua lịch sử trình duyệt, log của proxy, hay header `Referer`. Ngoài ra, URL tĩnh **không thu hồi được**: học viên hủy khóa hoặc bị khóa tài khoản thì link vẫn mở được mãi. Đi qua API thì **mỗi lần tải đều kiểm tra quyền tại thời điểm đó**. ✅

**143. Vì sao PDF tải bằng axios kèm header rồi dùng blob, còn video lại dùng được `<video src>` trực tiếp?**
- Bạn trả lời: PDF dùng axios vì cần gửi JWT trong header. Video cần stream và tua, không nên tải hết thành blob ngay từ đầu. Video truy cập trực tiếp không có nghĩa là công khai; có thể bảo vệ bằng signed URL hoặc cookie.
- Đáp án: đúng. Thẻ `<a href>` và `<video src>` **không gắn được header `Authorization`**. Dự án bảo vệ video đúng bằng cách bạn nêu: **signed URL**, tức `VideoTokenService` tạo token ngắn hạn gắn với `lessonId`, đặt vào query string. Nhờ vậy trình duyệt gửi được các request `Range` để tua mà không cần header. PDF nhỏ (tối đa 20 MB) nên tải cả file thành blob là hợp lý. ✅

**144. Vì sao phải gọi `URL.revokeObjectURL`?**
- Bạn trả lời: `createObjectURL` tạo một URL tạm trỏ tới blob trong bộ nhớ; không thu hồi thì blob vẫn chiếm bộ nhớ, ví dụ 30 file × 15 MB ≈ 450 MB.
- Đáp án: đúng. Điểm then chốt: chừng nào URL còn tồn tại thì blob **không bị dọn rác**, vì trình duyệt không biết lúc nào bạn còn dùng URL đó. URL chỉ tự mất khi **tải lại hoặc đóng trang**. Với một ứng dụng một trang (SPA) như dự án, học viên có thể ở lại cả buổi mà không tải lại trang lần nào, nên bộ nhớ cứ tăng dần, tức là **rò rỉ bộ nhớ**. Dự án thu hồi sau 60 giây, vì thu hồi ngay thì tab mới chưa kịp đọc xong dữ liệu. ✅

**145. Vì sao mở tab trống trước `await` thì được, sau `await` thì bị chặn?**
- Bạn trả lời: trình duyệt chỉ cho mở popup khi gắn trực tiếp với hành động của người dùng (cú bấm). Trước `await` vẫn nằm trong luồng xử lý sự kiện click; sau `await` thì mất quyền này. Popup blocker sinh ra để chặn quảng cáo và tab không mong muốn.
- Đáp án: đúng. Tên chính thức của cơ chế này là **"user activation"** (kích hoạt bởi người dùng). Ở Chrome, quyền này chỉ tồn tại vài giây sau cú bấm và **dùng một lần là hết**. Nếu tải file mất lâu hơn khoảng thời gian đó (file nặng, mạng chậm) thì `window.open` sau `await` chắc chắn bị chặn. Vì vậy phải mở tab trống ngay khi bấm, rồi mới gán địa chỉ vào tab đó. ✅

**146. Vì sao chỉ cập nhật PAID ở IPN, không cập nhật ở Return URL?**
- Bạn trả lời: Return URL là chuyển hướng phía trình duyệt, chỉ để hiển thị; IPN là server gọi server, đáng tin và ổn định. Tình huống 1: khách đã bị trừ tiền nhưng hệ thống không ghi nhận đơn. Tình huống 2: kẻ gian giả mạo giao dịch thành công mà không mất tiền.
- Đáp án: đúng. Cụ thể hóa hai tình huống:
  - (1) Khách thanh toán xong rồi **đóng tab, mất mạng hay hết pin** trước khi trình duyệt được chuyển về, nên Return URL không bao giờ được gọi. IPN thì VNPay **tự gửi lại** cho tới khi server xác nhận.
  - (2) Bản thân Return URL **cũng có chữ ký**, nên không sửa tham số được. Nhưng nếu dựa vào nó, kẻ gian có thể **mở lại một URL thành công cũ**, hoặc lập trình viên quên kiểm tra chữ ký ở đó. Có một nguồn sự thật duy nhất (IPN) thì đơn giản và an toàn hơn. Trang kết quả chỉ việc hỏi server "giao dịch này đã PAID chưa".
  ✅

**147. Chữ ký IPN đã đúng, sao vẫn phải đối chiếu số tiền?**
- Bạn trả lời: chữ ký chỉ chứng minh gói tin đúng là của VNPay và không bị sửa trên đường truyền; nó không chứng minh giao dịch khớp với giá trị đơn hàng trong hệ thống. Phải đối chiếu số tiền để chặn tấn công hạ giá ở bước khởi tạo thanh toán.
- Đáp án: đúng. VNPay ký **đúng con số mà nó nhận được lúc tạo giao dịch**. Nếu con số đó sai từ đầu (link thanh toán bị dựng lại với số tiền khác, hoặc lỗi code lấy giá từ request của client), thì chữ ký vẫn đúng mà tiền vẫn thiếu. Vì vậy server phải so với **số tiền đã lưu trong bảng `payments` lúc tạo đơn**, không so với giá khóa học hiện tại, vì giảng viên có thể đã đổi giá trong lúc khách đang thanh toán. ✅

**148. Lộ `vnp_HashSecret` (ví dụ lỡ commit `.env`) thì kẻ xấu làm được gì?**
- Bạn trả lời: đây là khóa đối xứng dùng để xác thực giữa hệ thống và VNPay; lộ khóa thì kẻ xấu có thể mạo danh cả hai phía.
- Đáp án: đúng nhưng còn chung chung. Hậu quả cụ thể và nguy hiểm nhất: kẻ xấu **tự dựng một gói IPN "thanh toán thành công"** có chữ ký hợp lệ rồi gọi thẳng vào `/api/payments/vnpay/ipn`. Server tin là VNPay gọi, nên chuyển đơn sang PAID và **mở khóa học mà không ai trả đồng nào**. Việc kiểm tra số tiền cũng không cứu được, vì kẻ xấu tự điền đúng số tiền. Cách xử lý: **đổi khóa ngay** trên trang quản trị merchant. Xóa file khỏi repo là **không đủ**, vì khóa vẫn còn trong **lịch sử git**. Phòng trước: `.env` nằm trong `.gitignore` (đã kiểm tra), và không bao giờ in khóa ra log. ⚠️

**149. Vì sao phải sắp xếp tham số theo tên trước khi ký?**
- Bạn trả lời: HMAC-SHA512 có hiệu ứng tuyết lở: đổi một ký tự hay đảo vị trí hai tham số là chữ ký thay đổi hoàn toàn.
- Đáp án: đúng. Nghĩa là hai bên phải dựng **cùng một chuỗi, từng byte một**. Mà tham số thì không có thứ tự tự nhiên (`HashMap` duyệt theo thứ tự **không đoán trước được**), nên VNPay quy ước sắp xếp từ a đến z, và code dùng `TreeMap` để luôn ra đúng thứ tự đó. Lệch thứ tự thì: lúc tạo link, VNPay báo **lỗi 70 "sai chữ ký"**; lúc nhận IPN, server mình từ chối **cả giao dịch thật**, nên khách đã bị trừ tiền mà vẫn không vào được khóa học. ✅

**150. Khách bấm hủy mà IPN vẫn trả `00`, vì sao? Trả `99` thì sao?**
- Bạn trả lời: `RspCode = 00` nghĩa là "merchant đã tiếp nhận và xử lý xong bản tin IPN", không phải "giao dịch thành công"; kết quả thật nằm ở `vnp_ResponseCode` và `vnp_TransactionStatus` (00 là trả tiền thành công, 24 là khách hủy). Trả `99` thì VNPay hiểu là hệ thống bạn gặp sự cố, nên gọi lại nhiều lần trong nhiều giờ, tốn tài nguyên và làm rác log của cả hai bên.
- Đáp án: đúng và đầy đủ. Tóm lại: mã trả về cho VNPay là **trạng thái của việc nhận tin**, không phải trạng thái của tiền. ✅

**151. Bỏ khóa `PESSIMISTIC_WRITE`, hai IPN thành công đến cùng lúc thì sao? Unique `(user_id, course_id)` có cứu được không?**
- Bạn trả lời: hai luồng A và B rơi vào race condition (tranh chấp dữ liệu đồng thời).
- Đáp án: đúng tên gọi, nhưng **chưa mô tả các bước và chưa trả lời phần unique**. Từng bước:
  1. A đọc đơn: PENDING. B đọc đơn: **cũng PENDING**, vì A chưa commit.
  2. A chuyển PAID, kiểm tra thấy chưa có enrollment nên thêm enrollment, rồi commit.
  3. B cũng chuyển PAID (ghi đè `paidAt`). Lúc B kiểm tra `existsBy...`, có thể A **chưa commit** nên B thấy "chưa có", và B cũng thêm enrollment.
  4. Lúc B commit, ràng buộc unique **chặn dòng trùng** và ném `DataIntegrityViolationException`. Controller bắt lỗi đó và trả **`99`**, nên VNPay sẽ gửi lại. Lần gửi sau thấy đơn đã PAID nên trả `02`, và mọi thứ ổn định.
  - Vậy: **unique cứu được dữ liệu** (không có hai enrollment), nhưng phải đi đường vòng qua một lần lỗi và một lần gửi lại. Không có unique thì học viên có **hai enrollment** cho cùng một khóa, và tiến độ, điểm số bị tách làm đôi. Có khóa dòng thì **ngay lần đầu đã ra đúng** (`00` rồi `02`). Đây là cách làm nhiều lớp: khóa dòng để đúng ngay từ đầu, ràng buộc trong DB làm chốt chặn cuối cùng (câu 136). ⚠️

**152. Vì sao trình duyệt quay về nhanh hơn IPN? Trang kết quả chỉ hỏi server một lần thì sao?**
- Bạn trả lời: Return URL là chuyển hướng ngay trong phiên trình duyệt (vài mili giây), còn IPN phải qua hàng đợi xử lý nền và mở kết nối server-to-server riêng, nên chậm hơn vài trăm mili giây tới vài giây. Chỉ hỏi một lần thì lúc trang mở DB vẫn PENDING, người dùng kẹt ở "Đang chờ" dù đã bị trừ tiền, trừ khi tự F5.
- Đáp án: đúng. Thực tế khi test, IPN về cùng giây với lúc trình duyệt quay lại, nhưng trên server thật lúc đông khách thì có thể chậm vài giây, nên vẫn phải hỏi lại định kỳ. ✅

**153. ngrok tắt đúng lúc VNPay gọi IPN: hệ thống hồi phục thế nào? Server có thể chủ động hỏi VNPay không?**
- Bạn trả lời: VNPay xếp IPN lỗi vào hàng đợi và gọi lại định kỳ; hệ thống chỉ tự hồi phục nếu dùng **tên miền cố định**, vì nếu bật lại ngrok mà ra địa chỉ ngẫu nhiên mới thì VNPay không gọi tới được. Chủ động: dùng API **querydr** (truy vấn giao dịch) của VNPay, chạy tác vụ định kỳ mỗi 5–10 phút quét các đơn PENDING quá hạn, nếu VNPay báo đã thu tiền thì tự chuyển PAID và mở khóa học.
- Đáp án: đúng và rất đầy đủ, đặc biệt ý về tên miền cố định, đúng là lý do đã chọn cách đó ở V0. querydr cộng `@Scheduled` (giống cách tự đóng buổi live) là **cơ chế đối soát** mà hệ thống thanh toán thật đều có. Lịch gọi lại cụ thể là chính sách của VNPay, cần xem tài liệu và không nên ghi con số chắc chắn vào báo cáo. Đã ghi querydr vào hướng phát triển. ✅

**154. Vì sao "Mua lại" phải tạo đơn mới, không dùng lại đơn FAILED rồi đổi về PENDING?**
- Bạn trả lời: dùng lại mã đơn cũ (`vnp_TxnRef`) phá vỡ tính nhất quán dữ liệu và xung đột với cổng thanh toán.
- Đáp án: đúng. Cụ thể có ba lý do:
  - (1) Phía VNPay, mã giao dịch đó **đã gắn với một giao dịch đã kết thúc**, nên gửi lại cùng mã sẽ bị coi là trùng.
  - (2) Một IPN **đến muộn** của lần thử cũ có thể khớp nhầm vào lần thử mới.
  - (3) **Mất lịch sử**: lần thất bại bị ghi đè, nên khi khách khiếu nại "tôi bị trừ tiền ở lần đầu" thì không còn bản ghi để đối soát.
  - Nguyên tắc chung: mỗi lần thử thanh toán là **một bản ghi bất biến**; chỉ thêm mới, không sửa lùi trạng thái. ✅

**155. Cờ `expired` tính lúc đọc, hay `@Scheduled` định kỳ chuyển trạng thái?**
- Bạn trả lời: với khóa học online (hàng số, không giới hạn tồn kho, không phải nhả hàng), tính lúc đọc tốt hơn vì đơn giản, chính xác ngay lập tức, không tốn tài nguyên DB. Với thương mại điện tử có hàng thật (phải hoàn lại số lượng tồn kho, nhả vé đang giữ chỗ, hoàn voucher) thì bắt buộc dùng `@Scheduled`.
- Đáp án: đúng, và ý **"có tác dụng phụ phải thực hiện khi hết hạn"** chính là tiêu chí quyết định. Thêm một nhược điểm của cách tính lúc đọc: trạng thái không nằm trong DB nên **khó truy vấn bằng SQL** (ví dụ đếm số đơn hết hạn trong tháng để thống kê, hay lọc theo trạng thái có dùng index); muốn làm vậy thì phải lặp lại điều kiện thời gian trong câu truy vấn. Còn `@Scheduled` thì có **độ trễ** bằng chu kỳ quét, và tốn công quét cả lúc không có đơn nào hết hạn. ✅

**156. Vì sao không xếp "đánh giá cao" chỉ theo điểm trung bình?**
- Bạn trả lời: nếu vậy, một khóa có 1 đánh giá 5 sao sẽ đứng trước một khóa có 100 đánh giá 4,5 sao.
- Đáp án: đúng, ví dụ rất rõ. Gốc của vấn đề là **mẫu nhỏ thì điểm trung bình không đáng tin**: một học viên dễ tính là đủ cho 5,0. Dự án dùng ngưỡng tối thiểu (≥ 3 đánh giá) rồi mới xếp theo điểm và số lượt. Cách tinh vi hơn mà các trang lớn dùng là **trung bình Bayes** (cộng thêm vài đánh giá "ảo" bằng điểm trung bình chung toàn hệ thống, nên khóa ít đánh giá bị kéo về mức chung). Có thể nhắc trong hướng phát triển. ✅

**157. Vì sao `WHERE id IN (11, 22, 48)` không đảm bảo thứ tự? Quên sắp lại thì sao?**
- Bạn trả lời: không có `ORDER BY` thì DB được quyền trả các dòng theo bất kỳ thứ tự nào mà bộ tối ưu truy vấn thấy nhanh nhất lúc thực thi.
- Đáp án: đúng, chuẩn SQL nói đúng như vậy. Hậu quả thực tế: PostgreSQL thường trả theo thứ tự lưu trên đĩa hoặc theo index (hay gặp nhất là **id tăng dần**), nên hàng "Đánh giá cao nhất" vẫn có **đúng các khóa** nhưng **lộn thứ tự**: khóa điểm cao nhất có thể nằm cuối. Tệ hơn, thứ tự có thể **đổi giữa các lần tải**, khi dữ liệu thay đổi hay bộ tối ưu chọn cách chạy khác, nên lỗi lúc có lúc không, rất khó bắt. Vì vậy phải sắp lại trong Java theo danh sách id của bước 1. ✅

**158. Vì sao nút › của carousel phải tính lại khi đổi cỡ cửa sổ (`ResizeObserver`), không chỉ khi cuộn?**
- Bạn trả lời: sự kiện `scroll` chỉ chạy khi người dùng tự cuộn hoặc code gọi lệnh cuộn. Phóng to hay thu nhỏ cửa sổ làm `clientWidth` đổi, nhưng không phát ra `scroll` (trừ khi đang ở sát mép phải và khung bị ép lại).
- Đáp án: đúng. Tình huống cụ thể: phóng to cửa sổ đủ rộng để thấy hết các thẻ, nhưng nút › **vẫn còn**, bấm vào thì không có gì xảy ra. Ngược lại, thu nhỏ cửa sổ thì có thêm thẻ bị khuất, nhưng nút › **không hiện ra**. `ResizeObserver` theo dõi chính khung chứa các thẻ, nên bắt được cả trường hợp khung đổi cỡ do bố cục thay đổi, không chỉ do kéo cửa sổ. ✅

**159. Vì sao nút ‹ › chỉ cuộn khoảng 90% khung, không cuộn đúng 100%?**
- Bạn trả lời: cuộn 80–90% giữ lại một phần thẻ cuối của "trang" trước sang trang sau (hiệu ứng gối đầu); cuộn đúng 100% thì bất tiện về trải nghiệm.
- Đáp án: đúng, nhưng nên nói cụ thể "bất tiện" là gì. (1) **Mất mạch:** sau khi cuộn, người dùng không còn thấy gì quen thuộc để biết mình vừa đi tới đâu. (2) **Bỏ sót thẻ:** thẻ đang **lộ một nửa** ở mép phải sẽ bị cuộn **qua luôn**, chưa lần nào hiện đầy đủ. Cuộn 90% thì thẻ đó trở thành thẻ đầu tiên của lượt sau. Kết hợp với scroll-snap, khung luôn dừng đúng mép một thẻ. ✅

**160. Muốn có tài liệu chung cho cả khóa (không thuộc bài nào) thì sửa mô hình dữ liệu thế nào?**
- Bạn trả lời: quy định `lesson_id = 0` là tài liệu chung của khóa.
- Đáp án: chưa ổn ❌. (1) **Khóa ngoại chặn ngay**: không có bài nào id = 0, nên lệnh INSERT bị từ chối. (2) **Không biết thuộc khóa nào**: mọi khóa đều dùng chung giá trị 0. (3) Đây là **giá trị ma thuật** (magic value); trong SQL, ý "không có" phải là **NULL**. Cách đúng: **A.** thêm cột `course_id` (luôn có) và cho `lesson_id` được phép NULL, NULL nghĩa là tài liệu chung. **B.** tạo bảng riêng `course_materials` (n-1 với `courses`). Đồ án nên chọn A.

**161. Xóa bài thì tài liệu PDF được xử lý ra sao (DB + ổ đĩa)? Vì sao không chỉ dựa vào cascade của DB?**
- Bạn trả lời: chưa rõ.
- Đáp án: `deleteLesson` làm theo thứ tự: (1) `findFileNamesByLessonId` **chỉ lấy tên file**, không tải entity (tránh lỗi TransientPropertyValueException). (2) `deleteAfterCommit` **hẹn** xóa file trên đĩa sau khi transaction commit. (3) `deleteByLessonId` xóa các dòng, rồi xóa bài. Cascade chỉ xóa **dòng trong DB**, không biết gì về file, nên file sẽ thành "mồ côi". Xóa file phải **đợi sau commit**: nếu xóa ngay mà transaction rollback thì DB vẫn còn dòng nhưng file đã mất (bấm "Xem" ra 404). Xóa sau commit thì trường hợp xấu nhất chỉ là sót file, không bao giờ mất dữ liệu.

**162. Vì sao `materialCount` trả công khai, còn danh sách tên file thì phải có quyền mới xem? Lộ số đếm có hại không?**
- Bạn nhờ trả lời.
- Đáp án: một **con số** gần như không lộ gì, lại có ích cho người đang cân nhắc mua ("bài này có tài liệu"). **Tên file** có thể lộ nội dung khóa học hoặc thông tin nội bộ (ví dụ "Đáp án đề cuối kỳ.pdf"), còn **nội dung file** là giá trị người học trả tiền để có. Nguyên tắc: **tối thiểu hóa dữ liệu**, chỉ trả những gì người xem cần và được phép. Lưu ý: frontend có **ẩn** dòng tài liệu với khách, nhưng đó chỉ là giao diện. **Bảo mật thật nằm ở backend**: API danh sách và tải file đều gọi `requireFullAccess`, ai gọi thẳng API mà chưa đăng ký vẫn nhận 401/403.

**163. Trong `LessonMaterialsDropdown`, vì sao mọi `useState` phải đặt TRƯỚC `if (!count || !canOpen) return null`?**
- Bạn nhờ trả lời.
- Đáp án: React **không nhận biết state theo tên biến mà theo thứ tự gọi hook** trong mỗi lần render (hook thứ 1, thứ 2, thứ 3…). Nếu `return null` đứng trước, số hook mỗi lần render sẽ **thay đổi theo điều kiện**. Tình huống cụ thể: khách xem trang khóa học (`canOpen = false`, gọi 0 hook), rồi **đăng nhập mà không tải lại trang**. `canOpen` thành `true`, cùng component đó gọi 3 hook, React báo lỗi *"Rendered more hooks than during the previous render"* và trang trắng. Đây là **quy tắc của hook**: chỉ gọi ở đầu component, không đặt trong if, vòng lặp, hay sau một `return` có điều kiện. Lint (`rules-of-hooks`) bắt được lỗi này.

**164. Tìm hỏi đáp bằng `like '%' + từ khóa + '%'`. Gõ `'; DROP TABLE users; --` thì có bị SQL injection không?**
- Bạn trả lời: nếu cộng chuỗi thô rồi `Statement.executeQuery()`, dấu `'` sẽ phá chuỗi gốc và chạy được `DROP TABLE` (nếu driver cho chạy nhiều lệnh).
- Đáp án: đúng về cơ chế, nhưng **code của dự án KHÔNG bị** (một nửa ✅). `@Query("... like :pattern")` + `@Param` được Hibernate chuyển thành **PreparedStatement** (`like ?`): câu SQL được biên dịch trước, giá trị gửi **riêng** dưới dạng **dữ liệu**, nên chuỗi trên chỉ là ký tự để so khớp (kết quả: không tìm thấy gì). Ký tự đặc biệt còn tác dụng duy nhất là `%` và `_` (đại diện của LIKE): chỉ làm kết quả rộng hơn, không nguy hiểm. Khi bảo vệ cần nói đủ hai ý: "cộng chuỗi thì bị, dự án dùng parameter binding nên an toàn".

**165. Xóa bài thì câu hỏi của bài đó chuyển thành câu hỏi chung (`lesson_id = NULL`), không xóa theo. Vì sao? Khi nào nên xóa?**
- Bạn trả lời: bảo toàn tri thức cộng đồng, tôn trọng công sức người viết, giữ nguyên đường dẫn cũ. Nên xóa khi bài bị xóa vì nội dung sai lệch nghiêm trọng hoặc lỗi thời, hay câu hỏi chỉ về kỹ thuật riêng của video/file đó.
- Đáp án: đúng ✅. Không cần code riêng cho các trường hợp nên xóa: giảng viên **xóa từng câu hỏi bằng tay** (Q1b). Mặc định là giữ, việc dọn để người hiểu nội dung quyết định.

**166. Học viên chưa đăng ký mở câu hỏi của khóa khác nhận 403 chứ không phải 404 (kiểm tra thành viên TRƯỚC, tìm câu hỏi SAU). Tác dụng?**
- Bạn trả lời: nguyên tắc chống rò rỉ thông tin (enumeration attack), chặn dò quét dữ liệu, tiết kiệm truy vấn DB.
- Đáp án: đúng ✅. Nếu tìm câu hỏi trước, người ngoài gọi lần lượt `/qna/1`, `/qna/2`… sẽ thấy câu nào **404 (không có)** và câu nào **403 (có nhưng bị chặn)**, tức dò được số câu hỏi trong hệ thống. Kiểm tra thành viên trước thì người ngoài **luôn nhận 403**, không biết thêm gì.

**167. `save` câu trả lời và `addAnswerCount` (UPDATE hàng loạt): nếu một trong hai lỗi, `answerCount` có lệch không?**
- Bạn trả lời: có `@Transactional` nên không lệch.
- Đáp án: đúng ✅. Cả hai chạy trong **cùng một transaction, cùng một kết nối**; ngoại lệ thì **cả hai rollback**, kể cả câu UPDATE hàng loạt. Hai cái bẫy làm mất tính năng này: (1) Spring mặc định **chỉ rollback với RuntimeException**; checked exception (vd `IOException`) vẫn commit, trừ khi khai báo `rollbackFor` (`ApiException` của dự án là RuntimeException nên an toàn). (2) `try/catch` rồi **nuốt** ngoại lệ ngay trong method thì Spring không biết có lỗi và vẫn commit, lúc đó số đếm lệch thật.

**168. Danh sách hỏi đáp tải lại theo `listKey = courseId|lessonId|keyword|reloadToken`. Vì sao cần `reloadToken`?**
- Bạn trả lời: sau khi đặt câu hỏi rồi "Quay lại", các bộ lọc không đổi nên effect không chạy lại; `reloadToken` tăng 1 để ép `listKey` đổi, buộc tải lại. Bỏ đi thì người dùng không thấy câu mình vừa đăng, tưởng lỗi và gửi lại nhiều lần.
- Đáp án: đúng ✅. Cụ thể hơn: không phải "React tưởng" mà là **mảng phụ thuộc của `useEffect` không đổi** nên effect không chạy. `reloadToken` là cách "báo dữ liệu trên server đã đổi" cho một effect chỉ biết nhìn tham số. Hậu quả bạn nêu (gửi trùng câu hỏi) chính là lý do phải làm.

**169. Ô tìm kiếm dùng 2 state (`draft` đang gõ, `keyword` đã bấm tìm). Gọi API mỗi ký tự gõ thì sao? Kỹ thuật nào vừa "tìm khi gõ" vừa nhẹ server?**
- Bạn trả lời: quá tải server bởi truy vấn rác, giao diện giật, và **request cũ về sau đè kết quả mới**. Kỹ thuật chuẩn: **debounce** 300–500 ms + **AbortController** hủy request cũ.
- Đáp án: đúng ✅. Ý "request cũ về sau đè kết quả mới" (**race condition**) có trong code thật: đổi bộ lọc khi request trước chưa về thì kết quả cũ ghi đè, màn hình kẹt "Đang tải...". Đã sửa bằng **cờ `ignore` trong cleanup của `useEffect`**: effect cũ bị dọn thì kết quả của nó bị bỏ qua. AbortController còn tốt hơn một chút (hủy hẳn request, đỡ tốn băng thông), còn cờ `ignore` là cách đơn giản React khuyến nghị và đủ đúng.

**170. Thông báo lưu sẵn câu chữ hoàn chỉnh. Giảng viên đổi tên khóa thì thông báo cũ hiện gì? Lỗi hay chấp nhận được?**
- Bạn trả lời: vẫn hiện tên cũ; chấp nhận được vì ít khi đổi tên, và tiết kiệm truy vấn so với lưu `courseId` rồi ghép lúc đọc.
- Đáp án: đúng ✅. Đây là kiểu **lưu ảnh chụp (snapshot)**, giống email đã gửi: đúng tại thời điểm xảy ra (vd "lên lịch lúc 20:00" rồi đổi giờ thì thông báo cũ vẫn đúng với thứ đã gửi, muốn báo giờ mới thì gửi thông báo mới). Mặt trái: câu tiếng Việt bị "đóng băng" trong DB nên **làm bản tiếng Anh sau này khó**. Cách "lưu `type` + tham số rồi ghép chữ lúc đọc" đổi được ngôn ngữ và luôn hiện tên mới, đổi lại phải tra thêm lúc đọc. Nên ghi vào báo cáo như một đánh đổi.

**171. Vì sao `unread-count` là API riêng chỉ trả 1 con số? Polling cả danh sách mỗi 30 giây tốn ở đâu?**
- Bạn trả lời: tối ưu cho tác vụ chạy ngầm định kỳ; gọi cả danh sách thì tốn DB, CPU/RAM backend, băng thông, gây giật và tốn pin ở frontend.
- Đáp án: đúng ✅. Số liệu: `COUNT` trên index `(recipient_id, is_read)` trả khoảng **15 byte**; danh sách phải sắp xếp, phân trang, chuyển JSON 10 dòng, khoảng **2–3 KB** (gấp ~150 lần). 30 giây/lần = **2.880 lần/ngày cho mỗi tab đang mở**. Ý "tốn pin" dẫn tới cải tiến ở N2: **tab bị ẩn thì ngừng hỏi** (`document.hidden`), quay lại thì hỏi ngay. Danh sách chỉ tải khi người dùng **bấm mở chuông**.

**172. Bấm thông báo: chuyển trang NGAY rồi mới gửi `PUT /read` (không đợi). Lợi gì? `PUT` lỗi thì sao, ai sửa lại?**
- Bạn trả lời: phản hồi tức thì, tránh bị hủy request giữa chừng; `PUT` lỗi thì người dùng vẫn chuyển trang, giao diện tạm giảm số chưa đọc (cập nhật lạc quan, optimistic update).
- Đáp án: đúng phần lớn ✅. Sửa một ý: đây là **SPA**, chuyển trang bằng React Router **không tải lại trang** nên request đang chạy **không bị hủy**; lý do thật là không bắt người dùng chờ một request chỉ để ghi trạng thái. Phần "ai sửa lại": **lần polling kế tiếp** (≤ 30 giây) lấy `unread-count` **thật từ server**, nên chấm đỏ tự tăng lại; lần mở chuông sau, thông báo đó vẫn hiện "chưa đọc". Server là **nguồn sự thật**, giao diện chỉ đoán trước cho nhanh rồi được polling chỉnh lại.

**173. Cron dọn thông báo `0 0 3 * * *` nếu bỏ `zone = "Asia/Ho_Chi_Minh"` và server cloud chạy giờ UTC thì chạy lúc mấy giờ Việt Nam?**
- Bạn trả lời: chạy lúc 10 giờ sáng, đúng giờ cao điểm, thay vì 3 giờ sáng thấp điểm.
- Đáp án: đúng ✅. 03:00 UTC = 10:00 giờ Việt Nam (UTC+7). Không có `zone`, cron dùng **múi giờ của máy chủ**: chạy trên máy dev (giờ VN) thì đúng, deploy lên cloud (thường UTC) thì lệch 7 tiếng mà không ai để ý. Cùng loại lỗi với `toISOString()` trong ô nhập giờ (lệch 7 tiếng) và giờ live trong câu thông báo (đã định dạng theo `Asia/Ho_Chi_Minh`).

**174. Sai mật khẩu hiện tại: vì sao backend trả 400 chứ không phải 401?**
- Bạn trả lời: 401 làm người dùng bị đăng xuất ngay; interceptor ở FE coi 401 là hết phiên nên xóa token. Trả 400 thì báo lỗi ngay tại form mà vẫn giữ phiên.
- Đáp án: đúng ✅. Chỉnh một chi tiết: Axios **không mặc định** làm vậy. Quy ước "401 → xóa token, phát `auth:expired`" là **interceptor mình tự viết** trong `api/client.js`. Ý nghĩa chuẩn của HTTP: **401 = "tôi không biết bạn là ai"** (token thiếu/hết hạn/bị thu hồi). Còn ở đây token vẫn hợp lệ, chỉ có **dữ liệu trong form sai** nên là 400.

**175. So `iat` với `passwordChangedAt`: vì sao phải cắt `passwordChangedAt` về giây?**
- Bạn trả lời: `iat` tính bằng giây (bỏ phần mili-giây), `passwordChangedAt` chính xác tới mili-giây. Không cắt thì `iat` nhỏ hơn mốc đổi vài trăm ms, token mới bị coi là cấp trước khi đổi và bị 401.
- Đáp án: đúng ✅. Ví dụ: đổi lúc 10:00:05.**700**, token mới có `iat` = 10:00:05 (.000) → `05.000 < 05.700` → bị từ chối, người dùng **văng ra ngay sau khi đổi mật khẩu thành công**. Cắt mốc về 10:00:05 thì `05 < 05` sai → token mới qua. Đánh đổi nhỏ: token cũ cấp **trong cùng giây đó** (trước khi đổi) vẫn qua được. Cửa sổ dưới 1 giây, chấp nhận được.

**176. `GET /users/{id}/avatar` công khai, nhưng tải ảnh lên lại là `POST /users/me/avatar`. Vì sao?**
- Bạn trả lời: GET công khai để hỏi đáp, đánh giá… hiện được ảnh của nhau. POST lấy id từ JWT nên chỉ sửa được ảnh của mình. Nếu dùng `/{id}` thì phải kiểm tra **IDOR** (`currentUserId == id` hoặc admin), quên là ai cũng đổi được ảnh người khác.
- Đáp án: đúng ✅. `/me` là cách **"không có tham số để giả mạo"**: không cần nhớ kiểm tra thì cũng không thể quên. Thêm một lý do GET phải công khai: thẻ `<img src>` **không gửi kèm header `Authorization`**. Đánh đổi: ai biết id cũng xem được ảnh đại diện. Chấp nhận được vì ảnh đại diện vốn để người khác nhìn (Udemy, Facebook đều vậy). Ngày sinh thì ngược lại: **không** có API công khai.

**177. Ảnh cache 1 năm, đổi ảnh rồi vì sao trình duyệt vẫn hiện ảnh mới ngay?**
- Bạn trả lời: mỗi lần đổi, URL ảnh thay đổi (`?v=...` hoặc tên file UUID mới). Trình duyệt coi URL khác là tài nguyên mới, không có trong cache, nên tải lại.
- Đáp án: đúng ✅. Trong code: `?v=<tên file UUID>`. Server **bỏ qua** giá trị `v` (luôn trả ảnh hiện tại), `v` chỉ để **đổi khóa cache**. Kỹ thuật này gọi là **cache busting**, giống Vite gắn mã băm vào tên file JS/CSS khi build. Nhờ vậy được cả hai: cache rất lâu (nhanh, đỡ tải server) mà đổi ảnh vẫn thấy ngay.

**178. Trình duyệt đã cắt và nén ảnh rồi, sao backend vẫn kiểm tra magic bytes và 5 MB?**
- Bạn trả lời: phần FE chỉ hỗ trợ trải nghiệm, kẻ xấu dùng Postman/cURL gọi thẳng API là bỏ qua. Backend phải tự chặn dung lượng (chống đầy ổ/RAM) và đọc magic bytes (chống file độc đổi đuôi .jpg).
- Đáp án: đúng ✅. Nguyên tắc: **mọi kiểm tra ở FE là để tiện, mọi kiểm tra ở BE là để an toàn**. Bổ sung: magic bytes không phải chống được tất cả (có file "đa định dạng" vừa là ảnh vừa chứa mã). Lớp bảo vệ tiếp theo là server **tự đặt tên file UUID + đuôi theo loại đã nhận ra**, trả về với `Content-Type` ảnh, và **không bao giờ chạy** file trong `uploads/`.

**179. Lấy ngày hôm nay bằng `toISOString().slice(0,10)` sai thế nào lúc 0h–7h sáng ở Việt Nam?**
- Bạn trả lời: `toISOString()` đổi về UTC (chậm hơn 7 tiếng). 00:00–06:59 giờ VN vẫn là 17:00–23:59 **hôm qua** theo UTC, nên ra ngày hôm qua.
- Đáp án: đúng ✅. `toLocaleDateString('en-CA')` cho dạng `YYYY-MM-DD` theo **giờ của máy người dùng**. Ở ô ngày sinh, hậu quả nhỏ (backend còn chặn dưới 5 tuổi). Nhưng cùng lỗi này ở ô **lên lịch live / hạn bài** thì sai hẳn ngày. Đây là lần thứ ba gặp lỗi múi giờ trong dự án (xem câu 173): **luôn hỏi "giờ này theo múi nào?"**.

**180. Đăng bản cập nhật mới: chèn trước (optimistic prepend) hay tải lại danh sách?**
- Bạn trả lời: chèn trước thì phản hồi tức thì nhưng thiếu các trường server sinh (id, `createdAt`, tác giả), lệch phân trang và phải viết logic hoàn tác khi lỗi. Tải lại thì chậm hơn một nhịp nhưng khớp 100% với DB. Tab Cập nhật không đăng liên tục như chat nên chọn tải lại.
- Đáp án: phân tích đúng ✅, nhưng **câu hỏi mô tả sai code**: code thật dùng **cách thứ ba**, là **đợi server trả lời rồi mới chèn `response.data` lên đầu** (không lạc quan, cũng không tải lại cả danh sách). Cách này lấy được cái hay của cả hai: có đủ id thật, `createdAt`, tác giả do server trả về; không cần logic hoàn tác (lỗi thì chưa chèn gì); chỉ tốn **1 request** (POST) thay vì 2 (POST + GET). Vấn đề lệch phân trang bạn nêu là có thật: chèn 1 bài lên đầu thì trang 2 bị đẩy lùi 1 bài, bấm "Xem thêm" sẽ nhận lại một bài đã hiện. Code xử lý bằng **lọc trùng theo id** khi nối trang mới. (Ngược lại, khi xóa thì một bài có thể bị "nhảy qua". Chấp nhận được vì F5 là thấy đủ.)

**181. Học viên sửa `isModerator = true` trong React DevTools rồi bấm Xóa bản cập nhật. Chuyện gì xảy ra?**
- Bạn trả lời: nút hiện ra, request DELETE vẫn được gửi nhưng backend chặn **403**, DB không bị xóa. FE chỉ ẩn/hiện nút cho gọn, bảo vệ thật nằm ở backend (JWT + kiểm tra vai trò trong DB).
- Đáp án: đúng ✅. Cụ thể trong code: `CourseAnnouncementService.requireModerator` lấy **user id từ JWT** (có chữ ký, không sửa được) rồi so với **chủ khóa học trong DB** (hoặc admin). Mọi thứ ở trình duyệt (state, props, localStorage) đều do người dùng kiểm soát. Cùng nguyên tắc với câu 178: **FE ẩn nút để tiện, BE chặn để an toàn**.

**182. Mọi `CourseResponse` đều kèm `instructorBio` (tối đa 1000 ký tự), kể cả 12 thẻ khóa ở trang chủ không hiện bio. Đánh đổi gì? Tối ưu thế nào?**
- Bạn trả lời: đánh đổi giữa code đơn giản (một DTO dùng chung) và **over-fetching** (thừa tối đa khoảng 12 KB ở trang chủ). Tối ưu: tách `CourseSummaryResponse` (danh sách) và `CourseDetailResponse` (chi tiết), hoặc dùng Projection / GraphQL để chỉ lấy đúng cột cần.
- Đáp án: đúng ✅. Bổ sung con số thực tế: 12 KB là **trường hợp xấu nhất** (mọi giảng viên đều viết đủ 1000 ký tự). Server bật **gzip** thì chữ còn khoảng 1/3–1/4, và thường nhiều khóa chung một giảng viên nên bio lặp lại, nén rất tốt. Với đồ án, **chấp nhận** là hợp lý. Cách thứ ba nhẹ nhất: endpoint riêng `GET /users/{id}/profile` chỉ gọi ở trang chi tiết, đổi lại tốn thêm 1 request. Nguyên tắc: **đo trước rồi mới tối ưu**, tách DTO chỉ khi payload thật sự là vấn đề.

**183. Thêm ảnh tác giả vào danh sách 10 câu hỏi mà không thêm truy vấn: nhờ đâu? Bỏ `@EntityGraph` thì sao?**
- Bạn trả lời: `@EntityGraph(attributePaths = "author")` khiến Hibernate JOIN lấy luôn tác giả trong cùng câu truy vấn. Bỏ đi (quan hệ LAZY) thì mỗi `q.getAuthor()` gây **N+1** (1 + tối đa 10 SELECT), hoặc `LazyInitializationException` nếu chuyển sang DTO ngoài transaction.
- Đáp án: đúng ✅. Ba chi tiết: (1) "tối đa 10" chính xác hơn là **số tác giả khác nhau**: persistence context nhớ entity đã nạp, nên 10 câu cùng một người hỏi chỉ thêm 1 SELECT. (2) Dự án đặt `open-in-view: false` nên `LazyInitializationException` là **có thật** nếu chuyển DTO ở controller; ở đây việc chuyển nằm trong service `@Transactional` nên chỉ bị N+1. (3) `author` là quan hệ **ToOne** nên JOIN không làm nhân bản dòng và vẫn phân trang đúng bằng SQL. Nếu là **ToMany** (vd nạp cả danh sách câu trả lời) thì Hibernate phải phân trang **trong RAM** và cảnh báo `HHH90003004`.

**184. `resetPassword` có `@Transactional(noRollbackFor = ApiException.class)`. Bỏ `noRollbackFor` thì `attempts` ra sao khi nhập sai mã?**
- Bạn trả lời: mặc định `@Transactional` rollback khi gặp RuntimeException (ApiException là một loại). Lệnh `attempts + 1` bị hoàn tác khi ném lỗi sai mã, bộ đếm không bao giờ tăng, kẻ tấn công thử vét cạn đến khi trúng mà không bị chặn.
- Đáp án: đúng ✅. Con số: 1 mã sống 15 phút, 10⁶ khả năng, cần khoảng 1.100 request/giây để thử hết. Khó nhưng không phải không thể, và trung bình chỉ cần thử một nửa. Có `attempts` thì mỗi mã chỉ được thử 5 lần; cộng với giới hạn 5 mã/giờ là tối đa **25 lần đoán/giờ** trên 1.000.000. Lưu ý mặt trái của `noRollbackFor`: **mọi** thay đổi trước khi ném lỗi đều được lưu, nên chỉ dùng khi chắc chắn chỉ có thay đổi muốn giữ (ở đây chỉ có `attempts`). Cách khác: ghi lần sai trong một transaction riêng (`REQUIRES_NEW`), hoặc không ném lỗi trong service mà trả kết quả để controller ném. Lỗi kiểu này **không hiện ra khi test bình thường** (sai mã vẫn báo 400 đúng), chỉ test "sai lần thứ 5" mới thấy. Test A3a đã kiểm tra đúng chỗ này.

**185. Nếu gửi mail đồng bộ (bỏ `@Async`, khoảng 3 giây), kẻ xấu dò email đã đăng ký thế nào dù câu trả lời luôn giống nhau?**
- Bạn trả lời: **timing attack** (tấn công kênh kề bằng thời gian). Email không tồn tại trả lời sau vài chục ms, email có thật phải chờ gửi mail khoảng 3 giây, chỉ cần xem request nào chậm là biết, rồi dùng để phishing hoặc dò mật khẩu.
- Đáp án: đúng ✅. Bổ sung: vẫn còn chênh lệch nhỏ (email có thật phải INSERT mã và tính HMAC, khoảng vài ms). Mức này nhỏ hơn độ nhiễu mạng nên phải đo rất nhiều lần mới thấy, khác hẳn mức chênh 3 giây. Trong test A3a: email không tồn tại 0,42 giây (request đầu tiên, máy chủ chưa "nóng"), email có thật 0,11 giây. Nhiễu lớn hơn chênh lệch thật. Đánh đổi của `@Async`: gửi mail lỗi (Gmail sai mật khẩu, mất mạng) thì người dùng **không biết**, chỉ có log. Đó là chấp nhận được, và cũng là điều bắt buộc, vì báo lỗi gửi mail chính là để lộ email có tồn tại. Cùng họ với câu "đăng nhập: cùng một thông báo cho sai email và sai mật khẩu" (timing attack ở login đang nằm trong backlog).

**186. Nút "Gửi lại mã" đếm ngược 60 giây ở FE, backend cũng chặn 60 giây. Sao không bỏ đếm ngược ở FE, và sao không chỉ dựa vào FE?**
- Bạn trả lời: FE đếm ngược để tối ưu trải nghiệm (thấy rõ thời gian chờ, chặn bấm liên tục, đỡ request vô ích). Không chỉ dựa vào FE vì JavaScript bị vượt qua dễ (Postman, cURL, DevTools). Backend phải chặn để chống spam mail, tránh Gmail bị khóa và chống cạn tài nguyên.
- Đáp án: đúng ✅. Thêm lý do quan trọng nhất ở **dự án này**: backend **lặng lẽ bỏ qua** khi gửi quá sớm (vẫn trả 200 để không lộ email có tồn tại). Không có đếm ngược thì người dùng bấm sớm, FE báo "đã gửi mã mới, mã cũ không còn dùng được", **nhưng thật ra không có mã mới** và mã cũ vẫn còn hiệu lực. Giao diện **nói sai**. Đếm ngược giữ cho giao diện khớp với điều server thực sự làm. Lỗ hổng nhỏ còn lại: đếm ngược nằm trong state React, F5 trang là mất, nên vẫn có thể bấm sớm. Chấp nhận được (muốn chặt hơn thì lưu `resendAt` vào `sessionStorage`).

**187. Đặt lại xong `navigate('/login', { replace: true, state })`. `replace: true` để làm gì? Bỏ đi thì bấm Back thấy gì?**
- Bạn trả lời: `replace` ghi đè mục lịch sử hiện tại thay vì đẩy thêm mục mới. Bỏ đi thì Back quay lại trang nhập mã và mật khẩu vừa hoàn tất, một trạng thái đã hết ý nghĩa.
- Đáp án: đúng ✅. Chỉnh một chi tiết: Back sẽ về URL `/forgot-password`, nhưng component **được tạo lại từ đầu**. Bước hiện tại (`step`) và email nằm trong state React (bộ nhớ), không nằm trong URL, nên người dùng thấy **bước 1 với ô email trống**, không phải màn nhập mã. Không nguy hiểm (mã đã dùng rồi) nhưng gây bối rối: "mình chưa đổi được à?". Cùng kỹ thuật với `LearnRedirectPage` và VNPay `/payment/result`: trang trung gian hoặc đã xong việc thì dùng `replace` để nút Back không đưa người dùng vào ngõ cụt.

**188. Điểm đánh giá chung của giảng viên: vì sao dùng trung bình có trọng số chứ không phải trung bình cộng điểm các khóa?**
- Bạn trả lời: khóa A có 100 đánh giá, trung bình 5.0; khóa B có 1 đánh giá 1.0. Trung bình cộng ra (5 + 1) / 2 = **3.0**, đánh đồng 1 đánh giá lẻ với 100 đánh giá. Có trọng số ra (5×100 + 1×1) / 101 ≈ **4.96**, đúng với đa số học viên.
- Đáp án: đúng ✅, ví dụ rất rõ. Kiểm tra lại: trọng số = tổng **mọi** sao chia tổng **mọi** lượt, đúng bằng việc gộp tất cả đánh giá của giảng viên lại rồi tính trung bình một lần. Bước tiếp theo các trang lớn hay làm (hướng phát triển): **trung bình Bayes** cho khóa ít đánh giá, `(C×m + Σsao) / (C + n)` với m là điểm trung bình toàn sàn và C khoảng 10. Khóa mới có 1 đánh giá 5 sao không nhảy lên đầu bảng xếp hạng.

**189. Câu doanh thu theo tháng dùng SQL thuần (native). Vì sao? Mất gì?**
- Bạn trả lời: JPQL chuẩn không có hàm định dạng ngày và múi giờ riêng của từng CSDL (`to_char`, `AT TIME ZONE` của PostgreSQL). Đổi lại mất **tính độc lập với CSDL** (chuyển sang MySQL/H2 phải viết lại), và mất phần kiểm tra cú pháp/tên cột lúc khởi động, lỗi chỉ lộ khi chạy.
- Đáp án: đúng ✅. Hai chi tiết: (1) Hibernate 6/7 có `extract(year/month ...)` trong HQL, nhưng **không có `at time zone`**. Gom theo tháng UTC rồi đổi múi giờ sau là sai với đơn đăng ký 0h–7h sáng ngày 1 giờ VN (vẫn là tháng trước theo UTC). (2) Phần lấp tháng bằng 0 làm ở **Java** (vòng lặp `YearMonth`), không dùng `generate_series`, nên SQL thuần chỉ có đúng một chỗ phụ thuộc PostgreSQL. Thêm một cái mất: SQL thuần viết **tên bảng/cột** (`enrollments.price_paid`), nên đổi tên field trong entity thì IDE không tự sửa theo. Bù lại có test đối chiếu (tổng các tháng = tổng doanh thu) để phát hiện sai.


**190. Biểu đồ chỉ ghi số trên cột cao nhất. Vì sao không ghi cả 12 cột?**
- Bạn trả lời: 12 con số dài ("2.493.000 ₫") sát nhau sẽ đè chữ, gây rối mắt trên khung hẹp. Ghi một số ở đỉnh tạo điểm nhấn; chi tiết từng tháng xem bằng tooltip hoặc bảng (hiển thị theo nhu cầu).
- Đáp án: đúng ✅. Thêm: bảng "Xem số liệu" bên dưới biểu đồ còn phục vụ người dùng trình đọc màn hình và người cần chép số chính xác.

**191. Bỏ `end` trên NavLink "Tổng quan" (`/instructor`) thì sai thế nào?**
- Bạn trả lời: NavLink mặc định khớp theo tiền tố URL. `/instructor` là tiền tố của mọi trang con, nên ở `/instructor/courses/11/...` cả "Tổng quan" và "Khóa học" cùng sáng.
- Đáp án: đúng ✅.

**192. `<dialog>` + `showModal()` so với tự làm bằng `div`: trình duyệt làm sẵn gì?**
- Bạn trả lời: đưa lên top layer (không lo z-index), phần phía sau bị vô hiệu (inert), focus nằm trong hộp thoại và trả về chỗ cũ khi đóng, phím Esc để đóng, nền mờ `::backdrop`.
- Đáp án: đúng ✅. Chính xác hơn về Tab: trình duyệt không "bẫy" Tab tuyệt đối, mà làm phần còn lại của trang **inert**, nên Tab chỉ đi qua các phần tử trong hộp thoại (và thanh địa chỉ của trình duyệt). Kết quả với người dùng là như nhau.

**193. Trang khóa học của giảng viên lọc ở FE, trang "Tất cả khóa học" lọc và phân trang ở BE. Vì sao?**
- Bạn trả lời: một giảng viên chỉ có vài chục khóa, JSON nhẹ, tải một lần thì đổi tab tức thì. Trang công khai có thể tới hàng nghìn khóa nên bắt buộc lọc và phân trang ở BE.
- Đáp án: đúng ✅. Tiêu chí: dữ liệu **bị chặn trên theo người dùng** (khóa của chính mình) thì lọc ở FE được; dữ liệu **tăng theo cả hệ thống** thì phải để BE.

**194. Vì sao gọi `requestFullscreen()` trên khối chứa, không gọi trên `<video>`?**
- Bạn trả lời: gọi trên `<video>` thì chỉ còn hình và thanh điều khiển mặc định của trình duyệt, mất khung chat và các nút riêng của lớp.
- Đáp án: đúng ✅. Chỉnh ví dụ: app **không có** giơ tay, và học viên không có mic. Thứ bị mất là: khung chat, danh sách người tham gia, thanh công cụ (camera/mic/chia sẻ màn hình/Kết thúc của giảng viên; Cửa sổ nổi/Rời lớp của học viên) và đồng hồ.

**195. Vì sao nghe sự kiện `fullscreenchange` thay vì gán `setFullscreen(true)` ngay?**
- Bạn trả lời: người dùng thoát bằng Esc/F11 thì state kẹt ở `true`; trình duyệt từ chối yêu cầu (chính sách) thì state thành `true` dù màn hình không phóng to.
- Đáp án: đúng ✅. Thêm: `requestFullscreen()` trả về Promise và có thể **reject**; sự kiện là nguồn sự thật duy nhất cho mọi cách vào/ra.

**196. Đồng hồ live tính từ `startedAt` của server. Tính từ lúc mở trang thì sai khi nào?**
- Bạn trả lời: vào lớp muộn thì đồng hồ đếm từ 00:00 dù lớp đã học 20 phút; F5 hoặc rớt mạng vào lại thì đồng hồ về 0.
- Đáp án: đúng ✅.

**197. Gắn cứng lớp `dark` lên thẻ ngoài cùng của phòng học. Vì sao mọi class `dark:` bên trong đều tối?**
- Bạn trả lời: dark mode theo class, `dark:` được biên dịch thành bộ chọn phụ thuộc tổ tiên có lớp `.dark`, nên mọi con bên trong đều tối dù trang ngoài đang sáng.
- Đáp án: đúng ✅. Chỉnh chi tiết: dự án dùng **Tailwind 4**, không có `darkMode: 'class'` (đó là cấu hình Tailwind 3). Thay vào đó `index.css` khai báo `@custom-variant dark (&:where(.dark, .dark *));`, tức "chính nó hoặc con cháu của `.dark`". `:where()` giữ độ ưu tiên (specificity) bằng 0, nên class `dark:` không vô tình thắng các class khác.

**198. "Rời lớp" chỉ là `<Link>`. Vì sao LiveKit vẫn biết học viên đã rời?**
- Bạn trả lời: chuyển trang làm component phòng học bị unmount, hàm cleanup trong `useEffect` của `useLiveRoom` gọi `room.disconnect()`, ngắt kết nối và server báo cho giảng viên.
- Đáp án: đúng ✅. Thêm: nếu đóng hẳn tab (cleanup không kịp chạy), server LiveKit vẫn phát hiện qua WebSocket bị đóng hoặc hết thời gian chờ, chỉ chậm hơn vài giây.

**199. Vì sao "nội dung không trống" đặt `@NotBlank` ở DTO, còn "đáp án đúng nằm trong số đáp án" kiểm ở service?**
- Bạn trả lời: luật thứ nhất chỉ xét một trường; luật thứ hai là kiểm tra chéo giữa `correctAnswers` và `options` kèm chuẩn hóa chuỗi, nên đặt ở service dễ viết và trả lỗi nghiệp vụ rõ hơn.
- Đáp án: đúng ✅. (Muốn làm bằng annotation thì phải viết validator ở **mức class** như `@ValidAnswers` đặt trên cả DTO, nặng hơn nhiều so với vài dòng trong service.)

**200. Sửa đáp án Q002 từ "AB" thành "ABC". Điểm bài cũ của học viên đã chọn "AB" có đổi không?**
- Bạn trả lời: không, vì `AttemptQuestion` là bản chụp lúc làm bài (đáp án đúng lúc đó, lựa chọn, điểm). Sửa ngân hàng chỉ ảnh hưởng lượt thi mới.
- Đáp án: đúng ✅. Muốn điểm cũ đổi theo thì cần tính năng **chấm lại** (đã ghi ở phần 3).

**201. Bỏ `key={editing.id}` ở hộp thoại Sửa câu hỏi thì sao?**
- Bạn trả lời: React tái sử dụng instance cũ (cùng loại component, cùng vị trí), `useState(question.content)` chỉ lấy giá trị ban đầu, nên mở Q005 vẫn hiện nội dung Q002.
- Đáp án: đúng ✅. Tệ hơn: bấm Lưu sẽ ghi nội dung của Q002 vào Q005.

**202. Thẻ "Mức độ hoàn thiện" tính theo `course` đã lưu, không theo `form`. Vì sao?**
- Bạn trả lời: tính theo form thì thanh tiến độ báo 100% khi chưa bấm Lưu; giảng viên bấm Gửi duyệt thì backend kiểm tra dữ liệu gốc và từ chối.
- Đáp án: đúng một phần ✅. Backend chỉ chặn đúng một điều kiện: khóa **chưa có bài giảng nào** (409 "cần ít nhất 1 bài giảng"). Các mục khác (mô tả, ảnh bìa...) không bị chặn. Nên vấn đề lớn hơn là **gửi duyệt thành công với nội dung cũ**: giảng viên tưởng admin sẽ thấy phần vừa gõ, nhưng phần chưa lưu không bao giờ tới server. Checklist theo dữ liệu đã lưu thì luôn khớp với thứ admin thật sự nhìn thấy.

**203. Bỏ debounce thì gõ "nguyen" gửi mấy request? Response "ngu" về sau "nguyen" thì sao?**
- Bạn trả lời: 6 request. Response cũ về muộn ghi đè, bảng hiện kết quả của "ngu"; `key`/`stale` đánh dấu request cũ để bỏ qua.
- Đáp án: đúng một phần. 6 request ✅ và hiện tượng ghi đè ✅. Nhưng ở `AdminUsersPage` (và `CourseStudentsPage`, `AdminCoursesPage`) biến `key`/`stale` **không bỏ qua** response cũ: nó chỉ làm bảng **mờ đi** khi dữ liệu đang hiện không khớp bộ lọc. Response "ngu" về muộn vẫn được `setUsers`, và bảng hiện kết quả "ngu" ở dạng mờ mãi mãi, vì không còn request nào về sau nữa. Cách bỏ qua thật sự là cờ `ignore` trong cleanup của effect, như `QnaTab` đang làm (câu 169). Debounce chỉ làm chuyện này **hiếm hơn**, không loại bỏ được: hai từ khóa cách nhau hơn 300ms vẫn có thể về sai thứ tự. **Đã sửa ngày 09/12**: thêm cờ `ignore` vào effect tải dữ liệu của cả 3 trang; đã kiểm tra bằng cách bấm liên tiếp 5 tab vai trò ở trang Người dùng, bảng hiện đúng kết quả của tab cuối.

**204. Đã dùng tham số `:pattern` rồi, sao vẫn phải escape `%` và `_`?**
- Bạn trả lời: tham số chặn được SQL injection, nhưng trong `LIKE` thì `%` và `_` vẫn là ký tự đại diện; gõ `%` là ra toàn bộ bảng thay vì tìm đúng dấu phần trăm.
- Đáp án: đúng ✅. Chỉnh chi tiết: dự án escape bằng **`!`** (`escape '!'`), không dùng `\%` và `\_`, vì dấu `\` phải viết đôi trong chuỗi Java và text block, rất dễ sai (đã gặp lỗi này khi viết). `_` khớp đúng một ký tự bất kỳ, nên tìm "a_b" sẽ ra cả "acb".

**205. Ảnh `aspect-video` + `h-full` tràn sang cột bên cạnh, còn `absolute inset-0` trong khung `overflow-hidden` thì không. Vì sao?**
- Bạn trả lời: phần tử con của grid có `min-width: auto`. Ảnh nằm trong luồng bố cục, chiều cao lớn (kéo theo cột chữ bên cạnh) làm chiều rộng tính theo tỷ lệ 16:9 phình ra, đẩy giãn cột. `absolute` tách ảnh khỏi việc tính kích thước, khung `overflow-hidden` cắt phần thừa.
- Đáp án: đúng ✅.

**206. Thông báo `COURSE_SUBMITTED` tạo trong `changeStatus` (`@Transactional`). Lưu khóa lỗi và rollback thì thông báo còn không?**
- Bạn trả lời: không, vì cùng một giao dịch nên cũng bị rollback. Đúng ý muốn vì tránh "thông báo ma" cho một khóa thực ra chưa được gửi duyệt.
- Đáp án: đúng ✅. Mặt trái của việc gắn chung: nếu **ghi thông báo** lỗi thì việc **gửi duyệt** cũng bị hủy. Ở đây chấp nhận được, vì cả hai đều là ghi DB cục bộ. Nếu là gửi email (dịch vụ ngoài) thì nên làm **sau khi commit**, như mail quên mật khẩu đang làm `@Async`.

**207. Backend đã cho admin xem mọi bài, sao lúc trước tưởng là không xem được?**
- Bạn trả lời: giao diện không cho thấy đường vào (bài không bấm được, hiển thị như học viên chưa mua). Phân quyền chỉ trọn vẹn khi backend thực thi đúng **và** giao diện cho người dùng nhận ra quyền của mình.
- Đáp án: đúng ✅. Lúc đó các bài không phải bài học thử không có link, và không có nút "Xem bài giảng để duyệt". Bài học: kiểm thử phân quyền phải kiểm cả **API** (gọi trực tiếp) lẫn **UI** (người dùng có tìm được đường vào không).

**208. Vì sao một admin xử lý xong thì thông báo gửi duyệt của tất cả admin đều thành đã đọc?**
- Bạn trả lời: để admin thứ hai không bấm vào thông báo rồi gặp lỗi "khóa không còn chờ duyệt", tránh trùng việc.
- Đáp án: đúng ✅. Thêm: nếu không làm vậy, số trên chuông của admin kia **mãi mãi đếm** những việc đã xong, và dần không ai tin con số đó nữa.

**209. Vì sao menu dùng `pt-2` chứ không dùng `mt-2`?**
- Bạn trả lời: margin nằm ngoài vùng nhận sự kiện chuột. Kéo chuột qua khe `mt-2` là rời khỏi phần tử, `onMouseLeave` chạy, menu đóng. `pt-2` là padding, vẫn thuộc phần tử, như một cây cầu vô hình.
- Đáp án: đúng ✅.

**210. Vì sao `UserMenu` đóng theo `location.pathname` thay vì `onClick={close}` trên từng mục?**
- Bạn trả lời: bắt được cả nút Back/Forward, điều hướng bằng code (ví dụ hết phiên bị đẩy về trang đăng nhập), và bấm link khác ngoài menu.
- Đáp án: đúng ✅. (Bấm ra ngoài menu thì vốn đã có handler click-outside; giá trị thật sự nằm ở Back/Forward và điều hướng bằng code.)

**211. Tách `accountLinks.js` ra khỏi `UserMenu.jsx` ảnh hưởng gì tới Fast Refresh?**
- Bạn trả lời: file `.jsx` vừa export component vừa export hằng số thì Fast Refresh không cập nhật nóng được, phải tải lại cả trang và mất state.
- Đáp án: đúng ✅. Đây chính là cảnh báo `react-refresh/only-export-components` của ESLint (vẫn thấy ở `AuthContext.jsx` và `DialogContext.jsx`, vì hai file này export cả Provider lẫn hook; chấp nhận được, chỉ ảnh hưởng lúc dev).

**212. Vì sao `from` được ưu tiên hơn trang theo vai trò sau khi đăng nhập?**
- Bạn trả lời: tôn trọng nơi người dùng định vào trước khi bị gián đoạn. Ví dụ giảng viên bấm link thông báo vào một trang quản lý khóa nhưng hết phiên; nếu bị đẩy về `/instructor` thì phải tự tìm lại.
- Đáp án: đúng ✅.

**213. Vì sao `lastActiveAt` chỉ ghi tối đa 5 phút một lần? Sai số có ảnh hưởng không?**
- Bạn trả lời: giảm số lệnh ghi (mỗi trang gọi nhiều API, đọc biến thành ghi), tránh khóa dòng. Sai số 5 phút trên 1.440 phút khoảng 0,35%, không đáng kể cho chỉ số tổng quan.
- Đáp án: đúng ✅. Chính xác hơn: sai số chỉ rơi vào những người có lần hoạt động cuối nằm sát mốc 24 giờ trước, nên ảnh hưởng thực tế còn nhỏ hơn con số đó.

**214. Doanh thu admin cộng `enrollments.price_paid`, không cộng `payments`. Đơn FAILED/PENDING có làm sai không?**
- Bạn trả lời: không, vì enrollment chỉ được tạo khi thanh toán đã thành công, nên đơn lỗi hoặc đang chờ không bao giờ được cộng.
- Đáp án: đúng ✅. Bỏ ý "giá sau khuyến mãi": dự án **không có** mã giảm giá. `price_paid` là giá **tại thời điểm mua**, nên giảng viên đổi giá về sau không làm doanh thu cũ thay đổi. Enrollment được tạo khi IPN của VNPay báo thành công (đã kiểm chữ ký, số tiền, chống xử lý lặp), hoặc khi đăng ký khóa miễn phí (giá 0).

**215. Không có tùy chọn `integer` thì trục dọc với 10 lượt đăng ký hiện mốc nào?**
- Bạn trả lời: 0; 2,5; 5; 7,5; 10. Vô lý vì "lượt" là số đếm rời rạc, không có 2,5 lượt.
- Đáp án: đúng ✅. (Mốc trục do chính `MonthlyBarChart` tự tính, không dùng thư viện; `integer` ép bước chia là số nguyên.)

**216. Khi nào nên cho một ô số liệu bấm được?**
- Bạn trả lời: khi con số đại diện cho **việc cần làm** (hàng chờ duyệt dẫn thẳng tới danh sách để xử lý). Số liệu tham khảo thì để ô tĩnh.
- Đáp án: đúng ✅. Tiêu chí phụ: phải có một trang đích **lọc đúng** những gì con số đếm (ví dụ "Khóa học đang xuất bản" dẫn tới `/admin/courses?status=PUBLISHED`).

**217. Công tắc `<button role="switch" aria-checked>`: `role` và `aria-checked` giúp gì?**
- Bạn trả lời: trình đọc màn hình báo đây là công tắc kèm trạng thái bật/tắt. Bỏ `aria-checked` thì chỉ nghe tên nút, không biết đề đang mở hay đóng, bấm xong cũng không biết đã đổi chưa.
- Đáp án: đúng ✅.

**218. Dòng trạng thái đọc `config.open` (đã lưu), công tắc đọc `form.open` (đang sửa). Vì sao không dùng chung?**
- Bạn trả lời: phân biệt bản nháp với thực tế. Gạt công tắc nhưng chưa lưu thì dòng chữ vẫn nhắc rằng học viên thực tế chưa vào thi được.
- Đáp án: đúng ✅. Cùng nguyên tắc với câu 202: thông tin về **hệ quả với người khác** luôn lấy từ dữ liệu đã lưu.

**219. `confirm()` trả về Promise. Vì sao vẫn viết được `if (!(await confirm(...))) return`? Khác `window.confirm` thế nào?**
- Bạn trả lời: giữ lại `resolve`, chỉ resolve khi bấm nút; `await` dừng riêng hàm gọi, còn `window.confirm` chặn đồng bộ, đóng băng cả luồng chính và giao diện.
- Đáp án: đúng ✅. Ví dụ cụ thể trong dự án: khi đang mở `window.confirm`, mọi timer và sự kiện đều đứng. Trong **phòng live** thì chat và video không xử lý được; ở **trang thi** thì đồng hồ đếm ngược trên màn hình đứng (hạn nộp ở server vẫn chạy). Cái giá của `await`: hàm gọi phải là `async`, và state có thể đã đổi trong lúc chờ người dùng bấm.

**220. Vì sao thêm `grid-cols-1` thì hết tràn ngang?**
- Bạn trả lời: không khai báo cột thì cột ngầm định có kích thước tối thiểu `auto` (theo nội dung), nên ô rộng kéo giãn cột. `grid-cols-1` là `minmax(0, 1fr)`, cho phép cột co về 0 và ép nội dung vừa khung.
- Đáp án: đúng ✅. Cùng gốc với câu 205: phần tử con của grid/flex mặc định không nhỏ hơn nội dung của nó. Cách sửa luôn là cho phép co về 0 (`minmax(0, …)` hoặc `min-w-0`).

**221. `(:status is null or c.status = :status)`: lợi gì so với 2 phương thức riêng? Nhược điểm hiệu năng?**
- Bạn trả lời: gọn, không lặp JOIN và phân trang, dễ thêm bộ lọc. Nhược điểm: CSDL dùng một kế hoạch thực thi chung nên khó dùng index trên `status`, dễ quét rộng.
- Đáp án: đúng ✅. Bổ sung cho bối cảnh dự án: PostgreSQL chuyển sang **generic plan** sau vài lần chạy cùng một câu lệnh chuẩn bị sẵn, nên vấn đề trên có thật ở bảng lớn. Nhưng ở đây `status` **chưa có index** và bảng chỉ vài chục dòng; thêm nữa điều kiện `like '%từ khóa%'` (có `%` ở đầu) vốn không dùng được index B-tree, nên đằng nào cũng quét bảng. Khi dữ liệu lớn mới cần tách câu truy vấn hoặc dùng full-text search.

**222. Vì sao video 10 phút chỉ có chữ đứng yên nhẹ hơn rất nhiều so với video quay người thật?**
- Bạn trả lời: H.264 nén liên khung hình: chỉ lưu trọn vẹn vài khung hình gốc, các khung còn lại chỉ ghi phần thay đổi.
- Đáp án: đúng ✅. Thuật ngữ: khung gốc là **I-frame** (keyframe); các khung chỉ lưu chênh lệch là **P-frame** và **B-frame**. Với hình đứng yên, phần chênh lệch gần như bằng 0 nên mỗi P-frame chỉ tốn vài byte. Khi seed sinh video còn giảm thêm được: `-tune stillimage`, fps thấp (ví dụ 5 fps) và khoảng cách keyframe dài (`-g`). Lưu ý: keyframe thưa thì tua video kém chính xác hơn, vì trình phát phải nhảy đến keyframe gần nhất. Video quay người thật thay đổi liên tục ở từng điểm ảnh nên P-frame lớn.

**231. Có nên giấu các lỗi tìm thấy khi test để chương kiểm thử trông "đẹp" hơn không?**
- Bạn trả lời: không nên giấu, vì có lỗi làm cho chương trình trông thật hơn.
- Đáp án: đúng hướng ✅, nhưng lý do chính chưa phải "trông thật". Mục đích của kiểm thử là **tìm ra lỗi**. Một bộ test 63/63 đạt ngay lần đầu dễ khiến hội đồng nghi bộ test quá dễ hoặc chỉ thử đường đi suôn sẻ. Ghi rõ vòng **phát hiện → tìm nguyên nhân → sửa → kiểm tra lại** chứng minh ba điều: bộ test có khả năng bắt lỗi thật; bạn biết phân biệt **lỗi code** (câu báo không dấu) với **sự cố môi trường** (chưa bật ngrok ở PAY-02); mỗi lỗi được sửa có kiểm chứng (gọi lại API, ghi trong bảng "Lỗi phát hiện"). Khi viết báo cáo nên nêu thêm **mức độ** (lỗi giao diện nhẹ, không ảnh hưởng dữ liệu hay bảo mật) và **cách sửa triệt để** (sửa cả 228 chuỗi chứ không chỉ 3 câu gặp phải). Một bảng lỗi trung thực cũng là bằng chứng quy trình làm việc nghiêm túc.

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
