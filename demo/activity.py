"""Nội dung hoạt động demo: ghi danh, đánh giá, hỏi đáp, thông báo, live."""

# Số học viên mỗi khóa (khóa phổ biến nhiều hơn để trang chủ "nổi bật" có ý nghĩa)
ENROLL_COUNTS = {
    "python": 24, "java": 21, "git": 19, "sql": 17, "react": 15, "spring": 11,
    "pandas": 10, "uiux": 8, "flutter": 7, "ml": 6,
}

# Phân bố số sao: 5 sao nhiều nhất, thỉnh thoảng 3 sao, hiếm 2 sao
RATING_WEIGHTS = {5: 55, 4: 32, 3: 10, 2: 3}

REVIEW_COMMENTS = {
    5: [
        "Khóa học rất dễ hiểu, giảng viên giải thích kỹ từng bước. Rất đáng tiền!",
        "Nội dung bài bản, ví dụ thực tế. Mình đã áp dụng được ngay vào đồ án.",
        "Giọng giảng dễ nghe, bài giảng ngắn gọn mà đủ ý. Cảm ơn thầy cô!",
        "Mình học từ con số 0 mà vẫn theo kịp. Phần bài tập cuối mỗi bài rất hữu ích.",
        "Khóa học tuyệt vời, giảng viên trả lời hỏi đáp rất nhanh.",
        "Lộ trình hợp lý, đi từ cơ bản lên nâng cao. Recommend cho các bạn mới bắt đầu.",
        "Học xong tự tin hơn hẳn khi đi phỏng vấn thực tập.",
        "",
        "",
    ],
    4: [
        "Nội dung tốt, mong có thêm bài tập thực hành.",
        "Khóa học hay, một vài bài hơi nhanh nhưng xem lại là hiểu.",
        "Kiến thức chắc chắn. Nếu có thêm dự án cuối khóa thì sẽ hoàn hảo.",
        "Giảng viên nhiệt tình, video rõ ràng. Phần cuối hơi ngắn.",
        "",
    ],
    3: [
        "Nội dung ổn nhưng hơi cơ bản so với mình mong đợi.",
        "Khá lý thuyết, cần thêm ví dụ thực tế.",
    ],
    2: [
        "Mình mong chờ nhiều hơn, một số phần trình bày chưa rõ.",
    ],
}

# Hỏi đáp: (bài số mấy hoặc None, tiêu đề, nội dung, câu trả lời của giảng viên hoặc None, đã giải đáp?)
QNA = {
    "java": [
        (2, "Khi nào dùng int, khi nào dùng long?",
         "Em thấy cả hai đều lưu số nguyên. Vậy khi nào nên dùng long ạ?",
         "int lưu được khoảng ±2,1 tỷ. Khi giá trị có thể vượt mức đó (ví dụ tiền tính bằng đồng, "
         "thời gian tính bằng mili giây) thì dùng long. Còn lại dùng int cho gọn.", True),
        (4, "Interface và abstract class khác nhau thế nào?",
         "Em vẫn chưa rõ lúc nào nên dùng interface, lúc nào dùng abstract class.",
         "Abstract class dùng khi các lớp con có chung trạng thái và một phần cài đặt. Interface mô tả "
         "\"khả năng\" mà nhiều lớp không liên quan có thể có. Một lớp chỉ kế thừa một lớp nhưng "
         "implements được nhiều interface.", True),
        (5, "HashMap có giữ thứ tự thêm vào không?",
         "Em in HashMap ra thì thứ tự bị đảo lộn, có cách nào giữ nguyên thứ tự không ạ?",
         None, False),
    ],
    "python": [
        (3, "Tham số mặc định là list bị lỗi lạ",
         "Em viết def them(x, ds=[]) thì gọi nhiều lần danh sách cứ dài ra. Vì sao vậy ạ?",
         "Giá trị mặc định chỉ được tạo MỘT lần khi định nghĩa hàm, nên các lần gọi dùng chung một list. "
         "Hãy dùng ds=None rồi trong hàm viết: if ds is None: ds = [].", True),
        (4, "List comprehension có nhanh hơn vòng for không?",
         "Em nghe nói list comprehension nhanh hơn, có đúng không ạ?",
         "Thường nhanh hơn một chút vì chạy tối ưu bên trong trình thông dịch, nhưng lý do chính nên dùng "
         "là code gọn, dễ đọc. Với logic phức tạp thì vòng for vẫn rõ ràng hơn.", False),
    ],
    "sql": [
        (3, "INNER JOIN và LEFT JOIN cho kết quả khác nhau",
         "Em đếm số đơn hàng của từng khách, dùng INNER JOIN thì mất những khách chưa có đơn. Phải sửa thế nào ạ?",
         "Dùng LEFT JOIN từ bảng khách hàng sang đơn hàng và đếm COUNT(don_hang.id) thay vì COUNT(*). "
         "Khách chưa có đơn sẽ hiện số 0.", True),
        (6, "Có nên đánh index cho mọi cột không?",
         "Index giúp truy vấn nhanh, vậy sao không đánh index hết ạ?",
         None, False),
    ],
    "react": [
        (4, "useEffect bị gọi hai lần",
         "Ở chế độ dev, useEffect của em chạy hai lần liền. Em có viết sai gì không ạ?",
         "Không sai đâu. StrictMode ở chế độ dev cố tình chạy effect hai lần để phát hiện effect thiếu "
         "hàm dọn dẹp. Bản build production chỉ chạy một lần.", True),
    ],
    "spring": [
        (3, "Lỗi N+1 là gì ạ?",
         "Em thấy log in ra rất nhiều câu SELECT khi lấy danh sách khóa học. Có phải lỗi N+1 không?",
         "Đúng rồi. Lấy N khóa học xong, mỗi lần truy cập giảng viên lại sinh 1 câu SELECT. Dùng "
         "@EntityGraph hoặc JOIN FETCH để lấy kèm trong một câu.", True),
    ],
    "git": [
        (3, "Lỡ commit nhầm lên nhánh main",
         "Em commit nhầm lên main, chưa push. Làm sao chuyển commit đó sang nhánh khác ạ?",
         "Tạo nhánh mới tại vị trí hiện tại (git branch ten-nhanh), rồi đưa main lùi lại một commit "
         "(git reset --hard HEAD~1). Commit vẫn nằm ở nhánh mới.", True),
    ],
}

