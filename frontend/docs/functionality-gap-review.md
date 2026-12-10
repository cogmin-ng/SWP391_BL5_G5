# Khoảng trống và quyết định còn mở

UI/mock đã triển khai. BF-04 API gateway và các service đã được bổ sung; API chưa nghiệm thu end-to-end do Backend/auth và contract gaps.

## BF-04 API readiness

Mock mode vẫn là mặc định và các mock fixtures/scenarios/implementations được giữ nguyên. API mode có transport và feature services theo endpoint trong `API_SPEC_BF04_Updated.md`; lỗi API không chuyển sang mock. Auth chưa được tích hợp nên request có quyền bảo vệ cần auth provider thật. Không tuyên bố API mode đã nghiệm thu end-to-end.

API gateway đang gọi những thao tác có request mapping rõ: tạo lượt thi (Idempotency-Key), lưu đáp án, bỏ lượt, publish/archive/delete exam hoặc grammar version, và moderation hide/take-down/restore với reason. Các API service giữ response JSON nguyên dạng; không dựng DTO suy đoán.

Các trạng thái `BLOCKED / NEEDS_CONFIRMATION`:

- Danh sách/chi tiết CMS, exam, attempt, result/history và review queue: response schema chưa đủ để ánh xạ sang UI contracts.
- Lưu grammar: chưa chốt request/response phối hợp study item, grammar version, examples và exercises; chưa rõ version number.
- Question/group/exam editing: chưa đủ enum/schema cho section, question type, option numbering, media keys, section ordering và response IDs.
- Submit timed section: `sectionCode` enum chưa có; timeout, timer response đầy đủ và idempotency behavior qua reload cần xác nhận. Đồng hồ API chưa nối vì GET attempt DTO chưa đủ schema.
- Bắt đầu đề từ bài giao: ngoài BF-04; API mode chặn vì request `/exam-attempts` đã nêu không có `assignment_id`.
- Review: request có `review_note`, nhưng UI hiện không thu ghi chú.
- BF-02 grammar `POST /practice-attempts`: cần chốt liệu request gửi đáp án để server chấm hay `is_passed`. BF-04 exam practice dùng `POST /exam-attempts/{attemptId}/submit` theo mục 2.14.3.
- Learner grammar exercise và mastery thuộc BF-02, cố ý không nối trong phạm vi này.

Phạm vi nguồn: 73 FR,81 UC,67 UI unit,57 nhóm component. Test suite là mẫu rủi ro và route rendering, không có chứng nhận phủ từng nhánh của toàn bộ 73 FR/81 UC. Mỗi UC gắn màn hình trong screen specification; tra UI ID ở screen-coverage.md, luồng ở screen-flow-review.md. Chưa có nghiệm thu nghiệp vụ hoặc browser E2E đầy đủ.

