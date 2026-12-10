# Cấu trúc frontend Komorebi

| Vị trí | Trách nhiệm |
| --- | --- |
| `index.html` | Khung HTML tĩnh, thương hiệu, chân trang và điểm gắn React |
| `src/main.jsx` | Khởi tạo React và nạp hai file CSS toàn cục |
| `src/styles/tokens.css`, `globals.css` | Token màu, font tiếng Nhật, style ứng dụng và focus |
| `src/app/App.jsx` | Tạo gateway, khôi phục phiên, điều hướng hash và truyền API vào feature |
| `src/features/learning/` | Bảng Kana, chi tiết, vẽ thử và nút demo API |
| `src/features/account/` | Đăng nhập, hồ sơ, thông báo, góp ý và quản trị |
| `src/features/practice/` | Chấm nét, quiz, ôn, tiến độ, thống kê và phát âm |
| `src/features/curriculum/` | Từ điển, nhập liệu, ngữ pháp, đề, báo lỗi và hậu kiểm |
| `src/features/classes/` | Đơn giáo viên, bảng giáo viên, lớp, bài giao, kết quả và máy chiếu |
| `src/shared/api/http.js` | HTTP transport, JSON/FormData, cookie cùng origin, hủy và timeout |

Mỗi feature có public `index.js` và giữ API gateway, giao diện, trạng thái, CSS Module trong thư mục của feature. UI gọi gateway qua transport dùng chung. Spring xử lý validation, sở hữu bản ghi, tính tiến độ và trả lỗi. Điều hướng phía trình duyệt dùng cho trải nghiệm, quyền được kiểm ở máy chủ.

Từng trang có URL hash để dùng trực tiếp khi chạy Vite hoặc Spring. Kiểm thử gateway dùng `node:test`; kiểm thử tích hợp qua `scripts/test-platform.ps1` cần backend profile platform và PostgreSQL.
