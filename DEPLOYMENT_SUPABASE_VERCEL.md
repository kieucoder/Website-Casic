# HƯỚNG DẪN VẬN HÀNH & TRIỂN KHAI CASIC (GITHUB + VERCEL + SUPABASE)

## 1. Kiến trúc hệ thống đang chạy
- **GitHub Repository:** `https://github.com/kieucoder/Website-Casic`
  - Nhánh `main`: Production (tự động deploy lên `https://casic-official.vercel.app`)
  - Nhánh `development`: Phát triển & kiểm thử (tự động tạo Vercel Preview Deployment)
- **Vercel Hosting:** `https://casic-official.vercel.app` (Static HTML/CSS/JS + `vercel.json` chống cache cho `/data/*` và `*.html`)
- **Supabase Cloud (`casic-website` — `ap-southeast-1` Singapore):**
  - **API URL:** `https://iwmoplzrzuvedmkwkajo.supabase.co`
  - **Publishable Key (công khai cho Frontend):** `sb_publishable_sIMCLANhBFb11EW4s0X8bg_Xbjq_3n3`
  - **KHÔNG BAO GIỜ** đưa `service_role` key vào mã nguồn frontend hoặc GitHub.

## 2. Cấu trúc Supabase Database (19 bảng PostgreSQL)
- **Quản trị & Người dùng:** `roles`, `profiles`, `system_settings`, `audit_logs`
- **Nội dung & Truyền thông:** `news_categories`, `news`, `notifications`, `partners`, `media_library`, `casic_media_files`, `casic_site_state`
- **Sự kiện:** `events`, `event_days`, `event_activities`, `event_registrations`
- **Cơ sở & Đặt lịch:** `facilities`, `rooms`, `room_bookings`, `consulting_requests`
- File SQL migration: `supabase/migrations/2026123001_casic_full_schema_and_buckets.sql`
- Script chuyển dữ liệu từ bản sao lưu `data/casic-live-data.json`: `node supabase/migrate-data-to-supabase.js`

## 3. 07 Supabase Storage Buckets
| Bucket | Mục đích | Giới hạn tệp |
|---|---|---|
| `casic-news` | Hình ảnh tin tức | 20 MB |
| `casic-events` | Hình ảnh sự kiện | 20 MB |
| `casic-partners` | Logo & ảnh đối tác | 20 MB |
| `casic-banners` | Ảnh banner | 20 MB |
| `casic-facilities` | Ảnh cơ sở & phòng họp | 20 MB |
| `casic-media` | Thư viện đa phương tiện (ảnh, video, âm thanh) | 50 MB |
| `casic-documents` | Tài liệu PDF, Word, Excel, PowerPoint, ZIP | 50 MB |

## 4. Cấu hình Environment Variables trên Vercel (nếu cần ghi đè)
- `SUPABASE_URL=https://iwmoplzrzuvedmkwkajo.supabase.co`
- `SUPABASE_PUBLISHABLE_KEY=sb_publishable_sIMCLANhBFb11EW4s0X8bg_Xbjq_3n3`
- **Framework Preset:** `Other` (Static) | **Build Command:** *(để trống)* | **Output Directory:** `.`
