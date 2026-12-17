# CASIC ADMIN — Hệ thống Quản trị Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ

Giao diện **CASIC ADMIN** (Frontend Demo + CRUD tương tác đầy đủ qua `localStorage`) được xây dựng tách biệt trong thư mục `/admin/`, sử dụng hệ thống giao diện riêng (**Modern Institutional Admin Dashboard**), không ảnh hưởng đến Header, Footer hay bất kỳ trang công khai nào của website người dùng CASIC.

> **Lưu ý quan trọng về phạm vi Frontend Demo:**
> - Phiên bản hiện tại chỉ triển khai **Frontend Admin + CRUD với dữ liệu demo mô phỏng**, chưa kết nối Node.js Backend, PostgreSQL hay REST API chính thức.
> - Tài khoản đăng nhập demo và kho lưu trữ `localStorage` chỉ phục vụ mục đích trình diễn/kiểm thử nội bộ, **không phải cơ chế bảo mật production**.
> - Dữ liệu lưu trong `localStorage` chỉ tồn tại trên **cùng trình duyệt và cùng nguồn (origin)** (ví dụ `http://127.0.0.1:5500`); hệ thống không tự đồng bộ giữa nhiều máy tính hay trình duyệt khác nhau cho đến khi tích hợp Backend API.

---

## 1. Hướng dẫn chạy bản Demo

1. Mở thư mục dự án `d:\Website casic` bằng VS Code Live Server (khuyến nghị `http://127.0.0.1:5500`) hoặc bất kỳ máy chủ tĩnh HTTP nào (`npx serve`, `python -m http.server`, v.v.).
2. Truy cập trang đăng nhập quản trị:
   - **`http://127.0.0.1:5500/admin/login.html`**
   - *(Nếu truy cập trực tiếp `/admin/index.html` khi chưa đăng nhập, bộ chặn quyền sẽ tự động chuyển hướng về `/admin/login.html`.)*
3. Đăng nhập bằng tài khoản demo mặc định:
   - **Email:** `admin@gmail.com`
   - **Mật khẩu:** `Admin@123`
   - **Thông tin hiển thị:** `CASIC Administrator` • `Super Admin` (`Quyền quản trị toàn hệ thống`)
   - Có sẵn nút **Điền nhanh**, bật/tắt **Hiện/ẩn mật khẩu**, kiểm tra định dạng email, tùy chọn **Ghi nhớ đăng nhập** và chức năng **Đăng xuất**.

---

## 2. Cấu trúc kiến trúc thư mục (`/admin/`)

Toàn bộ mã nguồn được tách lớp rõ ràng để nâng cấp lên Fullstack (REST API + PostgreSQL) mà **không phải viết lại giao diện**:

```text
admin/
├── login.html                     # Trang đăng nhập quản trị độc lập (split-screen CASIC Complex Hub)
├── index.html                     # Vỏ ứng dụng Admin SPA tách biệt khỏi website người dùng
├── README.md                      # Tài liệu hướng dẫn sử dụng & nâng cấp hệ thống
├── css/
│   ├── admin-tokens.css           # Design tokens nhận diện CASIC (#0B2A4A, #1565C0, #F4C95D, #F4F7FB...)
│   ├── admin-layout.css           # Bố cục Sidebar 11 nhóm thu gọn, Header, Breadcrumb, Main, Footer, Responsive
│   ├── admin-components.css       # Bảng dữ liệu, KPI cards, Modal, Toast, Badge trạng thái, Phân trang
│   └── admin-login.css            # Giao diện trang đăng nhập quản trị
├── data/
│   └── demo-seed.js               # Bộ dữ liệu demo có quan hệ nhất quán (15 users, 5 cơ sở, 15 phòng...)
├── services/
│   ├── admin-auth.js              # Xác thực phiên demo, route guard, đổi mật khẩu demo
│   ├── data-service.js            # Lớp Data Service duy nhất, kiểm tra xung đột phòng & cầu nối đồng bộ website
│   └── chart-renderer.js          # Bộ vẽ biểu đồ SVG tương tác (Cột nhóm, Thanh ngang, Donut)
├── components/
│   ├── ui-kit.js                  # Modal, Confirm Dialog, Toast, Badge, Format ngày VN, Phân trang, Xuất CSV/In PDF
│   └── shell.js                   # Sidebar 11 nhóm có đếm badge trực tiếp, Header tìm kiếm toàn cục, Chuông thông báo
├── modules/
│   ├── dashboard.js               # Module 1: Tổng quan (6 KPI động, 4 biểu đồ, 3 bảng tổng hợp)
│   ├── bookings.js                # Module 2: Đặt phòng, Đổi lịch, Hủy lịch, Lịch phòng trực quan
│   ├── consulting.js              # Module 3: Quản lý tư vấn (6 nhóm lĩnh vực, phân công chuyên gia)
│   ├── events.js                  # Module 4: Quản lý sự kiện & Người tham gia (xác nhận, điểm danh, xuất Excel)
│   ├── facilities.js              # Module 5: Quản lý 05 cơ sở & 15 phòng (bảo vệ không xóa phòng có lịch đặt)
│   ├── users.js                   # Module 6: Quản lý người dùng, hồ sơ công việc liên kết sự kiện, khóa/mở khóa
│   ├── cms.js                     # Module 7: CMS nội dung website (gộp thống nhất Giới thiệu & Về CASIC)
│   ├── partners.js                # Module 8: Quản lý đối tác (6 nhóm, ẩn/hiện, CRUD)
│   ├── notifications.js           # Module 9: Quản lý thông báo (7 loại, xem trước, đã đọc/chưa đọc)
│   ├── contacts.js                # Module 10: Quản lý liên hệ (phân loại, phản hồi, lịch sử xử lý)
│   └── reports-settings.js        # Module 11: Báo cáo (xuất Excel/PDF), Nhật ký hoạt động, Cài đặt & Khôi phục demo
└── pages/
    └── app.js                     # Bộ định tuyến (Hash Router) điều phối 22 màn hình quản trị
```

