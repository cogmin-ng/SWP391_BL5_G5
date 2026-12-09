# Review UI Komorebi

Prototype dùng bảng màu, nhịp khoảng cách và nhận diện Komorebi từ DESIGN.md, cùng tiêu chí điều hướng, focus và responsive của UI/UX Pro Max. Giao diện dùng Geist và Noto Sans JP khi tải được Google Fonts, có font dự phòng của hệ thống.

| Màn và thành phần | Thay đổi |
|---|---|
| Shell theo vai trò | Menu chia nhóm theo tác vụ. Mục đang mở có nền và dấu chỉ thị. Trên di động, menu mở ngay dưới thanh đầu trang. |
| S06 · Hôm nay của bạn | Nút Ôn ngay ở đầu trang, theo sau là mục tiêu, streak, % thuộc, XP, chủ đề tiếp theo và hạn nộp gần nhất theo lớp. |
| S13 · Ôn tập hôm nay | Dùng chung nguồn đếm với S06. Hiện tên loại, mức thuộc, hạn ôn và phương thức ôn phù hợp. Có trạng thái riêng khi bộ lọc không khớp. |
| S21 · Làm đề JLPT | Khối phần thi và đồng hồ vẫn thấy khi cuộn. Chế độ Luyện phản hồi đúng/sai sau khi lưu đáp án. Chế độ Thi thử khóa phần cũ và giữ đáp án đến khi nộp cả đề. |
| Thành phần dùng chung | Bảng cuộn trong vùng riêng, bộ lọc co theo chiều rộng, lỗi có thông báo trạng thái. Công cụ mẫu nằm sau nội dung để tránh che nút và focus. |

## Kiểm tra

Chrome và Edge đã chạy kiểm tra ở 360, 390, 768, 1024 và 1440 px trên các màn đại diện, gồm Hôm nay, Ôn tập, Kana, Luyện viết, Thông tin đề, Quản lý tài khoản và Nhật ký quản trị. Đã kiểm tra mở bài giao, điều hướng bàn phím, đóng menu và drawer bằng Escape, trả focus, đồng hồ khi cuộn và tự chuyển phần sau khi tăng thời gian mẫu. Các cặp chữ và nền chính của bảng màu có tỷ lệ tương phản từ 4,65:1.

Giả định tạm cho OPEN-15: hiển thị bài mở, chưa nộp, có hạn tương lai gần nhất của mỗi lớp đã tham gia. Cửa sổ nhắc hạn vẫn chờ quyết định. Các kiểm tra trình duyệt thực hiện trên Windows. Safari, thiết bị cảm ứng thật và trình đọc màn hình chưa được kiểm chứng.
