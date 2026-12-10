# Hiến pháp dự án — Ứng dụng học tiếng Nhật JLPT N5–N4 (SWP391-G6)

**Phiên bản:** 1.0.0 · **Ngày:** 10/12/2026 · **Trạng thái:** Có hiệu lực từ khi PR #4 được merge vào `main` (10/12/2026).
**Nguồn:** `docs/requirements/requirement-v1.3.md`, yêu cầu của giảng viên, playbook "Spec-Driven & Agent-Driven Development" (chương 13–14).

Hiến pháp chỉ giữ luật áp cho **mọi** tính năng, mọi bảng, mọi API. Quy tắc riêng của một luồng (BR-13 Leitner, BR-14 chấm nét, BR-25 thang điểm, BR-30 lớp 50 người, BR-04 khóa 15 phút, BR-27 phiên bản ngữ pháp…) nằm trong spec của luồng đó.

Mỗi luật có mã, viết dạng PHẢI / KHÔNG ĐƯỢC, kèm cách kiểm. Cột "Cách kiểm" ghi rõ khi việc kiểm tự động chưa có.

- **Lớp 1, luật cứng:** vi phạm thì CI fail hoặc PR không được merge. Không có ngoại lệ.
- **Lớp 2, kiến trúc:** muốn ngoại lệ phải được nhóm duyệt trong PR và ghi vào mục Quyết định của `CLAUDE.md`.
- **Lớp 3, chuẩn kỹ thuật:** được lệch nếu ghi lý do ngay tại chỗ lệch (comment hoặc mô tả PR).

---

## Lớp 1 — Luật cứng

| Mã | Luật | Cách kiểm |
|---|---|---|
| DATA-01 | **DB first.** File SQL trong `backend/src/main/resources/db/migration/` là nguồn sự thật của CSDL. Code PHẢI sinh từ CSDL. KHÔNG ĐƯỢC sinh hay sửa CSDL từ code: `spring.jpa.hibernate.ddl-auto` chỉ được là `validate` hoặc `none`. | CI `db.yml` chạy migration; review `application.yml` |
| DATA-02 | File migration đã merge vào `main` KHÔNG ĐƯỢC sửa. Mỗi thay đổi là một file mới `V00N__<mô_tả>.sql`, đi kèm cập nhật `specs/001-database/data-model.md` trong cùng PR. | Review PR |
| DATA-03 | Mỗi quy tắc nghiệp vụ có ràng buộc ở cột "CSDL / View" trong `data-model.md` mục 6 PHẢI có ít nhất một ca trong `db/test_schema.sql`. | CI `db.yml` |
| API-01 | **API first.** Mọi endpoint PHẢI có trong `docs/api/openapi.yaml` trước khi code. KHÔNG ĐƯỢC có endpoint nằm ngoài OpenAPI (NFR-07). | Review PR. CI kiểm tự động thêm ở vòng 2 (OpenAPI) |
| SEC-01 | Bí mật (mật khẩu CSDL, khóa API, chuỗi kết nối, token) KHÔNG ĐƯỢC nằm trong repo. Chỉ nằm trong GitHub Secrets hoặc biến môi trường (NFR-04). | Review PR; quét bí mật trước khi commit |
| SEC-02 | Chỉ chạy HTTPS ở môi trường deploy. Mật khẩu băm bcrypt. Access token hết hạn ngắn (NFR-02). | Test backend; kiểm cấu hình cloud |
| SEC-03 | **Kiểm quyền theo bản ghi:** người học chỉ thấy dữ liệu của mình; Teacher chỉ thấy học viên lớp mình; chỉ Admin gỡ và khôi phục nội dung. Mỗi API có ca test không token và ca test truy cập dữ liệu người khác (NFR-02). | Test backend |
| SEC-04 | KHÔNG ĐƯỢC trả đáp án đúng khi đang làm đề Thi thử (NFR-02). | Test backend |
| GIT-01 | KHÔNG ĐƯỢC push thẳng vào `main`. Mọi thay đổi đi qua PR, CI xanh, ít nhất 1 approve **trên GitHub** của thành viên khác (đồng ý qua Zalo thì vẫn bấm Approve trên PR). | Người merge kiểm PR có approve và CI xanh trước khi bấm Merge. Nhánh `main` không bật bảo vệ trên GitHub |
| GIT-02 | CI PHẢI xanh trước khi merge: frontend (`lint`, `test`, `check:architecture`, `build`), CSDL (`db.yml`), backend (khi có). | GitHub Actions |

