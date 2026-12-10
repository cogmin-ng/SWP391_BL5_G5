# Komorebi · Frontend bàn giao

Frontend React tiếng Việt/Japanese, JavaScript/JSX. Mock mode chạy độc lập; API mode cần Spring Boot và auth provider.

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev -- --port 5179
npm.cmd run build
npm.cmd run lint
npm.cmd run test
npm.cmd run check:architecture
```

Mở http://127.0.0.1:5179. Dùng npm.cmd trên PowerShell. Mặc định mock mode; tải lại sẽ đặt lại dữ liệu trong bộ nhớ. Nút Reset đưa kịch bản về dữ liệu mẫu ban đầu.

Công cụ mẫu mở từ nút nổi ở góc dưới bên phải. Có thể chọn guest/learner/teacher/content/admin, các kịch bản tài khoản và lỗi, tăng thời gian mẫu và xem OTP mẫu. Thời gian seed09/12/2026 13:00UTC cộng thời gian trôi. Không dùng thông tin thật.

Đăng ký thành công chuyển về trang Đăng nhập kèm thông báo xác nhận. Khi khách mở chi tiết từ vựng, trang Đăng nhập lưu đích đến để mở lại từ đó sau khi xác thực.

Tùy chọn Giữ trạng thái đăng nhập khôi phục tài khoản mẫu có sẵn trong tối đa 7 ngày trên cùng trình duyệt. Chỉ mã tài khoản mẫu và thời hạn được lưu; tiến độ và tài khoản tạo trong phiên vẫn dùng bộ nhớ.

## Chế độ dữ liệu

Mặc định ứng dụng dùng mock. DevTools chỉ hiện trong mock mode. Để chọn mode, đặt biến môi trường trước khi chạy Vite:

```powershell
$env:VITE_DATA_MODE="mock"
npm.cmd run dev
```

API mode dùng `VITE_API_BASE_URL`, mặc định `http://localhost:8080/api/v1`:

```powershell
$env:VITE_DATA_MODE="api"
$env:VITE_API_BASE_URL="http://localhost:8080/api/v1"
npm.cmd run dev
```

API mode không fallback sang mock. Auth provider chưa được nối; các request cần Bearer token sẽ báo lỗi rõ ràng. Những thao tác BF-04 chưa đủ request/response contract sẽ báo `BLOCKED / NEEDS_CONFIRMATION`. Backend chưa sẵn sàng nên chưa thể kiểm thử end-to-end.

Tài khoản mẫu mật khẩu Komorebi123: learner@komorebi.test, teacher@komorebi.test, content@komorebi.test, admin@komorebi.test; new@komorebi.test yêu cầu đổi mật khẩu; pending@komorebi.test phải hủy yêu cầu xóa để tiếp tục. Login Google là mock.

Review: Guest welcome/kana/search/character; Learner dashboard → học/quiz/grammar/exam → progress/classes/settings; Teacher chuyển không gian dạy → lớp KOMO26 → giao bài → gradebook; CM dictionary/import/question/exam/grammar/report; Admin accounts/Teacher approval/moderation/audit. Xem route đầy đủ docs/screen-coverage.md.

Stack thực tế: React19, React Router7, Vite8, JavaScript/JSX, CSS Modules/tokens; Vitest4, RTL16, jsdom27, ESLint9. Phiên bản chính xác khóa package-lock.json. Không Tailwind/TypeScript/UI framework.

```text
src/app/                 router, providers, navigation, DevTools
src/shared/              UI/forms/feedback/layouts/hooks/styles/utils
src/features/            18 feature, public index.js, pages/components/model/api
mocks/fixtures/          dữ liệu mẫu riêng
mocks/implementations/   gateway và action theo nghiệp vụ
mocks/store/             memory state
tests/                   screen integration, flow, regression
tools/                   architecture/preservation self-check
docs/                    coverage, review, gaps, handoff và evidence
```

Bàn giao: [tiến độ](docs/implementation-plan.md), [67UI](docs/screen-coverage.md), [57component](docs/component-map.md), [luồng](docs/screen-flow-review.md), [OPEN/gaps](docs/functionality-gap-review.md), [review kiến trúc](docs/source-structure-review.md), [API reserved](docs/reserved-folders.md), [5BF](docs/feature-handoff.md), [UI review](docs/ui-review.md), [kết quả kiểm tra](docs/verification-results.md), [báo cáo15mục](docs/delivery-report.md).

Khung tô dùng dữ liệu KanjiVG cho 177 chữ mẫu. Xem [ghi công và giấy phép](src/features/writing/model/kanjivg-NOTICE.md). Phản hồi chấm nét vẫn mô phỏng. Audio, quy tắc Thử thách và Đấu nhóm, cùng cấu trúc đề đầy đủ đang được theo dõi trong [danh sách quyết định](docs/functionality-gap-review.md).
