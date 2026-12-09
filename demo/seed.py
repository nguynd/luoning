"""Nạp dữ liệu demo vào Luoning (chỉ dùng thư viện chuẩn của Python).

Cách chạy (stack Docker đang chạy, CSDL trống):
    python demo/seed.py
Tùy chọn:
    --api http://localhost:8080/api     backend khác địa chỉ mặc định
    --db-container luoning-db-1         container PostgreSQL (dùng cho bước SQL)

Phần lớn dữ liệu đi qua REST API giống người dùng thật (đăng ký, tạo khóa, học, thi...).
Chỉ hai việc API không làm được thì dùng SQL:
  - ghi danh khóa có phí (thật ra phải thanh toán VNPay) -> chèn enrollment + payment PAID
  - lùi ngày tạo dữ liệu về vài tháng trước để biểu đồ, "mới nhất", thống kê trông tự nhiên

Mật khẩu admin đọc từ file .env (ADMIN_EMAIL / ADMIN_PASSWORD), không in ra màn hình.
Video bài giảng tự sinh vào demo/out/. Muốn dùng video thật cho một bài, đặt file
demo/videos/<khóa>-<số bài>.mp4 (ví dụ demo/videos/java-1.mp4).
"""

import argparse
import io
import json
import os
import random
import subprocess
import sys
import time
import urllib.error
import urllib.request
import uuid
import zipfile
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from xml.sax.saxutils import escape

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from activity import (ANNOUNCEMENTS, DEMO_STUDENT, ENROLL_COUNTS, LIVE_SESSIONS, QNA,  # noqa: E402
                      RATING_WEIGHTS, REVIEW_COMMENTS)
from content import COURSES, DEMO_PASSWORD, INSTRUCTORS, STUDENT_DOMAIN, STUDENTS  # noqa: E402
from make_videos import find_ffmpeg, make_lesson_video  # noqa: E402
from questions import EXAM_CONFIGS, QUESTION_BANKS  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEMO_DIR = os.path.join(ROOT, "demo")
rnd = random.Random(2026)  # cố định hạt giống -> chạy lại ra cùng một bộ dữ liệu
NOW = datetime.now(timezone.utc)
VN = timezone(timedelta(hours=7))


# ================================================================ Hạ tầng