## Lớp 2 — Kiến trúc

| Mã | Luật | Cách kiểm |
|---|---|---|
| ARCH-01 | Lỗi API trả về đúng dạng `{error_code, message, request_id}`. KHÔNG ĐƯỢC lộ stack trace (NFR-07). | Test backend |
| ARCH-02 | Lưu giờ UTC (`TIMESTAMPTZ`). Hiển thị và tính ngày (streak, hạn ôn, hạn nộp) theo giờ Việt Nam (NFR-06). | Test quanh mốc 0 giờ |
| ARCH-03 | Gửi lặp một lượt luyện hoặc một lượt nộp KHÔNG ĐƯỢC tạo bản ghi trùng (NFR-03). | Test backend; ràng buộc unique |
| ARCH-04 | Chuyển trạng thái không có trong bảng vòng đời (requirement mục 6) PHẢI bị chặn. | Test backend; CHECK trong CSDL |
| ARCH-05 | Thao tác quản trị ghi nhật ký `audit_log`. Ứng dụng chỉ thêm và đọc nhật ký, KHÔNG ĐƯỢC sửa hay xóa (BR-34). Chỉ job quản trị xóa nhật ký quá 180 ngày (NFR-08). | `db/roles.sql` thu hồi quyền; `test_schema.sql` |
| ARCH-06 | **Thành phần dùng chung có một chủ sở hữu** (requirement mục 5, D-10). Luồng khác gọi API của chủ sở hữu, KHÔNG ĐƯỢC tự làm lại. | Review PR |
| ARCH-07 | Upload: ảnh JPG/PNG tối đa 2 MB, kiểm loại theo nội dung; audio MP3 tối đa 5 MB (NFR-08). Chỉ dùng dữ liệu có giấy phép và có trang ghi nguồn (NFR-09, FR-905). | Test upload; review nguồn dữ liệu |
| ARCH-08 | Frontend gọi backend chỉ qua gateway: module `features/<luồng>/api/*` được nối trong `src/app/createApiGateway.js`. Màn hình KHÔNG ĐƯỢC gọi `fetch` trực tiếp. Chế độ mock (`VITE_DATA_MODE=mock`) chỉ dùng cho phát triển và demo. | `npm run check:architecture` kiểm ranh giới import; gọi `fetch` trực tiếp kiểm bằng review |

Bảng chủ sở hữu (trích requirement mục 5):

| Thành phần | Chủ sở hữu |
|---|---|
| Đăng nhập, phân quyền, thông báo (FR-809), nhật ký (BR-34), góp ý chung (FR-112) | BF-01 |
| Bộ chấm nét (BR-14); mức thuộc, hạn ôn, quiz, XP, streak | BF-02 |
| Báo lỗi nội dung (FR-208, BR-21) | BF-03 |
| Gỡ, khôi phục, hậu kiểm nội dung (BR-24) | BF-04 |

## Lớp 3 — Chuẩn kỹ thuật

