# Bé Học Chữ (PWA)

Web app cài lên màn hình chính, chạy không cần mạng sau lần mở đầu. Làm theo `../plan`.

## Chạy thử trên máy

```bash
python3 -m http.server 8765 --directory /Users/vokhanh/TAPDOC/app
```

Mở http://localhost:8765. Vào khu vực ba mẹ: bánh răng mờ ở góc, trả lời phép cộng.

## Sau mỗi lần sửa code hoặc thêm file giọng thu

```bash
python3 tools/build.py
```

Lệnh này cập nhật `precache.js` (danh sách file chạy offline + mã băm). Mã băm đổi thì máy của bé tự tải bản mới khi có mạng, tiến độ giữ nguyên (lưu trong máy). Đổi số phiên bản trong `js/version.js` khi phát hành.

## Phát hành qua một đường link

Chép nguyên thư mục `app/` lên bất kỳ hosting tĩnh có **https** (GitHub Pages, Netlify, Cloudflare Pages, hoặc tên miền phụ sẵn có). Không cần máy chủ riêng, không có backend.

## Cấu trúc

| File | Nội dung |
| --- | --- |
| `js/data.js` | 29 chữ, từ ví dụ, 6 dấu, 60 vần, câu khen/nhắc, câu hướng dẫn, gợi ý chơi cùng |
| `js/strokes.js` | Nét viết từng chữ trên ô ly + chấm độ giống |
| `js/audio.js` | Nạp sẵn toàn bộ âm thanh, phát không chồng tiếng |
| `js/store.js` | Tiến độ, nhiều hồ sơ bé, sao lưu/nhập tệp |
| `js/screens.js` | Bản đồ, thẻ chữ, tập viết, dấu thanh, ghép vần, phần thưởng |
| `js/games.js` | 5 trò chơi, câu đố, kiểm tra cuối chặng, tự đổi độ khó |
| `js/parent.js` | Khu vực ba mẹ |
| `sw.js` | Chạy offline |

## Giọng đọc còn thiếu

Bộ 169 file trong `voices/01…06` đã được dùng hết. Các câu hướng dẫn (chào, "bé kéo dấu lên chữ nhé"…) và vài tiếng của từ 2 tiếng chưa có file: app tạm đọc bằng giọng máy (ba mẹ tắt được). Danh sách đầy đủ tên file cần thu nằm trong **Khu vực ba mẹ → Giao diện & âm thanh**. Thu xong, đặt đúng tên vào `voices/07_huong_dan/` hoặc `voices/07_bo_sung/` rồi chạy `tools/build.py`.