---

## 3. Tổng quan 11 phân hệ quản trị

1. **Dashboard (`#dashboard`)**: 6 thẻ thống kê tính toán trực tiếp từ `CASIC_ADMIN_DATA` (không viết số cứng), 4 biểu đồ trực quan (*Hoạt động theo tháng*, *Đặt phòng theo cơ sở*, *Thống kê tư vấn*, *Đăng ký sự kiện*) và 3 bảng dữ liệu thời gian thực (*Yêu cầu mới nhất*, *Lịch đặt phòng sắp diễn ra*, *Thông báo cần xử lý*).
2. **Quản lý đặt lịch** (4 màn hình):
   - **A. Đặt phòng (`#bookings-rooms`)**: Xem chi tiết, thêm mới, chỉnh sửa, xác nhận, từ chối, nhập lý do phản hồi, lưu trữ, xóa (có xác nhận), tìm kiếm, lọc, phân trang.
   - **B. Đổi lịch (`#bookings-reschedule`)**: Hiển thị tách bạch *Lịch cũ* vs *Lịch mới đề xuất*, lý do, người yêu cầu, thời gian gửi, kiểm tra xung đột phòng trực tiếp ngay tại `DataService.checkRoomConflict()` trước khi chấp nhận/từ chối.
   - **C. Hủy lịch (`#bookings-cancel`)**: Duyệt yêu cầu hủy lịch, tự động giải phóng khung giờ phòng khi xác nhận.
   - **D. Lịch phòng (`#bookings-calendar`)**: Lưới lịch trực quan theo cơ sở, phòng và ngày với 8 khung giờ hoạt động (`07:00 – 17:00`).
