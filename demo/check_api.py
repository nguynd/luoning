"""Kiểm thử tự động qua API cho các ca P1 trong docs/TEST_CASES.md (phần quy tắc ở backend).

Chạy trên stack Docker đã nạp dữ liệu demo:
    python demo/check_api.py

Script tự tạo tài khoản học viên và khóa học riêng (tên bắt đầu bằng "TC-API"), không sửa dữ liệu
của các tài khoản demo. Dữ liệu thử vẫn nằm lại trong CSDL: seed lại trước khi trình diễn.
Phần giao diện (chuyển trang, hộp thoại, màu sắc...) vẫn phải kiểm tra trên trình duyệt.
"""

import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from seed import read_env  # noqa: E402

BASE = os.environ.get("DEMO_API", "http://localhost/api")
PASSWORD = "Demo@2026"
results = []  # (id, đạt?, ghi chú)


def call(method, path, body=None, token=None):
    """Trả về (mã HTTP, JSON). Không ném lỗi với 4xx/5xx: chính mã lỗi là thứ cần kiểm tra."""
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    data = json.dumps(body).encode() if body is not None else None
    # Mã hóa ký tự có dấu trong URL ("Sơn" -> "S%C6%A1n"); giữ nguyên các ký tự cấu trúc của URL
    path = urllib.parse.quote(path, safe="/?=&%")
    request = urllib.request.Request(BASE + path, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=30) as r:
            raw = r.read()
            return r.status, (json.loads(raw) if raw else None)
    except urllib.error.HTTPError as e:
        raw = e.read()
        try:
            return e.code, json.loads(raw)
        except ValueError:
            return e.code, None


def login(email, password=PASSWORD):
    status, body = call("POST", "/auth/login", {"email": email, "password": password})
    assert status == 200, f"không đăng nhập được {email}: {status}"
    return body["accessToken"]


def check(case_id, description, ok, detail=""):
    results.append((case_id, ok))
    mark = "ĐẠT " if ok else "LỖI "
    print(f"  [{mark}] {case_id:<8} {description}" + (f"  ({detail})" if detail else ""))


def course_id(admin, title):
    status, page = call("GET", "/admin/courses?size=50&q=" + title, token=admin)
    return next(c["id"] for c in page["content"] if c["title"] == title)