| Mã | Luật |
|---|---|
| ENG-01 | Mã trạng thái, mã ID, tên bảng, tên trường viết tiếng Anh. Nội dung hiển thị viết tiếng Việt. Ví dụ tiếng Nhật giữ nguyên chữ Nhật. |
| ENG-02 | **CSDL:** `snake_case`; tên bảng số ít, không trùng từ khóa SQL (`user_account`, không phải `user`); khóa chính `<thực thể>_id` kiểu `BIGINT GENERATED ALWAYS AS IDENTITY`, hoặc khóa ghép; mọi tham chiếu là khóa ngoại khai báo; bộ mã ít đổi (role, status) dùng `CHECK`; dữ liệu tính được thì không lưu (dùng view); tiền tố ràng buộc `ck_`, `uq_`, `ux_`, `ix_`, `fk_`. Mỗi ràng buộc có comment BR nguồn, ví dụ `-- BR-21`. |
| ENG-03 | **Xóa:** không xóa cứng dữ liệu nghiệp vụ đã được dùng, trừ chỗ requirement ghi rõ: xóa bản nháp, xóa hẳn tài khoản sau 30 ngày, xóa nhật ký quá 180 ngày. |
| ENG-04 | **API:** đường dẫn bắt đầu `/api/v1`; tên trường JSON `snake_case`; ID trả về dạng chuỗi; mã enum viết HOA giống CSDL. |
| ENG-05 | **Test:** mỗi BR có ít nhất một ca test chạy ở mỗi PR (NFR-03). Test viết theo spec, không viết theo code vừa sinh. |
| ENG-06 | **Frontend:** JavaScript + React + Vite, không TypeScript (kiểm bằng `check:architecture`). Code theo thư mục `features/<luồng>/`. |
| ENG-07 | **Git:** Conventional Commits (`feat(bf-03): …`, `fix: …`, `docs: …`). Commit và comment không ghi mã kế hoạch hay nhãn audit. Nhánh: `main` (chỉ nhận PR, xem GIT-01); nhánh spec `00N-<tên>` (theo Spec Kit; riêng nhánh nền móng `spec/foundation` là ngoại lệ một lần); nhánh code `<tên-thành-viên>` hoặc `feat/<bf>-<tên>`; sửa gấp `fix/<số-issue>`. |

## Tech stack

| Phần | Chọn | Ghi chú |
|---|---|---|
| CSDL | PostgreSQL 16 | Deploy: Azure Database for PostgreSQL Flexible Server (chưa deploy) |
| Backend | Java Spring Boot, Flyway, JPA `ddl-auto: validate` | Phiên bản chốt khi dựng khung backend |
| Frontend | React 19 + Vite, JavaScript | Thư mục `frontend/` |
| Hợp đồng API | OpenAPI 3 tại `docs/api/openapi.yaml` | Vòng 2 |
| CI | GitHub Actions | `ci.yml` (frontend), `db.yml` (CSDL) |

## Quy trình

Mỗi phần (CSDL, OpenAPI, rồi từng tính năng) đi trọn một vòng: **Spec → Plan → Tasks → Implement → Validate**.

- CSDL và API là CORE: PHẢI có spec được duyệt trước khi code.
- Giao diện là SHELL: được dựng nhanh bằng agent với spec nhẹ, nhưng PHẢI khớp OpenAPI khi nối API thật.
- Cổng kiểm trước merge (Validation Gate) có 4 lớp: L1 tự động (CI); L2 đối chiếu spec (mỗi FR/BR có code và test); L3 hiến pháp (self-check bên dưới); L4 nghiệm thu (demo luồng end-to-end).
- Agent báo "xong" là lúc **bắt đầu** cổng kiểm, không phải lúc kết thúc task.

## AI self-check

Trước khi báo xong một task, agent PHẢI in báo cáo dạng:

```
Self-check theo hiến pháp 1.0.0
Lớp 1: DATA-01 PASS | DATA-02 PASS | API-01 N/A | SEC-01 PASS | ...
Lớp 2: ARCH-06 VIOLATION — <file:dòng> gọi thẳng bảng của BF-01 thay vì API
Lớp 3: ENG-02 PASS (lệch có lý do: ...)
Đã chạy: <lệnh test/lint/build và kết quả>
Chưa kiểm: <phần chưa xác minh>
```

Có VIOLATION ở lớp 1 thì không được báo xong.

## Quản trị

- Sửa hiến pháp cần cả 5 thành viên đồng ý trong PR, tăng phiên bản (MAJOR khi bỏ hoặc đổi nghĩa luật, MINOR khi thêm luật, PATCH khi sửa chữ), và ghi vào Lịch sử bên dưới.
- Requirement v1.3 đã đóng băng. Đổi requirement theo quy tắc ở đầu file requirement.
- Quyết định có tác động quá một tuần PHẢI ghi vào `CLAUDE.md` mục Quyết định trong cùng PR với code.

## Lịch sử

| Phiên bản | Ngày | Thay đổi |
|---|---|---|
| 1.0.0-draft | 10/12/2026 | Bản nháp đầu, lọc từ requirement v1.3 và hướng dẫn quy trình SDD/ADD của nhóm |
| 1.0.0 | 10/12/2026 | Có hiệu lực sau khi PR #4 được merge. Nội dung luật không đổi so với bản nháp |
