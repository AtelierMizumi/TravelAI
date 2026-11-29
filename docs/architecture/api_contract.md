# Hợp đồng API (bản chạy TravelAI 2.0)

> Cập nhật 30/11/2026 theo corrective intake PR #78 từ mã nguồn `backend` và `ai-service`. Các đường dẫn công khai qua một origin: `/api/*`, `/ws`; các route provider `/ai/*` bị đóng tại edge (ngoại lệ metadata chỉ đọc được nêu bên dưới). Lỗi được ApiErrors xử lý trả `application/problem+json`, giữ thêm `message`/`code` để tương thích client. Các thao tác ghi trên `places`, `tours`, `hotels`, `admin`, `users`, `system-settings` yêu cầu ADMIN.

## Backend (`/api`)

| Nhóm | Điểm cuối |
|---|---|
| Xác thực `/auth` | `POST register`, `login`, `logout`, `password-reset/request`, `password-reset/verify`, `password-reset/confirm`; `GET me`; `PUT profile/{id}`, `change-password/{id}` |
| Địa điểm `/places` | `GET /`, `GET /{id}`, `GET /resolve?landmarkCode=`, `GET /{id}/services` (tour + khách sạn cùng tỉnh, `matchType=SAME_PROVINCE`); `POST`, `PUT /{id}`, `DELETE /{id}` (ADMIN) |
| Tour `/tours`, Khách sạn `/hotels` | `GET /`, `GET /{id}`; `POST`, `PUT /{id}`, `DELETE /{id}` (ADMIN; trả **409** khi đã có đặt chỗ) |
| Đặt chỗ `/booking` | `GET offers`, `offers/{id}/availability`, `bank`, `bank/institutions`, `bookings`, `bookings/{id}/history`, `reviews/{id}`; `POST bank/link`, `reviews`, `reviews/{id}/pay`, `bookings/{id}/cancel`, `bookings/{id}/no-show`; quản trị: `offers`, `calendars`, `bank/accounts`, `bookings/{id}/correct-no-show` |
| Đặt chỗ cũ `/tour-bookings`, `/hotel-bookings` | `GET`; tất cả thao tác ghi trả **409**, dùng canonical `/booking` |
| Đánh giá `/ratings` | `POST /`, `GET /{kind}/{catalogId}` |
| Bảng tin `/posts` | `GET /`, `GET /user/{userId}`, `GET /admin/all`; `POST /`, `PUT /{id}`, `DELETE /{id}`, `PUT /{id}/approve`, `PUT /{id}/reject`, `POST /{postId}/like`, `/comments`, `/share` |
| Xã hội | `/follows` (`POST toggle`, `GET stats/{userId}`, `GET check`), `/people`, `/notifications` |
| Chat `/chat` + WebSocket `/ws` | `POST send`, `GET conversation`, `GET inbox/{userId}`, `GET unread/{userId}`, `PUT read` |
| Quản trị | `/admin` (`GET stats`, `analytics`, `users`), `/admin/system-settings`, `/system-settings` (`GET` công khai, `PUT` ADMIN), `/users` (khóa, cấp/gỡ quyền, xóa) |
| Trợ lý `/ai` (backend) | `POST chat`, `voice`; `detect` cũ trả **410** |

## Nhận diện có quota (CR-04, WBS 1.5.3)

`POST /api/vision/recognize` nhận multipart `file`, `consent=true`, session Bearer và `Idempotency-Key` (1–128 ký tự). Guest phải đăng nhập (401); policy CR-04 này thay thế quyền guest nhận diện trong SRS cũ. FREE có 10 lượt/ngày (Asia/Ho_Chi_Minh), hội viên có unlimitedAi và ADMIN không giới hạn.

Một transaction ngắn ghi reservation idempotent và consume quota nguyên tử trước provider I/O. Request đã được chấp nhận dispatch tính một lượt kể cả provider fail/timeout (502/504), vì timeout không chứng minh provider chưa tính phí. Không refund tự động. Retry cùng key và cùng ảnh trả kết quả đã lưu, không consume/gọi provider lại; cùng key khác ảnh trả 409. Request đang pending (kể cả crash sau admission) trả 409 và không tự dispatch lại. Người dùng có thể tạo attempt mới với key mới; attempt đó tính lượt mới. Input sai/quota hết bị từ chối trước provider.

Web, Android và ảnh mẫu phải dùng gateway này. AI `/ui` trực tiếp không có quyền gọi provider từ browser; dùng màn hình nhận diện của ứng dụng sau đăng nhập. Caddy chỉ proxy GET metadata `/ai/places/summary`, đóng các đường AI còn lại, Compose không publish port AI. Backend đặt `X-TravelAI-Internal` từ token server-only; mọi identity/quota/internal header do client cung cấp đều không được chuyển tiếp. AI fail-closed khi token không cấu hình hoặc sai. Chạy `scripts/gen-secrets.sh` để tạo token riêng; không đặt trong biến `EXPO_PUBLIC_*`.

## AI service (chỉ nội bộ)

| Điểm cuối | Mô tả |
|---|---|
| `GET /` | Tình trạng: `googleVisionConfigured`, `localLandmarkModel` |
| `POST /detect` | `multipart`: `file`, `consent=true`; trả tên, `recognitionStatus` (`identified`, `predicted`, `unknown`), tọa độ, độ tin cậy, `landmarkCode`, `province`. Tệp quá 10 MB bị từ chối (413); lỗi nhà cung cấp trả 502/503 |
| `GET /places/summary` | Tóm tắt địa điểm theo tên |

## Body cho các thao tác booking

`PUT /booking/bank/cards/{id}` yêu cầu JSON object có `status` thuộc ACTIVE/LOCKED/SUSPENDED/CLOSED, chỉ ADMIN. `POST /booking/bookings/{id}/cancel` yêu cầu `reason` thuộc VOLUNTARY (chủ booking) hoặc SERVICE_UNAVAILABLE (ADMIN). `no-show` yêu cầu ADMIN và reason văn bản không rỗng; releaseResources có thể bỏ qua (mặc định tập rỗng). Body thiếu/JSON null/object thiếu field trả 400 trước mutation.

Phí đổi lịch = 20% `feeBasis` (số tiền của charge CONFIRMED ban đầu sau ưu đãi), làm tròn theo backend; VIP đủ quyền miễn lần đầu có fee=0. Quote trả `fee`, `feeBasis` và `rescheduleFeeWaived` (quyền miễn đã áp dụng, không suy từ fee=0); client hiển thị các giá trị này, không tính lại từ giá catalog hiện tại. Lịch sử thanh toán giữ nguyên số tiền đã trả.

Ứng dụng giữ key khi retry ảnh có kết quả chưa rõ; sau thành công hoặc khi người dùng chọn ảnh lại thì bắt đầu attempt mới.

Chat/voice dùng cùng reservation nguyên tử và cùng bảng quota với nhận diện: validate/rate-limit trước admission, không giữ transaction DB khi gọi Gemini. Giữ contract cũ: lỗi provider của chat/voice hoàn reservation đúng một lần theo ngày đã consume; thành công tính một lượt. Hoàn dùng row lock + trạng thái terminal, không thể hoàn lại lượt của request khác khi retry callback. Nếu process crash sau admission thì giữ lượt (không hoàn tự động khi chưa biết provider outcome). Nhận diện vẫn tính lượt dispatch kể cả timeout/fail theo contract riêng ở trên.
