# Luồng và quyền

| BF | Luồng mock đã nối | Luồng thay thế/cổng chính | Kiểm chứng |
|---|---|---|---|
| BF-01 | Đăng ký → onboarding; login/Google mock; OTP reset; settings; notifications; duyệt Teacher; staff/audit | 5 lần sai khóa15 phút; OTP10 phút; đổi mật khẩu bắt buộc; pending deletion30 ngày; last Admin; suspended Teacher | mockFlows + screens |
| BF-02 | Kana/kanji/từ → viết trace/recall → kết quả; review → quiz → kết quả; grammar → exercises → progress | Guest không ghi; idempotent activity; XP cap; Leitner/mastery; thiếu audio/câu; từng chữ từ nhiều ký tự | mockFlows + screens |
| BF-03 | Tra cứu → chi tiết → topic; CM sửa/import → history; report nội dung | search/filter; protected fields; N5 precedence; duplicate report; guest word gate | mockFlows + reviewFixes |
| BF-04 | CM question/group → exam draft/publish; grammar version; Learner exam → sections → result/history; moderation | timed snapshot; resume; abandon; hidden/removed; clone reject; nguyên nhóm; reduced only | mockFlows + screens |
| BF-05 | Teacher tạo lớp → Learner join consent → giao bài → học/nộp → gradebook/export | 50 thành viên; blocked; own class; generated exam private; late/MISSED; archive; suspend/restore; hidden grammar | mockFlows + screens |

Route policy ở src/app/router.jsx và điều hướng theo vai trò ở app/config/navigation.js. Teacher dùng không gian giảng dạy, Learner dùng không gian tự học. Hai vai trò dùng chung hồ sơ và thông báo. S57–63 là dialog có context và callback, không dùng đường dẫn độc lập.

RTL dựng tất cả Page với tham số thật, kiểm tra auth/role/pending deletion/forced password và tương tác chọn lọc; không thay thế E2E toàn bộ 81 UC. Chưa nghiệm thu back/refresh/deep-link trên server production, pointer/touch thật, browser viewport hay external service.
