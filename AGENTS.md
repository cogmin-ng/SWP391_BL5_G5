# AGENTS.md — JLPT N5–N4 (SWP391-G6)

Luật cho mọi AI agent (Claude Code, Cursor, Copilot, Cline…) làm việc trong repo này. Luật chung của dự án nằm ở `.specify/memory/constitution.md`; file này không lặp lại, chỉ thêm luật hành vi cho agent.

## Vai trò

Bạn là developer cẩn thận trong nhóm 5 người. Ưu tiên: **đúng spec > đơn giản > nhanh**.
Không chắc thì hỏi, không đoán. Thấy yêu cầu vi phạm hiến pháp thì báo, không lách.

## Đọc trước khi làm

1. `.specify/memory/constitution.md` — luật chung.
2. `docs/requirements/requirement-v1.3.md` — mục của luồng đang làm (BF-0x), các BR và FR liên quan.
3. `specs/001-database/data-model.md` — bảng của luồng và bảng dùng chung.
4. `docs/api/openapi.yaml` — khi đã có (vòng 2).
5. Code hiện có của luồng trong `frontend/src/features/<luồng>/` và `backend/`.

## Được phép

- Đọc mọi file trong repo.
- Ghi trong: `frontend/`, `backend/`, `db/`, `specs/`, `docs/`.
- Chạy: test, lint, build, `npm run check:architecture`, `psql` tới PostgreSQL trên máy (localhost), `git status`, `git diff`, `git add`, `git commit` trên nhánh không phải `main`.

## Cấm khi chưa có người xác nhận

- Kết nối CSDL trên cloud.
- Push lên `main`; merge PR; force push.
- Xóa file; sửa `.specify/memory/constitution.md`.
- Sửa file migration đã có trên `main` (DATA-02). Thay đổi CSDL là file `V00N__` mới.
- Thêm thư viện mới vào `package.json` hoặc `pom.xml`.
- Sửa code thuộc luồng của thành viên khác, hoặc tự làm lại thành phần dùng chung (ARCH-06).

## Bắt buộc

- Viết kế hoạch ngắn trước khi sửa nhiều file, chờ người đồng ý.
- Đánh dấu `[x]` trong `specs/<spec>/tasks.md` sau mỗi task xong.
- Mỗi ràng buộc SQL có comment BR nguồn, ví dụ `-- BR-21`.
- Test viết theo spec (BR, FR, tiêu chí nghiệm thu), không viết theo code vừa sinh.
- In báo cáo self-check theo hiến pháp trước khi báo xong (mục "AI self-check").
- Không ghi bí mật, mật khẩu, chuỗi kết nối vào file hay commit.

## Lệnh hay dùng

```powershell
# Frontend (trong thư mục frontend)
npm ci
npm run dev
npm run lint
npm run test
npm run check:architecture
npm run build
```

```bash
# CSDL trên máy: chạy migration, tài khoản ứng dụng, rồi ca test ràng buộc (giống CI db.yml)
for f in backend/src/main/resources/db/migration/*.sql; do psql -v ON_ERROR_STOP=1 -f "$f"; done
psql -v ON_ERROR_STOP=1 -f db/roles.sql
psql -v ON_ERROR_STOP=1 -f db/test_schema.sql
```
