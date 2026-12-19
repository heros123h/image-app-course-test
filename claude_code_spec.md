# TECHNICAL SPECIFICATION — AI Virtual Try-On & Image Fusion Studio

> **Hướng dẫn dành cho Claude Code**: Hãy đọc toàn bộ tài liệu đặc tả kỹ thuật này để khởi tạo, cài đặt và xây dựng hoàn chỉnh ứng dụng Web từ đầu đến cuối (`end-to-end`), đảm bảo chạy được ngay không có lỗi biên dịch.

---

## 1. Mục tiêu dự án (Project Goal)

Xây dựng một ứng dụng Web hiện đại cho phép người dùng **tạo/ghép hình ảnh AI** (ví dụ: ghép ảnh một người + ảnh một bộ quần áo để tạo thành ảnh người đó đang mặc bộ quần áo ấy):
1. Người dùng tải lên **2 tệp hình ảnh** vào 2 trường riêng biệt (`image1` và `image2`).
2. Ứng dụng gửi đồng thời 2 tệp dưới dạng **dữ liệu nhị phân (binary files)** qua phương thức **`POST` (`multipart/form-data`)** đến **n8n Cloud Webhook**.
3. Workflow trên n8n xử lý ghép ảnh và trả về **1 tệp hình ảnh nhị phân (binary response)** trực tiếp trong HTTP response.
4. Ứng dụng nhận luồng nhị phân đó, hiển thị hình ảnh kết quả vào **trường hiển thị kết quả thứ 3**, cho phép xem phóng to (Lightbox), tải ảnh kết quả về máy (Download) và xem lại lịch sử các ảnh đã tạo trong phiên làm việc.
5. **Phong cách thiết kế giao diện (UI/UX)** phải tái hiện chuẩn xác ngôn ngữ thiết kế thương mại điện tử thời trang tối giản, hiện đại của **Coolmate** (nền trắng tinh khiết, thanh top-bar xám, header chữ in hoa đậm gạch chân đen, nút bấm hình viên thuốc `pill`, khung thẻ ảnh dọc tỷ lệ `3:4` bo góc `14px` nền xám nhạt, badge góc trên `#2F5ACF` / `#000000` và nút hành động tròn nổi góc dưới thẻ).

---

## 2. Công nghệ sử dụng (Tech Stack)

Khởi tạo dự án chuẩn với cấu hình sau:
- **Framework & Build Tool**: `Vite` + `React 18+` + `TypeScript`
- **Styling**: `Tailwind CSS` (cấu hình chuẩn hoặc `@tailwindcss/vite`)
- **Icons**: `lucide-react` (icon nét mảnh tối giản khớp với phong cách e-commerce)
- **Typography**: Google Font **`Be Vietnam Pro`** (`weights: 400, 500, 600, 700, 800`) nhúng trong `index.html` để hiển thị tiếng Việt sắc nét, hiện đại.
- **Không cần Backend riêng**: Gọi trực tiếp từ trình duyệt tới n8n Cloud Webhook.

---

## 3. Đặc tả API & Kết nối n8n Webhook (CRITICAL CONTRACT)

### 3.1. Thông tin Endpoint
- **URL**: đọc từ biến môi trường `VITE_N8N_WEBHOOK_URL` trong file `.env` (không commit; xem `.env.example`)
- **HTTP Method**: `POST`
- **Payload Format**: `multipart/form-data` sử dụng Web API `FormData`

### 3.2. Quy tắc bắt buộc khi gửi Request
1. **Tên trường chính xác tuyệt đối**:
   - `image1`: Tệp nhị phân (`File` hoặc `Blob`) của hình ảnh thứ nhất (Ảnh người mẫu / Ảnh gốc).
   - `image2`: Tệp nhị phân (`File` hoặc `Blob`) của hình ảnh thứ hai (Ảnh trang phục / Ảnh tham chiếu).
