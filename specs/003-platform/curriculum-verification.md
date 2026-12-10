# Kiểm chứng BF-03 và BF-04

## Phạm vi đã chạy

- Trình tra cứu khách tải chủ đề và kanji, tìm theo chữ Nhật và mở chi tiết. Học viên xem bài ngữ pháp mà chưa thấy đáp án, nộp bài và nhận kết quả từ Spring.
- Kho đề có hai đề rút gọn N5 và một đề rút gọn N4 với nội dung và MP3 mẫu tự biên soạn. Hai chế độ Luyện và Thi thử lưu tiến độ phía máy chủ. Đã kiểm tra khôi phục lượt, lưu đáp án, nộp phần lặp, ẩn đáp án khi Thi thử, phát hành MP3, điểm dự kiến và bỏ lượt. Kiểm tra riêng xác nhận Spring tự nộp khi hết giờ dù học viên đóng trang.
- Content Manager tạo và đổi thứ tự chủ đề, nhập CSV và JSON, nhận lỗi theo từng dòng, sửa từ, xác nhận nghĩa và xem lịch sử. Nhập lại giữ nghĩa đã sửa tay và xác nhận. Báo lỗi từ điển tạo một hồ sơ mở, tới đúng vai trò xử lý và gửi thông báo sau xử lý.
- Content Manager soạn bài ngữ pháp và hai bài tập, đăng bản chưa hậu kiểm, tạo phiên bản mới để thay phiên bản cũ, nhân bản và xóa đề nháp. Admin xem đề cùng đáp án và đánh dấu đã kiểm, gỡ kèm lý do, khôi phục. Học viên bị từ chối khi gọi hàng chờ hậu kiểm.
- Maven `verify` qua trên bản sao kiểm thử. PostgreSQL 16.16 từ schema trống áp dụng thành công các migration V001–V007.

## Dữ liệu và phụ thuộc

- Danh mục kanji, từ và ngữ pháp hiện dùng dữ liệu khởi đầu N5/N4. Cần nhập đủ danh mục cấp độ do nhóm chốt và kiểm tra nguồn, cách đọc, nghĩa, phát âm và dữ liệu nét của từng mục.
- Đề đầy đủ cần cấu hình `komorebi.exam.n5-full-counts` hoặc `komorebi.exam.n4-full-counts` gồm ba số câu đã xác nhận theo thứ tự Từ vựng và chữ, Ngữ pháp và đọc hiểu, Nghe. Số câu còn trống trong Phụ lục A nên ứng dụng chặn đăng đề đầy đủ nếu thiếu cấu hình. Đề rút gọn yêu cầu ít nhất năm câu hợp lệ mỗi phần.
- Luồng biên tập nhận khóa audio và ảnh, hoặc tải tệp trực tiếp qua API media. V008 lưu tệp local, giới hạn 2 MB cho ảnh và 5 MB cho MP3. Object storage dành cho bước triển khai cloud.
- Chi tiết kanji phát lần lượt các nét từ SVG KanjiVG đi kèm khi người dùng bấm nút. Khi bật giảm chuyển động hoặc tài nguyên không có đường nét KanjiVG, màn hình hiển thị mẫu tĩnh. Ví dụ có markup furigana được hiển thị bằng ruby HTML.
