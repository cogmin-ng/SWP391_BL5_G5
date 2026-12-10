# Nền tảng học tiếng Nhật JLPT N5–N4

Dự án Komorebi của nhóm SWP391-G6. React và CSS Modules phục vụ giao diện. Spring Boot, Java 17 và PostgreSQL 16 phục vụ tài khoản, luyện tập, từ điển, ngữ pháp, đề thi và lớp học. Swagger UI dùng cùng server với frontend.

## Khởi động từ VS Code

Mở thư mục `SWP391_Fall26` trong VS Code và mở terminal PowerShell ở thư mục gốc. Dự án dùng JDK 17 và Node.js 24 LTS. Nếu terminal đang trỏ Java 8, đặt `JAVA_HOME` tới thư mục JDK 17.

### Chạy trên máy demo hiện tại

Trên máy đã chuẩn bị PostgreSQL portable trong cache của dự án, mở PowerShell ở thư mục gốc và chạy:

```powershell
.\scripts\start-local-platform.ps1
```

Chờ Spring báo `Started`, rồi mở [Komorebi](http://127.0.0.1:18080/) hoặc [Swagger UI](http://127.0.0.1:18080/swagger-ui/index.html). Giữ terminal mở trong lúc sử dụng. Nhấn `Ctrl+C` để dừng Spring. Nếu cổng 18080 đang bận, thêm `-Port 18081` vào lệnh và dùng cổng mới cho cả giao diện lẫn Swagger.

### Build từ mã nguồn

Chạy khi mới clone repo hoặc khi cần build lại sau khi sửa code. Dừng tiến trình Spring trước khi Maven đóng gói JAR mới.

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run build
Set-Location ../backend
.\mvnw.cmd verify
Set-Location ..
```

Khi build xong trên máy demo, chạy lại `.\scripts\start-local-platform.ps1`.

### Dùng PostgreSQL trên máy khác

Tạo một database PostgreSQL 16 trống. Trong cùng terminal PowerShell, đặt `SPRING_DATASOURCE_URL` (ví dụ `jdbc:postgresql://127.0.0.1:5432/komorebi`), `SPRING_DATASOURCE_USERNAME` và `SPRING_DATASOURCE_PASSWORD` theo database của bạn. Để tạo Admin đầu tiên, đặt thêm `JLPT_BOOTSTRAP_ADMIN_EMAIL` và `JLPT_BOOTSTRAP_ADMIN_PASSWORD`. Mật khẩu khởi tạo cần tối thiểu 8 ký tự, có chữ và số. Sau đó chạy:

```powershell
.\scripts\start-demo.ps1 -Platform -Port 18080
```

Flyway tự chạy V001–V008 trên database trống. Với database đang dùng trên cloud, đối chiếu lịch sử migration và quyền chạy migration trước khi kết nối.

Để bật Google, cấu hình `JLPT_AUTH_GOOGLE_CLIENT_ID` cho origin ứng dụng. Để gửi mail, đặt `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`, thông tin xác thực theo nhà cung cấp và `JLPT_MAIL_FROM`. Khi triển khai, dùng bí mật của môi trường, HTTPS và tài khoản database dành riêng cho ứng dụng.

## Mở riêng bảng Kana

Từ thư mục gốc repo, dùng terminal PowerShell:

```powershell
.\scripts\start-demo.ps1
```

Mở [bảng Kana](http://127.0.0.1:8080/) và [Swagger UI](http://127.0.0.1:8080/swagger-ui/index.html). Chế độ này dùng dữ liệu Kana sẵn có. Các chức năng tài khoản, từ điển, bài học và lớp học cần profile `platform`.

## Cách sử dụng theo vai trò

### Khách

Mở **Bảng chữ Kana**, chọn **Hiragana → Cơ bản → あ** để nghe phát âm, xem mẫu nét và vẽ thử. Đổi sang **Katakana → Âm ghép** rồi tìm `kya` để thấy `キャ`. Khi dùng bản tích hợp, mở **Từ điển** để tìm `学校` hoặc **Giáo viên** để xem hồ sơ công khai.

### Học viên

1. Mở [Tài khoản](http://127.0.0.1:18080/#account) → **Đăng ký**, nhập họ tên, email và mật khẩu rồi bấm **Tạo tài khoản**. Chọn **Cấp đang học** và bấm **Lưu cài đặt**.
2. Mở **Luyện tập**. Chọn một chữ ở phần **Luyện viết** và bấm **Bắt đầu viết**, hoặc chọn kiểu và số câu ở **Quiz nhận diện** rồi bấm **Bắt đầu quiz**. Mở **Tiến độ** để xem XP, streak và mức thuộc. Mục **Ôn hôm nay** hiển thị những mục đã đến hạn.
3. Mở **Ngữ pháp**, chọn một bài và bấm **Nộp bài tập** sau khi trả lời. Mở **Thi JLPT**, chọn cấp, chế độ **Luyện** hoặc **Thi thử**, rồi chọn một đề rút gọn. Bài đang làm có thể mở lại từ lịch sử. Bấm **Nộp phần hiện tại** khi thi từng phần và **Nộp đề** để xem kết quả.

### Admin và biên tập viên

1. Với bản portable, đăng nhập Admin đầu tiên bằng `admin@komorebi.test`. Mở tệp `.cache/postgresql/platform-admin-password` ngay trên máy để lấy mật khẩu ban đầu. Hoàn thành màn **Đổi mật khẩu lần đầu**. Sau đó đăng nhập bằng mật khẩu mới.
2. Trong **Quản trị → Tạo tài khoản nhân sự**, chọn vai trò **Biên tập viên** (`CONTENT_MANAGER`) và tạo một tài khoản riêng. Đăng nhập bằng tài khoản đó và hoàn thành bước đổi mật khẩu lần đầu.
3. Trong **Soạn nội dung**, mở **Từ điển và chủ đề** để tạo chủ đề, nhập CSV/JSON hoặc chỉnh từ. Mở **Ngữ pháp và đề JLPT** để soạn và đăng nội dung. Dùng **Báo lỗi từ điển** để xử lý phản hồi về mục từ.
4. Đăng nhập lại bằng Admin, mở **Hậu kiểm** để xem nội dung đã đăng, đánh dấu đã kiểm, gỡ kèm lý do hoặc khôi phục.

### Giáo viên và lớp học

1. Đăng nhập bằng một tài khoản học viên, mở **Giáo viên → Nộp đơn giáo viên**, điền thông tin và bấm **Gửi đơn**. Đăng nhập bằng Admin, mở **Giáo viên → Duyệt và quản lý giáo viên** rồi bấm **Duyệt**.
2. Quay lại tài khoản vừa được duyệt và tải lại trang. Mở **Lớp học → Tạo lớp mới**. Sau khi tạo, lấy mã lớp 6 ký tự trong màn chi tiết lớp.
3. Đăng nhập bằng học viên thứ hai ở cửa sổ riêng tư hoặc hồ sơ trình duyệt khác. Mở **Lớp học**, nhập mã, đồng ý chia sẻ dữ liệu và bấm **Vào lớp**.
4. Ở phía giáo viên, mở lớp → **Giao bài mới**. Để trình bày luồng thi, chọn một đề rút gọn đã đăng, đặt hạn nộp theo giờ Việt Nam rồi bấm **Giao cho học viên**.
5. Ở phía học viên, mở bài giao → **Bắt đầu bài** → **Làm đề ở chế độ Thi thử** → **Mở đề được giao**. Nộp đề rồi quay về lớp để kiểm tra trạng thái hoặc bấm **Kiểm tra và nộp bài** nếu bài vẫn đang làm. Phía giáo viên dùng **Xem bảng điểm** để xem kết quả, nhận xét và **Xuất CSV**.

## Cách thử API bằng Swagger UI

1. Mở [Swagger UI](http://127.0.0.1:18080/swagger-ui/index.html) trên cùng host và cổng với frontend.
2. Chọn `GET /api/v1/kana` → **Try it out**. Nhập `script=HIRAGANA`, `group=BASIC`, `q=SHI` rồi bấm **Execute**. Trong **Server response**, HTTP `200` chứa chữ `し`.
3. Chọn `GET /api/v1/kana/{glyph}`, nhập `漢` và chạy để thấy HTTP `404`. Để trình bày HTTP `400`, bấm **Bộ lọc sai** ở mục **Thử API bảng chữ** trên frontend.
4. Để thử API yêu cầu đăng nhập, đăng nhập Learner trên frontend rồi mở Swagger trong cùng hồ sơ trình duyệt. Chạy `GET /api/v1/practice/dashboard` để xem XP, streak và số mục đến hạn. Có thể chạy lại sau khi làm quiz để so sánh kết quả. [Hướng dẫn API](docs/api/API.md)

## Chạy khi phát triển

Khởi động bản tích hợp từ một terminal. Trong terminal thứ hai, mở thư mục gốc để chạy Vite và cập nhật giao diện tự động khi sửa:

```powershell
Set-Location frontend
npm.cmd ci
$env:JLPT_API_URL = 'http://127.0.0.1:18080'
npm.cmd run dev
```

Mở địa chỉ Vite in ra, mặc định là [http://localhost:5173](http://localhost:5173/). Thay `JLPT_API_URL` theo cổng Spring đang chạy. Khi sửa backend và cần chạy thẳng từ mã nguồn, dừng Spring hiện tại. Trong một terminal đã có cấu hình PostgreSQL, chạy từ thư mục gốc:

```powershell
Set-Location backend
$env:SPRING_PROFILES_ACTIVE = 'platform'
.\mvnw.cmd spring-boot:run
```

Spring chạy mặc định ở cổng 8080. Đổi `JLPT_API_URL` trong terminal Vite sang cổng đó rồi khởi động lại Vite.

## Kiểm tra trước khi bàn giao

- Trong `frontend`, chạy `npm.cmd run lint`, `npm.cmd run test`, `npm.cmd run build` và `npm.cmd run check:architecture`.
- Trong `backend`, chạy `.\mvnw.cmd verify`.
- Với một database thử nghiệm và server chạy profile platform, dùng PowerShell 7 chạy `.\scripts\test-platform.ps1`. Script đăng ký người học thử và kiểm tra các API trên PostgreSQL. GitHub Actions chạy các bước tương tự trong môi trường tách riêng.

## Nguồn dữ liệu và phạm vi

Profile mặc định đọc bảng Kana trích từ V002. Profile platform giữ V001/V002 của nhóm và dùng PostgreSQL cho dữ liệu tài khoản và hoạt động. V007 cung cấp 42 Kanji, 40 từ, 2 điểm ngữ pháp và 3 đề rút gọn để kiểm thử. Giáo viên và quản trị viên thao tác trên dữ liệu cục bộ. Các phần còn cần cấu hình Google, SMTP thật, kho media cloud hoặc dữ liệu để nghiệm thu được lưu trong bảng phạm vi frontend.

- [Hướng dẫn API](docs/api/API.md) và [hợp đồng OpenAPI](docs/api/openapi.yaml).
- [Cấu trúc frontend](frontend/docs/component-map.md) và [phạm vi theo yêu cầu](frontend/docs/functionality-gap-review.md).
- [Đặc tả và ca nghiệm thu](specs/002-kana-demo/spec.md), [kế hoạch](specs/002-kana-demo/plan.md) và [đầu việc](specs/002-kana-demo/tasks.md) theo SDD/ADD.
- [Đặc tả phase 1](specs/003-platform/spec.md), [kế hoạch](specs/003-platform/plan.md) và [đầu việc](specs/003-platform/tasks.md).
- [Nguồn Kana và giấy phép nét chữ](docs/data-sources.md).
