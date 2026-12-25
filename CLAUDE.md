# CLAUDE.md — Quy tắc tiết kiệm token

- Luôn đọc `README.md` trước khi bắt đầu mọi tác vụ.
- Dùng lại script trong `scripts/` (`python scripts/...`), không viết lại thủ công.
- Chỉ mở đúng file cần sửa; không in lại toàn bộ file.
- Toàn bộ dữ liệu chữ, lộ trình, lời khen và trang trí SVG đặt trong `data/*.json`, không viết cứng trong code.
- Giữ mỗi file JS làm đúng 1 việc và dưới ~200 dòng.
- Sửa lẻ 1 chữ bằng tham số script (vd: `python scripts/build_art.py ね`).
- Việc lặp lại thì viết thành script trong `scripts/` và ghi vào bảng script trong `README.md`.
- Không sửa nét chữ KanjiVG (không xoay, kéo, biến dạng nét); mỗi hình tối đa 8 khối trang trí.
- Giữ `old/` chỉ để tham khảo, không sửa code bên trong `old/`.
- Không thêm lại tính năng khóa thời gian học.
- Chạy `python scripts/check.py` trước khi báo xong và cập nhật mục "Việc đã xong / Việc còn lại" trong `README.md`.
