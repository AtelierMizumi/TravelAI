# Nghiệm thu Android: `v2.1.0` (08/12/2026)

Môi trường: Waydroid (Android 13, x86_64) trên Arch Linux; `adb` từ Android SDK; kiểm tra bằng `apksigner` build-tools 37.0.0. Không có thiết bị vật lý.

## Kết quả

| # | Bước | Kết quả | Bằng chứng |
|---|------|---------|-----------|
| 1 | Tải `TravelAI-v2.1.0-android.apk` (134 282 990 byte) từ GitHub release `v2.1.0` | Đạt | `gh release download` |
| 2 | SHA-256 khớp `SHA256SUMS.txt` của release | Đạt | `25b5fee80ce424c3e7f3fba66a810e206cc875f391c3bc5893a7b235f44d6f80` |
| 3 | `apksigner verify --print-certs -v` | Đạt: "Verifies", chữ ký APK Signature Scheme v2, 1 signer | `CN=TravelAI, OU=Mobile, O=TravelAI, C=VN`; cert SHA-256 `a0bcc61fce2f387bd3dd04094e54cfaa123bd8667913dfd4864d168b94b663a1` |
| 4 | `adb install -r` | Đạt: `Success` | `com.anonymous.travelai`, versionName 2.1.0, versionCode 2, targetSdk 36 |
| 5 | Mở app (`MainActivity`) | Đạt: tiến trình chạy, `logcat -b crash` rỗng | `android/01-launch.png` |
| 6 | Chuyển tab Khám phá / AI / Tài khoản | Đạt: 3 màn hiển thị đúng | `android/02-explore.png`, `03-ai.png`, `04-account.png` |
| 7a | Đăng ký tài khoản kiểm thử mới trên prod (API), đăng nhập, gọi `/api/vision/recognize` (cùng endpoint app dùng) với ảnh Cầu Vàng | Đạt: HTTP 200, nhận "Golden Bridge" ở chế độ dự phòng (Google Vision); ảnh ngoài danh mục trả 200 nhưng không có tên địa danh | Chạy bằng API, không phải qua giao diện Android |
| 7b | Đăng nhập (người dùng nhập), chọn ảnh Cầu Vàng, bật đồng ý Google Cloud Vision, bấm Phân tích hình ảnh trên giao diện Android (`v2.1.0`) | **Không đạt**: app báo "AI Service trả lỗi HTTP 404." | `android/05-detect-404-v2.1.0.png`. Nguyên nhân: bản `v2.1.0` (commit `4b1ae47`) gọi `/ai/detect`, endpoint công khai này đã đóng trên prod; bản hiện tại gọi `/api/vision/recognize` (đã chạy 200 ở hàng 7a). Đã kiểm lại với `android-preview`: xem hàng 7d |
| 7d | Cài `android-preview` (`2.1.1-preview.dc4f76c`, SHA-256 `1cbafcc7c8bf6fc65af5e278ab65b0e8e14392eb8e188b39af0679b22e506324` khớp `SHA256SUMS.txt`, APK Signature Scheme v2, ký debug) lên Waydroid sau khi gỡ `v2.1.0` (khác khóa ký nên không cài đè được), đăng nhập (người dùng nhập), chọn Cầu Vàng, bật đồng ý, bấm Phân tích hình ảnh | **Đạt**: app hiện "AI dự đoán: Golden Bridge" cùng nhãn Google Vision, không còn HTTP 404 | `android/06-detect-ok-preview.png`. Xác nhận nguyên nhân hàng 7b nằm ở APK `v2.1.0` cũ; bản dựng từ `main` đã chứa #77 chạy đúng |
| 7c | Đặt tour mô phỏng qua giao diện Android | **Chưa kiểm** | Cần thẻ mô phỏng do quản trị liên kết |

## Giới hạn khi trích dẫn

- Chỉ khẳng định: bản `v2.1.0` ký bằng khóa riêng (không phải khóa debug mặc định của Android), checksum khớp, cài và mở được trên Android 13 x86_64.
- Chưa khẳng định: luồng nhận diện ảnh và đặt tour trên Android, chạy trên thiết bị ARM thật. Vì vậy không đóng #50 dựa vào tệp này.
- `android-preview` ký bằng khóa debug, khác chứng chỉ của `v2.1.0`; xem hàng 7d.

## Web (cùng ngày, `https://travelai.minhthuan.dev`)

`/` 200, `/api/places` 200, `/api/places/1` 200; `scripts/smoke-edge.sh` in toàn PASS (địa điểm ≥ 12, tour ≥ 8, khách sạn ≥ 8, ảnh `image/jpeg`, `nosniff`, CORS từ chối origin lạ, `/ai/detect` đóng, nhận diện ẩn danh bị chặn).
