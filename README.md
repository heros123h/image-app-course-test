# COOLFIT — Phòng thử đồ AI

Ứng dụng web ghép ảnh bằng AI: tải lên **ảnh người mẫu** (`image1`) và **ảnh trang phục** (`image2`), ứng dụng gửi cả hai tới một **n8n Cloud Webhook**, nhận về ảnh đã ghép và hiển thị ngay trên trang. Giao diện theo phong cách thương mại điện tử thời trang tối giản.

Không cần backend riêng: trình duyệt gọi thẳng tới webhook n8n.

## Tính năng

- Tải ảnh bằng cách nhấn chọn, kéo thả hoặc dán (Ctrl+V); hỗ trợ JPEG, WebP, PNG.
- Tự động tối ưu ảnh lớn (cạnh dài > 2048px hoặc > 10 MB) sang JPEG trước khi gửi (bật/tắt được).
- Thẻ kết quả với 4 trạng thái: chờ, đang xử lý (đồng hồ đếm giây, nút Hủy), thành công, lỗi (nút Thử lại).
- Xem phóng to (lightbox) để so sánh `image1`, `image2` và ảnh kết quả; tải ảnh về máy với đúng đuôi `.jpg` / `.webp` / `.png`.
- Lịch sử các ảnh đã tạo trong phiên (lưới 4 cột). Lịch sử chỉ nằm trong bộ nhớ trình duyệt và mất khi tải lại trang.
- Giao diện đáp ứng từ di động (375px) đến desktop (1440px).

## Công nghệ

Vite · React 18 · TypeScript · Tailwind CSS v4 · lucide-react · font Be Vietnam Pro.

## Cài đặt và chạy

Yêu cầu Node.js 18, 20 hoặc ≥ 22.

```bash
npm install
cp .env.example .env    # PowerShell: Copy-Item .env.example .env
# Mở .env và điền URL webhook n8n của bạn
npm run dev             # http://localhost:5173
```

| Lệnh | Mô tả |
| --- | --- |
| `npm run dev` | Chạy máy chủ phát triển tại cổng 5173 |
| `npm run build` | Kiểm tra TypeScript và build bản production vào `dist/` |
| `npm run preview` | Chạy thử bản build trong `dist/` |

Dự án chưa có bộ test hay linter; `npm run build` là bước kiểm tra lỗi.

## Cấu hình

| Biến | Bắt buộc | Mô tả |
| --- | --- | --- |
| `VITE_N8N_WEBHOOK_URL` | Có | URL Production của node Webhook trong n8n. Phải dùng `https://` (riêng `localhost` được dùng `http://`). |

File `.env` không được đưa vào git. Nếu thiếu hoặc URL không hợp lệ, ứng dụng hiện cảnh báo đỏ và khóa nút tạo ảnh. Sau khi sửa `.env`, khởi động lại `npm run dev` nếu thay đổi chưa được nhận.

> **Lưu ý:** biến `VITE_*` được nhúng vào file JavaScript khi build, nên người dùng vẫn đọc được URL webhook trên trang đã deploy. `.env` chỉ giữ URL ngoài mã nguồn và git, **không** biến nó thành bí mật. Muốn giấu URL hoàn toàn thì cần đặt một proxy phía server giữa trình duyệt và n8n.

## Yêu cầu với workflow n8n

Ứng dụng gửi `POST` dạng `multipart/form-data` với đúng hai trường nhị phân:

| Trường | Nội dung |
| --- | --- |
| `image1` | Ảnh người mẫu / ảnh gốc |
| `image2` | Ảnh trang phục / ảnh tham chiếu |

Workflow cần:

1. Ở trạng thái **Active** (dùng URL Production, không phải URL Test).
2. Kết thúc bằng node **Respond to Webhook** trả về **Binary File** là ảnh JPEG, PNG, WebP hoặc GIF (tối đa 30 MB). Phản hồi JSON sẽ bị coi là lỗi; nếu JSON có trường `message`, nội dung đó được hiển thị cho người dùng.
3. Cho phép CORS: trong node Webhook → **Options → Allowed Origins**, thêm domain của ứng dụng (ví dụ `http://localhost:5173` khi phát triển). Thiếu bước này, trình duyệt sẽ báo lỗi kết nối.
4. Trả kết quả trong vòng **120 giây**; quá thời gian, ứng dụng tự hủy yêu cầu.

## Bảo mật

- Định dạng ảnh, cả ảnh tải lên lẫn ảnh n8n trả về, được xác định bằng các byte đầu file, không tin vào đuôi file hay header `Content-Type`. SVG/HTML giả dạng ảnh bị từ chối.
- Từ chối ảnh giải nén quá lớn (> 80 megapixel); tên file được làm sạch trước khi gửi.
- Request tới webhook không gửi cookie, không gửi Referer và không đi theo chuyển hướng.
- Thông báo lỗi từ n8n được làm sạch và cắt ngắn trước khi hiển thị.
- Bản build có Content-Security-Policy, chỉ cho phép kết nối tới domain của webhook. Khi thêm dịch vụ bên ngoài mới (font, API, ảnh), cần khai báo trong `vite.config.ts`.

Khuyến nghị khi deploy:

- Giới hạn **Allowed Origins** của webhook về đúng domain của ứng dụng.
- Đặt các header như `X-Frame-Options` / `frame-ancestors` ở máy chủ host (không đặt được qua thẻ `<meta>`).
- Nếu URL webhook bị lộ, tạo đường dẫn webhook mới trong n8n rồi cập nhật `.env`.

## Cấu trúc thư mục

```text
src/
├── App.tsx                 # Toàn bộ state và bố cục trang
├── services/n8nService.ts  # Gửi FormData tới webhook, xử lý ảnh nhị phân trả về
├── utils/imageHelpers.ts   # Kiểm tra, tối ưu, nhận diện định dạng và tải ảnh
├── types/studio.ts         # Kiểu dữ liệu và nhãn hiển thị
├── components/             # TopBar, Header, FilterSidebar, các thẻ ảnh, lịch sử, lightbox
└── index.css               # Tailwind và design tokens (@theme)
```

Đặc tả chi tiết: [`claude_code_spec.md`](claude_code_spec.md).
