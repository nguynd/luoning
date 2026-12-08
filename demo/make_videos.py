"""Sinh video bài học dạng "slide chữ" bằng ffmpeg cho dữ liệu demo.

Mỗi video: nền teal, tên khóa học, tên bài, các ý chính và đồng hồ chạy ở góc
để người xem thấy video đang phát. Hình gần như đứng yên nên file rất nhẹ
(H.264 chỉ lưu phần thay đổi giữa các khung hình).

Chạy thử:  python demo/make_videos.py   -> tạo demo/out/sample.mp4
"""

import glob
import os
import shutil
import subprocess
import tempfile
import textwrap

WIDTH, HEIGHT, FPS = 1280, 720, 5
BG, ACCENT, MUTED = "0x134e4a", "0x5eead4", "0x99f6e4"  # teal-900, teal-300, teal-200
FONT_REGULAR = os.environ.get("DEMO_FONT", "C:/Windows/Fonts/segoeui.ttf")
FONT_BOLD = os.environ.get("DEMO_FONT_BOLD", "C:/Windows/Fonts/segoeuib.ttf")


def find_ffmpeg():
    """Tìm ffmpeg: biến môi trường FFMPEG, PATH, rồi thư mục cài của winget."""
    candidates = [os.environ.get("FFMPEG"), shutil.which("ffmpeg")]
    winget = os.path.join(os.environ.get("LOCALAPPDATA", ""), "Microsoft", "WinGet", "Packages")
    candidates += glob.glob(os.path.join(winget, "Gyan.FFmpeg*", "*", "bin", "ffmpeg.exe"))
    for path in candidates:
        if path and os.path.isfile(path):
            return path
    raise SystemExit("Không tìm thấy ffmpeg. Cài bằng: winget install Gyan.FFmpeg")


def _write(folder, name, text):
    # drawtext đọc chữ từ file để khỏi phải escape dấu ':' ',' '\'' trong filter
    with open(os.path.join(folder, name), "w", encoding="utf-8") as f:
        f.write(text)


def make_lesson_video(out_path, course, title, bullets, minutes, ffmpeg=None):
    """Tạo một video mp4 dài `minutes` phút. Bỏ qua nếu file đã tồn tại."""
    if os.path.exists(out_path):
        return out_path
    ffmpeg = ffmpeg or find_ffmpeg()
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)

    with tempfile.TemporaryDirectory() as tmp:
        # Chép font vào thư mục tạm để tham chiếu bằng tên ngắn (đường dẫn "C:/" có dấu ':')
        shutil.copy(FONT_REGULAR, os.path.join(tmp, "r.ttf"))
        shutil.copy(FONT_BOLD, os.path.join(tmp, "b.ttf"))
        # Mỗi dòng chữ là một drawtext riêng với tọa độ y tự tính: khoảng cách dòng
        # mặc định của drawtext theo metric font (Segoe UI) quá rộng.
        texts = []  # (font, nội dung, cỡ chữ, màu, x, y)
        texts.append(("b.ttf", course.upper(), 26, MUTED, "96", 100))
        y = 185
        for line in textwrap.wrap(title, 36):
            texts.append(("b.ttf", line, 52, "white", "96", y))
            y += 66
        y += 40
        for item in bullets:
            for i, line in enumerate(textwrap.wrap(item, 60)):
                texts.append(("r.ttf", ("•   " if i == 0 else "     ") + line, 30, "white", "110", y))
                y += 42
            y += 14
        if y - 14 > HEIGHT - 80:  # mép dưới dòng cuối phải cách chân trang "Luoning"
            raise ValueError(f"Nội dung quá dài, tràn khung: {title}")
        texts.append(("b.ttf", "Luoning", 26, ACCENT, "96", "h-70"))

        filters = [f"drawbox=x=96:y=150:w=90:h=6:color={ACCENT}:t=fill"]
        for i, (font, text, size, color, x, y) in enumerate(texts):
            _write(tmp, f"t{i}.txt", text)
            filters.append(f"drawtext=fontfile={font}:textfile=t{i}.txt:expansion=none:y_align=font:"
                           f"fontsize={size}:fontcolor={color}:x={x}:y={y}")
        # Đồng hồ mm:ss ở góc phải để thấy video đang chạy
        _write(tmp, "clock.txt", "%{eif:t/60:d:2}:%{eif:mod(t,60):d:2}")
        filters.append(f"drawtext=fontfile=r.ttf:textfile=clock.txt:y_align=font:fontsize=24:fontcolor={MUTED}:x=w-tw-96:y=h-67")
        filters = ",".join(filters)
        cmd = [
            ffmpeg, "-hide_banner", "-loglevel", "error", "-y",
            "-f", "lavfi", "-i", f"color=c={BG}:s={WIDTH}x{HEIGHT}:r={FPS}:d={int(minutes * 60)}",
            "-vf", filters,
            "-c:v", "libx264", "-preset", "veryfast", "-tune", "stillimage", "-crf", "28",
            "-g", str(FPS * 10), "-pix_fmt", "yuv420p", "-movflags", "+faststart",
            os.path.abspath(out_path),
        ]
        subprocess.run(cmd, cwd=tmp, check=True)
    return out_path


if __name__ == "__main__":
    out = os.path.join(os.path.dirname(__file__), "out", "sample.mp4")
    if os.path.exists(out):
        os.remove(out)
    make_lesson_video(
        out,
        course="Lập trình Java từ cơ bản đến nâng cao",
        title="Bài 3: Biến, kiểu dữ liệu và toán tử trong Java",
        bullets=[
            "Kiểu nguyên thủy: int, long, double, boolean, char",
            "Kiểu tham chiếu và sự khác biệt khi gán giá trị",
            "Toán tử số học, so sánh và logic; thứ tự ưu tiên",
            "Ép kiểu ngầm định và ép kiểu tường minh",
        ],
        minutes=8,
    )
    print(out, os.path.getsize(out) // 1024, "KB")