ANNOUNCEMENTS = {
    "java": [
        ("Chào mừng các bạn đến với khóa học!",
         "Chào cả lớp! Các bạn nhớ cài JDK 21 trước khi học bài 2 nhé. Có thắc mắc gì cứ đặt câu hỏi "
         "ở tab Hỏi đáp, thầy sẽ trả lời trong ngày."),
        ("Đề thi giữa kỳ đã mở",
         "Đề thi giữa kỳ gồm 9 câu trắc nghiệm, làm trong 15 phút. Bạn cần hoàn thành tối thiểu 40% "
         "khóa học để mở đề. Chúc các bạn làm bài tốt!"),
    ],
    "sql": [
        ("Tài liệu bổ sung về JOIN",
         "Mình vừa cập nhật thêm ví dụ về LEFT JOIN trong bài 3. Các bạn xem lại trước khi làm đề giữa kỳ nhé."),
    ],
    "python": [
        ("Lịch học gợi ý",
         "Để theo kịp, các bạn nên học 2 bài mỗi tuần và làm hết bài tập cuối bài. Chúc cả lớp học vui!"),
    ],
    "react": [
        ("Cập nhật bài 4",
         "Bài 4 đã bổ sung phần hủy kết quả cũ khi tham số thay đổi. Bạn nào đã học rồi nên xem lại đoạn cuối."),
    ],
}

# Buổi học trực tiếp sắp tới: (khóa, tiêu đề, sau bao nhiêu ngày, giờ bắt đầu theo giờ Việt Nam, số phút)
LIVE_SESSIONS = [
    ("java", "Hỏi đáp trực tiếp: Lập trình hướng đối tượng", 2, 20, 90),
    ("sql", "Chữa đề giữa kỳ và luyện JOIN", 5, 19, 60),
]

# Học viên dùng để trình diễn khi bảo vệ: trạng thái cố định, không bốc ngẫu nhiên như 29 người còn lại.
#   - Python (miễn phí): học xong cả khóa, đã đánh giá   -> xem tiến độ 100%, đánh giá của mình
#   - SQL (có phí): học 4/6 bài (66%)                     -> đề giữa kỳ đã mở (cần 40%), cuối kỳ còn khóa (cần 80%)
#   - Git (miễn phí): đang học dở bài 2                    -> nút "Học tiếp"
#   - CHƯA mua khóa Java                                   -> demo thanh toán VNPay
DEMO_STUDENT = {
    "handle": "an.nguyen",
    "lessonsDone": {"python": 5, "sql": 4, "git": 1},
    "review": ("python", 5, "Khóa học rất dễ hiểu, mình học từ con số 0 mà vẫn theo kịp. Cảm ơn cô Lan!"),
}
