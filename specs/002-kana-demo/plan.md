# Kế hoạch demo Kana

1. Chốt các tham số, phản hồi, trạng thái lỗi và tiêu chí ở `docs/api/openapi.yaml`.
2. Dùng bảng đọc trích từ seed SQL của nhóm. Spring kiểm tra bộ lọc và cung cấp API công khai. Tài nguyên KanjiVG đi cùng thông tin nguồn và giấy phép.
3. Vite chuyển `/api` và tài nguyên nét tới Spring. Trang React có lớp hiển thị, trạng thái/gọi API và CSS riêng. Canvas hoạt động với chuột và cảm ứng.
4. Kiểm tra Spring HTTP, bản build React, luồng chọn nhóm và chi tiết trên trình duyệt. Ghi cách khởi động và kịch bản trình bày trong README.
