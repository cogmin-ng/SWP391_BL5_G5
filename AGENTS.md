# Cách làm việc trong SWP391_Fall26

Hướng dẫn này được chuyển thể từ các quy trình phát triển, gỡ lỗi và rà soát mã của ClaudeKit Engineer, áp dụng trong dự án này.

## Tìm hiểu và lập kế hoạch

- Trước khi sửa, đọc `README.md`, tài liệu liên quan và mã thực sự xử lý luồng cần thay đổi, nếu có. Tìm câu trả lời trong dự án trước khi hỏi. Khi cần người dùng quyết định, nêu lựa chọn, bằng chứng và hệ quả cụ thể.
- Với việc nhỏ, xử lý trực tiếp khi yêu cầu đã rõ. Với thay đổi lớn hoặc liên quan nhiều phần, xác định tiêu chí hoàn thành, chia theo giai đoạn và ghi cách kiểm tra từng giai đoạn. Dùng quy ước sẵn có của dự án nếu cần lưu kế hoạch.

## Thực hiện

- Với lỗi, dùng ca tái hiện, kết quả kiểm thử, log hoặc luồng gọi để xác định nguyên nhân trước khi sửa. Với refactor, xác định hành vi mà người dùng và các bên gọi đang dựa vào.
- Giữ thay đổi đúng phạm vi, dùng lại cấu trúc, tiện ích và quy ước hiện có. Tôn trọng các quyết định của người dùng và duy trì tính tương thích của API, schema và cấu hình trừ khi yêu cầu thay đổi chúng.
- Khi chia việc song song, giao các phần độc lập với phạm vi rõ ràng và rà soát kết quả sau khi tích hợp.

## Kiểm chứng và bàn giao

- Chạy kiểm tra sát phần đã sửa trước. Khi ảnh hưởng đến nhiều mô-đun hoặc hợp đồng dùng chung, kiểm tra thêm các luồng phụ thuộc và chạy lint, kiểm tra kiểu, build hoặc kiểm thử tích hợp nếu phù hợp.
- Rà lại thay đổi theo tiêu chí hoàn thành, các trường hợp lỗi, dữ liệu cũ và nguy cơ hồi quy có liên quan. Dựa vào bằng chứng từ mã hoặc kiểm thử khi đánh giá phát hiện trong review.
- Cập nhật tài liệu liên quan khi hành vi, cách sử dụng, cách thiết lập hoặc kiến trúc thay đổi. Khi bàn giao, nêu kết quả, các kiểm tra đã chạy và phần còn chưa xác minh.
