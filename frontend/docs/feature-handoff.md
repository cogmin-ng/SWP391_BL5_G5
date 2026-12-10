# Bàn giao theo năm luồng

Các bài test BF-02 có [fixture HTTP theo bản nháp v0.3](../tests/fixtures/bf02DraftGateway.js). Fixture chỉ chạy với phản hồi được inject trong test. Hợp đồng chính thức còn cần nhóm phê duyệt trước khi kết nối REST API.

| Flow | Frontend hiện có / contract | Mock | Reserved API / backend tiếp theo |
|---|---|---|---|
| BF-01 | account, administration, notifications, teachers; pages/components và model/contract.js | auth.js, management.js, accounts.mock.js | từng feature/api + shared/api/auth: session, OTP, OAuth, RBAC, deletion, notifications, audit, Teacher approval |
| BF-02 | writing, learning, review, grammar, progress; learningContract.js | learning.js, learning.mock.js | feature/api: recognition, versioned mastery, Leitner, daily XP/streak, idempotency |
| BF-03 | dictionary, reports, content-management dictionary/topic/import | importRows.js, content.js, management.js | dictionary/api reports/api content-management/api: search, protected fields, import transaction, reports |
| BF-04 | exams, grammar, moderation, content-management; examContract.js | exams.js, content.js, management.js, exams.mock.js | feature/api: snapshots, server clock, scoring, question groups, versioning, post-publication moderation |
| BF-05 | classes, teachers; class/assignment dialogs, gradebook, Teacher views | classes.js, classes.mock.js | classes/api teachers/api: membership, consent, cap, assignment criteria, private generated exam, submission, suspension |

Tất cả paths tương đối src/features hoặc mocks/implementations trừ fixture. Chi tiết route/quyền: screen-coverage và router.jsx. Gateway injection duy nhất src/app/providers.jsx; UI không import fixtures/store. Hợp đồng JS/JSDoc là seam bàn giao, adapter chưa có, cần thống nhất payload/error/status trước khi thay mock. Không giao tên thành viên khi chưa được chỉ định. UI state cần giữ: loading/empty/error/forbidden/unavailable/conflict; validation ở client và server; dialog destructive cần lý do/xác nhận; không mất lịch sử khi ẩn/restore.
