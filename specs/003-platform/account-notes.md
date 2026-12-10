# BF-01 Tài khoản và quản trị

## Điều kiện triển khai

- Bật profile `platform` để dùng tài khoản, phiên, hồ sơ và quản trị trên PostgreSQL. V003 bổ sung phiên ngắn hạn, góp ý chung và bảng ảnh đại diện.
- Lần chạy đầu tiên có thể tạo Admin bằng `JLPT_BOOTSTRAP_ADMIN_EMAIL`, `JLPT_BOOTSTRAP_ADMIN_PASSWORD` và tùy chọn `JLPT_BOOTSTRAP_ADMIN_NAME`. Admin đổi mật khẩu lần đầu. Chỉ nạp các biến môi trường từ kho bí mật hoặc terminal cục bộ.
- Tính năng OTP dùng `SPRING_MAIL_HOST`, cấu hình xác thực SMTP của nhóm, `JLPT_MAIL_FROM` và `JLPT_AUTH_OTP_SECRET`. Đặt cùng khóa OTP từ kho bí mật trên mọi máy chủ. Lỗi gửi thư được ghi theo loại lỗi và yêu cầu API vẫn giữ kết quả.
- Đăng nhập Google dùng `JLPT_AUTH_GOOGLE_CLIENT_ID` và origin của frontend được cấp phép trong Google Identity Services. Server kiểm chữ ký, issuer, audience, hạn và nonce. Tài khoản Google dùng email bên thứ ba cần một phương án xác minh email riêng trước khi hệ thống tự liên kết theo email. [Hướng dẫn xác minh ID token](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token)

## Kiểm tra luồng

| Yêu cầu | Thao tác kiểm tra |
| --- | --- |
| FR-101, FR-102, FR-104 và FR-107 | Đăng ký Learner, lưu thiết lập ban đầu, đăng xuất, đăng nhập với cùng địa chỉ email ở dạng chữ hoa, đổi ảnh |
| FR-105 và FR-106 | Yêu cầu OTP từ email kiểm thử, đặt lại mật khẩu, đăng nhập bằng mật khẩu mới và xem cờ email đã xác minh. Với tài khoản nhân sự mới, thao tác nghiệp vụ bị chặn trước khi đổi mật khẩu |
| FR-108 và FR-109 | Tải JSON, gửi yêu cầu xóa, đăng nhập lại và hủy |
| FR-110 và FR-111 | Admin lọc tài khoản, tạo Content Manager, vô hiệu hóa rồi kích hoạt lại, mở khóa sau 5 lần đăng nhập sai, kiểm nhật ký |
| FR-112 và FR-809 | Learner gửi góp ý, Content Manager xử lý kèm ghi chú, học viên nhận thông báo và đọc |
| BR-09 và BR-10 | Admin duy nhất bị chặn yêu cầu xóa. Teacher còn lớp hoạt động bị chặn yêu cầu xóa |

Ảnh hiện được lưu trong PostgreSQL cục bộ. Triển khai cloud cần adapter object storage, HTTPS và cấu hình SMTP/Google của nhóm. Nhật ký chỉ hiện trong thời hạn 180 ngày ở API. Tác vụ dọn nhật ký dùng quyền quản trị CSDL theo `roles.sql` của gói triển khai.
