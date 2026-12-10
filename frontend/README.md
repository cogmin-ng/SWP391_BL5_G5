# Frontend Komorebi

Frontend React, JavaScript/JSX, CSS Modules và Vite. Dùng Node.js 24.

## Chạy trong khi phát triển

Tại thư mục `frontend`:

```powershell
npm.cmd ci
npm.cmd run dev
```

Khởi động Spring theo [README chính](../README.md). Vite chuyển API và ảnh nét sang Spring ở `127.0.0.1:8080`. Nếu dùng cổng khác, đặt `JLPT_API_URL` trước khi mở Vite.

## Kiểm tra

```powershell
npm.cmd run lint
npm.cmd run test
npm.cmd run build
npm.cmd run check:architecture
```

- [Cấu trúc component và luồng API](docs/component-map.md).
- [Phạm vi và phần còn thiếu](docs/functionality-gap-review.md).
- [Hướng dẫn gọi API](../docs/api/API.md).