2. **Định dạng tệp nhị phân**:
   - Hỗ trợ người dùng chọn tệp `JPEG` (`.jpg`, `.jpeg`), `WebP` (`.webp`), hoặc `PNG` (`.png`).
   - Thêm tùy chọn (toggle bật mặc định hoặc tự động): Nếu ảnh quá lớn (cạnh dài `> 2048px`) hoặc định dạng lạ, có thể chuẩn hóa nhẹ qua `<canvas>` sang `Blob` định dạng `image/webp` hoặc `image/jpeg` (chất lượng `0.92`) trước khi đưa vào `FormData`, hoặc gửi nguyên bản `File` binary nếu tệp đã là `JPEG`/`WebP`/`PNG` hợp lệ `<= 10MB`. Luôn truyền kèm filename rõ ràng (ví dụ: `formData.append('image1', file1, file1.name || 'image1.jpg')`).
3. **KHÔNG gán thủ công Header `Content-Type`**:
   - Khi gọi `fetch(WEBHOOK_URL, { method: 'POST', body: formData })`, **TUYỆT ĐỐI KHÔNG** đặt `headers: { 'Content-Type': 'multipart/form-data' }` vì trình duyệt cần tự động sinh chuỗi `boundary=...` chuẩn cho n8n đọc binary stream.
4. **Timeout & Hủy yêu cầu (`AbortController`)**:
   - Quá trình AI tạo ảnh trên n8n có thể kéo dài `15 – 90 giây`. Thiết lập timeout an toàn `120000ms` (`120 giây`) bằng `AbortController` và cung cấp nút **"Hủy xử lý"** trên giao diện khi đang chờ.

### 3.3. Quy tắc bắt buộc khi nhận Response từ n8n
1. n8n sẽ trả về trực tiếp **một tệp nhị phân (binary file)** trong phần thân phản hồi (`HTTP 200 OK`).
2. Kiểm tra `response.ok`:
   - Nếu `!response.ok`: Đọc thử `response.text()` để trích xuất thông báo lỗi từ n8n (nếu là JSON thì lấy `message`), sau đó ném `Error` tiếng Việt rõ ràng.
3. Kiểm tra `Content-Type` của phản hồi:
   - Nếu `contentType.includes('application/json')`: Có thể n8n trả về lỗi dạng JSON dù status 200 hoặc cấu hình chưa trả binary — đọc JSON để báo lỗi chi tiết cho người dùng.
   - Các trường hợp còn lại (`image/jpeg`, `image/webp`, `image/png`, `application/octet-stream`, hoặc rỗng): Đọc dữ liệu bằng `const buffer = await response.arrayBuffer()`.
   - Kiểm tra `buffer.byteLength > 0`. Nhận diện magic bytes đầu file (`FFD8FF` -> `image/jpeg`, `52494646` -> `image/webp`, `89504E47` -> `image/png`) để tạo `Blob` đúng MIME type ngay cả khi n8n trả về `application/octet-stream`.
4. Tạo đường dẫn hiển thị bằng `URL.createObjectURL(validImageBlob)` và nhớ gọi `URL.revokeObjectURL(...)` khi dọn dẹp để tránh rò rỉ bộ nhớ (`memory leak`).

