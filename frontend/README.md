# Komorebi · Frontend bàn giao

Prototype React độc lập, tiếng Việt/Japanese, JavaScript/JSX và mock memory. Không cần backend.

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev -- --port 5179
npm.cmd run build
npm.cmd run lint
npm.cmd run test
npm.cmd run check:architecture
```

Mở http://127.0.0.1:5179. Dùng npm.cmd trên PowerShell. Tải lại sẽ đặt lại dữ liệu trong bộ nhớ. Nút Reset đưa kịch bản về dữ liệu mẫu ban đầu. Ứng dụng dùng dữ liệu mô phỏng.

Công cụ mẫu mở từ nút nổi ở góc dưới bên phải. Có thể chọn guest/learner/teacher/content/admin, các kịch bản tài khoản và lỗi, tăng thời gian mẫu và xem OTP mẫu. Thời gian seed09/12/2026 13:00UTC cộng thời gian trôi. Không dùng thông tin thật.

Đăng ký thành công chuyển về trang Đăng nhập kèm thông báo xác nhận. Khi khách mở chi tiết từ vựng, trang Đăng nhập lưu đích đến để mở lại từ đó sau khi xác thực.

Tùy chọn Giữ trạng thái đăng nhập khôi phục tài khoản mẫu có sẵn trong tối đa 7 ngày trên cùng trình duyệt. Chỉ mã tài khoản mẫu và thời hạn được lưu; tiến độ và tài khoản tạo trong phiên vẫn dùng bộ nhớ.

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

## BF-02 Bảng Kana, chi tiết chữ, luyện viết và tiến độ

Mở `/kana` với kịch bản Learner, chọn một chữ, mở Luyện viết và chọn Nhớ viết. Sau khi hoàn thành lượt, chọn **Xem tiến độ** để thấy chữ vừa luyện, mức thuộc và hạn ôn. Guest thử viết trong phiên mà không tạo lượt lưu. Dữ liệu phát âm Kana có sẵn trong bản mock và được ghi công tại `/credits`. Bộ chấm nét so vị trí, thứ tự, hướng và hình dạng với [dữ liệu KanjiVG](src/features/writing/model/kanjivg-NOTICE.md).

Chạy `npm.cmd test -- tests/bf02KanaFlow.test.jsx` để kiểm thử cùng luồng với cả mock và phản hồi HTTP mẫu.

[HttpGateway](src/app/httpGateway.js) hỗ trợ bốn màn này qua `/kana`, `/characters/{id}`, `/writing-attempts`, `/me/mastery`, `/me/progress` và `/me/xp`. Khi có backend, truyền `createHttpGateway({ user, accessToken, baseUrl })` vào prop `gateway` của `App` rồi mở `/kana`. `user` dùng dạng phiên frontend hiện tại, ví dụ `role: "Learner"`. Bản chạy mặc định vẫn dùng MockGateway. [Bài kiểm thử HTTP](tests/bf02KanaFlow.test.jsx) ghi lại response mẫu cho những schema chưa chi tiết trong API v0.3. Backend cần xác minh nét và trả kết quả lưu chính thức. Xem [danh sách quyết định](docs/functionality-gap-review.md) cho thời lượng Thử thách và các phần ngoài bốn màn này.
