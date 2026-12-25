# 🌸 Hiragana của Bé Mây (4 tuổi)

Web app HTML/CSS/JS thuần (không cần bước build) giúp bé Mây nhớ **46 chữ Hiragana** bằng **hình tượng SVG** dựng trực tiếp trên nét KanjiVG và **tập viết từng nét**.

## 🚀 Cách chạy
```bash
python -m http.server 8000
```
Mở `http://localhost:8000` (hoặc `http://localhost:8000/art/preview.html` để duyệt 46 hình tượng).

**Bật GitHub Pages:** Settings → Pages → Source: `Deploy from a branch` → Branch `main` / `/ (root)`.

## 🛠️ Bảng script dùng lại (`scripts/`)
| Script | Việc | Lệnh chạy tổng | Lệnh riêng 1 chữ |
| --- | --- | --- | --- |
| `scripts/import_strokes.py` | KanjiVG (`old/` hoặc tải online) → `data/strokes.json` | `python scripts/import_strokes.py` | `python scripts/import_strokes.py ね` |
| `scripts/build_art.py` | Ghép nét + `data/art_decor.json` → `art/*.svg` | `python scripts/build_art.py` | `python scripts/build_art.py ね` |
| `scripts/preview_art.py` | Gộp 46 hình vào `art/preview.html` | `python scripts/preview_art.py` | — |
| `scripts/gen_audio.py` | Tạo mp3 còn thiếu (`edge-tts`) | `python scripts/gen_audio.py` | `python scripts/gen_audio.py ね` |
| `scripts/check.py` | Kiểm tra 46 chữ, SVG, mp3, lộ trình, test chấm điểm | `python scripts/check.py` | — |

*(Ghi chú: máy phát triển hiện dùng Python 3.12, chưa cài Node.js nên script dùng `.py` để chạy trực tiếp cục bộ.)*

## 📂 Cấu trúc dữ liệu & mã nguồn
- `docs/DESIGN.md` — bản thiết kế gốc.
- `CLAUDE.md` — quy tắc làm việc tiết kiệm token cho AI.
- `data/kana.json` — 46 chữ (`id`, `char`, `romaji`, `row`, `image_vi`, `hint_vi`, `audio`, `art`).
- `data/strokes.json` — 46 bộ nét KanjiVG (`viewBox: 109`, `paths`, `starts`).
- `data/art_decor.json` — khối trang trí SVG (`≤ 8` khối/chữ), sửa lẻ rồi chạy `build_art.py <chữ>`.
- `data/schedule.json` — 30 ngày: 20 ngày học (2–3 chữ) xen kẽ 10 ngày ôn (2 ngày học trước).
- `data/praise.json` — lời khen / động viên của Bé Mây (`audio/ui/*.mp3`).
- `js/writing/score.js` — hàm thuần chấm điểm (`THRESHOLDS`: 32 điểm, `nearGuided: 10`, `nearFree: 14`, phủ/bám ≥ 70%).
- `js/writing/write.js` — màn tập viết tối giản: ô viết lớn + 3 nút (`Xóa`, `Có mẫu / Không mẫu`, `Nghe`).
- `js/games/` — 3 trò chơi: `listen.js`, `bubble.js`, `match.js`.
- `js/screens/` — `home.js` (bài hôm nay, đổi ảnh nền), `learn.js` (học chữ).
- `js/lesson.js` — luồng buổi học: Học → Nghe chọn → Bong bóng/Ghép hình → Tập viết → Khen.
- `old/` — bản app cũ (Katakana/Kanji 60 ga), chỉ để tham khảo.

## 📜 Nguồn dữ liệu nét chữ
- **KanjiVG** by Ulrich Apel — [https://kanjivg.tagaini.net/](https://kanjivg.tagaini.net/) (giấy phép **CC BY-SA 3.0**).
- Giọng đọc tiếng Nhật: `ja-JP-NanamiNeural` (`edge-tts`), dự phòng Web Speech API khi thiếu file.

## ✅ Việc đã xong
- Lưu app cũ vào `old/`, lưu `docs/DESIGN.md`, tạo `CLAUDE.md` (< 40 dòng).
- Dữ liệu chuẩn: 46 chữ (`data/kana.json`), 46 bộ nét (`data/strokes.json`), lộ trình 2 học 1 ôn (`data/schedule.json`), lời khen (`data/praise.json`).
- 46 hình tượng SVG (`art/*.svg`) theo bảng thiết kế + trang duyệt `art/preview.html`.
- 46 file âm thanh chữ + 13 file lời khen (`audio/`, `audio/ui/`).
- Đủ 4 màn hình, 3 trò chơi, tập viết 3 nút (giữ nét thật, chấm 32 điểm, phủ/bám ≥ 70%, đúng hướng, sai 3 lần hiện mẫu), đổi ảnh nền nén lưu trên thiết bị, bỏ khóa thời gian.
- Script kiểm tra tổng `scripts/check.py` và GitHub Actions `.github/workflows/validate.yml`.

## 🔜 Việc còn lại
- Chỉnh lẻ hình tượng SVG trong `data/art_decor.json` nếu bé Mây đoán ra hình khác hoặc cần căn đẹp hơn (sửa xong chạy `python scripts/build_art.py <chữ>` và `python scripts/preview_art.py`).
- Tinh chỉnh ngưỡng `nearGuided` (10) / `nearFree` (14) trong `js/writing/score.js` sau khi bé viết thử trên iPad/điện thoại.
- Tùy chọn sau: ghép chữ thành từ có nghĩa.