### 3.4. Mẫu hàm Service tham khảo (`src/services/n8nService.ts`)
```typescript
export const N8N_WEBHOOK_URL = import.meta.env.VITE_N8N_WEBHOOK_URL;

export interface GenerateImageResult {
  objectUrl: string;
  blob: Blob;
  mimeType: string;
  durationMs: number;
}

function detectImageMime(bytes: Uint8Array, fallbackType: string): string {
  if (bytes.length >= 4) {
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
    if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) return 'image/webp';
  }
  if (fallbackType && fallbackType.startsWith('image/')) return fallbackType;
  return 'image/jpeg';
}

export async function sendImagesToWebhook(
  image1: File | Blob,
  image2: File | Blob,
  externalSignal?: AbortSignal
): Promise<GenerateImageResult> {
  const startTime = performance.now();
  const timeoutController = new AbortController();
  const timeoutId = window.setTimeout(() => timeoutController.abort(), 120_000);

  const onExternalAbort = () => timeoutController.abort();
  externalSignal?.addEventListener('abort', onExternalAbort);

  try {
    const formData = new FormData();
    const name1 = image1 instanceof File && image1.name ? image1.name : 'image1.jpg';
    const name2 = image2 instanceof File && image2.name ? image2.name : 'image2.jpg';
    formData.append('image1', image1, name1);
    formData.append('image2', image2, name2);

    const response = await fetch(N8N_WEBHOOK_URL, {
      method: 'POST',
      body: formData,
      signal: timeoutController.signal,
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(
        `Webhook trả về lỗi HTTP ${response.status}${errText ? `: ${errText.slice(0, 150)}` : ''}`
      );
    }

    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const json = await response.json();
      throw new Error(json?.message || 'Webhook trả về JSON thay vì tệp hình ảnh nhị phân.');
    }

    const buffer = await response.arrayBuffer();
    if (!buffer || buffer.byteLength === 0) {
      throw new Error('Phản hồi từ n8n rỗng (0 bytes). Hãy kiểm tra node Respond to Webhook.');
    }

    const mimeType = detectImageMime(new Uint8Array(buffer.slice(0, 12)), contentType);
    const blob = new Blob([buffer], { type: mimeType });
    const objectUrl = URL.createObjectURL(blob);

    return {
      objectUrl,
      blob,
      mimeType,
      durationMs: Math.round(performance.now() - startTime),
    };
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      if (externalSignal?.aborted) {
        throw new Error('Đã hủy yêu cầu tạo ảnh.');
      }
      throw new Error('Quá thời gian chờ (120 giây). Vui lòng thử lại.');
    }
    throw err instanceof Error ? err : new Error('Không thể kết nối tới máy chủ n8n.');
  } finally {
    clearTimeout(timeoutId);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}
```

---

## 4. Đặc tả Hệ thống Thiết kế Giao diện (Coolmate Design System)

Giao diện phải mang đúng cảm giác của một trang e-commerce thời trang cao cấp, tối giản, thoáng đãng giống hệ thống UI của **Coolmate**:

### 4.1. Bảng màu chuẩn (Design Tokens)
- **Page Background**: `#FFFFFF` (Trắng thuần khiết)
- **Top Utility Bar Background**: `#6E6E6E` (Chữ trắng `#FFFFFF`, `12px`)
- **Primary Ink / Active / CTA**: `#000000` (Đen tuyền) & `#1A1A1A`
- **Card Surface / Placeholder Gray**: `#E5E7EB` / `#F3F4F6` (Nền xám trung tính dịu mắt cho các khung thẻ `3:4`)
- **Secondary Muted Text**: `#6B7280`
- **Coolmate Electric Royal Blue (Accent)**: `#2F5ACF` (Dùng cho nhãn nổi bật trên thanh nav, badge `NEW` / `AI RESULT`, chữ trạng thái sắp xếp/kết nối, icon hỗ trợ)
- **Promo / Status Highlight Orange**: `#EA580C` (Dùng cho badge điểm nhấn nhỏ kiểu `-20%` hoặc nhãn định dạng/thời gian xử lý dưới chân thẻ)
- **Error Red**: `#DC2626`
- **Hairline Borders**: `#E5E7EB` (đường kẻ mảnh `1px`) & `#D1D5DB` (viền nút `pill`)

### 4.2. Sơ đồ bố cục tổng thể (ASCII Wireframe)

