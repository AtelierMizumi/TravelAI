# Tài liệu thiết kế TravelAI

Các nguồn được tải riêng vào `~/WorkSpace/travelai-design-skill-audit` để kiểm tra trước. Các bản sao trong thư mục này là tài liệu tham khảo, không phải gói cài đặt hay mã chạy trong ứng dụng.

- [Emil Kowalski – skills](https://github.com/emilkowalski/skills), commit `64eb3de`: tài liệu animate-expo và giấy phép MIT được sao chép. Chú ý dùng transform/opacity, hoạt ảnh ngắn và hỗ trợ giảm chuyển động.
- [Impeccable](https://github.com/pbakaus/impeccable), commit `d41d986`: sao chép hai tài liệu tham khảo và giấy phép Apache 2.0. Launcher của dự án có thể tải và chạy binary, nên không chạy hoặc đưa vào ứng dụng.
- [Taste Skill](https://github.com/Leonxlnx/taste-skill), commit `f6b7657`: tham khảo phân cấp thị giác, khoảng cách và các trạng thái tương tác. Không cài hook hoặc script; tệp skill gốc khai báo hook tự động chạy chương trình.

Đã rà soát tĩnh các hướng dẫn và kiểm tra các mẫu lệnh đáng ngờ; chưa quét toàn diện hoặc chứng minh các repo không có mã độc. Không thêm dependency, bí mật hay script chạy tự động từ ba nguồn. Muốn cài đầy đủ các skill này cần đánh giá riêng toàn bộ mã thực thi và hook.

- [Pin UI](https://github.com/shadcn-labs/pin-ui): đã đọc Liquid Tabs, Task Card và README giấy phép, chuyển thể các mẫu tương tác cho Expo. [Ghi chú tích hợp](pin-ui/README.md).
- [Trải nghiệm không gian và phạm vi xác minh](IMMERSIVE-UX.md): bản đồ 3D, tour ảnh 360, camera trong ứng dụng và giới hạn dữ liệu thực tế.
