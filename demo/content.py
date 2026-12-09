"""Nội dung dữ liệu demo: giảng viên, khóa học, bài giảng.

Mỗi bài: (tên bài, số phút, [ý chính hiện trên video], học thử?)
status: PUBLISHED (admin duyệt), PENDING_REVIEW (chờ duyệt), DRAFT (bản nháp)
"""

DEMO_PASSWORD = "Demo@2026"

INSTRUCTORS = [
    {
        "key": "minh",
        "email": "minh.tran@luoning.demo",
        "fullName": "Trần Quang Minh",
        "bio": "Kỹ sư phần mềm 10 năm kinh nghiệm với Java và Spring, từng làm backend cho "
               "các hệ thống thanh toán. Thích giải thích kiến thức nền tảng thật dễ hiểu.",
    },
    {
        "key": "lan",
        "email": "lan.nguyen@luoning.demo",
        "fullName": "Nguyễn Thị Lan",
        "bio": "Chuyên viên phân tích dữ liệu, giảng dạy Python và SQL cho sinh viên CNTT. "
               "Luôn bắt đầu từ ví dụ thực tế trước khi đi vào lý thuyết.",
    },
    {
        "key": "huy",
        "email": "huy.le@luoning.demo",
        "fullName": "Lê Đức Huy",
        "bio": "Frontend developer và UI designer. Xây dựng giao diện web, ứng dụng di động "
               "và chia sẻ kinh nghiệm làm sản phẩm thực tế.",
    },
]

