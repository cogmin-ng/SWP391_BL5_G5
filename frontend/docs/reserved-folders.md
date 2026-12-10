# Thư mục tích hợp và API

Các API folder của BF-04 và `src/shared/api` hiện có implementation. Những folder khác trong bảng vẫn dành sẵn; chưa import hoặc triển khai khi chưa có contract.

| Folder | Trách nhiệm tương lai |
|---|---|
| src/features/account/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/administration/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/classes/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/content-management/api | Đang dùng: endpoint services cho question, group và exam; DTO chưa rõ được gateway đánh dấu blocked |
| src/features/dictionary/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/exams/api | Đang dùng: endpoint services; UI mapping còn blocked khi thiếu response schema |
| src/features/grammar/api | Đang dùng: endpoint services cho grammar version và exercise |
| src/features/learning/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/moderation/api | Đang dùng: review queue và review endpoint service; queue DTO còn blocked |
| src/features/notifications/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/progress/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/reports/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/resources/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/review/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/teachers/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/writing/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/integrations/auth | Dành sẵn đến khi auth provider được thống nhất |
| src/shared/api | Đang dùng: HTTP transport và lỗi an toàn; không lưu token hoặc quyết định refresh policy |

API gateway được inject tại `app/providers.jsx`, mặc định mock. API mode không fallback sang mock; auth provider chưa được nối nên request cần Bearer token sẽ dừng rõ ràng. API service trả JSON thô, không tự dựng DTO chưa có schema. Backend vẫn phải xác thực quyền, xử lý idempotency/timer và giữ snapshot/version lịch sử. Không thêm api rỗng cho dashboard/review-actions chỉ để khớp cây mẫu.
