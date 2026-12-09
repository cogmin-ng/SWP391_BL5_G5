# Ponytail review/audit — Prototype V3

Phạm vi khi rà soát gồm mã nguồn, dữ liệu mô phỏng, bộ kiểm thử, cấu hình và tài liệu trong thư mục hiện có tên `UI_UX/frontend`.

| Phát hiện đã xác nhận | Xử lý | Bằng chứng |
|---|---|---|
| Read action phát revision gây fetch vòng lặp | Phân biệt readSet, bổ sung pronunciationData/teacherSummary | Render suite và gateway tests |
| Nộp lại section từ UI cũ có thể chuyển tiếp phần kế | expectedSection và conflict trước mutate | reviewFixes.test.js |
| Auto-expire không thông báo session XP | reconcile phát thay đổi khi thật sự chuyển trạng thái | exam flow tests |
| Hoàn thành đề chưa cập nhật streak | Dùng chung updateStreak | model/flow regression |
| Quiz luôn có đáp án index 0 | Xoay vị trí deterministic | quiz integration |
| Import JSON sai kiểu làm batch crash | Kiểm tra kiểu và parse boundary trước mutate | reviewFixes.test.js |
| Thêm question vào group đã khóa có thể mutate trước validation | Kiểm tra lock trước tạo question | content.js inspection |
| CSV formula injection | Escape leading whitespace + = + @ - | GradebookPage inspection |
| Shared content bị hardcode trong JSX | Snapshot từ group gateway | ExamSessionPage / exams.js |
| Nút collection không phù hợp question editor | allowCollection false | ExerciseEditor / QuestionEditor |

Chấp nhận: native controls, một DialogFrame, một gateway/store memory, compose nhóm nhỏ ngay trong Page; không thêm UI framework, state manager, repository layer hoặc API giả. Loại bỏ export model rỗng và api không có trách nhiệm.

Từ chối đơn giản hóa: gộp 60 Page thành một placeholder, bỏ quyền trong mock, bỏ confirmation/pending-deletion gate, giả listening hoạt động, tự chốt OPEN hoặc công thức điểm đấu nhóm; các cách này trái nguồn.

Rủi ro còn lại: chữ viết chấm deterministic, media chưa cung cấp, mock state mất khi reload, quyền frontend không bảo mật production. Browser visual/responsive bị chặn bởi browser host unavailable; không suy ra PASS từ CSS. Không có security penetration test hoặc thiết bị thật. Architecture script kiểm tra import layer, cycle, reserved imports, JS-only, số Page và SHA256 bảo toàn nguồn. Kết quả cuối xem verification-results.md.