def main():
    admin = login(read_env("ADMIN_EMAIL"), read_env("ADMIN_PASSWORD"))
    an = login("an.nguyen@luoning.demo")
    minh = login("minh.tran@luoning.demo")
    huy = login("huy.le@luoning.demo")
    java = course_id(admin, "Lập trình Java từ cơ bản đến nâng cao")
    sql = course_id(admin, "SQL từ cơ bản đến nâng cao")
    git = course_id(admin, "Git và GitHub cho người mới bắt đầu")
    flutter = course_id(admin, "Lập trình ứng dụng di động với Flutter")
    docker_draft = course_id(admin, "Docker thực chiến cho lập trình viên")

    # Học viên mới riêng cho lượt chạy này (email khác nhau mỗi lần -> chạy lại được nhiều lần)
    email = f"tc-api-{int(time.time())}@example.com"
    status, body = call("POST", "/auth/register", {"email": email, "password": "123456", "fullName": "TC-API Học viên"})
    tc = body["accessToken"]
    tc_id = body["user"]["id"]

    print("\nTài khoản (AUTH)")
    check("AUTH-01", "đăng ký tài khoản mới -> vai trò học viên, có token",
          status == 201 and body["user"]["role"] == "STUDENT" and bool(tc))
    s, b = call("POST", "/auth/register", {"email": "an.nguyen@luoning.demo", "password": "123456", "fullName": "X"})
    check("AUTH-02", "đăng ký trùng email bị từ chối", s == 409, f"HTTP {s}")
    s1, b1 = call("POST", "/auth/login", {"email": "an.nguyen@luoning.demo", "password": "sai-mat-khau"})
    s2, b2 = call("POST", "/auth/login", {"email": "khong-ton-tai@example.com", "password": "sai-mat-khau"})
    check("AUTH-05", "sai mật khẩu và sai email trả cùng một lỗi (không lộ email nào tồn tại)",
          s1 == s2 == 401 and b1.get("detail") == b2.get("detail"), f"HTTP {s1}/{s2}")
    s, _ = call("PUT", "/users/me/password", {"currentPassword": "sai", "newPassword": "1234567"}, tc)
    s_ok, b_ok = call("PUT", "/users/me/password", {"currentPassword": "123456", "newPassword": "1234567"}, tc)
    s_old, _ = call("GET", "/users/me", token=tc)
    check("AUTH-08", "đổi mật khẩu: sai mật khẩu hiện tại bị từ chối, đúng thì đổi được",
          s == 400 and s_ok == 200 and call("POST", "/auth/login", {"email": email, "password": "1234567"})[0] == 200,
          f"HTTP sai={s}, đúng={s_ok}")
    tc = b_ok["accessToken"]
    check("AUTH-09", "token cũ bị thu hồi sau khi đổi mật khẩu", s_old == 401, f"HTTP {s_old}")

    print("\nKhách (PUB)")
    s, page = call("GET", "/courses?q=java")
    titles = [c["title"] for c in page["content"]]
    check("PUB-03", "tìm 'java' chỉ ra khóa có 'java' trong tên",
          s == 200 and titles and all("java" in t.lower() for t in titles), ", ".join(titles))
    s, page = call("GET", "/courses?q=zzzkhongcokhoanao")
    check("PUB-03b", "tìm từ không có -> danh sách rỗng", s == 200 and page["totalElements"] == 0)
    s, lessons = call("GET", f"/courses/{java}/lessons")
    preview = next(l for l in lessons if l["preview"])
    locked = next(l for l in lessons if not l["preview"])
    s1, b1 = call("GET", f"/courses/{java}/lessons/{preview['id']}")
    check("PUB-06", "bài học thử xem được khi chưa đăng nhập", s1 == 200 and bool(b1.get("videoUrl")))
    s2, b2 = call("GET", f"/courses/{java}/lessons/{locked['id']}")
    check("PUB-07", "bài không học thử: khách bị yêu cầu đăng nhập", s2 == 401, f"HTTP {s2}")
    s, _ = call("GET", f"/courses/{docker_draft}")
    check("PUB-08", "khóa nháp bị ẩn với khách", s == 404, f"HTTP {s}")

    print("\nĐăng ký và thanh toán (PAY)")
    s, _ = call("POST", f"/courses/{git}/enroll", token=tc)
    s2, _ = call("POST", f"/courses/{git}/enroll", token=tc)
    check("PAY-01", "đăng ký khóa miễn phí được; đăng ký lại bị từ chối", s == 201 and s2 == 409, f"HTTP {s}/{s2}")
    s, _ = call("POST", f"/courses/{flutter}/enroll", token=tc)
    check("PAY-01b", "khóa có phí không đăng ký thẳng được (phải qua VNPay)", s == 402, f"HTTP {s}")
    s, _ = call("POST", f"/courses/{sql}/payments", token=an)
    check("PAY-04", "đã mua thì không tạo được đơn thanh toán mới", s == 409, f"HTTP {s}")

    print("\nĐề thi (EXAM) và đánh giá (REV)")
    s, b = call("POST", f"/courses/{sql}/exams/FINAL/attempts", token=an)
    check("EXAM-01", "chưa đủ tiến độ (65% < 80%) không bắt đầu được đề cuối kỳ", s == 409, f"HTTP {s}")
    s, _ = call("PUT", f"/courses/{java}/reviews/me", {"rating": 4, "comment": "thử"}, tc)
    check("REV-03", "chưa đăng ký khóa thì không đánh giá được", s == 403, f"HTTP {s}")

    print("\nGiảng viên (INS)")
    s, empty = call("POST", "/courses", {"title": "TC-API khóa chưa có bài", "price": 0}, minh)
    s2, _ = call("PUT", f"/courses/{empty['id']}/status", {"status": "PENDING_REVIEW"}, minh)
    check("INS-07", "gửi duyệt khóa chưa có bài giảng bị từ chối", s in (200, 201) and s2 == 409, f"HTTP {s2}")
    s, page = call("GET", f"/courses/{java}/students?q=Sơn", token=minh)
    names = [st.get("fullName") for st in page["content"]] if s == 200 else []
    check("INS-14", "tìm 'Sơn' trong bảng học viên chỉ ra Kiều Văn Sơn", names == ["Kiều Văn Sơn"], str(names))

    print("\nQuản trị (ADM)")
    s, page = call("GET", "/admin/courses?q=java", token=admin)
    check("ADM-06", "tìm khóa theo tên ('java')", s == 200 and page["totalElements"] >= 1)
    s, page = call("GET", "/admin/courses?q=Trần Quang Minh", token=admin)
    # Không đếm cứng số khóa: chính script này tạo thêm khóa "TC-API ..." cho Minh mỗi lần chạy
    found = {c["title"] for c in page["content"]} if s == 200 else set()
    minh_demo = {"Lập trình Java từ cơ bản đến nâng cao", "Xây dựng REST API với Spring Boot",
                 "Git và GitHub cho người mới bắt đầu", "Docker thực chiến cho lập trình viên"}
    check("ADM-06b", "tìm theo tên giảng viên ('Trần Quang Minh'): chỉ ra khóa của Minh, đủ 4 khóa demo",
          s == 200 and minh_demo <= found and all(c["instructorName"] == "Trần Quang Minh" for c in page["content"]),
          f"{len(found)} khóa")
    s, page = call("GET", "/admin/courses?status=PENDING_REVIEW", token=admin)
    check("ADM-06c", "lọc khóa chờ duyệt",
          s == 200 and all(c["status"] == "PENDING_REVIEW" for c in page["content"]) and page["totalElements"] >= 1)

    # ADM-07, ADM-08: khóa thử riêng -> gửi duyệt -> duyệt -> admin gỡ -> giảng viên không tự xuất bản lại
    s, course = call("POST", "/courses", {"title": "TC-API khóa sẽ bị gỡ", "price": 0}, minh)
    cid = course["id"]
    call("POST", f"/courses/{cid}/lessons", {"title": "Bài 1"}, minh)
    call("PUT", f"/courses/{cid}/status", {"status": "PENDING_REVIEW"}, minh)
    call("PUT", f"/admin/courses/{cid}/approve", token=admin)
    s0, _ = call("PUT", f"/admin/courses/{cid}/takedown", {"reason": ""}, admin)
    s1, _ = call("PUT", f"/admin/courses/{cid}/takedown", {"reason": "Nội dung vi phạm (kiểm thử)"}, admin)
    s2, _ = call("GET", f"/courses/{cid}")
    check("ADM-07", "gỡ khóa bắt buộc lý do; khóa đã gỡ ẩn với khách", s0 == 400 and s1 == 200 and s2 == 404,
          f"không lý do={s0}, có lý do={s1}, khách xem={s2}")
    s, _ = call("PUT", f"/courses/{cid}/status", {"status": "PUBLISHED"}, minh)
    check("ADM-08", "khóa bị gỡ: giảng viên không tự xuất bản lại", s in (400, 409), f"HTTP {s}")

    s, _ = call("PUT", f"/admin/users/{tc_id}/lock", token=admin)
    s1, _ = call("GET", "/users/me", token=tc)
    s2, _ = call("POST", "/auth/login", {"email": email, "password": "1234567"})
    check("ADM-10", "khóa tài khoản: token đang dùng bị chặn, đăng nhập lại bị từ chối",
          s == 200 and s1 in (401, 403) and s2 in (401, 403), f"me={s1}, login={s2}")

    print("\nBảo mật (SEC)")
    s1, _ = call("GET", "/admin/dashboard", token=an)
    s2, _ = call("GET", "/instructor/dashboard", token=an)
    check("SEC-01", "học viên gọi API giảng viên/admin bị chặn", s1 == 403 and s2 == 403, f"HTTP {s1}/{s2}")
    s1, _ = call("GET", f"/courses/{java}/students", token=huy)
    s2, _ = call("GET", f"/courses/{java}/questions", token=huy)
    s3, _ = call("PUT", f"/courses/{java}", {"title": "Hack"}, huy)
    check("SEC-02", "giảng viên khác không xem/sửa được khóa của Minh",
          all(x in (403, 404) for x in (s1, s2, s3)), f"HTTP {s1}/{s2}/{s3}")
    s, _ = call("GET", "/admin/users", token=an)
    check("SEC-03", "API admin với token học viên -> 403", s == 403, f"HTTP {s}")
    tc2 = call("POST", "/auth/register", {"email": f"tc-api2-{int(time.time())}@example.com",
                                          "password": "123456", "fullName": "TC-API Học viên 2"})[1]["accessToken"]
    s, b = call("GET", f"/courses/{java}/lessons/{locked['id']}", token=tc2)
    check("SEC-04", "bài chưa mua: 403 và không trả link video", s == 403 and not (b or {}).get("videoUrl"), f"HTTP {s}")
    s, _ = call("GET", "/admin/users")
    check("SEC-03b", "API admin không có token -> 401", s == 401, f"HTTP {s}")

    passed = sum(1 for _, ok in results if ok)
    print(f"\nKết quả: {passed}/{len(results)} đạt")
    sys.exit(0 if passed == len(results) else 1)


if __name__ == "__main__":
    main()