```text
+---------------------------------------------------------------------------------------+
| [#6E6E6E] VỀ STUDIO  |  AI TRY-ON  |  N8N CLOUD             Hướng dẫn  |  [VN v]      | <- 32px Top Bar
+---------------------------------------------------------------------------------------+
| [#FFFFFF] [LOGO COOLFIT]    STUDIO AI  | *THỬ ĐỒ ẢO* |  LỊCH SỬ  |  LAB     [Q][U][B] | <- 68px Sticky Header
+---------------------------------------------------------------------------------------+
|                                                                                       |
| Phòng thử đồ AI                                                                       | <- 32px Bold Heading
|                                                                                       |
| Bộ công cụ   ( Ẩn hướng dẫn o-o ) ( Đổi vị trí 1<->2 )      3 bước | Trạng thái: Sẵn sàng | <- Pill Toolbar
| ------------------------------------------------------------------------------------- |
| [Sidebar 230px]  |  +-------------------+  +-------------------+  +-----------------+ |
| (Có thể ẩn/hiện) |  |      [BƯỚC 1]     |  |      [BƯỚC 2]     |  |   [AI RESULT]   | |
|                  |  |                   |  |                   |  |  (#2F5ACF blue) | |
| Danh mục ghép    |  |   KHUNG TẢI ẢNH   |  |   KHUNG TẢI ẢNH   |  |                 | |
| (o) Người + Áo   |  |      image1       |  |      image2       |  |  KHUNG HIỂN THỊ | |
| ( ) Người + Quần |  |   (Tỷ lệ 3 : 4)   |  |   (Tỷ lệ 3 : 4)   |  |   ẢNH KẾT QUẢ   | |
| ( ) Ghép tự do   |  |                   |  |                   |  |  (Tỷ lệ 3 : 4)  | |
|                  |  |              (+)  |  |              (+)  |  |            (DL) | | <- Nút tròn góc dưới
| Tùy chọn hiển thị|  | [image1 • Đã tải] |  | [image2 • Đã tải] |  | [Nút Tạo / Tải] | |
| (o) Lấp đầy khung|  +-------------------+  +-------------------+  +-----------------+ |
| ( ) Vừa khung ảnh|  (●) JPEG               (●) WEBP               (●) KẾT QUẢ AI      | <- Swatch / Format pill
|                  |  Ảnh người mẫu (image1) Ảnh trang phục(image2) Ảnh ghép hoàn chỉnh |
| Quy chuẩn ảnh    |  1.2 MB [-SẴN SÀNG-]    840 KB [-SẴN SÀNG-]    4.8s [-HOÀN TẤT-]   | <- Bold meta + Orange tag
| - Rõ nét, đủ sáng|                                                                    |
| - JPEG / WebP    |  [           ( TẠO HÌNH ẢNH NGAY -> )   ( Làm mới )              ] | <- Primary Pill CTA Bar
+---------------------------------------------------------------------------------------+
| Kết quả vừa tạo trong phiên (Lưới 4 cột phong cách thẻ sản phẩm Coolmate - nếu có)    |
+---------------------------------------------------------------------------------------+
```

### 4.3. Chi tiết từng thành phần UI (Component Specifications)

1. **Top Utility Strip**:
   - Chiều cao `32px`, nền `#6E6E6E`, chữ trắng `12px`, `px-6`. Bên trái gồm các mục text phụ (`VỀ AI STUDIO`, `VIRTUAL TRY-ON`, `POWERED BY N8N`), bên phải hiển thị trạng thái kết nối Webhook và nhãn `VN`.
2. **Main Header (`Sticky top-0 z-30`)**:
   - Nền `#FFFFFF`, viền dưới `1px solid #E5E7EB`, chiều cao `68px`.
   - **Trái**: Biểu tượng hình học sắc nét màu đen + chữ thương hiệu in đậm `COOLFIT` (hoặc `TRYON STUDIO`).
   - **Giữa**: Các mục điều hướng chữ in hoa `13px font-bold tracking-wide`:
     - `AI FUSION '26` (màu xanh điểm nhấn `#2F5ACF`)
     - `PHÒNG THỬ ĐỒ` (đang active: chữ đen `#000000`, có đường gạch chân dày `2.5px solid #000000` sát mép dưới header)
     - `BỘ SƯU TẬP VỪA TẠO` (cuộn mượt xuống khu vực lịch sử phiên)
     - `HƯỚNG DẪN` (mở modal hoặc bật sidebar hướng dẫn)
   - **Phải**: 3 icon nét mảnh `20px` màu đen (Xem phóng to gần nhất, Đặt lại phiên, Số lượng ảnh đã tạo kèm badge số nhỏ).
