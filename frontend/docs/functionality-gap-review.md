# Phạm vi frontend và API phase 1

| Phạm vi | Đã có trong profile platform |
| --- | --- |
| BF-01 | Đăng ký, đăng nhập bằng mật khẩu, đổi mật khẩu, tài khoản quản trị, hồ sơ và mục tiêu, OTP qua SMTP, xuất dữ liệu, xóa và hủy xóa, góp ý, thông báo và nhật ký. |
| BF-02 | Tra Kana, nghe phát âm, tô và chấm nét, nhớ viết, thử thách, nghe rồi viết, viết từ, quiz 5/10/20, hàng đợi Leitner, thống kê, streak, XP và huy hiệu. Âm ghép xuất hiện trong bảng và quiz. |
| BF-03 | Tra Kanji/từ, lọc cấp và chủ đề, hồ sơ mục, nhập CSV/JSON, lịch sử sửa, báo lỗi nội dung và xử lý theo vai trò. |
| BF-04 | Soạn phiên bản ngữ pháp, bài tập, câu hỏi, nhóm và đề. Admin đánh dấu đã kiểm, gỡ và khôi phục. Learner làm đề Luyện hoặc Thi thử, lưu câu, tiếp tục lượt, xem điểm và đáp án. |
| BF-05 | Nộp và duyệt đơn giáo viên, hồ sơ công khai, mở lớp, mã tham gia, giao bài và sinh đề riêng, báo cáo nộp bài, nhận xét, CSV và máy chiếu đấu nhóm. |
| F9 | Phát âm, bài nghe phân biệt, trò chơi 5 thẻ Kana dùng cùng API chấm quiz, tài nguyên tham khảo và trang ghi nguồn, giấy phép. |

## Điều kiện để nghiệm thu toàn bộ

- Từ điển hiện có 42 Kanji, 40 từ và 2 bài ngữ pháp soạn mẫu. Hai bảng Kana đủ theo seed. Nhóm cần nạp và rà soát danh mục từ, Kanji, ngữ pháp N5–N4 đã chốt. Ba đề rút gọn là bộ luyện tập tự soạn để kiểm thử.
- Có thể soạn đề đầy đủ. Chỉ bật đăng khi có số câu từng phần đã chốt trong Phụ lục A. Cấu hình `KOMOREBI_EXAM_N5_FULL_COUNTS` và `KOMOREBI_EXAM_N4_FULL_COUNTS` dùng ba số nguyên phân cách bằng dấu phẩy theo thứ tự từ vựng, ngữ pháp/đọc và nghe.
- Đăng nhập Google thật cần Google Client ID và origin được đăng ký. OTP đã thử với SMTP cục bộ. Email thật và nhắc hạn qua nhà cung cấp cần cấu hình. Ảnh đại diện và file MP3, PNG/JPG do biên tập viên tải lên được kiểm định dạng và lưu trong PostgreSQL ở bản local. Tích hợp object storage cloud chưa bàn giao.
- Chạy local qua loopback HTTP cho buổi demo. Triển khai Azure, HTTPS, quyền DB cloud, backup, object storage và kiểm thử 1.000 người dùng cần nghiệm thu riêng. GitHub Actions có workflow kiểm tra code và PostgreSQL, trạng thái trên GitHub phụ thuộc repo được push.
- Thiết bị cảm ứng, Safari và các phối hợp vai trò chưa được kiểm tay toàn bộ. Kiểm thử tự động và kịch bản đã chạy được ghi trong ghi chú từng luồng.

[Xem OpenAPI](../../docs/api/openapi.yaml) · [Xem ca nghiệm thu phase 1](../../specs/003-platform/spec.md)
