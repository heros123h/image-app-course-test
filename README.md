# COOLFIT — Phòng thử đồ AI

Ứng dụng web ghép ảnh bằng AI: tải lên **ảnh người mẫu** (`image1`) và **ảnh trang phục** (`image2`), ứng dụng gửi cả hai tới một **n8n Cloud Webhook**, nhận về ảnh đã ghép và hiển thị ngay trên trang. Giao diện theo phong cách thương mại điện tử thời trang tối giản.

Không cần backend riêng: trình duyệt gọi thẳng tới webhook n8n.

Ngoài ảnh tự tải lên, người dùng có thể chọn nhanh một **phụ kiện có sẵn** (mũ, kính, khẩu trang…) làm `image2`.

## Tính năng

- Đăng ký (họ tên, email, mật khẩu) và đăng nhập bằng **Supabase Auth**. Phải đăng nhập mới dùng được phòng thử đồ.
- Tải ảnh bằng cách nhấn chọn, kéo thả hoặc dán (Ctrl+V); hỗ trợ JPEG, WebP, PNG.
- **Phụ kiện có sẵn**: chọn nhanh mũ, kính, khẩu trang… làm `image2` chỉ với một cú nhấp. Ảnh lấy từ thư mục `pics/` (JPEG/PNG/WebP); thêm ảnh mới vào đó rồi build lại là có. Tên hiển thị tiếng Việt đặt trong `src/data/accessories.ts`.
- Tự động tối ưu ảnh lớn (cạnh dài > 2048px hoặc > 10 MB) sang JPEG trước khi gửi (bật/tắt được).
- Thẻ kết quả với 4 trạng thái: chờ, đang xử lý (đồng hồ đếm giây, nút Hủy), thành công, lỗi (nút Thử lại).
- Xem phóng to (lightbox) để so sánh `image1`, `image2` và ảnh kết quả; tải ảnh về máy với đúng đuôi `.jpg` / `.webp` / `.png`.
- Lịch sử các ảnh đã tạo trong phiên (lưới 4 cột). Lịch sử chỉ nằm trong bộ nhớ trình duyệt và mất khi tải lại trang.
- Giao diện đáp ứng từ di động (375px) đến desktop (1440px).

## Công nghệ

Vite · React 18 · TypeScript · Tailwind CSS v4 · Supabase Auth (`@supabase/supabase-js`) · lucide-react · font Be Vietnam Pro.

## Cài đặt và chạy

Yêu cầu Node.js 18, 20 hoặc ≥ 22.

```bash
npm install
cp .env.example .env    # PowerShell: Copy-Item .env.example .env
# Mở .env và điền URL webhook n8n và thông tin Supabase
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
| `VITE_SUPABASE_URL` | Có | Project URL của Supabase, dạng `https://<project-ref>.supabase.co`. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Có | Publishable key (`sb_publishable_...`) trong Supabase → Project Settings → API Keys. **Không** dùng secret / `service_role` key. |

File `.env` không được đưa vào git. Nếu thiếu hoặc URL không hợp lệ, ứng dụng hiện cảnh báo đỏ và khóa nút tạo ảnh. Sau khi sửa `.env`, khởi động lại `npm run dev` nếu thay đổi chưa được nhận.

> **Lưu ý:** biến `VITE_*` được nhúng vào file JavaScript khi build, nên người dùng vẫn đọc được URL webhook trên trang đã deploy. `.env` chỉ giữ URL ngoài mã nguồn và git, **không** biến nó thành bí mật. Muốn giấu URL hoàn toàn thì cần đặt một proxy phía server giữa trình duyệt và n8n.

## Đăng nhập (Supabase Auth)

- Người dùng đăng ký bằng họ tên, email và mật khẩu (ít nhất 8 ký tự). Họ tên được lưu trong `user_metadata.name` và trong bảng `public.profiles`.
- Bảng `public.profiles` (`id`, `name`, `email`, `created_at`) được tạo tự động bởi trigger `on_auth_user_created` mỗi khi có tài khoản mới. RLS đang bật: mỗi người chỉ đọc và sửa được hồ sơ của mình.
- Phiên đăng nhập được lưu trong `localStorage` và tự gia hạn.

Cấu hình cần làm trong **Supabase Dashboard**:

1. **Authentication → Sign In / Providers → Email**: tắt **Confirm email** để đăng ký xong là vào app ngay. Nếu bật, người dùng phải bấm link trong email trước khi đăng nhập; khi đó nên cấu hình SMTP riêng vì SMTP mặc định của Supabase giới hạn rất ít email mỗi giờ.
2. **Authentication → URL Configuration**: đặt **Site URL** là domain Vercel của bạn (ví dụ `https://ten-app.vercel.app`).

### Deploy lên Vercel

`.env` không được push lên git, nên Vercel không có file này. Các bước deploy:

1. Vào **Vercel → Project → Settings → Environment Variables** và thêm cả 3 biến: `VITE_N8N_WEBHOOK_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`.
   - Tên phải đúng chính xác, kể cả tiền tố `VITE_`.
   - Value không có dấu nháy hay khoảng trắng thừa.
   - Chọn môi trường **Production**, thêm **Preview** nếu bạn dùng bản preview.
2. Vào **Deployments**, bấm **⋯** ở bản mới nhất rồi chọn **Redeploy**. Bỏ chọn *Use existing Build Cache*.
   - Biến `VITE_*` được nhúng vào JavaScript **lúc build**. Chỉ thêm hoặc đổi biến mà không build lại thì không có tác dụng.
   - CSP cũng được tạo lúc build, nên nếu build khi chưa có biến thì CSP sẽ chặn kết nối tới Supabase và n8n.
