# Thư mục hình ảnh sự kiện CASIC (`image/events/`)

Cấu trúc chuẩn quản lý hình ảnh sự kiện cho hệ thống **CASIC ADMIN** và cổng thông tin **CASIC.VN**:

- `featured/`: Ảnh đại diện chính của sự kiện (khuyến nghị tỷ lệ 16:9 hoặc 16:10, dung lượng ≤ 5MB, định dạng JPG/JPEG/PNG/WEBP).
- `thumbnails/`: Ảnh thu nhỏ tối ưu tốc độ tải cho danh sách sự kiện.
- `gallery/`: Hình ảnh hoạt động, diễn giả và khoảnh khắc thực tế tại sự kiện.

> **Lưu ý:** Trong giai đoạn Frontend tĩnh (chưa có Node.js Backend API upload tệp), hình ảnh chọn trực tiếp từ máy tính được lưu tạm dưới dạng binary `Blob` trong IndexedDB (`casic_media_blob_db_v1`) để hiển thị đồng bộ trên Admin và Website cùng trình duyệt mà không tạo đường dẫn giả trên ổ đĩa. Khi kết nối Backend Upload API (`POST /api/v1/uploads/events`), tệp ảnh sẽ được ghi vật lý vào các thư mục tương ứng phía trên.
