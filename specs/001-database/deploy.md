# Hướng dẫn deploy CSDL lên Azure

**Dự án:** Komorebi — JLPT N5–N4 (SWP391-G6) · **Thiết kế CSDL:** Lê Thành Tuyên · **Cập nhật:** 09/12/2026
**Người làm:** bạn phụ trách deploy · **Thời gian:** khoảng 45–60 phút

Đọc thêm khi cần: `specs/001-database/data-model.md` (thiết kế 25 bảng), `specs/001-database/erd/erd-overview.png`.

---

## 0. File cần có (đặt đúng đường dẫn, chạy lệnh từ thư mục gốc repo)

| File | Dùng để |
|---|---|
| `backend/src/main/resources/db/migration/V001__init.sql` | Tạo 25 bảng, 7 view |
| `backend/src/main/resources/db/migration/V002__seed_kana.sql` | Nạp 208 dòng kana |
| `db/roles.sql` | Tạo tài khoản ứng dụng `jlpt_app` quyền hẹp |
| `db/test_schema.sql` | Chỉ cho CI và máy cá nhân. **Không chạy trên Azure** |
| `.github/workflows/db.yml` | CI tự chạy migration + test ở mỗi PR |

Không sửa `V001`, `V002` sau khi đã chạy trên Azure. Thay đổi sau này là file mới `V003__<mô tả>.sql`.

---

## 1. Tạo server (Azure Portal)

Tài khoản Azure for Students có gói miễn phí 12 tháng cho PostgreSQL Flexible Server: 750 giờ/tháng máy Burstable B1MS, 32 GB lưu trữ. Chọn đúng các thông số dưới đây để nằm trong gói đó.

1. Đặt cảnh báo chi tiêu trước: **Cost Management → Budgets**, ví dụ báo khi tới $10.
2. Tìm **Azure Database for PostgreSQL flexible servers → Create**:
   - Resource group: tạo mới, ví dụ `rg-swp391-g6`.
   - Server name: ví dụ `jlpt-g6-db` (phải duy nhất trên Azure).
   - Region: Southeast Asia; nếu tài khoản sinh viên không cho thì chọn vùng khác trong danh sách.
   - PostgreSQL version: **16**.
   - Workload type: Development. Compute: **Burstable, Standard_B1ms**. Storage: **32 GiB**. High availability: **tắt**.
   - Authentication: **PostgreSQL authentication only**. Tạo tài khoản admin (tránh tên `postgres`, `admin`), mật khẩu mạnh, cất trong trình quản lý mật khẩu.
   - Networking: **Public access**, bấm **Add current client IP address**. Thêm IP của người cần kết nối. **Không** mở dải 0.0.0.0–255.255.255.255.
3. Tạo xong, mở server → **Settings → Server parameters** → tìm `azure.extensions` → tích **PG_TRGM** và **UNACCENT** → **Save**.
   Bước này bắt buộc làm trước bước 2, nếu không `V001` dừng ở `CREATE EXTENSION`.

---

## 2. Chạy SQL

Cần `psql`. Trên Windows dùng Docker (không cần cài PostgreSQL). Mở PowerShell **ở thư mục gốc repo**:

```powershell
docker run -it --rm -v ${PWD}:/work -w /work postgres:16 psql "host=<server>.postgres.database.azure.com port=5432 dbname=postgres user=<admin> sslmode=require"
```

Trong psql, gõ lần lượt:

```sql
CREATE DATABASE jlpt;
\c jlpt
\set ON_ERROR_STOP on
BEGIN;
\i backend/src/main/resources/db/migration/V001__init.sql
\i backend/src/main/resources/db/migration/V002__seed_kana.sql
\i db/roles.sql
COMMIT;
\password jlpt_app
```

- Ba file chạy trong một giao dịch: lỗi ở đâu thì gõ `ROLLBACK;`, sửa nguyên nhân, chạy lại từ `BEGIN;`. Không để lại nửa chừng.
- `\password jlpt_app` hỏi mật khẩu cho tài khoản ứng dụng, không lưu vào file hay lịch sử lệnh. Cất mật khẩu này trong trình quản lý mật khẩu.

---

## 3. Kiểm tra (chỉ đọc, an toàn trên server thật)

Vẫn trong psql, đang ở database `jlpt`:

```sql
SELECT count(*) FROM pg_tables WHERE schemaname = 'public';                    -- 25
SELECT string_agg(extname, ', ' ORDER BY extname) FROM pg_extension;           -- có pg_trgm, unaccent
SELECT kana_group, count(*) FROM study_item GROUP BY 1 ORDER BY 1;             -- BASIC 92, COMBO 66, VOICED 50
SELECT count(*) FROM study_item WHERE confusable_group IS NOT NULL;            -- 33
SELECT has_table_privilege('jlpt_app', 'study_item', 'SELECT'),                -- t
       has_table_privilege('jlpt_app', 'audit_log', 'DELETE');                 -- f
```