3. **Page Title & Pill Control Bar**:
   - Tiêu đề lớn căn trái: `"Phòng thử đồ AI"` (`text-[30px] md:text-[36px] font-bold text-black tracking-tight mt-6 mb-4`).
   - Hàng công cụ ngay dưới tiêu đề:
     - Bên trái: Nhãn `"Bộ công cụ"` (`text-[15px] text-gray-700 mr-4`) + nút pill viền mảnh `"Ẩn hướng dẫn"` / `"Hiện hướng dẫn"` (`rounded-full border border-[#D1D5DB] px-4 py-1.5 text-[13px] font-medium hover:border-black flex items-center gap-2`) + nút pill `"Đổi vị trí 2 ảnh"` (`image1` ↔ `image2`) + nút pill `"Xóa tất cả"`.
     - Bên phải: Số lượng ảnh đã tạo trong phiên (ví dụ `"0 kết quả"`) + dòng trạng thái chữ xanh đậm `#2F5ACF` (`"Chế độ: Ghép ảnh nhị phân ↑↓"`).
4. **Collapsible Left Sidebar (`230px` trên màn hình `lg`, ẩn/hiện mượt mà)**:
   - Thiết kế giống hệt cột bộ lọc bên trái của Coolmate với các nhóm accordion và nút chọn tròn (`radio circle 18px border-gray-400`):
     - **Chế độ gợi ý nhãn**: *(1) Thử trang phục (Người + Đồ)*, *(2) Ghép sản phẩm & Phối cảnh*, *(3) Ghép 2 ảnh tự do* (chỉ thay đổi tiêu đề gợi ý thân thiện trên thẻ 1 & thẻ 2, vẫn luôn gửi đúng khóa `image1` và `image2`).
     - **Tỷ lệ xem trước**: *(1) Lấp đầy khung (`object-cover`)*, *(2) Hiển thị toàn bộ ảnh (`object-contain`)*.
     - **Tối ưu hóa gửi tệp**: Checkbox/Radio *"Tự động tối ưu ảnh lớn (> 2048px sang WebP/JPEG)"* để tăng tốc gửi webhook.
