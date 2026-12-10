# Demo bảng Kana cho Guest

Trạng thái triển khai demo. Căn cứ requirement v1.3 BF-02, FR-201, BR-11 và NFR-07.

## Phạm vi

Khách mở bảng Hiragana hoặc Katakana, chọn nhóm cơ bản, có dấu hoặc âm ghép rồi tra theo ký tự hoặc romaji. Khi chọn một ô, hệ thống tải chi tiết qua API và cung cấp mẫu nét nếu có. Khách có thể viết thử trên canvas và xóa nét để viết lại. Dữ liệu canvas chỉ tồn tại trong màn hình đang mở.

Các API của lát cắt là đọc công khai. Tiến độ, XP, âm thanh, chấm nét, đề thi và lớp học thuộc các lát cắt tiếp theo. Bộ tra cứu này lọc Kana trong FR-201. Tra cứu Kanji và từ theo FR-202 có phạm vi riêng.

## Tiêu chí nghiệm thu

1. Khi mở mỗi bảng, hệ thống hiển thị 46 chữ cơ bản, 25 chữ có dấu hoặc 33 âm ghép theo nhóm được chọn. Hàng, cột và cách đọc lấy từ V002.
2. Khi tìm `SHI` ở nhóm cơ bản của Hiragana, hệ thống trả `し`. Khi từ khóa không khớp, hệ thống trả danh sách rỗng và giao diện hiển thị trạng thái phù hợp.
3. Khi mở `あ`, màn hình lấy chi tiết từ Spring. Khi SVG nét có sẵn, khách nhìn thấy mẫu và thứ tự nét. Khi không có SVG, khách vẫn mở được chi tiết và thử viết trên nền chữ.
4. Khi khách viết, xóa hoặc chuyển mục, thao tác diễn ra trong bộ nhớ giao diện. Trình duyệt không tạo yêu cầu ghi dữ liệu học hoặc ghi tiến độ vào bộ nhớ bền vững.
5. Bộ lọc sai trả HTTP 400. Ký tự không có trong dữ liệu trả HTTP 404. Cả hai dùng `{error_code, message, request_id}`.

## Dữ liệu demo

API đọc bản CSV trích từ V002__seed_kana.sql do nhóm cung cấp. PostgreSQL 16 chưa khả dụng trên máy demo. Schema SQL vẫn là nguồn chuẩn cho tích hợp CSDL ở giai đoạn sau.
