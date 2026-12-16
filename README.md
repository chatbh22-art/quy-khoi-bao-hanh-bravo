# Quỹ khối bảo hành Bravo

Website quản lý tiền quỹ thu chi, lập kế hoạch dự chi và báo cáo tài chính cho **Khối Bảo hành Bravo**, đồng bộ dữ liệu thật từ Google Sheet **Tiền quỹ phòng**.

## Địa chỉ truy cập
- **GitHub Pages (đang chạy):**
  - Trang theo dõi công khai (chỉ xem, không cần đăng nhập): https://chatbh22-art.github.io/quy-khoi-bao-hanh-bravo/
  - Trang Quản trị Admin: https://chatbh22-art.github.io/quy-khoi-bao-hanh-bravo/admin.html
- **Vercel / Cloudflare Pages (tên miền gọn không cần `chatbh22-art.github.io/`):**
  - Trang theo dõi công khai: `https://quy-khoi-bao-hanh-bravo.vercel.app/` (hoặc `.pages.dev/`)
  - Trang Quản trị Admin: `https://quy-khoi-bao-hanh-bravo.vercel.app/admin` (hoặc `/admin.html`)

## Triển khai nhanh lên Vercel hoặc Cloudflare Pages (1 phút)
1. Vào [Vercel](https://vercel.com) hoặc [Cloudflare Dashboard](https://dash.cloudflare.com) (**Workers & Pages**) và đăng nhập bằng tài khoản GitHub **`chatbh22-art`**.
2. Chọn **Add New Project** (hoặc **Connect to Git**) → chọn kho **`quy-khoi-bao-hanh-bravo`**.
3. Đặt tên dự án **`quy-khoi-bao-hanh-bravo`**, giữ cấu hình tĩnh mặc định (Framework: `Other` / `None`, không cần lệnh build) → bấm **Deploy**.
   - Cấu hình đường dẫn gọn `/admin` và chống cache cũ cho `/data/*` đã được thiết lập sẵn trong [`vercel.json`](./vercel.json), [`_redirects`](./_redirects) và [`_headers`](./_headers).

## Đặc điểm chính
- **Nền trắng tinh gọn (`#ffffff`)**: Giao diện sáng rõ, dễ đọc trên cả máy tính và điện thoại, hỗ trợ in báo cáo và xuất CSV chuẩn Excel UTF-8.
- **Không sập / không mất dữ liệu**: Chạy tĩnh 24/7, lưu trữ cục bộ kép **IndexedDB + LocalStorage** tự phục hồi chéo; phiên đăng nhập Admin được ghi nhớ bền vững để không bị văng ra đăng nhập lại khi tải lại trang.
- **Dữ liệu thật từ Google Sheet `Tiền quỹ phòng` (2024 – 2026)**: Đọc đầy đủ các giao dịch năm 2024, 2025, 2026 kèm cột **Dư sau GD** khớp chính xác từng dòng.

## Đồng bộ 2 chiều trực tiếp với Google Sheet
1. Mở Google Sheet **Tiền quỹ phòng** → **Tiện ích mở rộng (Extensions)** → **Apps Script**.
2. Dán toàn bộ nội dung tệp [`google-apps-script.gs`](./google-apps-script.gs) và lưu.
3. Triển khai (**Deploy**) → **Ứng dụng web** → Thực thi dưới tên **Tôi**, Ai có quyền truy cập: **Bất kỳ ai (Anyone)**.
4. Đăng nhập trang Quản trị (`/admin` hoặc `/admin.html`) → tab **Quản trị & Google Sheet** để kết nối URL `/exec` và tạo link chia sẻ cho trang công khai.