| OPEN | Chủ đề nguồn | Hành vi V3 / giới hạn |
|---|---|---|
| OPEN-01 · Đã chốt | Guest xem chi tiết từ vựng | Khi mở chi tiết từ, Guest được chuyển đến Đăng nhập và quay lại từ đó sau khi đăng nhập thành công. |
| OPEN-02 | Quyền công khai trang nguồn và giấy phép | Credits công khai để xem nguồn; chưa được duyệt chính sách. |
| OPEN-03 | Cấu trúc đề JLPT đầy đủ | Chỉ đề rút gọn; chặn publish full. |
| OPEN-04 | Nộp lại đơn Teacher sau khi rút | Sau rút không mở nộp lại; rejected có thể nộp lại. |
| OPEN-05 | Thời lượng chế độ Thử thách | Thử thách có thông báo thiếu thời lượng; không bịa timer. |
| OPEN-06 | Tiến độ từng chữ khi luyện viết cả từ | Luyện tuần tự từng chữ; không tự quy đổi word mastery. |
| OPEN-07 | Quiz không đủ câu hoặc phương án hợp lệ | Chặn bắt đầu nếu không đủ câu/phương án; không bù câu giả. |
| OPEN-08 | Tỷ lệ thuộc khi mẫu số bằng 0 | Hiển thị 0 khi mẫu số 0; cần duyệt cách diễn đạt. |
| OPEN-09 | Bài nghe phân biệt âm liên kết tiến độ/XP | Audio thiếu → unavailable; không cộng tiến độ/XP. |
| OPEN-10 | Điểm và cơ chế điều khiển đấu nhóm | Setup/projection team2–5; không bịa scoring/winner. |
| OPEN-11 | Điểm cao nhất giữa hai chế độ đề | History giữ mode; chỉ số tổng cần chủ sản phẩm duyệt. |
| OPEN-12 | Số câu yêu cầu khi phải lấy nguyên nhóm | Sinh nguyên nhóm với số câu chính xác hoặc báo thiếu. |
| OPEN-13 | Đếm mục mới thuộc khi đã thuộc rồi tụt mức | Theo activity/mastery mock; semantics KPI cần duyệt. |
| OPEN-14 | Định nghĩa người học hoạt động mỗi ngày | Metric hoạt động dựa activity seed; chưa phải analytics server. |
| OPEN-15 | Cửa sổ sắp hết hạn trong ứng dụng | Chưa chốt cửa sổ thông báo sắp hạn production. |
| OPEN-16 | Spike chấm nét và phương án dự phòng | Canvas/pointer + kết quả deterministic; chưa nhận dạng nét. |
| OPEN-17 | Xóa dữ liệu theo từng trường và ẩn danh | Xóa/ẩn danh là mock memory; chưa chứng minh chính sách server. |
| OPEN-18 | Teacher sửa hồ sơ công khai sau khi được duyệt | Hồ sơ công khai giới hạn field; cần chốt quyền sửa. |
| OPEN-19 · Đã chốt | Phiên xác thực sau đăng ký | Đăng ký thành công chuyển về Đăng nhập kèm thông báo. Phiên bắt đầu khi người dùng đăng nhập. |
| OPEN-20 | Learner/Teacher đọc tài nguyên tham khảo | Nguồn/tài nguyên giới hạn quyền theo đề xuất; cần duyệt. |
| OPEN-21 | Hợp đồng trường form và dữ liệu còn ở mức đề xuất | JSDoc contract là prototype; chưa ký DTO/API. |
| OPEN-22 | Route và ngữ cảnh modal chưa phải hợp đồng router cuối | Router/context triển khai đề xuất; chưa hợp đồng URL cuối. |
| OPEN-23 | Token còn thiếu và kiểm tra thị giác chưa hoàn tất | Token đã ánh xạ; browser/font/contrast chưa nghiệm thu. |
| OPEN-24 | Quyền sở hữu các nhóm component liên feature | Quyền sở hữu component được ghi component-map. |
| OPEN-25 | Bộ ngữ pháp không còn mục hợp lệ sau khi gỡ | Lọc grammar bị gỡ; tập rỗng không tự SUBMITTED. |
| OPEN-26 | Khôi phục ngữ pháp sau khi bài giao đã hoàn thành | Không tự mở lại bài đã hoàn thành khi restore. |
| OPEN-27 | Nhân bản đề chứa câu/nhóm bị gỡ | Chặn clone đề có câu/nhóm gỡ; không tự thay câu. |

Ưu tiên còn lại: cung cấp audio/nguồn ảnh/đường nét được cấp phép; spike chấm nét; quyết định OPEN; review thị giác5 viewport; keyboard/touch/screen-reader browser; kiểm đầy đủ từng UC/FR với PO. Frontend tiếp theo: adapter API, DTO/error mapping, auth provider, async race/network/retry và persistence theo server. Backend: quyền server, OAuth/OTP/email, deletion policy, media validation, snapshot/timer/idempotency, import transaction, audit, moderation và analytics. Không coi những phần này là lỗi đã hoàn thành production.

Danh sách đối chiếu từng mã nguồn: [73 FR và81 UC](requirement-traceability.md). Mapping này là inventory/cross-reference; trạng thái partial không là chứng nhận hoàn tất từng nhánh.