Thử đăng nhập bằng tài khoản ứng dụng (thoát bằng `\q` rồi kết nối lại):

```powershell
docker run -it --rm postgres:16 psql "host=<server>.postgres.database.azure.com port=5432 dbname=jlpt user=jlpt_app sslmode=require"
```
```sql
SELECT item_text, romaji FROM study_item ORDER BY item_id LIMIT 5;   -- あ a, い i, う u, え e, お o
```

Chụp màn hình kết quả gửi Tuyên.

---

## 4. Nối backend Spring Boot

Hai tài khoản: ứng dụng chạy bằng `jlpt_app`; Flyway (chạy migration mới) dùng tài khoản admin. Mật khẩu đặt bằng **biến môi trường**, không ghi vào `application.yml` hay commit lên Git.

`pom.xml` cần: `org.postgresql:postgresql`, `org.flywaydb:flyway-core`, `org.flywaydb:flyway-database-postgresql`.

`application.yml`:

```yaml
spring:
  datasource:
    url: ${DB_URL}              # jdbc:postgresql://<server>.postgres.database.azure.com:5432/jlpt?sslmode=require
    username: ${DB_USER}        # jlpt_app
    password: ${DB_PASSWORD}
  jpa:
    hibernate:
      ddl-auto: validate        # chỉ kiểm entity khớp bảng; KHÔNG BAO GIỜ create/update
  flyway:
    enabled: true
    user: ${FLYWAY_USER}        # tài khoản admin
    password: ${FLYWAY_PASSWORD}
    baseline-on-migrate: true   # V001, V002 đã chạy tay ở bước 2
    baseline-version: 2         # Flyway coi tới V002 là đã có, chỉ chạy V003 trở đi
```

Hai dòng `baseline-*` là bắt buộc: thiếu chúng, lần khởi động đầu Flyway thấy CSDL đã có bảng mà chưa có lịch sử migration và dừng ứng dụng.

Khi deploy backend lên Azure App Service: đặt 5 biến trên ở **Environment variables** của App Service, và trong **Networking** của server PostgreSQL bật cho phép dịch vụ Azure truy cập (cách này mở cho mọi máy trong Azure, nên giữ mật khẩu mạnh).

Lập trình trên máy cá nhân: nên chạy PostgreSQL 16 bằng Docker ở máy và chạy cùng các file migration, để không phải chia sẻ mật khẩu cloud.

---

## 5. CI

Chép `db.yml` vào `.github/workflows/db.yml` rồi push. CI dựng PostgreSQL tạm, chạy migration → `roles.sql` → `test_schema.sql` (107 ca). CI không cần mật khẩu, không chạm server Azure.

---

## 6. Dữ liệu nét chữ (KanjiVG)

Cột `study_item.stroke_svg_key` ghi tên file nét, ví dụ `kanjivg/03042.svg` (あ), `kanjivg/05b66.svg` (学): mã Unicode, 5 chữ số hex.

1. Tải bản phát hành KanjiVG trên GitHub (gói "main"), lấy các file trong thư mục `kanji/`.
2. Đặt vào nơi FE đọc được với tiền tố `kanjivg/`, ví dụ thư mục tĩnh `public/kanjivg/` của React hoặc Azure Blob Storage.
3. KanjiVG dùng giấy phép CC BY-SA 3.0: ghi nguồn ở trang nguồn dữ liệu (FR-905).

---

## 7. Không làm

- Không chạy `db/test_schema.sql` trên Azure.
- Không gửi mật khẩu vào nhóm chat, không ghi vào file trong repo. `.env` phải có trong `.gitignore`.
- Không bật `ddl-auto: create`, `create-drop` hay `update`.
- Không sửa `V001`, `V002` sau khi đã chạy.

---

## 8. Gặp lỗi

| Lỗi | Nguyên nhân, cách sửa |
|---|---|
| `extension "pg_trgm" is not allow-listed` | Chưa làm bước 1.3. Gõ `ROLLBACK;`, bật extension, chạy lại từ `BEGIN;` |
| Kết nối bị treo rồi timeout | IP chưa có trong firewall (bước 1.2, Networking) |
| `no pg_hba.conf entry … no encryption` | Thiếu `sslmode=require` |
| `password authentication failed` | Sai tên tài khoản admin hoặc mật khẩu |
| Spring Boot báo `Found non-empty schema(s) "public" but no schema history table` | Thiếu `baseline-on-migrate` và `baseline-version: 2` (mục 4) |
| Spring Boot báo `Schema-validation: missing column …` | Entity Java lệch bảng: sửa entity theo `V001`, không sửa CSDL |

---

## 9. Gửi lại cho Tuyên

- Tên server (`<server>.postgres.database.azure.com`) và tên database (`jlpt`).
- Ảnh chụp kết quả mục 3.
- **Không** gửi mật khẩu.
