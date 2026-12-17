# Bản dựng desktop Linux và Windows (Electron)

Ngày: 08/12/2026. Gói WBS 1.8.9. Issue: #108.

## Mục tiêu
Người dùng tải một tệp cài đặt (Linux: `AppImage`, `deb`; Windows: `nsis` và `zip` portable) từ GitHub Releases, mở ra thấy đúng ứng dụng web của TravelAI và dùng được các luồng chính (đăng nhập, nhận diện ảnh, đặt chỗ mô phỏng, chat).

## Quyết định
1. **Bọc bản web đã xuất** (`expo export --platform web`, thư mục `apps/mobile/dist`), không viết lại giao diện. Bản này dựng với `EXPO_PUBLIC_API_URL=https://travelai.minhthuan.dev/api` và `EXPO_PUBLIC_AI_API_URL=https://travelai.minhthuan.dev/ai`, giống ảnh Docker `web`.
2. **Nạp bằng giao thức `app://travelai/`, không dùng `file://`.** Bản xuất dùng đường dẫn tuyệt đối (`/_expo/static/...`) nên `file://` sẽ hỏng. Địa chỉ không có đuôi tệp trả `index.html` để router phía client xử lý.
3. **CORS và WebSocket:** backend chỉ cho phép danh sách origin cố định (`travelai.cors.allowed-origins`, không dùng `*`). Thay vì sửa cấu hình máy chủ production, tiến trình chính của Electron chỉ với các request tới máy chủ API: đổi header `Origin` thành origin production khi gửi đi, và đổi `Access-Control-Allow-Origin` thành `app://travelai` khi nhận về. Không đụng tới máy chủ.
4. **Bảo mật cửa sổ:** `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`; CSP chỉ cho phép `self` và máy chủ API (HTTPS và WSS); chặn điều hướng khỏi `app://travelai` (mở trình duyệt hệ thống cho liên kết ngoài); không có `preload` vì ứng dụng không cần API Node.
5. **Mất mạng:** gói giao diện nằm cục bộ nên mất mạng không làm cửa sổ trắng; ứng dụng dùng các cơ chế dự phòng sẵn có (ví dụ dữ liệu ngoại tuyến của trang chủ). `offline.html` chỉ hiện khi gói giao diện bị thiếu hoặc hỏng.
6. **Không làm ở bản đầu (YAGNI):** tự cập nhật, ký mã, macOS, thông báo hệ thống. Windows sẽ hiện cảnh báo SmartScreen vì bản dựng chưa ký; ghi rõ trong ghi chú phát hành.

## Tiêu chí nghiệm thu
- Tag `vX.Y.Z` tạo release có `.AppImage`, `.deb`, `.exe`, `.zip` và một `SHA256SUMS-desktop.txt` do job tổng hợp tạo (tên riêng để không ghi đè `SHA256SUMS.txt` của APK Android).
- Kiểm tra tự động: `node --test apps/desktop/tests/*.test.mjs` xanh trong CI.
- Kiểm tra tay trên Linux và Windows: mở app, đăng nhập tài khoản demo, nhận diện một ảnh, tắt mạng, mở lại app thấy giao diện vẫn lên và báo lỗi kết nối ở chỗ cần mạng thay vì cửa sổ trắng.
- Còn lại chưa chứng minh được trong CI: chạy thật trên Windows (chỉ dựng được trong CI, chưa có máy để mở).
