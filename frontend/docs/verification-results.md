# Kết quả kiểm chứng thực tế — 09/12/2026

## Rà soát BF-02 theo FE_RULES — 10/12/2026

| Kiểm tra | Kết quả |
|---|---|
| Vitest | 126/126 test đạt. Có kiểm tra phản hồi bài phát âm mẫu qua mock gateway, lỗi tải trò chơi và thử lại. |
| HTTP mẫu | Fixture v0.3 yêu cầu phản hồi được inject từ test. Tài liệu và bản chạy dùng gateway demo trong khi chờ hợp đồng API chính thức. |
| Lint, build, kiến trúc | Đạt. Architecture check giữ nguyên, gồm 60 Page và 18 thư mục dành sẵn. |
| Microsoft Edge ở 360 px và 1280 px | S07, S09, S12, S24, S52 và S55 không tràn ngang. S09 tắt hoạt ảnh nét khi bật giảm chuyển động. Không phát sinh request REST từ bản demo. |
| Luyện viết trên Edge | Trong phiên viewport cố định, đi từ bảng Kana đến luyện viết, hoàn thành chữ あ và thấy mức 1/5 ở Tiến độ. Edge đọc được audio mẫu và kiểm tra 51 nét tham chiếu. |

## Kiểm tra sau đợt cập nhật UI/UX

| Kiểm tra | Kết quả |
|---|---|
| Build, lint | PASS |
| Vitest | 100 test PASS, gồm hai kiểm tra mới cho S06 và S21. |
| Chrome, Edge | PASS cho các màn và thao tác đại diện ở 360, 390, 768, 1024 và 1440 px. Xem [UI review](ui-review.md). |
| Kiến trúc source | PASS khi kiểm các module và 127 tệp baseline còn hiện diện. Kiểm tra baseline đầy đủ dừng do 913 đường dẫn V1/V2 đã vắng mặt trước đợt cập nhật. |
| Local preview | HTTP 200 tại `http://127.0.0.1:5175/`. |

## Kết quả bản V3 trước cập nhật UI/UX

| Check | Kết quả | Bằng chứng |
|---|---|---|
| npm install | PASS | 244 packages audited;0 vulnerabilities trong lần cài |
| npm run build | PASS | Vite8.4.2;159 modules;JS471.50kB/gzip142.49kB;CSS13.48kB |
| npm run lint | PASS | eslint . exit0 |
| npm run test | PASS | 3 files;98 tests; mockFlows28 + screens67 + reviewFixes3 |
| Route/Page render | PASS trong jsdom |60Page +7integration tests; không đồng nghĩa browser E2E |
| Architecture | PASS |60Page,67unit,7dialog,18reserved,131source modules,434relative imports |
| Boundaries | PASS |0circular,0cross-feature deep import,0fixture import UI,0TypeScript source |
| Preservation | PASS |1040tệp baseline SHA256 giữ nguyên; không ghi ngoài V3 |
| Local preview HTTP | PASS |Invoke-WebRequest http://127.0.0.1:5175/ →200 |
| Browser/5viewport | UNVERIFIED |CUA browser host unavailable; native control bị dừng do URL không xác định đủ tin cậy |
| Production API/auth/recognition/media | Chưa triển khai theo scope |Không có backend hoặc service thật |
| User approval | Chưa có |Chờ review sản phẩm và OPEN |

Lần test bổ sung đầu tiên97PASS/1FAIL do tên method sai trong test (importDictionary thay vì importData); sửa caller test và chạy lại98PASS. Sau chỉnh title UTF8 và aria-controls/menu desktop chạy lại build/lint/tests. Không che lần fail hoặc dùng kết quả trước sửa thay kết quả cuối.

HTTP200 xác nhận phục vụ HTML, không chứng minh render browser. Dev server thuộc phiên được dừng khi bàn giao; chạy lại bằng README. Không deploy/commit/push. Baseline/source evidence và route/component catalog nằm cùng docs.

## Ponytail5.3.3

| Item | Kết quả | Bằng chứng / giới hạn |
|---|---|---|
| Installed/enabled | PASS |Skill catalog hiện tại trỏ cache/ponytail/ponytail/5.3.3; kiểm tra cài đặt/plugin ở bước đầu |
| SessionStart trusted/active | PASS |Saved trust hash và hook definition đã kiểm tra ở bước đầu; mode instruction được inject |
| UserPromptSubmit trusted/active | PASS cho cấu hình |Saved trust hash/definition đã kiểm tra; thực thi từng prompt UNVERIFIED vì không có log tương quan |
| SubagentStart trusted/active | PASS cho cấu hình |Saved trust hash/definition; thực thi UNVERIFIED vì không khởi tạo subagent để thử |
| Automatic activation | PASS |Developer message PONYTAIL MODE ACTIVE — level: full tự xuất hiện trong session trước invoke skill |
| SessionStart successful | PASS cho hiệu ứng kích hoạt; exit log UNVERIFIED |Mode full được inject; không có exit-code log riêng để khẳng định process |
| Current operating mode | PASS |full, tồn tại suốt session |
| All skills discoverable | PASS |ponytail, audit, debt, gain, help, review xuất hiện catalog và SKILL.md đọc được |
| VS Code extension operational | PASS trong session hiện tại |Mode instruction và coding/review rules được áp dụng; không chứng nhận mọi session tương lai |

Có thể dùng Ponytail tự động cho phát triển V3 trong session hiện tại mà không nhắc skill mỗi prompt. Không reinstall, không sửa config, không manual invoke trước kiểm tra tự kích hoạt. Tự động ở session mới còn tùy plugin enabled/trust/runtime; không suy ra hook runtime khác đã chạy từ saved trust.