COURSES = [
    # ===================== Trần Quang Minh =====================
    {
        "key": "java",
        "instructor": "minh",
        "status": "PUBLISHED",
        "exam": True,
        "category": "PROGRAMMING",
        "price": 399000,
        "title": "Lập trình Java từ cơ bản đến nâng cao",
        "subtitle": "Nắm vững Java và lập trình hướng đối tượng qua các ví dụ thực tế",
        "description": "Khóa học đưa bạn từ con số 0 đến khi tự viết được chương trình Java hoàn chỉnh. "
                       "Bạn sẽ học cú pháp, cấu trúc điều khiển, lập trình hướng đối tượng, Collections "
                       "và xử lý ngoại lệ. Mỗi bài đều có ví dụ minh họa và bài tập nhỏ để luyện tập.",
        "learningOutcomes": [
            "Viết chương trình Java với biến, vòng lặp và hàm",
            "Hiểu và áp dụng 4 tính chất của lập trình hướng đối tượng",
            "Sử dụng thành thạo List, Set, Map trong Collections",
            "Xử lý ngoại lệ đúng cách trong ứng dụng thực tế",
        ],
        "requirements": ["Biết sử dụng máy tính cơ bản", "Không cần kinh nghiệm lập trình trước đó"],
        "targetAudience": ["Sinh viên CNTT năm nhất, năm hai", "Người muốn chuyển ngành sang lập trình"],
        "lessons": [
            ("Giới thiệu Java và cài đặt môi trường", 7, [
                "Java là gì, JVM, JRE và JDK khác nhau thế nào",
                "Cài đặt JDK 21 và IntelliJ IDEA",
                "Chương trình Hello World đầu tiên"], True),
            ("Biến, kiểu dữ liệu và toán tử", 12, [
                "Kiểu nguyên thủy: int, long, double, boolean, char",
                "Kiểu tham chiếu và String",
                "Toán tử số học, so sánh, logic",
                "Ép kiểu ngầm định và tường minh"], True),
            ("Câu lệnh điều kiện và vòng lặp", 14, [
                "if / else và switch expression",
                "Vòng lặp for, while, do-while",
                "break, continue và vòng lặp lồng nhau"], False),
            ("Lập trình hướng đối tượng", 18, [
                "Lớp, đối tượng và hàm khởi tạo",
                "Đóng gói, kế thừa, đa hình, trừu tượng",
                "Interface và abstract class"], False),
            ("Collections Framework", 16, [
                "ArrayList, LinkedList và khi nào dùng loại nào",
                "HashSet, HashMap và phương thức equals/hashCode",
                "Duyệt và sắp xếp với Comparator"], False),
            ("Xử lý ngoại lệ", 11, [
                "Checked và unchecked exception",
                "try / catch / finally và try-with-resources",
                "Tự định nghĩa ngoại lệ cho ứng dụng"], False),
        ],
    },
    {
        "key": "spring",
        "instructor": "minh",
        "status": "PUBLISHED",
        "exam": False,
        "category": "WEB",
        "price": 599000,
        "title": "Xây dựng REST API với Spring Boot",
        "subtitle": "Thiết kế và triển khai API chuẩn REST, bảo mật bằng JWT",
        "description": "Học cách xây dựng một backend hoàn chỉnh với Spring Boot: thiết kế REST API, "
                       "làm việc với cơ sở dữ liệu qua Spring Data JPA, kiểm tra dữ liệu đầu vào, "
                       "xử lý lỗi tập trung và bảo mật bằng JWT.",
        "learningOutcomes": [
            "Thiết kế REST API đúng chuẩn với Spring Web",
            "Truy vấn cơ sở dữ liệu bằng Spring Data JPA",
            "Bảo mật API bằng Spring Security và JWT",
            "Xử lý lỗi và validate dữ liệu thống nhất",
        ],
        "requirements": ["Đã biết Java cơ bản và lập trình hướng đối tượng", "Biết SQL cơ bản"],
        "targetAudience": ["Lập trình viên muốn làm backend Java", "Sinh viên làm đồ án web"],
        "lessons": [
            ("Tổng quan Spring Boot", 9, [
                "Spring Boot giải quyết vấn đề gì",
                "Tạo dự án với Spring Initializr",
                "Cấu trúc dự án và file application.yaml"], True),
            ("Controller và thiết kế REST API", 15, [
                "@RestController, @GetMapping, @PostMapping",
                "Đặt tên tài nguyên và mã trạng thái HTTP",
                "DTO và lý do không trả entity trực tiếp"], False),
            ("Spring Data JPA", 17, [
                "Entity, Repository và quan hệ giữa các bảng",
                "Truy vấn JPQL và phân trang",
                "Tránh lỗi N+1 với EntityGraph"], False),
            ("Validate và xử lý lỗi", 10, [
                "Bean Validation: @NotBlank, @Size, @Email",
                "@RestControllerAdvice xử lý lỗi tập trung",
                "Trả lỗi có cấu trúc cho frontend"], False),
            ("Bảo mật với JWT", 19, [
                "Spring Security và chuỗi filter",
                "Đăng nhập, phát hành và kiểm tra JWT",
                "Phân quyền theo vai trò"], False),
        ],
    },
    {
        "key": "git",
        "instructor": "minh",
        "status": "PUBLISHED",
        "exam": False,
        "category": "DEVOPS",
        "price": 0,
        "title": "Git và GitHub cho người mới bắt đầu",
        "subtitle": "Quản lý mã nguồn và làm việc nhóm hiệu quả",
        "description": "Khóa học miễn phí giúp bạn sử dụng Git tự tin: commit, branch, merge, "
                       "giải quyết xung đột và quy trình làm việc nhóm với Pull Request trên GitHub.",
        "learningOutcomes": [
            "Hiểu cách Git lưu lịch sử thay đổi",
            "Làm việc với branch và giải quyết xung đột",
            "Cộng tác qua Pull Request trên GitHub",
        ],
        "requirements": ["Không yêu cầu kiến thức trước"],
        "targetAudience": ["Sinh viên chuẩn bị làm đồ án nhóm", "Người mới học lập trình"],
        "lessons": [
            ("Git là gì và vì sao cần dùng", 6, [
                "Quản lý phiên bản là gì",
                "Cài đặt Git và cấu hình tên, email"], True),
            ("Commit và lịch sử thay đổi", 10, [
                "Working directory, staging area, repository",
                "git add, git commit, git log",
                "Viết commit message dễ hiểu"], True),
            ("Branch và merge", 12, [
                "Tạo và chuyển branch",
                "Merge và giải quyết xung đột",
                "Rebase cơ bản"], False),
            ("Làm việc nhóm với GitHub", 13, [
                "Remote, push và pull",
                "Fork, Pull Request và review code",
                "Quy trình làm việc nhóm gợi ý"], False),
        ],
    },
    {
        "key": "docker",
        "instructor": "minh",
        "status": "DRAFT",
        "exam": False,
        "category": "DEVOPS",
        "price": 449000,
        "title": "Docker thực chiến cho lập trình viên",
        "subtitle": "Đóng gói và triển khai ứng dụng bằng container",
        "description": "Khóa học đang được biên soạn: Dockerfile, Docker Compose và triển khai lên máy chủ.",
        "learningOutcomes": ["Viết Dockerfile nhiều giai đoạn", "Chạy nhiều dịch vụ với Docker Compose"],
        "requirements": ["Biết dùng dòng lệnh cơ bản"],
        "targetAudience": ["Lập trình viên muốn tự triển khai ứng dụng"],
        "lessons": [
            ("Container và image", 9, [
                "Container khác máy ảo thế nào",
                "Chạy container đầu tiên"], True),
            ("Viết Dockerfile", 14, [
                "Các lệnh FROM, COPY, RUN, CMD",
                "Build nhiều giai đoạn để image nhỏ gọn"], False),
        ],
    },
    # ===================== Nguyễn Thị Lan =====================
    {
        "key": "python",
        "instructor": "lan",
        "status": "PUBLISHED",
        "exam": False,
        "category": "PROGRAMMING",
        "price": 0,
        "title": "Python cơ bản cho người mới bắt đầu",
        "subtitle": "Ngôn ngữ dễ học nhất để bước vào thế giới lập trình",
        "description": "Khóa học miễn phí giới thiệu Python từ đầu: biến, cấu trúc điều khiển, hàm, "
                       "list, dictionary và làm việc với file. Phù hợp cho người chưa từng lập trình.",
        "learningOutcomes": [
            "Viết chương trình Python đơn giản",
            "Sử dụng list, tuple, dictionary, set",
            "Tự viết hàm và tổ chức mã nguồn",
            "Đọc và ghi file văn bản, CSV",
        ],
        "requirements": ["Không cần kinh nghiệm lập trình"],
        "targetAudience": ["Học sinh, sinh viên mới học lập trình", "Người đi làm muốn tự động hóa công việc"],
        "lessons": [
            ("Làm quen với Python", 8, [
                "Cài đặt Python và VS Code",
                "Chạy lệnh trong REPL và file .py",
                "Biến và các kiểu dữ liệu cơ bản"], True),
            ("Câu lệnh điều kiện và vòng lặp", 12, [
                "if, elif, else",
                "Vòng lặp for với range và while",
                "Bài tập: đoán số ngẫu nhiên"], True),
            ("Hàm trong Python", 11, [
                "Định nghĩa hàm, tham số mặc định",
                "Giá trị trả về và phạm vi biến",
                "Hàm lambda"], False),
            ("List, tuple, dictionary và set", 15, [
                "Thêm, xóa, cắt lát list",
                "Dictionary và cách duyệt",
                "List comprehension"], False),
            ("Làm việc với file", 9, [
                "Đọc và ghi file văn bản",
                "Đọc file CSV với module csv",
                "Câu lệnh with"], False),
        ],
    },
    {
        "key": "pandas",
        "instructor": "lan",
        "status": "PUBLISHED",
        "exam": False,
        "category": "AI",
        "price": 499000,
        "title": "Phân tích dữ liệu với Python và Pandas",
        "subtitle": "Làm sạch, xử lý và trực quan hóa dữ liệu thực tế",
        "description": "Học cách phân tích dữ liệu bằng Pandas và Matplotlib qua bộ dữ liệu bán hàng "
                       "thực tế: đọc dữ liệu, làm sạch, gom nhóm, thống kê và vẽ biểu đồ.",
        "learningOutcomes": [
            "Đọc và khám phá dữ liệu với DataFrame",
            "Làm sạch dữ liệu thiếu và trùng lặp",
            "Gom nhóm, thống kê với groupby",
            "Vẽ biểu đồ trực quan với Matplotlib",
        ],
        "requirements": ["Đã biết Python cơ bản"],
        "targetAudience": ["Sinh viên muốn theo hướng phân tích dữ liệu", "Nhân viên văn phòng làm việc nhiều với Excel"],
        "lessons": [
            ("Giới thiệu Pandas và Jupyter", 8, [
                "Cài đặt Anaconda và Jupyter Notebook",
                "Series và DataFrame"], True),
            ("Đọc và khám phá dữ liệu", 13, [
                "read_csv, head, info, describe",
                "Chọn cột, lọc dòng theo điều kiện"], False),
            ("Làm sạch dữ liệu", 16, [
                "Phát hiện và xử lý giá trị thiếu",
                "Loại bỏ dữ liệu trùng lặp",
                "Chuẩn hóa định dạng ngày tháng"], False),
            ("Gom nhóm và thống kê", 14, [
                "groupby và các hàm tổng hợp",
                "pivot_table",
                "Gộp bảng với merge"], False),
            ("Trực quan hóa dữ liệu", 12, [
                "Biểu đồ cột, đường, tròn với Matplotlib",
                "Chọn biểu đồ phù hợp với câu hỏi"], False),
        ],
    },
    {
        "key": "sql",
        "instructor": "lan",
        "status": "PUBLISHED",
        "exam": True,
        "category": "DATABASE",
        "price": 299000,
        "title": "SQL từ cơ bản đến nâng cao",
        "subtitle": "Truy vấn dữ liệu tự tin với PostgreSQL",
        "description": "Khóa học SQL đầy đủ với PostgreSQL: SELECT, lọc, sắp xếp, JOIN, gom nhóm, "
                       "truy vấn con, index và thiết kế cơ sở dữ liệu chuẩn hóa.",
        "learningOutcomes": [
            "Viết truy vấn SELECT với điều kiện phức tạp",
            "Kết hợp nhiều bảng bằng JOIN",
            "Thống kê với GROUP BY và HAVING",
            "Thiết kế bảng và tối ưu với index",
        ],
        "requirements": ["Không cần kinh nghiệm trước"],
        "targetAudience": ["Sinh viên CNTT", "Người làm phân tích dữ liệu, kiểm thử phần mềm"],
        "lessons": [
            ("Cơ sở dữ liệu quan hệ và PostgreSQL", 8, [
                "Bảng, dòng, cột, khóa chính",
                "Cài đặt PostgreSQL và pgAdmin"], True),
            ("Truy vấn SELECT cơ bản", 12, [
                "SELECT, WHERE, ORDER BY, LIMIT",
                "LIKE, IN, BETWEEN, IS NULL"], True),
            ("JOIN nhiều bảng", 15, [
                "INNER JOIN và LEFT JOIN",
                "Khóa ngoại và quan hệ 1-n, n-n"], False),
            ("Gom nhóm và hàm tổng hợp", 13, [
                "COUNT, SUM, AVG, MIN, MAX",
                "GROUP BY và HAVING"], False),
            ("Truy vấn con và CTE", 14, [
                "Truy vấn con trong WHERE và FROM",
                "Mệnh đề WITH (CTE)"], False),
            ("Index và thiết kế CSDL", 16, [
                "Chuẩn hóa 1NF, 2NF, 3NF",
                "Index B-tree và khi nào nên tạo index"], False),
        ],
    },
    {
        "key": "ml",
        "instructor": "lan",
        "status": "PUBLISHED",
        "exam": False,
        "category": "AI",
        "price": 699000,
        "title": "Machine Learning nhập môn",
        "subtitle": "Hiểu và xây dựng mô hình học máy đầu tiên với scikit-learn",
        "description": "Giới thiệu các khái niệm cốt lõi của học máy: hồi quy, phân loại, đánh giá mô hình "
                       "và tránh quá khớp. Thực hành với scikit-learn trên dữ liệu thật.",
        "learningOutcomes": [
            "Phân biệt học có giám sát và không giám sát",
            "Xây dựng mô hình hồi quy và phân loại",
            "Đánh giá mô hình bằng các chỉ số phù hợp",
        ],
        "requirements": ["Đã biết Python và Pandas cơ bản", "Kiến thức toán phổ thông"],
        "targetAudience": ["Sinh viên muốn tìm hiểu AI", "Người làm dữ liệu muốn nâng cao"],
        "lessons": [
            ("Học máy là gì", 9, [
                "Học có giám sát và không giám sát",
                "Quy trình một dự án học máy"], True),
            ("Hồi quy tuyến tính", 15, [
                "Hàm mất mát và gradient descent",
                "Dự đoán giá nhà với scikit-learn"], False),
            ("Phân loại với Logistic Regression", 14, [
                "Ranh giới quyết định",
                "Ma trận nhầm lẫn, precision, recall"], False),
            ("Quá khớp và kiểm định chéo", 12, [
                "Overfitting và underfitting",
                "Train/test split và cross-validation"], False),
        ],
    },
    # ===================== Lê Đức Huy =====================
    {
        "key": "react",
        "instructor": "huy",
        "status": "PUBLISHED",
        "exam": False,
        "category": "WEB",
        "price": 549000,
        "title": "ReactJS từ zero đến dự án thực tế",
        "subtitle": "Xây dựng ứng dụng web hiện đại với React và Hooks",
        "description": "Học React qua việc xây dựng một ứng dụng hoàn chỉnh: component, props, state, "
                       "hooks, gọi API, định tuyến và quản lý trạng thái toàn cục.",
        "learningOutcomes": [
            "Tư duy theo component trong React",
            "Sử dụng useState, useEffect và custom hook",
            "Gọi API và xử lý trạng thái tải dữ liệu",
            "Định tuyến với React Router",
        ],
        "requirements": ["Biết HTML, CSS và JavaScript cơ bản"],
        "targetAudience": ["Người muốn trở thành frontend developer", "Sinh viên làm đồ án web"],
        "lessons": [
            ("React là gì và tạo dự án với Vite", 8, [
                "Virtual DOM và tư duy component",
                "Tạo dự án React với Vite"], True),
            ("Component, props và JSX", 13, [
                "Cú pháp JSX",
                "Truyền dữ liệu qua props",
                "Render danh sách và điều kiện"], True),
            ("State và sự kiện", 14, [
                "useState và cập nhật state đúng cách",
                "Xử lý form và sự kiện"], False),
            ("useEffect và gọi API", 16, [
                "Vòng đời và dependency array",
                "Gọi API với axios, xử lý loading và lỗi",
                "Hủy kết quả cũ khi tham số thay đổi"], False),
            ("React Router và Context", 15, [
                "Định tuyến nhiều trang",
                "Chia sẻ trạng thái đăng nhập với Context"], False),
        ],
    },
    {
        "key": "flutter",
        "instructor": "huy",
        "status": "PUBLISHED",
        "exam": False,
        "category": "MOBILE",
        "price": 499000,
        "title": "Lập trình ứng dụng di động với Flutter",
        "subtitle": "Một mã nguồn cho cả Android và iOS",
        "description": "Xây dựng ứng dụng di động đa nền tảng với Flutter và Dart: widget, bố cục, "
                       "điều hướng màn hình, gọi API và lưu trữ dữ liệu cục bộ.",
        "learningOutcomes": [
            "Nắm vững ngôn ngữ Dart cơ bản",
            "Xây dựng giao diện bằng widget",
            "Điều hướng giữa các màn hình",
            "Gọi API và hiển thị dữ liệu",
        ],
        "requirements": ["Đã biết một ngôn ngữ lập trình bất kỳ"],
        "targetAudience": ["Người muốn làm ứng dụng di động"],
        "lessons": [
            ("Giới thiệu Flutter và Dart", 9, [
                "Flutter hoạt động thế nào",
                "Cài đặt Flutter SDK và Android Studio"], True),
            ("Widget và bố cục", 15, [
                "StatelessWidget và StatefulWidget",
                "Row, Column, Stack, ListView"], False),
            ("Điều hướng màn hình", 11, [
                "Navigator và truyền dữ liệu giữa màn hình",
                "Bottom navigation bar"], False),
            ("Gọi API và hiển thị dữ liệu", 14, [
                "Gói http và FutureBuilder",
                "Chuyển JSON thành đối tượng Dart"], False),
        ],
    },
    {
        "key": "uiux",
        "instructor": "huy",
        "status": "PUBLISHED",
        "exam": False,
        "category": "UI_UX",
        "price": 349000,
        "title": "Thiết kế UI/UX với Figma",
        "subtitle": "Từ wireframe đến prototype chuyên nghiệp",
        "description": "Học quy trình thiết kế sản phẩm số: nghiên cứu người dùng, wireframe, "
                       "hệ thống thiết kế, auto layout và prototype tương tác trong Figma.",
        "learningOutcomes": [
            "Hiểu nguyên tắc thiết kế giao diện cơ bản",
            "Dùng Figma: frame, component, auto layout",
            "Tạo prototype tương tác để thử nghiệm",
        ],
        "requirements": ["Không cần kinh nghiệm thiết kế"],
        "targetAudience": ["Lập trình viên frontend", "Người muốn chuyển sang nghề UI/UX"],
        "lessons": [
            ("UI và UX khác nhau thế nào", 7, [
                "Trải nghiệm người dùng là gì",
                "Quy trình thiết kế sản phẩm"], True),
            ("Làm quen với Figma", 12, [
                "Frame, shape, text",
                "Component và variant"], False),
            ("Màu sắc, chữ và khoảng cách", 13, [
                "Chọn bảng màu và độ tương phản",
                "Hệ thống cỡ chữ và lưới 8px"], False),
            ("Auto layout và prototype", 15, [
                "Auto layout cho giao diện co giãn",
                "Liên kết màn hình thành prototype"], False),
        ],
    },
    {
        "key": "security",
        "instructor": "huy",
        "status": "PENDING_REVIEW",
        "exam": False,
        "category": "NETWORK_SECURITY",
        "price": 399000,
        "title": "Bảo mật ứng dụng web cơ bản",
        "subtitle": "Nhận diện và phòng tránh các lỗ hổng phổ biến theo OWASP",
        "description": "Tìm hiểu các lỗ hổng web phổ biến như SQL Injection, XSS, CSRF và cách phòng tránh "
                       "khi lập trình. Khóa học tập trung vào góc nhìn của lập trình viên.",
        "learningOutcomes": [
            "Hiểu danh sách OWASP Top 10",
            "Phòng tránh SQL Injection và XSS",
            "Lưu mật khẩu an toàn",
        ],
        "requirements": ["Đã từng làm một ứng dụng web"],
        "targetAudience": ["Lập trình viên web"],
        "lessons": [
            ("Tổng quan OWASP Top 10", 10, [
                "Vì sao lập trình viên cần biết bảo mật",
                "Các nhóm lỗ hổng phổ biến"], True),
            ("SQL Injection", 13, [
                "Cách tấn công hoạt động",
                "Phòng tránh bằng câu lệnh tham số hóa"], False),
            ("XSS và CSRF", 14, [
                "Escape dữ liệu khi hiển thị",
                "Token chống CSRF và cookie SameSite"], False),
            ("Lưu mật khẩu an toàn", 9, [
                "Hash và salt",
                "BCrypt và Argon2"], False),
        ],
    },
]

