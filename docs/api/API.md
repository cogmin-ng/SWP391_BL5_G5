# API Komorebi SWP391-G6

Mở [Swagger UI cục bộ](http://127.0.0.1:18080/swagger-ui/index.html) để xem tất cả nhóm API. Các luồng có dữ liệu PostgreSQL cần chạy profile `platform`. Để thử API riêng tư, đăng nhập vào Komorebi ở cùng địa chỉ và cổng, rồi mở Swagger. Trình duyệt gửi cookie phiên khi gọi cùng origin. Trang Swagger phục vụ từ backend, tải hợp đồng và tài nguyên từ cùng origin.

| Nhóm | Đường dẫn chính |
| --- | --- |
| Tài khoản, thông báo, quản trị | `/api/v1/auth`, `/api/v1/account`, `/api/v1/notifications`, `/api/v1/admin` |
| Bảng chữ, luyện tập và tiến độ | `/api/v1/kana`, `/api/v1/practice` |
| Từ điển, ngữ pháp, đề thi, hậu kiểm | `/api/v1/curriculum` |
| Giáo viên, lớp và bài giao | `/api/v1/teachers`, `/api/v1/teacher-applications`, `/api/v1/classes` |

## Bảng Kana công khai

Bản demo công khai theo FR-201 và BR-11. Hợp đồng kỹ thuật nằm trong [openapi.yaml](openapi.yaml). Khi chạy bản demo, tệp YAML được phục vụ tại `/api-docs/openapi.yaml`.

| Phương thức và đường dẫn | Công dụng | Kết quả |
| --- | --- | --- |
| `GET /api/v1/kana` | Lấy bảng chữ theo `script`, `group` và `q` | `200` với `items`, `total`, `source`. Bộ lọc sai trả `400`. |
| `GET /api/v1/kana/{glyph}` | Lấy thông tin một ký tự hoặc âm ghép | `200` khi có mục tương ứng, `404` khi không tìm thấy. |

`script` nhận `HIRAGANA` hoặc `KATAKANA`. Nếu bỏ qua thì lấy `HIRAGANA`. `group` nhận `BASIC`, `VOICED` hoặc `COMBO`. Khi bỏ `group`, kết quả chứa cả ba nhóm. `q` lọc theo ký tự hoặc romaji. Hàng và cột bắt đầu từ 1.

## Thử thủ công bằng Swagger UI

Swagger UI đọc hợp đồng OpenAPI và gửi yêu cầu trực tiếp đến Spring đang chạy. Mở địa chỉ ứng với cổng khởi động. [Cổng mặc định 8080](http://127.0.0.1:8080/swagger-ui/index.html) · [Cổng 18080](http://127.0.0.1:18080/swagger-ui/index.html)

1. Mở `GET /api/v1/kana` và bấm **Try it out**. Chọn `script=HIRAGANA`, `group=BASIC` và nhập `SHI` vào `q`. Bấm **Execute** để xem HTTP 200 với `items[0].glyph` là `し` và `total` là 1.
2. Mở `GET /api/v1/kana/{glyph}`, bấm **Try it out**, nhập `あ` rồi bấm **Execute** để xem HTTP 200. Thử lại với `漢` để xem HTTP 404 và mã lỗi `KANA_NOT_FOUND`.
3. Để minh họa HTTP 400 khi gửi giá trị ngoài danh sách bộ lọc, dùng lệnh curl bên dưới hoặc nút **Bộ lọc sai** ở mục Thử API trên frontend.

## Thử bằng curl

Các lệnh dùng cổng mặc định. Đổi `8080` thành cổng Spring đang chạy nếu cần.

```powershell
curl.exe 'http://127.0.0.1:8080/api/v1/kana?script=HIRAGANA&group=BASIC&q=SHI'
curl.exe 'http://127.0.0.1:8080/api/v1/kana/%E3%81%82'
curl.exe -i 'http://127.0.0.1:8080/api/v1/kana?script=LATIN'
```

Lệnh đầu trả về `し`. Lệnh thứ hai mở chi tiết `あ`. Lệnh cuối trả `400` cùng `INVALID_FILTER`, thông báo và `request_id`. Có thể thao tác tương tự từ mục Thử API trên frontend.

## Nguồn dữ liệu và phạm vi

Phản hồi `source: SEED` dùng bản đọc trích nguyên các mục Kana từ V002 của nhóm. Hai bảng có 208 mục, mỗi bảng có 46 chữ cơ bản, 25 chữ có dấu và 33 âm ghép. Tệp nét là tài nguyên tùy theo mục. Khách có thể xem và vẽ thử, dữ liệu viết không được gửi lên API.

Luồng này chưa cần kết nối PostgreSQL. Hai migration gốc nằm trong `backend/src/main/resources/db/migration`. Đặc tả demo và tiêu chí nghiệm thu nằm ở `specs/002-kana-demo/`.
