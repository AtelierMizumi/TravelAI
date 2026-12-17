# Trải nghiệm người dùng và không gian TravelAI

## Tham chiếu

Đã xem khung hình video demo https://www.youtube.com/shorts/5m4pK6sMb90 (Coding With Moji, “Claude Built This 3D Website in Minutes”, 19 giây). Video là trải nghiệm tham quan nội thất với các điểm tương tác. Không sao chép video hoặc mô hình của tác giả vào ứng dụng.

Pin UI: https://github.com/shadcn-labs/pin-ui. Hai mẫu Liquid Tabs và Task Card được chuyển thể cho Expo; không thêm CLI/hook. [Chi tiết](pin-ui/README.md).

## Những gì có trong ứng dụng

- Trang chủ: hành động chụp/khám phá, ba thẻ bắt đầu hành trình, lọc địa danh có ảnh 360; thẻ địa danh có hiệu ứng nhẹ và hỗ trợ giảm chuyển động.
- User: nền giấy sáng và tông xanh thiên nhiên; danh mục mở sẵn tìm kiếm, bộ lọc dạng tab; hồ sơ chia Chuyến đi/Hồ sơ/Bài viết/Ví; các màn hình dùng chung kế thừa hệ thống nút, thẻ và ô nhập.
- Admin: bảng điều khiển có thẻ tác vụ nhanh; nhóm điều hướng trên màn hình nhỏ dùng PinTabs; danh mục địa điểm/khách sạn có biên tập cảnh 360.
- Nhận diện: camera nằm ngay trong ứng dụng, chụp → xem lại → chụp lại hoặc dùng ảnh → đồng ý gửi → phân tích. Ảnh không tự gửi khi mở camera hoặc khi nhấn chụp. Camera được đóng khi rời màn hình.
- Trang địa danh: bản đồ khu vực 3D MapLibre 5.6.2 + OpenFreeMap tại tọa độ trong danh mục. Xoay, nhìn từ trên cao, về điểm đến, phóng to và toàn màn hình. Chiều cao công trình theo dữ liệu bản đồ; không phải mô hình chụp quét hay ảnh vệ tinh. Chỉ tải khi người dùng mở.
- Địa danh/khách sạn: bộ xem ảnh 360 Pannellum 2.5.6, chọn cảnh khu vực/tòa nhà/phòng và đi tới cảnh kế tiếp. Tối đa 12 cảnh, nguồn HTTPS, thông tin quyền sử dụng bắt buộc. Trên native, panorama mở trong trình duyệt. `EXPO_PUBLIC_WEB_URL` trỏ bản web đã triển khai để mở bản đồ 3D từ app native.

## Dữ liệu và giới hạn

Ảnh đại diện được tự tải từ Wikimedia, lưu tại `apps/mobile/public/images/landmarks`; nguồn, tác giả, giấy phép và checksum tại `shared/image-credits.json`. Ảnh 2D không được đưa vào bộ xem 360. Ảnh 360 phòng/tòa nhà phải là của đúng khách sạn và có quyền sử dụng; hiện danh mục chưa có nguồn ảnh nội thất 360 đã xác minh. Hệ thống hiển thị tình trạng chưa có ảnh thay vì ảnh phòng giả.

Tour 360 là chuyển giữa các ảnh toàn cảnh, chưa phải đi tự do trong mô hình 3D như một bộ quét Matterport. Muốn chuyển động có thị sai/đi bộ như mô hình thật cần tài sản glTF hoặc bộ chụp quét riêng của cơ sở. Không thể khôi phục các góc khuất thực tế chỉ từ một ảnh 2D.

## Vận hành

Backend dùng `ddl-auto=update` theo cấu hình có sẵn và tạo bảng element collection lưu cảnh theo thứ tự. Khởi động lại backend để có API `scenes`; bảo toàn dữ liệu đã có và chỉ cập nhật khi quản trị viên nhấn Lưu. Không thay backend đang chạy hoặc chỉnh dữ liệu thật trong lúc kiểm thử. Ảnh panorama đặt trên host cho phép CORS. Bản đồ cần mạng tới OpenFreeMap, ảnh 360 cần mạng tới host ảnh. Web camera cần HTTPS hoặc localhost.

## Xác minh

Đã export bản web và mở trang chủ, chi tiết Cầu Long Biên, tải bản đồ 3D và thử nút xoay/nhìn từ trên cao, thử giao diện nhận diện ở viewport 390 × 844, mở/đóng modal camera trước khi xin quyền. Không bật camera vật lý hay gửi ảnh thực tế khi kiểm thử. Chưa kiểm thử trên điện thoại vật lý hoặc đăng nhập tài khoản admin thật.