# 30 học viên: (họ tên, tên tài khoản email)
STUDENTS = [
    ("Nguyễn Văn An", "an.nguyen"), ("Trần Thị Bình", "binh.tran"), ("Lê Hoàng Cường", "cuong.le"),
    ("Phạm Thị Dung", "dung.pham"), ("Hoàng Minh Đức", "duc.hoang"), ("Vũ Thị Giang", "giang.vu"),
    ("Đặng Quốc Hải", "hai.dang"), ("Bùi Thị Hạnh", "hanh.bui"), ("Đỗ Văn Hiếu", "hieu.do"),
    ("Ngô Thị Hoa", "hoa.ngo"), ("Dương Minh Hoàng", "hoang.duong"), ("Lý Thị Hương", "huong.ly"),
    ("Phan Văn Khánh", "khanh.phan"), ("Võ Thị Linh", "linh.vo"), ("Trịnh Đức Long", "long.trinh"),
    ("Mai Thị Mai", "mai.mai"), ("Đinh Văn Nam", "nam.dinh"), ("Hồ Thị Ngọc", "ngoc.ho"),
    ("Tạ Minh Phúc", "phuc.ta"), ("Cao Thị Phương", "phuong.cao"), ("Lâm Văn Quang", "quang.lam"),
    ("Châu Thị Quỳnh", "quynh.chau"), ("Kiều Văn Sơn", "son.kieu"), ("Tô Thị Thảo", "thao.to"),
    ("Hà Minh Thắng", "thang.ha"), ("Lưu Thị Trang", "trang.luu"), ("Quách Văn Tuấn", "tuan.quach"),
    ("Thái Thị Uyên", "uyen.thai"), ("Triệu Văn Việt", "viet.trieu"), ("Mạc Thị Yến", "yen.mac"),
]
STUDENT_DOMAIN = "luoning.demo"
