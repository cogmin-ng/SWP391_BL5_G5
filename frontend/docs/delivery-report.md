# Báo cáo bàn giao Prototype V3

1. **Vị trí:** `UI_UX/frontend`.
2. **Stack:** React19/ReactDOM, React Router7, Vite8.4.2, JavaScript/JSX, CSS Modules và tokens; ESLint9, Vitest4, React Testing Library16, jsdom27; package-lock giữ bản chính xác.
3. **Cây source:** src/app điều phối/injection, shared UI/layout/hooks/styles/utils,18features dùng public index.js, mocks fixture/store/implementation, tests, tools, docs. Chi tiết README và source-structure-review.
4. **Màn hình:**60Page riêng và7dialog contextual được catalog đủ S01–S67; mapping source/route/quyền trong screen-coverage. RTL render không thay nghiệm thu toàn bộ hành vi.
5. **Component:**57nhóm catalog được ánh xạ composition source trong component-map; nhóm nhỏ dùng Page/shared controls, không tạo wrapper rỗng. Audio/handwriting còn giới hạn.
6. **Scenarios:**guest,learner,teacher,content,admin,force-password,pending-deletion,suspended,empty,hidden-assignment,removed-grammar,full-class,blocked,question-flag; failure loading/empty/error/forbidden/unavailable/conflict, clock và OTP mock trong DevTools.
7. **Review actor:**Guest tra kana/kanji; Learner dashboard → learning/quiz/grammar/exam/progress/classes; Teacher switch workspace → create/manage class → assignment/gradebook; CM dictionary/import/question/exam/grammar/report; Admin accounts/Teacher approval/moderation/audit. Credentials và route tại README.
8. **Cách chạy:** xem [README](../README.md) và chạy lệnh từ `UI_UX/frontend`.
9. **Preview:**http://127.0.0.1:5175/ đã trả200 trong phiên; browser render chưa xác minh. Dev server được dừng khi bàn giao, README hướng dẫn khởi động lại.
10. **Việc còn lại:**review browser responsive/keyboard/touch, cung cấp media/font/đường nét hợp lệ, spike recognition, chốt OPEN; adapter/frontend auth/network; backend quyền/server timer/snapshot/scoring/import/deletion/OAuth/OTP/email/audit.
11. **Reserved/5BF:**18folder API chuẩn bị trách nhiệm, không có fake endpoint. feature-handoff ánh xạ BF01–05, model contracts và mock; không tự gán tên thành viên.
12. **Kiểm chứng:**98/98tests,build/lint/architecturePASS,0TypeScript/cycle/deep-import/UI-fixture-import;1040tệp gốc giữ hash. Xem verification-results. Browser5viewport UNVERIFIED.
13. **Giới hạn:**memory mất khi reload; chấm viết deterministic; listening thiếu audio; sample curriculum; challenge/team scoring/full-exam bị chặn theo OPEN.27OPEN chưa được người dùng duyệt. Trace73FR/81UC ở requirement-traceability, không tự nhận kiểm hết alternative paths.
14. **Mã bàn giao:** `src`, `public`, `mocks`, `tests`, `tools`, `docs` và các tệp cấu hình trong `UI_UX/frontend`.
15. **Ponytail:**tự kích hoạt full được inject; skill catalog5.3.3; không reinstall/sửa config/manual invoke trước xác minh. Review/audit chỉ V3, sửa issue đã xác nhận; reuse native/shared và memory gateway, từ chối cắt quyền/validation/state hoặc tự chốt OPEN. Không báo savings chưa đo. Log thực thi UserPromptSubmit/SubagentStart, browser và production checks chưa xác minh.

Ứng dụng đã sẵn sàng review ở mức mock prototype; chưa phải nghiệm thu production hoặc thiết kế đã duyệt.