5. **Ba Thẻ Khung Ảnh Chủ Đạo (`image1`, `image2`, `Result`) — Tỷ lệ dọc `3:4`**:
   - Mỗi thẻ gồm **Khung hình chữ nhật đứng `aspect-[3/4]` bo góc `rounded-[14px]` nền `#E5E7EB`/60** và **Phần thông tin chân thẻ** bên dưới (giống thẻ sản phẩm thương mại điện tử):
   - **Thẻ 1 (`image1`) & Thẻ 2 (`image2`)**:
     - Hỗ trợ **Click để chọn tệp**, **Kéo & Thả (Drag & Drop)** có hiệu ứng viền xanh `#2F5ACF` khi kéo tệp qua, và **Dán ảnh (`Ctrl+V`)**.
     - Góc trên phải: Badge chữ nhật nhỏ bo góc nhẹ (`rounded-[4px] bg-black text-white text-[11px] font-bold px-2.5 py-1`) ghi `IMAGE 1` / `IMAGE 2`.
     - Khi chưa có ảnh: Hiển thị icon tải ảnh tinh tế ở trung tâm, dòng chữ đậm `"Tải ảnh người mẫu"` (hoặc `"Tải ảnh trang phục"`), chú thích phụ `"Kéo thả hoặc nhấn chọn • JPEG, WebP, PNG"`.
     - Khi đã có ảnh: Hiển thị ảnh sắc nét; góc dưới bên phải có **nút tròn nổi `40x40px` nền trắng mờ (`bg-white/90 shadow-sm rounded-full`)** để thay ảnh mới, kèm nút xóa nhanh (`X`) góc trên trái khi hover.
     - Dưới chân thẻ:
       - Hình viên thuốc swatch nhỏ hiển thị định dạng tệp (`JPEG` / `WEBP` / `PNG` có viền đen bao quanh giống ô chọn màu áo Coolmate).
       - Tên trường rõ ràng (`14px font-normal text-gray-900`): *"Ảnh người mẫu (`image1`)"* + tên file rút gọn.
       - Dung lượng file in đậm (`14px font-bold text-black`) kèm tag cam nhỏ (`bg-[#EA580C] text-white text-[11px] font-bold px-1.5 py-0.5 rounded-[3px]`): `"SẴN SÀNG"`.
   - **Thẻ 3 (Khung Kết Quả Nhận Từ n8n)**:
     - Cùng kích thước `aspect-[3/4] rounded-[14px]`.
     - Góc trên phải: Badge màu xanh đặc trưng Coolmate (`bg-[#2F5ACF] text-white text-[11px] font-bold px-2.5 py-1 rounded-[4px]`): `"AI RESULT"`.
     - **4 Trạng thái của Thẻ Kết Quả**:
       1. *Chờ dữ liệu (Idle)*: Nền `#F3F4F6`, biểu tượng khung ảnh AI tối giản, hướng dẫn *"Tải đủ 2 ảnh và nhấn Tạo hình ảnh để nhận kết quả"*.
       2. *Đang xử lý (Loading)*: Hiệu ứng skeleton ánh sáng chạy mượt + vòng quay mảnh màu `#2F5ACF` + đồng hồ đếm giây trực tiếp (`00:01`, `00:02`...) + thông điệp *"Đang gửi image1 & image2 tới n8n và tổng hợp ảnh..."* + nút pill **"Hủy"**.
       3. *Thành công (Success)*: Hiển thị ảnh nhị phân trả về từ n8n; góc dưới phải có **2 nút tròn nổi `40x40px`** (Nút **Phóng to Lightbox** và Nút **Tải ảnh về máy**). Chân thẻ hiển thị định dạng thực tế trả về (`JPEG`/`WEBP`), thời gian xử lý in đậm (ví dụ `18.4s`) và badge xanh/cam `"HOÀN TẤT"`.
       4. *Lỗi (Error)*: Nền đỏ nhạt tinh tế `#FEF2F2`, viền `#FECACA`, icon cảnh báo `#DC2626`, thông báo lỗi cụ thể bằng tiếng Việt và nút pill **"Thử lại ngay"**.
6. **Thanh Hành Động Chính (Action Bar)**:
   - Đặt nổi bật ngay dưới lưới 3 thẻ:
   - Nút chính **"TẠO HÌNH ẢNH NGAY"**: Hình viên thuốc lớn (`rounded-full bg-black hover:bg-[#2F5ACF] text-white font-bold text-[14px] tracking-wide px-10 py-4 transition-all shadow-sm disabled:bg-gray-300 disabled:cursor-not-allowed`).
   - Khi đã có ảnh kết quả: Hiển thị thêm nút **"Tải ảnh kết quả"** (`rounded-full border-2 border-black bg-white text-black hover:bg-black hover:text-white font-bold px-7 py-3.5 transition-all`).
7. **Khu vực Lịch sử tạo trong phiên (`Session Gallery`)**:
   - Nếu người dùng tạo nhiều lần trong phiên, hiển thị danh sách các kết quả bên dưới theo lưới **4 cột** đúng chuẩn trang danh mục sản phẩm Coolmate (mỗi thẻ hiển thị ảnh kết quả `3:4`, hai chấm tròn thumbnail nhỏ ở dưới đại diện cho `image1` và `image2` đã dùng giống hệt các ô chấm màu sản phẩm, thời gian tạo và nút tải lại).