3. **Quản lý tư vấn (`#consulting`)**: 6 lĩnh vực (*Tư vấn khởi nghiệp*, *Kết nối đầu tư*, *Hỗ trợ công nghệ*, *Tư vấn đổi mới sáng tạo*, *Tư vấn sở hữu trí tuệ*, *Kết nối chuyên gia*); xác nhận, từ chối, đề xuất lịch khác, phân công chuyên gia (lấy từ danh mục nhân sự CASIC), cập nhật kết quả và lưu lịch sử xử lý.
4. **Quản lý sự kiện (`#events`)**: CRUD sự kiện + tab **Người tham gia** (xác nhận đăng ký, hủy, điểm danh, xuất danh sách Excel `.csv` UTF-8 BOM). Số liệu tham dự liên kết trực tiếp với mục *Tổng số sự kiện* trong Hồ sơ người dùng.
5. **Quản lý cơ sở vật chất (`#facilities-branches`, `#facilities-rooms`)**: Khởi tạo đúng 05 cơ sở và 15 phòng thực tế của CASIC; cho phép chỉnh sửa thông tin, xem lịch sử sử dụng phòng. **Quy tắc bảo vệ dữ liệu:** không cho phép xóa phòng đang được lịch đặt tham chiếu — yêu cầu chuyển sang trạng thái *Ngừng hoạt động*.
6. **Quản lý người dùng (`#users`)**: Danh sách 15 tài khoản demo (bao gồm tài khoản người dùng mẫu `nguyenvana`); xem hồ sơ đầy đủ (đặt phòng, tư vấn, tổng số sự kiện, lịch sử hoạt động), sửa thông tin phù hợp, khóa/mở khóa tài khoản. **Không bao giờ hiển thị mật khẩu.**
7. **Quản lý nội dung website CMS** (6 màn hình): Trang chủ (`#cms-home`), **Giới thiệu & Về CASIC hợp nhất một nơi duy nhất không trùng lặp** (`#cms-about`), Tin tức (`#cms-news`), Giải pháp (`#cms-solutions`), Liên hệ (`#cms-contact`), Thư viện hình ảnh (`#cms-media`).
8. **Quản lý đối tác (`#partners`)**: 6 nhóm đối tác, CRUD đầy đủ, bật/tắt hiển thị.
9. **Quản lý thông báo (`#notifications`)**: 7 loại thông báo, xem trước nội dung, đánh dấu đã đọc/chưa đọc, CRUD.
10. **Quản lý liên hệ (`#contacts`)**: Xem chi tiết, phân loại, soạn phản hồi, cập nhật trạng thái và lưu nhật ký xử lý theo từng yêu cầu.
11. **Báo cáo, Nhật ký & Cài đặt (`#reports`, `#logs`, `#settings`)**:
    - 5 tab báo cáo có bộ lọc khoảng ngày + nút **Xuất Excel (.csv)** và **In / Xuất PDF**.
    - Nhật ký tự động ghi lại mọi thao tác đăng nhập, đăng xuất, tạo/sửa/xóa, xác nhận/từ chối lịch và chỉnh sửa CMS.
    - Cài đặt thông tin CASIC, mật độ bảng, đổi mật khẩu tài khoản demo và nút **Khôi phục dữ liệu demo ban đầu**.

---

## 4. Quy mô bộ dữ liệu Demo khởi tạo & Lưu trữ

Bộ dữ liệu mẫu trong `admin/data/demo-seed.js` có quan hệ liên kết giữa các module (ID nhất quán, thời gian tạo/cập nhật, nhiều trạng thái):

| Phân hệ | Số bản ghi khởi tạo |
|---|---:|
| Người dùng | 15 |
| Cơ sở CASIC | 5 |
| Phòng & không gian | 15 |
| Yêu cầu đặt phòng | 12 |
| Yêu cầu đổi lịch | 4 |
| Yêu cầu hủy lịch | 3 |
| Yêu cầu tư vấn | 8 |
| Sự kiện | 6 |
| Lượt đăng ký sự kiện | 25 |
| Bài viết tin tức | 10 |
| Giải pháp CASIC | 6 |
| Đối tác | 12 |
| Thông báo | 15 |
| Yêu cầu liên hệ | 8 |

- **Giữ nguyên dữ liệu sau khi tải lại trang:** Mọi thay đổi CRUD đều được lưu vào `localStorage` (`casic_admin_db_v1`). Hệ thống **không tự động reset** khi tải lại trang.
- **Khôi phục dữ liệu demo:** Vào **Cài đặt hệ thống (`#settings`) → Khôi phục dữ liệu demo ban đầu** khi muốn đưa dữ liệu mô phỏng về trạng thái khởi tạo gốc (vẫn giữ nguyên dữ liệu do người dùng tạo trên website công khai).

---

## 5. Kiểm thử liên kết hai chiều với Website người dùng

Trên **cùng trình duyệt và cùng địa chỉ nguồn (origin)**, `admin/services/data-service.js` kết nối không phá hủy với các khóa lưu trữ hiện hữu của website CASIC (`casic_bookings`, `casic_booking_change_requests_v1`, `casic_room_schedule_v1`, `casic_booking_receipts_v1`, `casic_auth_accounts_v1`, `casic_auth_activity_v1`, `casic_event_registrations_local`):

