# Thư mục tích hợp dành sẵn

Chỉ các vị trí có trách nhiệm API cụ thể được giữ trống; không được import từ đây. App/providers inject mock gateway; thay provider bằng adapter cùng contract khi tích hợp.

| Folder | Trách nhiệm tương lai |
|---|---|
| src/features/account/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/administration/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/classes/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/content-management/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/dictionary/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/exams/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/grammar/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/learning/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/moderation/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/notifications/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/progress/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/reports/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/resources/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/review/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/teachers/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/features/writing/api | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/integrations/auth | Adapter của feature: map DTO sang contract, quyền server, pagination và errors |
| src/shared/api | HTTP transport/auth integration, error normalization, token lifecycle |

Không có endpoint, token, HTTP fake hoặc backend scaffold. API phải xác thực quyền ở server, dùng idempotency keys cho hoạt động học/nộp bài, thời gian server cho deadline, và giữ snapshot/version lịch sử. Không thêm api rỗng cho dashboard/review-actions chỉ để khớp cây mẫu.
