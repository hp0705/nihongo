# Thiết kế app Hiragana cho bé Mây
25 thg 12, 2026 · @abc

## Mục tiêu và phạm vi
Web app giúp bé Mây (4 tuổi, sống ở Nhật) nhớ 46 chữ Hiragana bằng hình giống nét chữ. App dùng trong gia đình, không kinh doanh, chạy thẳng từ GitHub Pages.

| Phần | Quyết định |
| --- | --- |
| Giữ từ app cũ | Dữ liệu, lộ trình 2 ngày học 1 ngày ôn, lời khen |
| Trò chơi | Nghe chọn chữ, bong bóng, ghép hình |
| Làm lại | Tập viết, theo cách đơn giản nhất |
| Bỏ | Khóa khi học quá lâu |
| Để sau | Ghép chữ thành từ có nghĩa |

## Màn hình và lộ trình
App có 4 màn hình: trang chủ (bài hôm nay), học chữ, chơi, tập viết.

Một buổi học:
1. Xem hình và chữ, nghe âm đọc.
2. Nghe chọn chữ.
3. Một trò chơi: bong bóng hoặc ghép hình.
4. Tập viết.
5. Khen.

Ngày ôn chỉ dùng chữ của 2 ngày học trước, ưu tiên chữ bé hay sai.
Lộ trình lấy nguyên từ app cũ. Nếu không lấy được, dùng tạm: 20 ngày học (mỗi ngày 2–3 chữ) và 10 ngày ôn.

## Trò chơi
| Trò | Cách chơi | Khi sai |
| --- | --- | --- |
| Nghe chọn chữ | Nghe âm, chạm 1 trong 3 chữ | Phát lại âm, chữ đúng nhấp nháy |
| Bong bóng | Chạm bong bóng mang chữ vừa nghe | Bong bóng lắc, không trừ điểm |
| Ghép hình | Giữ luật của app cũ; nếu không có thì kéo chữ vào hình tương ứng | Mảnh quay về chỗ cũ |

## Tập viết
Màn hình chỉ có ô viết lớn và 3 nút: Xóa, Có mẫu / Không mẫu, Nghe. Bé viết từng nét, app chấm ngay khi nhấc tay.

| Tiêu chí mỗi nét | Ngưỡng đạt |
| --- | --- |
| Phủ mẫu: phần nét mờ được vẽ qua | ≥ 70% |
| Bám mẫu: phần nét bé vẽ nằm gần mẫu (chặn tô kín ô) | ≥ 70% |
| Đúng hướng: điểm đầu gần điểm đầu mẫu, các đoạn đi cùng chiều | Bắt buộc |
| Thứ tự nét | Đúng nét kế tiếp |

Cách tính: chia mỗi nét thành 32 điểm cách đều. "Gần" là cách không quá 10 đơn vị trên khung 109 × 109.
- Có mẫu: hiện nét mờ, chấm xanh ở điểm bắt đầu và mũi tên chỉ hướng.
- Không mẫu: ô trống. Chờ đủ số nét, co giãn cả chữ cho khớp khung mẫu (giữ tỷ lệ) rồi chấm, ngưỡng "gần" là 14.
- Sai: nét đỏ mờ dần, bé viết lại nét đó. Sai 3 lần thì app vẽ mẫu cho xem.
- Các con số 10 và 14 là giá trị khởi đầu, cần chỉnh sau khi bé viết thử.

## Hình tượng 46 chữ
Hình do code vẽ bằng SVG, dựng ngay trên nét chữ thật nên luôn khớp dáng chữ.

| Hàng | Chữ và hình |
| --- | --- |
| A | あ quả táo · い chữ i · う cái tai · え con vịt ngồi · お bé đá bóng |
| KA | か cái kéo · き chìa khóa · く mỏ chim · け hai người đứng · こ cái miệng |
| SA | さ xích đu · し cái muôi · す dây thắt nút · せ xe đẩy · そ con rắn |
| TA | た cột và hai quả chuối · ち số 5 · つ con sóng · て cánh tay · と ngón chân dẫm gai |
| NA | な cành cây có quả · に cửa và hai bậc thềm · ぬ đũa gắp mì · ね mèo cuộn đuôi · の kẹo mút xoáy |
| HA | は cây và con cá · ひ miệng cười · ふ núi Phú Sĩ · へ cầu trượt · ほ người đội mũ |
| MA | ま người dang tay · み dòng nước · む đầu bò · め con mắt · も lưỡi câu có hai con giun |
| YA | や ốc sên · ゆ con cá · よ yo-yo |
| RA | ら con thỏ · り hai ngọn cỏ · る số 3 có viên bi · れ người đá chân · ろ số 3 |
| WA, N | わ bụng tròn · を người chạy · ん chữ n |

Quy tắc vẽ:
- Nét chữ màu đậm, nằm trên cùng. Phần trang trí nhạt hơn.
- Mỗi hình tối đa khoảng 8 hình khối đơn giản (tròn, đường cong, đa giác).
- Không xoay, kéo hay sửa nét chữ.
- Bé đoán ra thứ khác thì lấy từ của bé.

Nét và thứ tự nét lấy từ KanjiVG (https://kanjivg.tagaini.net/, giấy phép CC BY-SA 3.0, ghi nguồn trong README). Cùng dữ liệu này dùng để chấm tập viết.
Dễ nhìn: phủ lớp trắng mờ lên nền, chữ và nút luôn nằm trên khung sáng.
Âm thanh: script tạo sẵn file mp3 giọng Nhật cho 46 chữ và vài câu khen. Thiếu file thì dùng giọng đọc của trình duyệt (Web Speech API).

## Cấu trúc repo và script dùng lại
Dùng HTML, CSS, JavaScript thuần, không cần bước build để GitHub Pages chạy thẳng.
Ghi chú môi trường: máy hiện tại dùng Python 3.12 (chưa có Node.js), nên toàn bộ `scripts/` được viết bằng Python (`.py`).

| Script | Việc |
| --- | --- |
| `scripts/import_strokes.py` | KanjiVG → `data/strokes.json` |
| `scripts/build_art.py` | Ghép nét chữ và trang trí → `art/*.svg` |
| `scripts/preview_art.py` | Gộp 46 hình vào `art/preview.html` để duyệt |
| `scripts/gen_audio.py` | Tạo mp3 còn thiếu từ `data/kana.json` và `data/praise.json` |
| `scripts/check.py` | Kiểm tra đủ 46 chữ, đủ hình và âm, lộ trình, độ dài JS, test hàm chấm điểm |

Mỗi script chạy lại được nhiều lần và nhận tham số để làm riêng một chữ, ví dụ `python scripts/build_art.py ね`.

## Tiết kiệm token
- Dữ liệu nằm trong JSON, không viết cứng trong code.
- Mỗi file một việc, giữ dưới khoảng 200 dòng.
- Duyệt hình bằng trang preview, rồi chỉ yêu cầu sửa đúng chữ chưa đạt.
- Việc xong ghi vào README để phiên sau không phải đọc lại toàn bộ code.