1. **Đặt phòng → Admin duyệt → Người dùng thấy kết quả:**
   - Mở `/dat-lich.html`, đăng nhập tài khoản mẫu `nguyenvana` / `Casic@123` và gửi yêu cầu đặt phòng.
   - Vào `/admin/index.html#bookings-rooms` → thấy ngay yêu cầu mới → nhấn **Xác nhận**.
   - Quay lại `/lich-cua-toi.html` → trạng thái tự động cập nhật thành **Đã xác nhận**.
2. **Đổi lịch → Admin phê duyệt → Cập nhật Lịch của tôi:**
   - Tại `/lich-cua-toi.html`, nhấn **Đổi lịch** và gửi đề xuất ngày/giờ mới.
   - Vào `/admin/index.html#bookings-reschedule` → kiểm tra xung đột phòng và nhấn **Chấp nhận** (hoặc **Từ chối**).
   - Quay lại `/lich-cua-toi.html` → hiển thị ngay trạng thái **Đã chấp nhận đổi lịch** cùng ngày/giờ mới (hoặc lý do từ chối).
3. **Đăng ký sự kiện → Danh sách người tham gia:**
   - Đăng ký tại `/dang-ky-su-kien.html` → vào `/admin/index.html#events` (tab *Người tham gia*) để xác nhận và điểm danh.
4. **Khóa tài khoản người dùng:**
   - Khóa tài khoản tại `/admin/index.html#users` → đồng bộ trạng thái `LOCKED` sang `casic_auth_accounts_v1`.

---

- **Quản lý hình ảnh sự kiện (Tải ảnh trực tiếp từ máy tính):**
  - Thư mục chuẩn `image/events/{featured,thumbnails,gallery}/` đã được khởi tạo (không di chuyển hay xóa ảnh cũ).
  - Trên `event-create.html` và `event-edit.html`, hỗ trợ chọn ảnh từ máy tính hoặc kéo thả (JPG/JPEG/PNG/WEBP ≤ 5MB), xem trước trực tiếp giữ đúng tỷ lệ, hiển thị tên tệp/dung lượng/kích thước ảnh, nút thay đổi/xóa ảnh, tự chuẩn hóa đường dẫn đích (`image/events/featured/...`) và chuyển đổi chế độ **Nhập URL / Đường dẫn**.
  - Lưu binary `Blob` cục bộ qua **IndexedDB** (`js/media-store.js`, không nhồi Base64 vào `localStorage`, minh bạch trạng thái chưa ghi tệp vật lý lên server) và hiển thị đồng bộ trên `events.html`, `event-detail.html` và trang công khai `su-kien.html` trên cùng trình duyệt.
- **Kiến trúc đa trang MPA (0 Popup / 0 Modal):** Toàn bộ 85 trang HTML chức năng độc lập (Danh sách / Thêm mới / Chỉnh sửa / Chi tiết / Xác nhận xóa) cho đủ 15 phân hệ quản trị (bao gồm cả **Đăng ký tham gia sự kiện** và **Đội ngũ nhân sự 31 cán bộ CASIC**), dùng chung Sidebar, Header, Breadcrumb, Footer và Flash Toast khi chuyển trang.

## 6. Lộ trình nâng cấp Fullstack (Backend + PostgreSQL)

Mọi module giao diện trong `admin/modules/*.js` đều chỉ gọi thông qua 2 lớp dịch vụ duy nhất:
- `window.CASIC_ADMIN_AUTH` (`admin/services/admin-auth.js`) → nâng cấp sang `POST /api/admin/auth/login`, `POST /api/admin/auth/logout`, HttpOnly Cookie / JWT RBAC.
- `window.CASIC_ADMIN_DATA` (`admin/services/data-service.js`) → thay thế các thao tác `localStorage` bên trong bằng `fetch()` tới REST API (`/api/v1/bookings`, `/api/v1/reschedule-requests`, `/api/v1/consultings`, `/api/v1/events`, `/api/v1/facilities`, `/api/v1/rooms`, `/api/v1/users`, `/api/v1/cms`, `/api/v1/partners`, `/api/v1/notifications`, `/api/v1/contacts`, `/api/v1/audit-logs`) kết nối cơ sở dữ liệu PostgreSQL (kèm ràng buộc `EXCLUDE USING gist` chống trùng lịch phòng ở tầng DB).

Nhờ thiết kế tách lớp này, toàn bộ 11 phân hệ giao diện và quy trình nghiệp vụ giữ nguyên mà không cần xây dựng lại UI.
