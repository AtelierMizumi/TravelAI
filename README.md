# TravelAI — nền tảng du lịch nhận diện địa danh bằng AI

Người dùng tải ảnh lên, hệ thống nhận diện địa danh (Google Cloud Vision, có thể kết hợp mô hình nội bộ tùy chọn), hiển thị mô tả, tọa độ, độ tin cậy, rồi gợi ý tour và khách sạn **cùng tỉnh** để đặt chỗ. Ngoài ra có bảng tin cộng đồng, nhắn tin thời gian thực, đánh giá và khu quản trị.

- **Bản chạy công khai:** đã dừng ngày 31/12/2026 sau khi hoàn thành đồ án; chạy lại theo phần cài đặt bên dưới.
- **Bản cài Android (APK):** [GitHub Releases (mới nhất)](https://github.com/AtelierMizumi/TravelAI/releases/latest)
- **Bảng công việc:** [GitHub Project #2](https://github.com/users/AtelierMizumi/projects/2)
- **Đồ án môn:** Phát triển ứng dụng di động đa nền tảng, Quản trị dự án phần mềm; nhóm 3 kỹ sư (xem mục "Đội ngũ").

## Kiến trúc

```mermaid
flowchart LR
    App["Expo app (web + Android)<br/>apps/mobile"] -->|HTTPS /api| Backend["Spring Boot 3<br/>backend"]
    App -->|HTTPS /ai| AI["FastAPI<br/>ai-service"]
    Backend --> DB[("PostgreSQL 16")]
    AI --> Vision["Google Cloud Vision"]
    AI -.optional.-> Model["Mô hình ONNX nội bộ"]
    Shared["shared/<br/>danh mục địa danh + tỉnh"] --> Backend
    Shared --> AI
```

| Thư mục | Vai trò |
|---|---|
| `apps/mobile` | Một mã nguồn Expo/React Native cho web và Android; có khu quản trị |
| `backend` | Spring Boot 3.5, Java 25: xác thực theo phiên, danh mục, đặt chỗ + thanh toán **mô phỏng**, đánh giá, bảng tin, chat WebSocket/STOMP, thống kê, cấu hình |
| `ai-service` | FastAPI: tiền xử lý ảnh, Google Vision, Wikipedia, mô hình nội bộ tùy chọn |
| `shared` | Danh mục địa danh, tỉnh và nguồn ảnh dùng chung cho backend và AI |
| `deploy`, `scripts` | Caddy, Cloudflare Tunnel, deploy agent kiểu pull (backup DB, smoke test, tự rollback), seed dữ liệu |

Bản v1 (React/Vite + `services/core` + `services/ai`) đã được đóng băng ở tag `v1-vite-core-final` và không còn nằm trong cây mã nguồn.

## Chức năng

### Phân hệ khách hàng

- Đăng ký, đăng nhập, đăng xuất, quên mật khẩu bằng mã gửi qua email, hồ sơ và ảnh đại diện.
- Nhận diện địa danh từ ảnh chụp hoặc ảnh tải lên, có thể cắt và phóng to vùng cần nhận diện, kèm độ tin cậy và gợi ý dịch vụ cùng tỉnh.
- Khám phá địa danh, tour, khách sạn; đánh giá 1–5 sao.
- Đặt tour và khách sạn, thanh toán **mô phỏng**, xem lịch sử, đổi lịch và hủy chuyến.
- Gói VIP và quảng cáo tài trợ (mô phỏng).
- Bảng tin cộng đồng (đăng bài, thích, bình luận, chia sẻ, theo dõi), nhắn tin thời gian thực, thông báo, trợ lý AI.

### Phân hệ admin

- Tổng quan số liệu và doanh thu.
- Quản lý người dùng: khóa/mở tài khoản, cấp và gỡ quyền quản trị.
- Quản lý địa danh, tour, khách sạn, lịch bán; không cho xóa dịch vụ đã có đặt chỗ.
- Quản lý đơn đặt chỗ, khách không đến (no-show), đối soát giao dịch.
- Duyệt hoặc từ chối bài viết và quảng cáo, chỉnh giá gói, cấu hình hệ thống và chế độ bảo trì.

## Công nghệ sử dụng

| Phần | Thư viện chính |
|---|---|
| Frontend (web, Android, desktop) | Expo ~58, React 19.3, React Native 0.88, react-native-web, Expo Router, Expo Camera, Expo Image Picker, React Native Reanimated, STOMP.js, three.js, Electron |
| Backend | Java 25, Spring Boot 3.5, Spring Data JPA, Spring WebSocket/STOMP, Spring Mail, Lombok, PostgreSQL 16 |
| Dịch vụ AI | Python, FastAPI, Uvicorn, google-cloud-vision, ONNX Runtime, Pillow, NumPy |
| Hạ tầng | Docker Compose, Caddy, Cloudflare Tunnel, GitHub Actions, GHCR |

## Cách dùng thử

- **Web:** bản công khai đã dừng; dựng stack local theo hướng dẫn bên dưới.
- **Android:** tải file APK ở [GitHub Releases](https://github.com/AtelierMizumi/TravelAI/releases/latest), mở file trên điện thoại và cho phép cài từ nguồn này.
- **Windows, Linux:** tải bản `.exe`/`.zip` hoặc `.AppImage`/`.deb` ở cùng trang Releases.
- **Máy cá nhân:** làm theo mục dưới.

## Cài đặt và chạy trên máy

Hướng dẫn cho Linux (Windows dùng WSL2). Cần Git, Docker kèm Docker Compose, Node.js 22.18 trở lên, Python 3 và OpenSSL. Cổng `8088` phải trống.

```bash
git clone https://github.com/AtelierMizumi/TravelAI.git
cd TravelAI
printf 'POSTGRES_PASSWORD=TravelAI_Db2026\nSEED_ADMIN_PASSWORD=TravelAI@Admin2026\nSEED_USER_PASSWORD=TravelAI@User2026\n' > .env
npm --prefix apps/mobile ci
bash scripts/e2e-up.sh
```

`scripts/e2e-up.sh` dựng bản web, tạo khóa bí mật còn thiếu, khởi động PostgreSQL, backend, dịch vụ AI, Caddy và nạp dữ liệu mẫu. Xong thì mở http://127.0.0.1:8088. Dừng và **xóa dữ liệu** của stack này bằng `bash scripts/e2e-down.sh`.

### Tài khoản trên máy cá nhân

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Quản trị viên | `admin@demo.travelai.test` | `TravelAI@Admin2026` |
| Người dùng | `minh.quan@demo.travelai.test` | `TravelAI@User2026` |

Các mật khẩu này chỉ dành cho stack chạy trên máy cá nhân. Bản công khai dùng mật khẩu khác.

### Cơ sở dữ liệu

PostgreSQL 16, database `travel_ai`, user `travelai_user`, mật khẩu `TravelAI_Db2026` (đặt bằng dòng `POSTGRES_PASSWORD` ở trên, chỉ dùng trên máy cá nhân). Backend tự tạo bảng khi khởi động (`backend/src/main/resources`). Mở dòng lệnh SQL:

```bash
docker exec -it travelai-e2e-postgres-v2-1 psql -U travelai_user -d travel_ai
```

### Biến môi trường

Xem `.env.example`. Không commit `.env` và các file khóa.

| Biến | Ý nghĩa |
|---|---|
| `POSTGRES_PASSWORD` | Mật khẩu PostgreSQL |
| `HOST_GCP_KEY` | Đường dẫn file JSON service account của Google Cloud Vision. Bắt buộc nếu muốn nhận diện ảnh; script e2e dùng file rỗng |
| `HOST_MESSAGE_KEY` | Đường dẫn khóa mã hóa tin nhắn |
| `AI_INTERNAL_TOKEN` | Khóa nội bộ giữa backend và dịch vụ AI |
| `GEMINI_API_KEY` | Tùy chọn, cho trợ lý AI |
| `TRAVELAI_SMTP_PASSWORD`, `TRAVELAI_SMTP_FROM`, `TRAVELAI_RESET_SECRET` | Tùy chọn, gửi mã quên mật khẩu |

Muốn thử nhận diện ảnh trên máy: chạy `scripts/e2e-up.sh` một lần, sau đó **sửa** dòng `HOST_GCP_KEY=` mà script đã ghi trong `.env` thành đường dẫn file service account, rồi chạy lại script.

### Chạy khi phát triển

`npm run dev:web` chạy Expo web, backend và dịch vụ AI trực tiếp trên máy (cần PostgreSQL, JDK và Python). Chi tiết: [docs/ngoc-2.0/HUONG_DAN_CHAY.md](docs/ngoc-2.0/HUONG_DAN_CHAY.md). Triển khai công khai: [docs/deploy/RUNBOOK.md](docs/deploy/RUNBOOK.md).

## API

| Nhóm | Endpoint tiêu biểu |
|---|---|
| Xác thực | `POST /api/auth/register`, `/login`, `/logout`; `GET /api/auth/me`; `POST /api/auth/password-reset/request` |
| Nhận diện ảnh | `POST /api/vision/recognize` |
| Địa danh, tour, khách sạn | `GET /api/places`, `/api/places/{id}/services`, `/api/tours`, `/api/hotels` |
| Đặt chỗ mô phỏng | `GET /api/booking/offers`, `POST /api/booking/reviews`, `POST /api/booking/reviews/{id}/pay`, `POST /api/booking/bookings/{id}/cancel` |
| VIP, quảng cáo | `GET /api/monetization/catalog`, `POST /api/monetization/subscriptions/purchase` |
| Cộng đồng | `GET/POST /api/posts`, `POST /api/posts/{postId}/like`, `PUT /api/posts/{id}/approve` |
| Quản trị | `GET /api/admin/stats`, `/analytics`, `/users` |
| Thời gian thực | WebSocket STOMP tại `/ws` |

## Hướng dẫn sử dụng

**Khách hàng**

1. Đăng ký hoặc đăng nhập.
2. Vào mục nhận diện, chọn ảnh, đồng ý cho xử lý ảnh rồi gửi.
3. Mở địa danh trong kết quả, chọn tour hoặc khách sạn cùng tỉnh.
4. Liên kết tài khoản ngân hàng mô phỏng, xem báo giá, xác nhận thanh toán.
5. Xem đơn ở mục chuyến đi; đổi lịch hoặc hủy theo chính sách của đơn.

**Quản trị viên**

1. Đăng nhập bằng tài khoản quản trị và mở trang quản trị.
2. Xem số liệu, quản lý người dùng, danh mục và đơn đặt chỗ.
3. Duyệt bài viết, quảng cáo và chỉnh cấu hình hệ thống.

## Kiểm thử và CI

| Phần | Lệnh |
|---|---|
| Backend (cần PostgreSQL) | `scripts/test-backend.sh` hoặc `cd backend && ./mvnw test` |
| Ứng dụng | `cd apps/mobile && npm run lint && npm test && npx tsc --noEmit` |
| AI service | `cd ai-service && python -m unittest discover -s tests -v` |
| Stack + smoke | `scripts/smoke-edge.sh <url>` |

CI (`.github/workflows/ci.yml`) chạy 8 job gồm governance, quét secret, backend trên Postgres, ứng dụng, AI service, script triển khai, stack compose có smoke test và xuất bản image lên GHCR.

## Giới hạn đã biết

- Thanh toán là **mô phỏng** (không kết nối ngân hàng hay cổng thanh toán thật).
- Mô hình nhận diện nội bộ **không nằm trong image**: tải bằng `scripts/download-landmark-model.py` (có kiểm tra SHA-256). Khi thiếu tệp, dịch vụ chạy chỉ với Google Vision. Kết quả chỉ có mô hình luôn được ghi là *dự đoán* và không tự gắn dịch vụ theo tỉnh.
- Chưa có kiểm thử đầu-cuối tự động trên thiết bị Android thật.

## Đội ngũ

| Thành viên | Phụ trách chính |
|---|---|
| Trần Minh Thuận (`@AtelierMizumi`) | Kiến trúc, AI Vision, Docker/CI/CD, triển khai, hardening bảo mật, quản lý dự án |
| Hoàng Văn Đức (`@duchayslay`) | Backend lõi v1 (xác thực, danh mục, đặt chỗ, đánh giá, chat, quản trị), mô hình ONNX, nguyên tắc chặn xóa dịch vụ đã có đặt chỗ |
| Lê Văn Ngọc (`@ngoctapcodee`) | Giao diện v1, bản viết lại TravelAI 2.0 (Expo, backend, AI service), danh mục địa danh theo tỉnh |

Quy ước làm việc: [AGENTS.md](AGENTS.md), [COLABORATION.md](COLABORATION.md). Commit theo Conventional Commits có mã issue, nhánh `feat/wbs-<id>-<mô-tả>`.