8. **Modal Xem ảnh phóng to (Lightbox)**:
   - Khi người dùng nhấn vào ảnh kết quả (hoặc ảnh đầu vào), mở chế độ xem toàn màn hình nền tối mờ `bg-black/80`, cho phép so sánh nhanh `image1`, `image2` và `Ảnh kết quả`, kèm nút tải xuống trực tiếp.

---

## 5. Cấu trúc thư mục chuẩn (Project Structure)

```text
ai-tryon-studio/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── main.tsx
    ├── index.css                  # Import Google Font Be Vietnam Pro & Tailwind directives
    ├── App.tsx                    # State chính & Bố cục trang phong cách Coolmate
    ├── types/
    │   └── studio.ts              # Kiểu dữ liệu UploadedImage, GenerationHistoryItem, StudioStatus
    ├── services/
    │   └── n8nService.ts          # Gửi POST FormData (image1, image2) & xử lý Binary Blob trả về
    ├── utils/
    │   └── imageHelpers.ts        # Kiểm tra file, format dung lượng, nén/chuẩn hóa ảnh tùy chọn, tải Blob về máy
    └── components/
        ├── TopBar.tsx             # Thanh xám #6E6E6E trên cùng
        ├── Header.tsx             # Header trắng sticky, menu chữ in hoa gạch chân đen
        ├── FilterSidebar.tsx      # Cột tùy chọn bên trái (ẩn/hiện được bằng nút pill)
        ├── ImageUploadCard.tsx    # Khung tải ảnh tỷ lệ 3:4 cho image1 và image2
        ├── ResultCard.tsx         # Khung hiển thị ảnh kết quả tỷ lệ 3:4 (Idle/Loading/Success/Error)
        ├── SessionHistoryGrid.tsx # Lưới 4 cột lưu các ảnh đã tạo trong phiên
        └── LightboxModal.tsx      # Xem ảnh kích thước đầy đủ & đối chiếu 3 ảnh
```

---

## 6. Ràng buộc chất lượng & Kiểm thử nghiệm thu (Acceptance Criteria)

Trước khi hoàn tất, Claude Code cần tự kiểm tra và đảm bảo toàn bộ các tiêu chí sau:

- [ ] **Biên dịch sạch 100%**: Chạy `npm install` và `npm run build` thành công với **0 lỗi TypeScript / Vite / CSS**.
- [ ] **Đúng giao thức Webhook**:
  - Endpoint lấy từ `VITE_N8N_WEBHOOK_URL` (`.env`), không hard-code trong mã nguồn.
  - Gửi phương thức `POST` với `FormData` gồm đúng 2 khóa `image1` và `image2` chứa dữ liệu nhị phân (`File`/`Blob`), không đặt cứng `Content-Type` header thủ công.
  - Đọc phản hồi dưới dạng nhị phân (`arrayBuffer` / `blob`), nhận diện đúng MIME type (`image/jpeg`, `image/webp`, `image/png`) ngay cả khi header trả về `application/octet-stream`, hiển thị tốt trên thẻ `<img>` và tải xuống tệp có đuôi mở rộng chuẩn (`.jpg`, `.webp`, `.png`).
- [ ] **Quản lý bộ nhớ tốt**: Thu hồi `ObjectURL` (`URL.revokeObjectURL`) hợp lý khi người dùng thay đổi ảnh tải lên hoặc xóa lịch sử.
- [ ] **Chuẩn thẩm mỹ Coolmate**:
  - Font chữ tiếng Việt không lỗi dấu (`Be Vietnam Pro`), màu sắc đúng bảng mã (`#FFFFFF`, `#6E6E6E`, `#000000`, `#2F5ACF`, `#EA580C`, `#F3F4F6`).
  - Thẻ ảnh đứng `3:4` bo góc `14px`, nút bấm hình viên thuốc (`rounded-full`), bố cục đáp ứng mượt trên cả Mobile (`375px`) và Desktop (`1440px`).
