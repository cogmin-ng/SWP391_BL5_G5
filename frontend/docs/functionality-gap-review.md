# Khoảng trống và quyết định còn mở

UI/mock đã triển khai; production integration chưa triển khai; người dùng chưa duyệt.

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
| OPEN-16 | Spike chấm nét và phương án dự phòng | Đã chấm bằng đường nét KanjiVG trong trình duyệt. Đã thử 51 nét mẫu trên 10 kana và 10 kanji, cùng các nét vẽ ngược. Cần hiệu chỉnh với nét viết tự nhiên trên chuột, cảm ứng và bút. |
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

Ưu tiên còn lại gồm audio từ vựng và bài phát âm cho demo, hiệu chỉnh chấm nét với người dùng, các quyết định OPEN và nghiệm thu từng UC/FR. Hợp đồng HTTP v0.3 được mô phỏng trong fixture kiểm thử BF-02. Bản chạy ứng dụng dùng mock gateway. Cần phê duyệt DTO và chính sách xác thực trước khi triển khai adapter vào các thư mục API/auth dành sẵn.

Danh sách đối chiếu từng mã nguồn: [73 FR và81 UC](requirement-traceability.md). Mapping này là inventory/cross-reference; trạng thái partial không là chứng nhận hoàn tất từng nhánh.
