# Komorebi phase 1

Nguồn nghiệp vụ là requirement v1.3 của SWP391-G6. Giữ luồng bảng Kana cho khách hiện có. Mỗi luồng dưới đây có màn hình React, REST API Spring và dữ liệu theo schema PostgreSQL do nhóm gửi.

| Luồng | Kịch bản cần nghiệm thu |
| --- | --- |
| BF-01 | Khách đăng ký và đăng nhập. Learner sửa hồ sơ và xem thông báo. Admin xử lý tài khoản và xem nhật ký. Khôi phục mật khẩu dùng cấu hình dịch vụ mail. |
| BF-02 | Learner luyện viết hoặc làm quiz. Kết quả được kiểm ở máy chủ, lưu một lần, cập nhật Leitner, XP và streak. Hàng đợi chỉ hiện mục đến hạn còn khả dụng. |
| BF-03 | Content Manager quản lý chủ đề và nhập/sửa từ điển. Khách tra từ. Learner gửi báo lỗi và nhận thông báo khi người đúng vai trò xử lý. |
| BF-04 | Content Manager soạn câu hỏi, đề rút gọn và ngữ pháp. Admin hậu kiểm. Learner làm, lưu đáp án, nộp và xem kết quả. |
| BF-05 | Learner nộp đơn và Admin duyệt. Teacher mở lớp và giao bài. Learner tham gia, hoàn thành và nộp. Teacher xem đúng lớp và xuất CSV. |

Ca lỗi chung gồm sai vai trò, truy cập bản ghi người khác, chuyển trạng thái trái quy tắc, gửi lại yêu cầu và dữ liệu đầu vào không hợp lệ. Giữ vòng đời, ngày Việt Nam và mã lỗi theo mục 6–9 của v1.3.

Tài liệu để trống số câu của đề đầy đủ trong Phụ lục A. Giá trị lấy từ nguồn chính thức cần được nhóm chốt trước khi áp dụng quy tắc đăng đề đầy đủ. Phần dữ liệu học ngoài Kana cần danh sách và tài nguyên được cấp phép theo FR-905.