3. Thêm domain Vercel vào **Site URL** của Supabase và vào **Allowed Origins** của webhook n8n.

### Xử lý lỗi thường gặp

| Thông báo | Nguyên nhân và cách sửa |
| --- | --- |
| "Chưa cấu hình Supabase…" | Bản build không có `VITE_SUPABASE_URL` hoặc `VITE_SUPABASE_PUBLISHABLE_KEY`.<br>Local: kiểm tra `.env` rồi khởi động lại `npm run dev`.<br>Vercel: thêm biến theo bước 1, rồi **Redeploy** (bước 2). Nếu vẫn lỗi, kiểm tra lại tên biến và môi trường (Production/Preview). |
| "Chưa cấu hình webhook…" | Tương tự, nhưng với `VITE_N8N_WEBHOOK_URL`. |
| "Không kết nối được máy chủ…" khi đăng nhập | Kiểm tra mạng và `VITE_SUPABASE_URL`. Nếu dự án Supabase gói Free bị tạm dừng (pause) do không dùng, vào Dashboard để khôi phục. |
| "Không tải được phụ kiện…" | Ảnh phụ kiện không tải được từ chính trang web. Tải lại trang (thường gặp ngay sau khi deploy bản mới). Nếu bản deploy thiếu phụ kiện, kiểm tra thư mục `pics/` đã được commit chưa. |
| Đăng ký xong nhưng không vào được app | **Confirm email** đang bật trong Supabase. Tắt nó, hoặc bấm link xác nhận trong email. |

## Phụ kiện có sẵn

Phần **"Phụ kiện có sẵn"** nằm ngay dưới 3 thẻ ảnh. Nhấp vào một phụ kiện thì ảnh đó được nạp vào ô `image2`. Ảnh phụ kiện cũng được kiểm tra định dạng và tối ưu giống ảnh tải lên, rồi gửi tới webhook như bình thường.

Hiện có sẵn:

| File trong `pics/` | Tên hiển thị |
| --- | --- |
| `hat.jpg` | Mũ fedora cói |
| `hat-2.jpg` | Mũ lưỡi trai xanh |
| `khau-trang.png` | Khẩu trang đen |
| `sunglasses.png` | Kính râm thể thao |

Thêm phụ kiện mới:

1. Chép ảnh JPEG, PNG hoặc WebP vào thư mục `pics/`. Nên dùng ảnh nền trơn, phụ kiện nằm giữa khung.
2. (Tùy chọn) Đặt tên tiếng Việt trong `ACCESSORY_LABELS` ở `src/data/accessories.ts`. Khóa là tên file không có đuôi, ví dụ `'hat-2': 'Mũ lưỡi trai xanh'`. Nếu không đặt, app hiển thị tên file.
3. Chạy lại `npm run dev` hoặc build lại. Ảnh được đóng gói vào bản build, nên phải **commit cả thư mục `pics/`** thì bản deploy trên Vercel mới có phụ kiện đó.

Muốn bỏ một phụ kiện thì xóa file khỏi `pics/` (và xóa dòng tên tương ứng nếu có).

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
- Việc bắt đăng nhập chỉ chặn ở **giao diện**: URL webhook vẫn nằm trong bundle nên ai biết URL vẫn gọi thẳng được n8n. Muốn chặn thật, cần để n8n kiểm tra access token của Supabase hoặc chuyển lệnh gọi qua một Supabase Edge Function.
- Bản build có Content-Security-Policy, chỉ cho phép kết nối tới domain của webhook và của Supabase. Khi thêm dịch vụ bên ngoài mới (font, API, ảnh), cần khai báo trong `vite.config.ts`.

Khuyến nghị khi deploy:

- Giới hạn **Allowed Origins** của webhook về đúng domain của ứng dụng.
- Đặt các header như `X-Frame-Options` / `frame-ancestors` ở máy chủ host (không đặt được qua thẻ `<meta>`).
- Nếu URL webhook bị lộ, tạo đường dẫn webhook mới trong n8n rồi cập nhật `.env`.

## Cấu trúc thư mục

```text
pics/                       # Ảnh phụ kiện có sẵn (được đóng gói vào bản build)
src/
├── AuthGate.tsx            # Chưa đăng nhập → AuthPage, đã đăng nhập → App
├── App.tsx                 # Toàn bộ state và bố cục trang
├── hooks/useAuth.ts        # Theo dõi phiên đăng nhập Supabase
├── services/supabaseClient.ts # Khởi tạo Supabase client, kiểm tra cấu hình
├── services/authService.ts # Đăng ký, đăng nhập, đăng xuất, thông báo lỗi tiếng Việt
├── services/n8nService.ts  # Gửi FormData tới webhook, xử lý ảnh nhị phân trả về
├── utils/imageHelpers.ts   # Kiểm tra, tối ưu, nhận diện định dạng và tải ảnh
├── data/accessories.ts     # Danh mục phụ kiện có sẵn (đọc ảnh từ pics/)
├── types/studio.ts         # Kiểu dữ liệu và nhãn hiển thị
├── components/             # AuthPage, TopBar, Header, FilterSidebar, các thẻ ảnh, lịch sử, lightbox
└── index.css               # Tailwind và design tokens (@theme)
```

Đặc tả chi tiết: [`claude_code_spec.md`](claude_code_spec.md).
