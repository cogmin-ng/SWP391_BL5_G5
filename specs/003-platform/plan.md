# Kế hoạch triển khai phase 1

1. Tái sử dụng schema và seed V001/V002. Thêm migration tăng dần cho dữ liệu mà schema gốc còn thiếu. Chạy trên PostgreSQL 16 và không sinh DDL từ Java.
2. Mô tả các endpoint trong fragment OpenAPI theo luồng trước khi viết controller. Hợp nhất vào hợp đồng Swagger tại docs/api/openapi.yaml.
3. Dùng profile platform để kết nối PostgreSQL và bật các feature. Giữ profile mặc định cho demo Kana. Spring kiểm tra phiên, vai trò, quyền theo bản ghi và cập nhật trạng thái bằng giao dịch.
4. Dùng điều hướng theo vai trò trong app React. Mỗi feature có API gateway và CSS Module riêng. Các luồng học, đề và lớp chia sẻ bản ghi tiến độ thông qua dịch vụ và schema.
5. Kiểm tra migration và luồng theo vai trò trên database local, API đã công bố, lint/build/test/architecture, và các màn hình trên trình duyệt. Ghi lại các phụ thuộc dịch vụ ngoài và ca chưa xác minh.
