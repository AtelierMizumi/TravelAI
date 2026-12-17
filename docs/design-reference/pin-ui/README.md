# Pin UI trong TravelAI

Nguồn chính thức: https://github.com/shadcn-labs/pin-ui và https://pinui.xyz.
Upstream README công bố các component theo MIT. Tên/logo và ảnh demo không thuộc giấy phép component; TravelAI không sao chép các tài nguyên đó.

Các mẫu đã xem: `components/library/LiquidTabs.tsx`, `components/library/TaskCard.tsx`. TravelAI triển khai lại các mẫu tương tác thành `src/components/pin-ui/index.tsx` với React Native và Reanimated: nhóm tab có trạng thái chọn/focus/hover và thẻ tác vụ có CTA. Đây là bản chuyển thể cho Expo, không phải cài toàn bộ website Next.js hoặc chạy shadcn CLI.

Dùng ở: bộ lọc điểm đến trang chủ, bộ lọc danh mục, điều hướng admin trên điện thoại, thẻ bắt đầu hành trình và thao tác nhanh admin. Không mang dữ liệu demo, số liệu giả hoặc theo dõi của website nguồn vào sản phẩm.