class Api:
    def __init__(self, base):
        self.base = base.rstrip("/")

    def call(self, method, path, body=None, token=None, files=None):
        headers = {}
        data = None
        if token:
            headers["Authorization"] = "Bearer " + token
        if files:  # multipart/form-data: {"file": (tên file, bytes, content-type)}
            boundary = uuid.uuid4().hex
            data = b""
            for field, (name, content, ctype) in files.items():
                data += (f'--{boundary}\r\nContent-Disposition: form-data; name="{field}"; '
                         f'filename="{name}"\r\nContent-Type: {ctype}\r\n\r\n').encode() + content + b"\r\n"
            data += f"--{boundary}--\r\n".encode()
            headers["Content-Type"] = "multipart/form-data; boundary=" + boundary
        elif body is not None:
            data = json.dumps(body).encode("utf-8")
            headers["Content-Type"] = "application/json"
        request = urllib.request.Request(self.base + path, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(request, timeout=300) as response:
                raw = response.read()
                return json.loads(raw) if raw else None
        except urllib.error.HTTPError as e:
            detail = e.read().decode("utf-8", "replace")[:300]
            raise SystemExit(f"Lỗi {e.code} khi gọi {method} {path}: {detail}") from None

    def login(self, email, password):
        return self.call("POST", "/auth/login", {"email": email, "password": password})

    def wait_ready(self, timeout=180):
        """Ngay sau `docker compose up`, Nginx đã chạy nhưng Spring Boot còn khởi động (~20 giây):
        lúc đó gọi API sẽ nhận 502. Chờ tới khi backend trả lời được thì mới seed."""
        deadline = time.monotonic() + timeout
        while True:
            try:
                with urllib.request.urlopen(self.base + "/courses/categories", timeout=5):
                    return
            except (urllib.error.URLError, ConnectionError, TimeoutError):
                if time.monotonic() > deadline:
                    raise SystemExit(f"Backend chưa sẵn sàng sau {timeout} giây ({self.base}). "
                                     "Xem log: docker compose logs backend") from None
                print("  đang chờ backend khởi động...", end="\r")
                time.sleep(3)


class Db:
    """Chạy SQL bằng psql bên trong container PostgreSQL."""

    def __init__(self, container):
        self.container = container

    def run(self, sql, query=False):
        cmd = ["docker", "exec", "-i", self.container, "psql", "-U", "postgres", "-d", "luoning",
               "-v", "ON_ERROR_STOP=1", "-q"] + (["-tA"] if query else [])
        result = subprocess.run(cmd, input=sql.encode("utf-8"), capture_output=True)
        if result.returncode != 0:
            raise SystemExit("Lỗi SQL: " + result.stderr.decode("utf-8", "replace")[:500])
        return result.stdout.decode("utf-8").strip()


def read_env(name):
    with open(os.path.join(ROOT, ".env"), encoding="utf-8") as f:
        for line in f:
            key, sep, value = line.strip().partition("=")
            if sep and key == name:
                return value.strip().strip('"')
    raise SystemExit(f"Thiếu {name} trong file .env")


def ts(dt):
    """datetime -> chuỗi SQL timestamptz."""
    return "'" + dt.astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M:%S+00") + "'"


def days(a, b):
    return timedelta(days=rnd.uniform(a, b))


def make_xlsx(rows):
    """Tạo file .xlsx tối giản (1 sheet, mọi ô là chuỗi) chỉ bằng zipfile + XML."""
    def cell(ref, value):
        return f'<c r="{ref}" t="inlineStr"><is><t xml:space="preserve">{escape(str(value))}</t></is></c>'

    sheet_rows = []
    for r, row in enumerate(rows, start=1):
        cells = "".join(cell(f"{chr(65 + c)}{r}", v) for c, v in enumerate(row) if v != "")
        sheet_rows.append(f'<row r="{r}">{cells}</row>')
    ns = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"'
    rel_ns = 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
    files = {
        "[Content_Types].xml":
            '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
            '<Default Extension="xml" ContentType="application/xml"/>'
            '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
            '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
            '</Types>',
        "_rels/.rels":
            '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
            '</Relationships>',
        "xl/workbook.xml":
            f'<?xml version="1.0" encoding="UTF-8"?><workbook {ns} {rel_ns}><sheets>'
            '<sheet name="CauHoi" sheetId="1" r:id="rId1"/></sheets></workbook>',
        "xl/_rels/workbook.xml.rels":
            '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
            '</Relationships>',
        "xl/worksheets/sheet1.xml":
            f'<?xml version="1.0" encoding="UTF-8"?><worksheet {ns}><sheetData>{"".join(sheet_rows)}</sheetData></worksheet>',
    }
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as z:
        for name, xml in files.items():
            z.writestr(name, xml)
    return buffer.getvalue()


# ================================================================ 1. Video

def video_path(course_key, index):
    """Ưu tiên video thật trong demo/videos/, nếu không có thì dùng video tự sinh."""
    real = os.path.join(DEMO_DIR, "videos", f"{course_key}-{index}.mp4")
    return real if os.path.exists(real) else os.path.join(DEMO_DIR, "out", f"{course_key}-{index}.mp4")


def step_videos():
    """Sinh trước toàn bộ video (song song 4 luồng). Video đã có thì bỏ qua."""
    jobs = []
    for course in COURSES:
        for i, (title, minutes, bullets, _) in enumerate(course["lessons"], start=1):
            out = video_path(course["key"], i)
            if not os.path.exists(out):
                jobs.append((out, course["title"], f"Bài {i}: {title}", bullets, minutes))
    if not jobs:
        print("  video đã có sẵn")
        return
    ffmpeg = find_ffmpeg()
    print(f"  đang sinh {len(jobs)} video (vài phút)...")
    with ThreadPoolExecutor(max_workers=4) as pool:
        for future in [pool.submit(make_lesson_video, *job, ffmpeg=ffmpeg) for job in jobs]:
            future.result()  # ném lỗi nếu có video sinh hỏng


# ================================================================ 2. Tài khoản

def step_accounts(api, admin):
    """Giảng viên: admin tạo rồi tự cập nhật giới thiệu. Học viên: tự đăng ký."""
    instructors = {}
    for ins in INSTRUCTORS:
        api.call("POST", "/admin/instructors",
                 {"email": ins["email"], "password": DEMO_PASSWORD, "fullName": ins["fullName"]}, admin)
        res = api.login(ins["email"], DEMO_PASSWORD)
        api.call("PUT", "/users/me", {"fullName": ins["fullName"], "bio": ins["bio"]}, res["accessToken"])
        instructors[ins["key"]] = {"id": res["user"]["id"], "token": res["accessToken"]}

    students = []
    for full_name, handle in STUDENTS:
        res = api.call("POST", "/auth/register", {"email": f"{handle}@{STUDENT_DOMAIN}",
                                                  "password": DEMO_PASSWORD, "fullName": full_name})
        students.append({"id": res["user"]["id"], "token": res["accessToken"], "name": full_name,
                         "demo": handle == DEMO_STUDENT["handle"]})
    print(f"  {len(instructors)} giảng viên, {len(students)} học viên")
    return instructors, students


# ================================================================ 3. Khóa học

def step_courses(api, admin, instructors):
    """Tạo khóa + bài + video, rồi gửi duyệt / duyệt theo status trong content.py."""
    courses = {}
    for course in COURSES:
        token = instructors[course["instructor"]]["token"]
        body = {k: course[k] for k in ("title", "subtitle", "description", "learningOutcomes",
                                       "requirements", "targetAudience", "price", "category")}
        course_id = api.call("POST", "/courses", body, token)["id"]
        lessons = []
        for i, (title, minutes, _, preview) in enumerate(course["lessons"], start=1):
            lesson = api.call("POST", f"/courses/{course_id}/lessons", {"title": title, "preview": preview}, token)
            path = video_path(course["key"], i)
            with open(path, "rb") as f:
                api.call("POST", f"/courses/{course_id}/lessons/{lesson['id']}/video", token=token,
                         files={"file": (os.path.basename(path), f.read(), "video/mp4")})
            lessons.append({"id": lesson["id"], "seconds": minutes * 60})

        if course["status"] in ("PENDING_REVIEW", "PUBLISHED"):
            api.call("PUT", f"/courses/{course_id}/status", {"status": "PENDING_REVIEW"}, token)
        if course["status"] == "PUBLISHED":
            api.call("PUT", f"/admin/courses/{course_id}/approve", token=admin)
        courses[course["key"]] = {**course, "id": course_id, "lessonList": lessons, "token": token}
        print(f"  [{course['status']:<14}] {course['title']} ({len(lessons)} bài)")
    return courses


# ================================================================ 4. Ghi danh + thanh toán

def step_enrollments(api, db, courses, students):
    """Khóa miễn phí: đăng ký qua API. Khóa có phí: chèn enrollment + payment PAID bằng SQL."""
    enrollments = []  # {"student", "course"}
    paid_rows = []
    demo = next(s for s in students if s["demo"])
    others = [s for s in students if not s["demo"]]
    plan = [(key, student, None) for key, count in ENROLL_COUNTS.items()
            for student in rnd.sample(others, count - (key in DEMO_STUDENT["lessonsDone"]))]
    plan += [(key, demo, done) for key, done in DEMO_STUDENT["lessonsDone"].items()]
    for key, student, fixed_done in plan:
        course = courses[key]
        enrollments.append({"student": student, "course": course, "fixedDone": fixed_done})
        if course["price"] == 0:
            api.call("POST", f"/courses/{course['id']}/enroll", token=student["token"])
        else:
            paid_rows.append((student["id"], course["id"], int(course["price"])))

    sql = []
    for user_id, course_id, price in paid_rows:
        sql.append(f"insert into enrollments (user_id, course_id, price_paid, enrolled_at) "
                   f"values ({user_id}, {course_id}, {price}, now());")
        sql.append(f"insert into payments (txn_ref, user_id, course_id, amount, status, created_at, paid_at, "
                   f"vnp_transaction_no, bank_code, response_code) values ('DEMO{course_id:03d}{user_id:05d}', "
                   f"{user_id}, {course_id}, {price}, 'PAID', now(), now(), '{rnd.randint(14000000, 14999999)}', "
                   f"'NCB', '00');")
    # Vài giao dịch thất bại (khách hủy thanh toán) cho trang lịch sử / thống kê tự nhiên
    enrolled = {(r[0], r[1]) for r in paid_rows}
    paid_courses = [c for c in courses.values() if c["status"] == "PUBLISHED" and c["price"] > 0]
    for n in range(4):
        student, course = rnd.choice(others), rnd.choice(paid_courses)
        if (student["id"], course["id"]) in enrolled:
            continue
        sql.append(f"insert into payments (txn_ref, user_id, course_id, amount, status, created_at, "
                   f"bank_code, response_code) values ('DEMOFAIL{n}{student['id']:05d}', {student['id']}, "
                   f"{course['id']}, {int(course['price'])}, 'FAILED', now(), 'NCB', '24');")
    db.run("\n".join(sql))
    print(f"  {len(enrollments)} lượt ghi danh ({len(paid_rows)} có phí qua SQL)")
    return enrollments


# ================================================================ 5. Tiến độ học

def step_progress(api, enrollments):
    """Mỗi học viên học tới một mức khác nhau: xong cả khóa, học dở, hoặc mới đăng ký."""
    for e in enrollments:
        lessons = e["course"]["lessonList"]
        r = rnd.random()
        if e["fixedDone"] is not None:
            done = e["fixedDone"]
        elif r < 0.25:
            done = len(lessons)
        elif r < 0.60:
            done = max(1, round(len(lessons) * rnd.uniform(0.5, 0.9)))
        elif r < 0.90:
            done = round(len(lessons) * rnd.uniform(0.1, 0.5))
        else:
            done = 0
        path = f"/courses/{e['course']['id']}/lessons"
        for lesson in lessons[:done]:
            api.call("PUT", f"/courses/{e['course']['id']}/lessons/{lesson['id']}/progress",
                     {"positionSeconds": lesson["seconds"]}, e["student"]["token"])
        if 0 < done < len(lessons) or (done == 0 and rnd.random() < 0.5 and not e["student"]["demo"]):
            lesson = lessons[done]  # bài đang học dở -> nút "Học tiếp" có chỗ để quay lại
            api.call("PUT", f"{path}/{lesson['id']}/progress",
                     {"positionSeconds": int(lesson["seconds"] * rnd.uniform(0.15, 0.6))}, e["student"]["token"])
        e["percent"] = done * 100 // len(lessons)
    finished = sum(1 for e in enrollments if e["percent"] == 100)
    print(f"  {finished} lượt hoàn thành khóa học")


# ================================================================ 6. Đánh giá

def step_reviews(api, enrollments):
    count = 0
    ratings, weights = zip(*RATING_WEIGHTS.items())
    for e in enrollments:
        if e["student"]["demo"]:
            key, rating, comment = DEMO_STUDENT["review"]
            if e["course"]["key"] != key:
                continue
        elif e["percent"] < 20 or rnd.random() > 0.7:
            continue
        else:
            rating = rnd.choices(ratings, weights)[0]
            comment = rnd.choice(REVIEW_COMMENTS[rating]) or None
        api.call("PUT", f"/courses/{e['course']['id']}/reviews/me",
                 {"rating": rating, "comment": comment}, e["student"]["token"])
        count += 1
    print(f"  {count} đánh giá")


# ================================================================ 7. Hỏi đáp + thông báo

def step_qna(api, courses, enrollments):
    count = 0
    for key, items in QNA.items():
        course = courses[key]
        askers = [e["student"] for e in enrollments if e["course"] is course and not e["student"]["demo"]]
        for (lesson_no, title, body, answer, resolved), asker in zip(items, rnd.sample(askers, len(items))):
            lesson_id = course["lessonList"][lesson_no - 1]["id"] if lesson_no else None
            q = api.call("POST", f"/courses/{course['id']}/qna",
                         {"lessonId": lesson_id, "title": title, "body": body}, asker["token"])
            if answer:
                api.call("POST", f"/courses/{course['id']}/qna/{q['id']}/answers", {"body": answer}, course["token"])
            if resolved:
                api.call("PUT", f"/courses/{course['id']}/qna/{q['id']}/resolved", {"resolved": True}, asker["token"])
            count += 1
    print(f"  {count} câu hỏi")

    count = 0
    for key, items in ANNOUNCEMENTS.items():
        for title, body in items:
            api.call("POST", f"/courses/{courses[key]['id']}/announcements",
                     {"title": title, "body": body}, courses[key]["token"])
            count += 1
    print(f"  {count} thông báo")


# ================================================================ 8. Đề thi

def step_exams(api, courses, enrollments):
    header = ["Mã", "Nội dung", "A", "B", "C", "D", "E", "F", "Nhiều đáp án", "Đáp án đúng", "Mức độ", "Loại đề"]
    for key, bank in QUESTION_BANKS.items():
        course = courses[key]
        rows = [header]
        answer_of = {}  # nội dung câu -> (đáp án đúng, số lựa chọn): học viên "biết" đáp án để làm bài
        for n, (content, options, correct, level, exam_type) in enumerate(bank, start=1):
            padded = options + [""] * (6 - len(options))
            rows.append([f"{key.upper()}{n:02d}", content, *padded, "1" if len(correct) > 1 else "0",
                         correct, str(level), str(exam_type)])
            answer_of[content] = (correct, len(options))
        api.call("POST", f"/courses/{course['id']}/questions/import", token=course["token"],
                 files={"file": (f"{key}.xlsx", make_xlsx(rows),
                                 "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")})
        for exam_type, config in EXAM_CONFIGS.items():
            api.call("PUT", f"/courses/{course['id']}/exams/{exam_type}/config", config, course["token"])

        taken = 0
        # Học viên demo không thi trước: để lúc bảo vệ làm bài thi trực tiếp
        for e in [e for e in enrollments if e["course"] is course and not e["student"]["demo"]]:
            skill = rnd.uniform(0.5, 0.97)  # học viên giỏi đúng nhiều câu hơn
            for exam_type, config in EXAM_CONFIGS.items():
                if e["percent"] < config["minProgressPercent"] or rnd.random() > 0.85:
                    continue
                base = f"/courses/{course['id']}/exams/{exam_type}/attempts"
                attempt = api.call("POST", base, token=e["student"]["token"])
                for q in attempt["questions"]:
                    correct, option_count = answer_of[q["content"]]
                    if rnd.random() < skill:
                        selected = list(correct)
                    else:
                        wrong = [c for c in "ABCDEF"[:option_count] if c not in correct] or ["A"]
                        selected = [rnd.choice(wrong)]
                    api.call("PUT", f"{base}/answers/{q['id']}", {"selected": selected}, e["student"]["token"])
                api.call("POST", f"{base}/submit", token=e["student"]["token"])
                taken += 1
        print(f"  {course['title']}: {len(bank)} câu hỏi, {taken} bài thi đã nộp")


# ================================================================ 9. Live

def step_live(api, courses):
    today = NOW.astimezone(VN).date()
    for key, title, after_days, hour, minutes in LIVE_SESSIONS:
        start = datetime(today.year, today.month, today.day, hour, tzinfo=VN) + timedelta(days=after_days)
        api.call("POST", f"/courses/{courses[key]['id']}/live/sessions",
                 {"title": title, "scheduledAt": start.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                  "durationMinutes": minutes}, courses[key]["token"])
        print(f"  {title} ({start:%H:%M %d/%m})")


# ================================================================ 10. Lùi ngày

def step_backdate(db, instructors, students, courses, enrollments):
    """Dữ liệu vừa tạo đều mang thời điểm "bây giờ". Rải lại về 4 tháng gần đây cho tự nhiên:
    tài khoản -> khóa xuất bản -> ghi danh -> học / đánh giá / hỏi / thi (theo đúng thứ tự)."""
    sql = ["select setseed(0.2026);"]  # random() trong SQL cũng cố định
    sql.append(f"update users set created_at = {ts(NOW - timedelta(days=130))} where role = 'ADMIN';")
    for ins in instructors.values():
        sql.append(f"update users set created_at = {ts(NOW - days(120, 126))}, "
                   f"last_active_at = {ts(NOW - timedelta(hours=rnd.uniform(1, 30)))} where id = {ins['id']};")

    published = {}
    for c in courses.values():
        if c["status"] == "PUBLISHED":
            published[c["id"]] = NOW - days(70, 115)
            sql.append(f"update courses set submitted_at = {ts(published[c['id']] - days(1, 3))} where id = {c['id']};")
        elif c["status"] == "PENDING_REVIEW":
            sql.append(f"update courses set submitted_at = {ts(NOW - timedelta(hours=20))} where id = {c['id']};")

    joined = {s["id"]: NOW - days(3, 100) for s in students}
    for e in enrollments:
        sid = e["student"]["id"]
        start = max(joined[sid], published[e["course"]["id"]])
        when = start + days(0.2, 20)
        if when > NOW - timedelta(hours=6):
            when = NOW - timedelta(hours=rnd.uniform(6, 72))
        joined[sid] = min(joined[sid], when - timedelta(hours=1))
        sql.append(f"update enrollments set enrolled_at = {ts(when)} "
                   f"where user_id = {sid} and course_id = {e['course']['id']};")
    for s in students:
        # khoảng 1/3 học viên hoạt động trong 24h qua -> ô "hoạt động 24h" của admin có số liệu
        active = NOW - (timedelta(hours=rnd.uniform(0.5, 20)) if rnd.random() < 0.35 else days(1, 25))
        sql.append(f"update users set created_at = {ts(joined[s['id']])}, "
                   f"last_active_at = {ts(max(active, joined[s['id']]))} where id = {s['id']};")

    # Các bảng còn lại tính theo ngày ghi danh, không vượt quá hiện tại
    sql.append("""
update payments p set created_at = e.enrolled_at - interval '3 minutes', paid_at = e.enrolled_at - interval '1 minute'
  from enrollments e where e.user_id = p.user_id and e.course_id = p.course_id and p.status = 'PAID';
update payments set created_at = now() - random() * interval '60 days' where status = 'FAILED';

update lesson_progress lp set updated_at = least(now() - interval '1 hour',
       e.enrolled_at + (l.order_index + 1) * interval '1 day' * (0.5 + random()))
  from enrollments e, lessons l where e.id = lp.enrollment_id and l.id = lp.lesson_id;
update lesson_progress set completed_at = updated_at where completed;

update course_reviews r set created_at = least(now() - interval '3 hours',
       e.enrolled_at + interval '1 day' * (7 + random() * 25))
  from enrollments e where e.user_id = r.user_id and e.course_id = r.course_id;
update course_reviews set updated_at = created_at;

update course_questions q set created_at = least(now() - interval '1 day',
       e.enrolled_at + interval '1 day' * (2 + random() * 10))
  from enrollments e where e.user_id = q.user_id and e.course_id = q.course_id;
update course_questions set updated_at = created_at;
update course_answers a set created_at = least(now(), q.created_at + interval '1 hour' * (1 + random() * 20))
  from course_questions q where q.id = a.question_id;

update course_announcements a set created_at = least(now() - interval '1 day',
       c.submitted_at + interval '1 day' * (3 + random() * 40))
  from courses c where c.id = a.course_id;
update course_announcements set updated_at = created_at;

update exam_attempts t set started_at = x.new_start,
       deadline = x.new_start + (t.deadline - t.started_at),
       submitted_at = x.new_start + (t.submitted_at - t.started_at) + interval '1 minute' * (4 + random() * 8)
  from (select a.id, least(now() - interval '2 hours', e.enrolled_at + interval '1 day' *
          (case when a.exam_type = 'MIDTERM' then 10 else 25 end + random() * 10)) as new_start
        from exam_attempts a join enrollments e on e.id = a.enrollment_id) x
 where x.id = t.id;
update exam_attempts set submitted_at = least(submitted_at, deadline);

update notifications set occurred_at = now() - random() * interval '25 days';
update notifications set is_read = true where occurred_at < now() - interval '2 days';
""")
    db.run("\n".join(sql))
    print("  đã rải dữ liệu về 4 tháng gần đây")


# ================================================================ Chạy

def main():
    parser = argparse.ArgumentParser(description="Nạp dữ liệu demo cho Luoning")
    parser.add_argument("--api", default=os.environ.get("DEMO_API", "http://localhost/api"))
    parser.add_argument("--db-container", default=os.environ.get("DEMO_DB_CONTAINER", "luoning-db-1"))
    args = parser.parse_args()
    api, db = Api(args.api), Db(args.db_container)
    api.wait_ready()

    admin = api.login(read_env("ADMIN_EMAIL"), read_env("ADMIN_PASSWORD"))["accessToken"]
    if db.run(f"select count(*) from users where email like '%@{STUDENT_DOMAIN}'", query=True) != "0":
        raise SystemExit("CSDL đã có dữ liệu demo. Hãy chạy trên CSDL trống "
                         "(docker compose down -v rồi up lại).")

    print("1. Video bài giảng")
    step_videos()
    print("2. Tài khoản")
    instructors, students = step_accounts(api, admin)
    print("3. Khóa học và bài giảng")
    courses = step_courses(api, admin, instructors)
    print("4. Ghi danh và thanh toán")
    enrollments = step_enrollments(api, db, courses, students)
    print("5. Tiến độ học")
    step_progress(api, enrollments)
    print("6. Đánh giá")
    step_reviews(api, enrollments)
    print("7. Hỏi đáp và thông báo")
    step_qna(api, courses, enrollments)
    print("8. Đề thi")
    step_exams(api, courses, enrollments)
    print("9. Buổi học trực tiếp")
    step_live(api, courses)
    print("10. Lùi ngày tạo dữ liệu")
    step_backdate(db, instructors, students, courses, enrollments)
    print(f"\nXong! Mật khẩu chung của tài khoản demo: {DEMO_PASSWORD}")


if __name__ == "__main__":
    main()
