# Nihongo Adventure - Chuyến tàu Shinkansen của Bé Mây 🚅

Web app tương tác giúp bé (4-7 tuổi) học thuộc bảng chữ cái tiếng Nhật **Hiragana**, **Katakana**, **80 chữ Kanji Lớp 1** (chuẩn bị vào lớp 1 Nhật Bản), từ vựng đời sống và **tập viết từng nét chuẩn Nhật** qua chuyến hành trình trên tàu Shinkansen với giọng đọc chuẩn Tokyo (`ja-JP-NanamiNeural`).

## 🌟 Điểm nổi bật
- **3 Tuyến tàu Shinkansen (60 ga học tập):**
  1. 🌸 **Hiragana (20 ga):** Đủ 46 chữ cơ bản + 25 biến âm + 123 từ vựng.
  2. 🚀 **Katakana (20 ga):** Đủ 46 chữ cơ bản + 25 biến âm + 95 từ vựng kèm đối chiếu Hiragana.
  3. 🏯 **Kanji Lớp 1 (20 ga):** Đủ 80 chữ Kyōiku Kanji 小学1年生 chia theo chủ đề (Số đếm, Thiên nhiên, Cây cỏ & Người, Trường lớp & Đời sống) kèm câu chuyện tượng hình.
- **6 Trò chơi tương tác trong mỗi bài học:**
  1. **Gặp chữ (`meet`)**
  2. **Tập viết nét (`write`)** — Có ở **mọi bài học**, dùng dữ liệu nét chuẩn KanjiVG, ô vuông lưới chữ thập `田`, chế độ *Tập theo nét* (có số thứ tự nét, hoạt ảnh mẫu viết) và *Viết tự do* (4 màu bút, hoàn tác, ẩn/hiện mẫu).
  3. **Nghe và chọn (`listen_pick`)**
  4. **Bóng bay chữ (`bubble_pop`)**
  5. **Karuta (`karuta`)**
  6. **Ghép từ / Ghép âm Kanji (`word_builder`)**
- **Bảng chữ cái & Kanji tương tác (`#/chart`):** Tra cứu toàn bộ 222 chữ, nghe phát âm, xem nét viết động và bấm vào tập viết từng chữ ngay.
- **100% Nội dung tách rời code:** Toàn bộ chữ, từ vựng, nét viết, bài học nằm trong `data/*.json`.

## 🚀 Cách chạy trên máy (Local)

```bash
python -m http.server 8000
```
Mở trình duyệt tại **`http://localhost:8000`**.

## 🧪 Kiểm thử & Cập nhật dữ liệu
```bash
python scripts/validate_content.py --check-audio
python scripts/run_tests.py
```
