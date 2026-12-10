@AGENTS.md
@.specify/memory/constitution.md

# CLAUDE.md — bộ nhớ dự án

## Dự án

Ứng dụng web học tiếng Nhật JLPT N5–N4 cho người Việt (SWP391-G6), nhóm 5 người, mỗi người một luồng nghiệp vụ.
Requirement: `docs/requirements/requirement-v1.3.md` (đã đóng băng; đổi phải tăng phiên bản).

| Luồng | Nội dung |
|---|---|
| BF-01 | Tài khoản và quản trị |
| BF-02 | Kana, luyện viết và ôn tập |
| BF-03 | Kanji, từ vựng và báo lỗi |
| BF-04 | Ngữ pháp và đề JLPT |
| BF-05 | Giáo viên và lớp học |

## Cấu trúc repo

```
.specify/memory/constitution.md   hiến pháp
AGENTS.md, CLAUDE.md              luật và bộ nhớ cho agent
docs/requirements/                requirement v1.3
docs/api/openapi.yaml             hợp đồng API (vòng 2, chưa có)
specs/001-database/               spec CSDL: data-model.md, deploy.md, erd/
backend/src/main/resources/db/migration/   V001__init.sql (25 bảng), V002__seed_kana.sql
db/roles.sql, db/test_schema.sql  tài khoản ứng dụng; ca test ràng buộc
frontend/                         React + Vite, chạy mock hoặc API (VITE_DATA_MODE)
.github/workflows/                ci.yml (frontend), db.yml (CSDL)
```

## Tiến độ

| Vòng | Trạng thái |
|---|---|
| 0. Requirement v1.3 | Xong, đóng băng |
| 1. Hiến pháp, AGENTS.md, CLAUDE.md | Xong: hiến pháp 1.0.0, merge qua PR #4 |
| 1. CSDL (`specs/001-database`) | Xong thiết kế; migration và 107 ca test ràng buộc chạy PASS trên máy. Chưa deploy |
| 2. OpenAPI chung 5 luồng | Tiếp theo |
| 3. Khung backend Spring Boot | Sau OpenAPI |
| 4. Từng luồng: backend + nối FE | Sau khung backend |
| Frontend prototype (mock) | Có trên `main`, giữ lại; nối API theo OpenAPI khi có |

## Quyết định

- 09/12/2026: PostgreSQL 16, stack React + Java Spring Boot, cloud đề xuất Azure for Students.
- 10/12/2026: Tên sản phẩm là **Komorebi**.

## Đề xuất (chờ nhóm chốt)

- 10/12/2026: Nền chung là `main`: frontend hiện có + gói CSDL `specs/001-database`.
- 10/12/2026: Giữ frontend prototype trên `main` (test đủ 5 luồng); chỉ sửa lớp `features/*/api` cho khớp OpenAPI.
- 10/12/2026: Chưa deploy CSDL; hoàn thiện spec, OpenAPI và khung backend trước.

## Câu hỏi mở (đã có đề xuất, chờ nhóm chốt)

- Nhánh: đề xuất **không dùng `develop`**. PR thẳng vào `main`; người merge kiểm approve trên GitHub và CI xanh (GIT-01, GIT-02). Trước mỗi buổi trình bày, gắn tag (ví dụ `demo-2026-12-10`) để luôn có bản demo ổn định. Lý do: nhóm 5 người, đã có CI ở mỗi PR; thêm `develop` là thêm một bước merge mà không thêm lớp kiểm nào.
- ID trong API: đề xuất **trả về dạng chuỗi** (ENG-04). CSDL vẫn là `BIGINT`; OpenAPI khai `type: string`; backend Spring Boot chuyển `Long` sang chuỗi khi trả JSON. Lý do: frontend đã dùng ID chuỗi (mock, BF-04 kiểm `exam_attempt_id` phải là chuỗi, BF-03); JavaScript làm tròn số lớn hơn 2^53.

## Bài học

- Dựng giao diện bằng mock trước khi chốt CSDL và API làm mỗi luồng tự đặt hợp đồng riêng. Từ giờ CORE (CSDL, API) chốt trước, SHELL (giao diện) bám theo.
- <ghi thêm sau mỗi lần agent làm sai vì thiếu ngữ cảnh>
