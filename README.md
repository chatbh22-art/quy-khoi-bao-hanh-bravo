# Quỹ khối bảo hành Bravo

Website quản lý tiền quỹ thu chi, lập kế hoạch dự chi và báo cáo tài chính nội bộ cho **Khối Bảo hành Bravo**.

- **Địa chỉ website chính thức (GitHub Pages 24/7):** https://chatbh22-art.github.io/quy-khoi-bao-hanh-bravo/
- **Đặc điểm vận hành:**
  - Chạy tĩnh 100% (không máy chủ ngủ đông, không sập, không phụ thuộc CDN ngoài).
  - Không yêu cầu đăng nhập lại hay hết phiên OAuth.
  - Lưu trữ cục bộ kép **IndexedDB + LocalStorage** (tự động khôi phục chéo nếu một tầng bị xóa) kèm tùy chọn tự động lưu file `.json` trên máy tính.
  - Tích hợp **Đồng bộ Đám mây** miễn phí qua **Google Sheets** (`google-apps-script.gs`) hoặc **Supabase** (`supabase-schema.sql`) và tạo link chia sẻ 1 chạm cho cả khối.

## Hướng dẫn nhanh kết nối Đồng bộ Đám mây (2 phút)

### Cách 1: Google Sheets (Khuyên dùng)
1. Tạo một Google Sheet mới → **Tiện ích mở rộng (Extensions)** → **Apps Script**.
2. Dán toàn bộ nội dung tệp [`google-apps-script.gs`](./google-apps-script.gs) vào và lưu.
3. Nhấn **Triển khai (Deploy)** → **Tùy chọn triển khai mới** → **Ứng dụng web** → Thực thi dưới tên **Tôi** → Ai có quyền truy cập: **Bất kỳ ai**.
4. Dán URL Web App (`/exec`) vào nút **Đồng bộ Đám mây** trên website.

### Cách 2: Supabase
1. Tạo dự án miễn phí tại Supabase → **SQL Editor**.
2. Chạy toàn bộ mã trong tệp [`supabase-schema.sql`](./supabase-schema.sql).
3. Lấy `Project URL` và `anon public key` trong **Project Settings → API** và nhập vào tab **Supabase** trong mục **Đồng bộ Đám mây** trên website.
