# BÁO CÁO TRIỂN KHAI TRANG TIN TỨC & SỰ KIỆN CASIC (`NEWS_DEPLOYMENT_REPORT.md`)

- **Dự án:** Website chính thức Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC)
- **Thư mục dự án:** `D:\Website casic`
- **Nguồn dữ liệu tham chiếu chính thức:** `http://casic.vn/news/news-detail-news.html` (chỉ mục gốc: `http://casic.vn/news/news-detail-news.txt`)
- **Ngày hoàn thành & kiểm thử:** 24/11/2026
- **Trạng thái tổng thể:** Đạt 100% kiểm thử (0 lỗi console, 0 lỗi HTTP 404, 0 ảnh hỏng, 34/34 trang chi tiết và 5/5 kích thước responsive đạt chuẩn).

---

## 1. Cấu trúc file đã tạo và cập nhật

### File & thư mục tạo mới
```text
D:\Website casic\
├── tin-tuc.html                          # Trang cổng Tin tức & Sự kiện chính (7 section)
├── NEWS_DEPLOYMENT_REPORT.md             # Báo cáo triển khai và kiểm thử này
├── tintuc/
│   └── chi-tiet/                         # 34 trang HTML chi tiết bài viết (slug chuẩn SEO)
│       ├── tech-showcase-dua-cong-nghe-tu-phong-thi-nghiem-den-doanh-nghiep.html
│       ├── ai-hien-than-do-bo-mekong-innotech-2026-ben-bo-song-hau.html
│       ├── khong-gian-trien-lam-mekong-innotech-2026-thu-hut-khach-tham-quan.html
│       ├── mekong-innotech-2026-diem-hen-cong-nghe-hat-gao-xanh-viet-nam.html
│       ├── mekong-innotech-2026-khong-gian-hoi-tu-cong-nghe-sang-tao-can-tho.html
│       ├── can-tho-tiep-nhan-phong-thi-nghiem-luong-tu-ao-vqlab-cong-nghe-tuong-lai.html
│       ├── can-tho-tiep-nhan-phong-thi-nghiem-luong-tu-ao-vqlab-dao-tao-nghien-cuu.html
│       ├── doanh-nghiep-trung-tam-dong-luc-phat-trien-thi-truong-khcn-can-tho.html
│       ├── can-tho-tang-cuong-ket-noi-cung-cau-cong-nghe-phat-trien-ben-vung.html
│       ├── nen-tang-dua-can-tho-tro-thanh-trung-tam-thi-truong-khoa-hoc-cong-nghe.html
│       ├── khoi-thong-dong-chay-thuong-mai-hoa-phat-trien-thi-truong-khcn-can-tho.html
│       ├── dong-hanh-cung-doanh-nghiep-xac-lap-bao-ve-khai-thac-tai-san-tri-tue.html
│       ├── nang-cao-nang-luc-quan-ly-khai-thac-tai-san-tri-tue-doanh-nghiep-can-tho.html
│       ├── chuong-trinh-dao-tao-thuc-day-thuong-mai-hoa-tai-san-tri-tue-va-ket-qua-nghien-cuu.html
│       ├── sap-dien-ra-chuong-trinh-dao-tao-quan-ly-khai-thac-tai-san-tri-tue.html
│       ├── can-tho-thuc-day-trien-khai-7-noi-dung-hop-tac-voi-tap-doan-ct-group.html
│       ├── can-tho-ky-ket-hop-tac-chien-luoc-voi-ct-group-thuc-day-khcn-dmst-cds.html
│       ├── giai-phap-thuc-day-nang-cao-chi-so-doi-moi-sang-tao-pii-can-tho.html
│       ├── sap-dien-ra-hoi-thao-khoa-hoc-nang-cao-chi-so-doi-moi-sang-tao-pii.html
│       ├── can-tho-ra-mat-mang-luoi-mentors-coaches-khoi-nghiep-sang-tao-xanh.html
│       ├── can-tho-nang-cao-nang-luc-can-bo-co-so-hien-thuc-hoa-nghi-quyet-57.html
│       ├── can-tho-cong-bo-thanh-lap-hoi-dong-tu-van-he-sinh-thai-dmst-va-tieu-chi-cong-nhan.html
│       ├── chinh-thuc-giao-tru-so-tinh-uy-hau-giang-cu-cho-casic-can-tho.html
│       ├── hoan-thien-nang-chat-khong-gian-casic-services-hub.html
│       ├── hoan-thien-khong-gian-trung-bay-casic-local-hub-217-tran-binh-trong.html
│       ├── mo-hinh-trung-tam-khoi-nghiep-va-dmst-tp-can-tho-thuc-day-lien-ket-he-sinh-thai.html
│       ├── mo-rong-khong-gian-sang-tao-phat-trien-mo-hinh-trung-tam-dmst-can-tho.html
│       ├── thong-cao-bao-chi-hoi-thao-khoa-hoc-mo-hinh-trung-tam-dmst-can-tho.html
│       ├── ban-giao-tru-so-tinh-uy-hau-giang-cu-cho-so-khoa-hoc-va-cong-nghe-can-tho.html
│       ├── phan-dau-den-ngay-15-6-ra-mat-mo-hinh-trung-tam-dmst-tp-can-tho.html
│       ├── can-tho-lap-quy-phat-trien-khoa-hoc-cong-nghe-va-doi-moi-sang-tao.html
│       ├── khai-mac-hoi-thao-khoa-hoc-phat-trien-he-sinh-thai-dmst-khoi-nghiep-can-tho.html
│       ├── nhieu-y-kien-dong-gop-phat-trien-he-sinh-thai-dmst-khoi-nghiep-tp-can-tho.html
│       └── sap-dien-ra-hoi-thao-phat-trien-he-sinh-thai-dmst-khoi-nghiep-vung-dbscl.html
├── css/
│   ├── news.css                          # Giao diện cổng Tin tức & Sự kiện (đồng bộ design-tokens.css)
│   └── news-detail.css                   # Giao diện trang chi tiết bài viết + Lightbox + Progress bar
├── js/
│   ├── news-data.js                      # Dữ liệu 34 bài viết thực tế đã đối chiếu từ casic.vn
│   ├── news.js                           # Engine tìm kiếm, lọc danh mục/thời gian, featured & phân trang
│   └── news-detail.js                    # Thanh tiến độ đọc, chia sẻ/copy link toast, Lightbox ảnh
└── image/
    └── news/
        ├── featured/                     # 3 ảnh đại diện bài tiêu điểm & hero banner
        └── articles/                     # 158 ảnh thực tế sự kiện & hoạt động CASIC
```

### File hiện có được tích hợp đồng bộ
- `components/header.html`: Cập nhật liên kết menu **Tin tức** (desktop, mobile drawer và chuông thông báo) trỏ trực tiếp về `{{ROOT}}tin-tuc.html`.
- `components/footer.html`: Bổ sung liên kết **Tin tức & Sự kiện** (`{{ROOT}}tin-tuc.html`) trong cột Lĩnh vực & Dịch vụ.
- `js/components.js`: Bổ sung nhận diện trạng thái active cho `/tin-tuc.html` và `/tintuc/chi-tiet/*.html`, cập nhật cache-buster `_v=20261124d_` và đồng bộ byte-for-byte `FALLBACK_HEADER` / `FALLBACK_FOOTER`.
- `index.html`: Kết nối trực tiếp 6 thẻ tin tức trang chủ tới 6 trang chi tiết thực tế tương ứng và nút **Xem tất cả tin tức** tới `tin-tuc.html` (giữ nguyên bố cục trang chủ).
- `about.html`, `contact.html`, `gioithieu/*.html`: Nâng tham số phiên bản `js/components.js?v=20261124d` để đồng bộ header/footer mới ngay lập tức.
- `sitemap.xml`: Cập nhật `/tin-tuc.html` và toàn bộ 34 URL `/tintuc/chi-tiet/<slug>.html`.

---

## 2. Nguồn bài viết thực tế (34 bài viết đã xác thực)

Tất cả 34 bài viết dưới đây được thu thập trực tiếp từ nguồn chính thức `http://casic.vn/news/`. Không tạo bài viết giả, không dùng Lorem Ipsum, giữ nguyên tên sự kiện, ngày tổ chức, địa điểm và ý nghĩa nội dung gốc.

| STT | Ngày đăng | Chuyên mục | Tiêu đề bài viết | File chi tiết cục bộ | Nguồn đối chiếu gốc (`casic.vn`) |
| :-: | :-: | :--- | :--- | :--- | :--- |
| 01 | 23/11/2026 | Sự kiện | Tech Showcase đưa công nghệ từ phòng thí nghiệm đến gần hơn với doanh nghiệp | `tintuc/chi-tiet/tech-showcase-dua-cong-nghe-tu-phong-thi-nghiem-den-doanh-nghiep.html` | http://casic.vn/news/news-detail-F5.html |
| 02 | 22/11/2026 | Công nghệ và đổi mới sáng tạo | AI hiện thân “đổ bộ” Mekong Innotech 2026: Điểm nhấn công nghệ bùng nổ bên bờ sông Hậu | `tintuc/chi-tiet/ai-hien-than-do-bo-mekong-innotech-2026-ben-bo-song-hau.html` | http://casic.vn/news/news-detail-F3.html |
| 03 | 22/11/2026 | Sự kiện | Không gian Triển lãm Mekong Innotech 2026 thu hút đông đảo khách tham quan trải nghiệm | `tintuc/chi-tiet/khong-gian-trien-lam-mekong-innotech-2026-thu-hut-khach-tham-quan.html` | http://casic.vn/news/news-detail-F4.html |
| 04 | 13/11/2026 | Công nghệ và đổi mới sáng tạo | Mekong Innotech 2026: Điểm hẹn công nghệ bứt phá chuỗi giá trị hạt gạo xanh Việt Nam | `tintuc/chi-tiet/mekong-innotech-2026-diem-hen-cong-nghe-hat-gao-xanh-viet-nam.html` | http://casic.vn/news/news-detail-F2.html |
| 05 | 12/11/2026 | Sự kiện | Mekong Innotech 2026: Không gian hội tụ công nghệ sáng tạo tại Cần Thơ | `tintuc/chi-tiet/mekong-innotech-2026-khong-gian-hoi-tu-cong-nghe-sang-tao-can-tho.html` | http://casic.vn/news/news-detail-F1.html |
| 06 | 30/10/2026 | Công nghệ và đổi mới sáng tạo | Cần Thơ tiếp nhận Phòng thí nghiệm Lượng tử ảo VQLab: Đón đầu xu hướng công nghệ tương lai | `tintuc/chi-tiet/can-tho-tiep-nhan-phong-thi-nghiem-luong-tu-ao-vqlab-cong-nghe-tuong-lai.html` | http://casic.vn/news/news-detail-VQLab_02.html |
| 07 | 29/10/2026 | Công nghệ và đổi mới sáng tạo | Cần Thơ tiếp nhận Phòng thí nghiệm Lượng tử ảo VQLab, thúc đẩy đào tạo và nghiên cứu công nghệ lượng tử | `tintuc/chi-tiet/can-tho-tiep-nhan-phong-thi-nghiem-luong-tu-ao-vqlab-dao-tao-nghien-cuu.html` | http://casic.vn/news/news-detail-VQLab_01.html |
| 08 | 15/10/2026 | Hợp tác và phát triển | Doanh nghiệp – trung tâm động lực phát triển thị trường khoa học và công nghệ Cần Thơ | `tintuc/chi-tiet/doanh-nghiep-trung-tam-dong-luc-phat-trien-thi-truong-khcn-can-tho.html` | http://casic.vn/news/news-detail-4.Vai_tro_doanh_nghiep.html |
| 09 | 14/10/2026 | Hợp tác và phát triển | Cần Thơ tăng cường kết nối cung – cầu công nghệ, phục vụ phát triển bền vững | `tintuc/chi-tiet/can-tho-tang-cuong-ket-noi-cung-cau-cong-nghe-phat-trien-ben-vung.html` | http://casic.vn/news/news-detail-3.Hoat_dong_ket_noi_cung_cau.html |
| 10 | 14/10/2026 | Công nghệ và đổi mới sáng tạo | Nền tảng đưa Cần Thơ trở thành trung tâm thị trường khoa học và công nghệ | `tintuc/chi-tiet/nen-tang-dua-can-tho-tro-thanh-trung-tam-thi-truong-khoa-hoc-cong-nghe.html` | http://casic.vn/news/news-detail-2.Tiem_nang_thi_truong_KHCN.html |
| 11 | 13/10/2026 | Công nghệ và đổi mới sáng tạo | Khơi thông dòng chảy thương mại hóa để phát triển thị trường khoa học và công nghệ Cần Thơ | `tintuc/chi-tiet/khoi-thong-dong-chay-thuong-mai-hoa-phat-trien-thi-truong-khcn-can-tho.html` | http://casic.vn/news/news-detail-1.Thuc_trang_thi_truong_KHCN.html |
| 12 | 09/10/2026 | Hoạt động | Đồng hành cùng doanh nghiệp xác lập, bảo vệ và khai thác tài sản trí tuệ | `tintuc/chi-tiet/dong-hanh-cung-doanh-nghiep-xac-lap-bao-ve-khai-thac-tai-san-tri-tue.html` | http://casic.vn/news/news-detail-daotao_shtt_217.html |
| 13 | 08/10/2026 | Hoạt động | Nâng cao năng lực quản lý và khai thác tài sản trí tuệ cho doanh nghiệp Cần Thơ | `tintuc/chi-tiet/nang-cao-nang-luc-quan-ly-khai-thac-tai-san-tri-tue-doanh-nghiep-can-tho.html` | http://casic.vn/news/news-detail-daotao_shtt_o7.html |
| 14 | 06/10/2026 | Hoạt động | Chương trình đào tạo thúc đẩy thương mại hóa tài sản trí tuệ và kết quả nghiên cứu sẽ diễn ra vào ngày 15 và 16/10 tới | `tintuc/chi-tiet/chuong-trinh-dao-tao-thuc-day-thuong-mai-hoa-tai-san-tri-tue-va-ket-qua-nghien-cuu.html` | http://casic.vn/news/news-detail-daotao_shtt_kn.html |
| 15 | 04/10/2026 | Hoạt động | Sắp diễn ra “Chương trình đào tạo quản lý và khai thác tài sản trí tuệ cho doanh nghiệp” | `tintuc/chi-tiet/sap-dien-ra-chuong-trinh-dao-tao-quan-ly-khai-thac-tai-san-tri-tue.html` | http://casic.vn/news/news-detail-ct-ql-kt-tstt.html |
| 16 | 18/08/2026 | Hợp tác và phát triển | Cần Thơ thúc đẩy triển khai 7 nội dung hợp tác với Tập đoàn CT Group | `tintuc/chi-tiet/can-tho-thuc-day-trien-khai-7-noi-dung-hop-tac-voi-tap-doan-ct-group.html` | http://casic.vn/news/news-detail-hop-tac-CAST-CT-CTGroup.html |
| 17 | 06/08/2026 | Hợp tác và phát triển | Cần Thơ ký kết hợp tác chiến lược với CT Group, thúc đẩy phát triển khoa học, công nghệ, đổi mới sáng tạo và chuyển đổi số | `tintuc/chi-tiet/can-tho-ky-ket-hop-tac-chien-luoc-voi-ct-group-thuc-day-khcn-dmst-cds.html` | http://casic.vn/news/news-detail-hop-tac-CT-CTGroup.html |
| 18 | 27/07/2026 | Sự kiện | Giải pháp thúc đẩy nâng cao Chỉ số đổi mới sáng tạo thành phố Cần Thơ | `tintuc/chi-tiet/giai-phap-thuc-day-nang-cao-chi-so-doi-moi-sang-tao-pii-can-tho.html` | http://casic.vn/news/news-detail-ht-pii.html |
| 19 | 23/07/2026 | Sự kiện | Sắp diễn ra Hội thảo khoa học: Giải pháp thúc đẩy nâng cao Chỉ số đổi mới sáng tạo (PII) | `tintuc/chi-tiet/sap-dien-ra-hoi-thao-khoa-hoc-nang-cao-chi-so-doi-moi-sang-tao-pii.html` | http://casic.vn/news/news-detail-dk-pii.html |
| 20 | 17/07/2026 | Hoạt động | Cần Thơ ra mắt mạng lưới Mentors & Coaches, thúc đẩy hệ sinh thái khởi nghiệp sáng tạo xanh | `tintuc/chi-tiet/can-tho-ra-mat-mang-luoi-mentors-coaches-khoi-nghiep-sang-tao-xanh.html` | http://casic.vn/news/news-detail-Mentors-Coaches.html |
| 21 | 08/07/2026 | Hoạt động | Cần Thơ nâng cao năng lực cán bộ cơ sở để hiện thực hóa Nghị quyết 57-NQ/TW | `tintuc/chi-tiet/can-tho-nang-cao-nang-luc-can-bo-co-so-hien-thuc-hoa-nghi-quyet-57.html` | http://casic.vn/news/news-detail-dao-tao-chuyen-sau-trien-khai-nq57-tai-co-so.html |
| 22 | 01/07/2026 | Tin tức CASIC | Cần Thơ chính thức công bố thành lập Hội đồng tư vấn Hệ sinh thái đổi mới sáng tạo, khởi nghiệp sáng tạo và Tiêu chí công nhận Trung tâm Đổi mới sáng tạo | `tintuc/chi-tiet/can-tho-cong-bo-thanh-lap-hoi-dong-tu-van-he-sinh-thai-dmst-va-tieu-chi-cong-nhan.html` | http://casic.vn/news/news-detail-qr-thanh-lap-hd-tieu-chi.html |
| 23 | 19/06/2026 | Tin tức CASIC | Chính thức giao trụ sở Tỉnh ủy Hậu Giang (cũ) cho Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ | `tintuc/chi-tiet/chinh-thuc-giao-tru-so-tinh-uy-hau-giang-cu-cho-casic-can-tho.html` | http://casic.vn/news/news-detail-qd-ban-giao-casic-complex-hub.html |
| 24 | 15/06/2026 | Tin tức CASIC | Hoàn thiện, nâng chất không gian CASIC Services Hub | `tintuc/chi-tiet/hoan-thien-nang-chat-khong-gian-casic-services-hub.html` | http://casic.vn/news/news-detail-07-show-01.html |
| 25 | 11/06/2026 | Tin tức CASIC | Hoàn thiện không gian trưng bày Khu Khởi nghiệp và Đổi mới sáng tạo đặc thù địa phương (CASIC Local Hub) | `tintuc/chi-tiet/hoan-thien-khong-gian-trung-bay-casic-local-hub-217-tran-binh-trong.html` | http://casic.vn/news/news-detail-khong-gian-trung-bay-217-casic-local-hub.html |
| 26 | 10/06/2026 | Sự kiện | Mô hình Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP Cần Thơ - Thúc đẩy liên kết phát triển hệ sinh thái | `tintuc/chi-tiet/mo-hinh-trung-tam-khoi-nghiep-va-dmst-tp-can-tho-thuc-day-lien-ket-he-sinh-thai.html` | http://casic.vn/news/news-detail-2-hoi-thao-mo-hinh-tt-dmst-10-06-2026.html |
| 27 | 10/06/2026 | Sự kiện | Mở rộng không gian sáng tạo, kết nối nguồn lực phát triển Mô hình Trung tâm Đổi mới sáng tạo Cần Thơ | `tintuc/chi-tiet/mo-rong-khong-gian-sang-tao-phat-trien-mo-hinh-trung-tam-dmst-can-tho.html` | http://casic.vn/news/news-detail-hoi-thao-mo-hinh-tt-dmst-10-06-2026.html |
| 28 | 10/06/2026 | Sự kiện | Hội Thảo Khoa Học Mô Hình Trung Tâm Đổi Mới Sáng Tạo TP. Cần Thơ - Thúc Đẩy Liên Kết Phát Triển Hệ Sinh Thái ĐMST | `tintuc/chi-tiet/thong-cao-bao-chi-hoi-thao-khoa-hoc-mo-hinh-trung-tam-dmst-can-tho.html` | http://casic.vn/news/news-detail-thong-cao-bao-chi-ht-10-06-2026.html |
| 29 | 05/06/2026 | Tin tức CASIC | Bàn giao trụ sở Tỉnh ủy Hậu Giang cũ cho Sở Khoa học và Công nghệ Cần Thơ | `tintuc/chi-tiet/ban-giao-tru-so-tinh-uy-hau-giang-cu-cho-so-khoa-hoc-va-cong-nghe-can-tho.html` | http://casic.vn/news/news-detail-ban-giao-tru-so-tu-hg.html |
| 30 | 05/06/2026 | Tin tức CASIC | Phấn đấu đến ngày 15-6 ra mắt mô hình Trung tâm Đổi mới sáng tạo TP Cần Thơ | `tintuc/chi-tiet/phan-dau-den-ngay-15-6-ra-mat-mo-hinh-trung-tam-dmst-tp-can-tho.html` | http://casic.vn/news/news-detail-CASIC-cong-bo-ttdmst.html |
| 31 | 22/05/2026 | Tin tức CASIC | Cần Thơ lập Quỹ phát triển khoa học công nghệ và đổi mới sáng tạo | `tintuc/chi-tiet/can-tho-lap-quy-phat-trien-khoa-hoc-cong-nghe-va-doi-moi-sang-tao.html` | http://casic.vn/news/news-detail-quy-phat-trien-khcn.html |
| 32 | 22/05/2026 | Sự kiện | Long trọng khai mạc Hội thảo khoa học Phát triển hệ sinh thái đổi mới sáng tạo, khởi nghiệp sáng tạo TP. Cần Thơ mang tầm khu vực và vùng ĐBSCL | `tintuc/chi-tiet/khai-mac-hoi-thao-khoa-hoc-phat-trien-he-sinh-thai-dmst-khoi-nghiep-can-tho.html` | http://casic.vn/news/news-detail-22-05-2026-03.html |
| 33 | 22/05/2026 | Hợp tác và phát triển | Nhiều ý kiến đóng góp cho sự phát triển hệ sinh thái đổi mới sáng tạo, khởi nghiệp sáng tạo TP. Cần Thơ | `tintuc/chi-tiet/nhieu-y-kien-dong-gop-phat-trien-he-sinh-thai-dmst-khoi-nghiep-tp-can-tho.html` | http://casic.vn/news/news-detail-22-05-2026-02.html |
| 34 | 20/05/2026 | Sự kiện | Sắp diễn ra Hội thảo khoa học Phát triển hệ sinh thái đổi mới sáng tạo, khởi nghiệp sáng tạo TP. Cần Thơ mang tầm khu vực và vùng Đồng bằng sông Cửu Long | `tintuc/chi-tiet/sap-dien-ra-hoi-thao-phat-trien-he-sinh-thai-dmst-khoi-nghiep-vung-dbscl.html` | http://casic.vn/news/news-detail-22-05-2022-01.html |

**Phân bổ chuyên mục thực tế (khớp nội dung thu thập):**
- **Tin tức CASIC:** 7 bài viết
- **Sự kiện:** 10 bài viết
- **Hoạt động:** 6 bài viết
- **Hợp tác và phát triển:** 5 bài viết
- **Công nghệ và đổi mới sáng tạo:** 6 bài viết

---

## 3. Danh sách hình ảnh thực tế đã tải về và sử dụng

- **Tổng số hình ảnh gốc đã tải về cục bộ:** **161 / 161 ảnh** (tỷ lệ thành công 100%, tổng dung lượng ~125.21 MB).
- **Ảnh đại diện bài viết:** 34/34 bài viết sử dụng **34 ảnh đại diện riêng biệt**, không lặp lại ảnh giữa các bài.
- **Chính sách nguồn ảnh:** 100% ảnh sự kiện thực tế từ `http://casic.vn/news/pic_news/`, lưu cục bộ tại `image/news/`, **không sử dụng ảnh stock, ảnh AI hay hotlink ngoài thiếu ổn định**.

### A. Thư mục `image/news/featured/` (3 ảnh tiêu điểm & Hero Banner)
- `image/news/featured/f3-1.jpg` ← nguồn gốc: http://casic.vn/news/pic_news/F3-1.JPG
- `image/news/featured/f4-1.jpg` ← nguồn gốc: http://casic.vn/news/pic_news/F4_1.jpg
- `image/news/featured/f5-10.jpg` ← nguồn gốc: http://casic.vn/news/pic_news/F5-10.jpg

### B. Thư mục `image/news/articles/` (158 ảnh bài viết & thư viện ảnh sự kiện)

<details>
<summary>Xem toàn bộ danh sách 158 tệp ảnh trong image/news/articles/</summary>

1. `image/news/articles/1-ban-giao-tru-so.jpg` — nguồn: http://casic.vn/news/pic_news/1.ban-giao-tru-so.jpg
2. `image/news/articles/270726-ht-pii-mr-khoi.jpg` — nguồn: http://casic.vn/news/pic_news/270726-HT%20PII-Mr_Khoi.jpg
3. `image/news/articles/270726-ht-pii-mr-tich.jpg` — nguồn: http://casic.vn/news/pic_news/270726-HT%20PII-Mr_Tich.jpg
4. `image/news/articles/270726-ht-pii-mr-tin.jpg` — nguồn: http://casic.vn/news/pic_news/270726-HT%20PII-Mr_Tin.jpg
5. `image/news/articles/270726-ht-pii-mr-tung.jpg` — nguồn: http://casic.vn/news/pic_news/270726-HT%20PII-Mr_Tung.jpg
6. `image/news/articles/270726-ht-pii-ms-nguyet.jpg` — nguồn: http://casic.vn/news/pic_news/270726-HT%20PII-Ms_Nguyet.jpg
7. `image/news/articles/270726-ht-pii-tc-2.jpg` — nguồn: http://casic.vn/news/pic_news/270726-HT%20PII-TC%20(2).jpg
8. `image/news/articles/270726-ht-pii-tc.jpg` — nguồn: http://casic.vn/news/pic_news/270726-HT%20PII-TC.jpg
9. `image/news/articles/3-1-quy-khcn-dmst.jpg` — nguồn: http://casic.vn/news/pic_news/3.1.Quy-KHCN-DMST.jpg
10. `image/news/articles/3-2-quy-khcn-dmst.jpg` — nguồn: http://casic.vn/news/pic_news/3.2.Quy-KHCN-DMST.jpg
11. `image/news/articles/back-1-ht10062026.jpg` — nguồn: http://casic.vn/news/pic_news/back_1_ht10062026.jpg
12. `image/news/articles/backdrop-nghien-cuu.jpg` — nguồn: http://casic.vn/news/pic_news/Backdrop_Nghien_cuu.jpg
13. `image/news/articles/backdrop-pii-2026.png` — nguồn: http://casic.vn/news/pic_news/Backdrop%20PII%202026.png
14. `image/news/articles/backdrop-vblab-tiep-nhan.jpg` — nguồn: http://casic.vn/news/pic_news/backdrop-vblab-tiep-nhan.jpg
15. `image/news/articles/backdrop-vblab.jpg` — nguồn: http://casic.vn/news/pic_news/backdrop-vblab.jpg
16. `image/news/articles/bk01-dt-shtt.jpg` — nguồn: http://casic.vn/news/pic_news/bk01_dt_shtt.jpg
17. `image/news/articles/bk02-dt-shtt.jpg` — nguồn: http://casic.vn/news/pic_news/bk02_dt_shtt.jpg
18. `image/news/articles/casic-co-working-space.jpg` — nguồn: http://casic.vn/news/pic_news/casic-co-working-space.jpg
19. `image/news/articles/casic-complex-hub-02.jpg` — nguồn: http://casic.vn/news/pic_news/casic-complex-hub-02.jpg
20. `image/news/articles/casic-complex-hub.jpg` — nguồn: http://casic.vn/news/pic_news/casic-complex-hub.jpg
21. `image/news/articles/casic-hub.jpg` — nguồn: http://casic.vn/news/pic_news/casic-hub.jpg
22. `image/news/articles/casic-local-hub.jpg` — nguồn: http://casic.vn/news/pic_news/casic-local-hub.jpg
23. `image/news/articles/casic-service-hub.jpg` — nguồn: http://casic.vn/news/pic_news/casic-service-hub.jpg
24. `image/news/articles/chtrdaotaonq57-1.jpg` — nguồn: http://casic.vn/news/pic_news/ChtrDaotaoNQ57-1.jpg
25. `image/news/articles/chtrdaotaonq57-2.jpg` — nguồn: http://casic.vn/news/pic_news/ChtrDaotaoNQ57-2.jpg
26. `image/news/articles/chtrdaotaonq57-3.jpg` — nguồn: http://casic.vn/news/pic_news/ChtrDaotaoNQ57-3.jpg
27. `image/news/articles/chtrdaotaonq57-4.jpg` — nguồn: http://casic.vn/news/pic_news/ChtrDaotaoNQ57-4.jpg
28. `image/news/articles/cong-bo-qd-01-01-07-2026.jpg` — nguồn: http://casic.vn/news/pic_news/cong_bo_qd-01_01-07-2026.jpg
29. `image/news/articles/cong-bo-qd-02-01-07-2026.jpg` — nguồn: http://casic.vn/news/pic_news/cong_bo_qd-02_01-07-2026.jpg
30. `image/news/articles/cong-bo-qd-03-01-07-2026.jpg` — nguồn: http://casic.vn/news/pic_news/cong_bo_qd-03_01-07-2026.jpg
31. `image/news/articles/cong-bo-qd-04-01-07-2026.jpg` — nguồn: http://casic.vn/news/pic_news/cong_bo_qd-04_01-07-2026.jpg
32. `image/news/articles/cong-bo-qd-08-01-07-2026.jpg` — nguồn: http://casic.vn/news/pic_news/cong_bo_qd-08_01-07-2026.jpg
33. `image/news/articles/cong-bo-qd-09-01-07-2026.jpg` — nguồn: http://casic.vn/news/pic_news/cong_bo_qd-09_01-07-2026.jpg
34. `image/news/articles/ct-ct-group-1.jpg` — nguồn: http://casic.vn/news/pic_news/ct_cT_group_1.jpg
35. `image/news/articles/ct-ct-group-2.jpg` — nguồn: http://casic.vn/news/pic_news/ct_cT_group_2.jpg
36. `image/news/articles/ct-ct-group-3.jpg` — nguồn: http://casic.vn/news/pic_news/ct_cT_group_3.jpg
37. `image/news/articles/ct-ct-group-4.jpg` — nguồn: http://casic.vn/news/pic_news/ct_cT_group_4.jpg
38. `image/news/articles/ct-ct-group-5.jpg` — nguồn: http://casic.vn/news/pic_news/ct_cT_group_5.jpg
39. `image/news/articles/ctdt-dn-shtt-hocvien1-2.jpg` — nguồn: http://casic.vn/news/pic_news/CTDT%20DN%20SHTT-hocvien1.jpg
40. `image/news/articles/ctdt-dn-shtt-hocvien1.jpg` — nguồn: http://casic.vn/news/pic_news/CTDT_DN_SHTT_hocvien1.jpg
41. `image/news/articles/ctdt-dn-shtt-hocvien2-2.jpg` — nguồn: http://casic.vn/news/pic_news/CTDT%20DN%20SHTT-hocvien2.jpg
42. `image/news/articles/ctdt-dn-shtt-hocvien2.jpg` — nguồn: http://casic.vn/news/pic_news/CTDT_DN_SHTT_hocvien2.jpg
43. `image/news/articles/ctdt-dn-shtt-hocvien3-2.jpg` — nguồn: http://casic.vn/news/pic_news/CTDT%20DN%20SHTT-hocvien3.jpg
44. `image/news/articles/ctdt-dn-shtt-hocvien3.jpg` — nguồn: http://casic.vn/news/pic_news/CTDT_DN_SHTT_hocvien3.jpg
45. `image/news/articles/ctdt-dn-shtt-hocvien4.jpg` — nguồn: http://casic.vn/news/pic_news/CTDT_DN_SHTT_hocvien4.jpg
46. `image/news/articles/ctdt-dn-shtt-mrthanh-2.jpg` — nguồn: http://casic.vn/news/pic_news/CTDT%20DN%20SHTT-MrThanh.jpg
47. `image/news/articles/ctdt-dn-shtt-mrthanh.jpg` — nguồn: http://casic.vn/news/pic_news/CTDT_DN_SHTT_MrThanh.jpg
48. `image/news/articles/ctdt-dn-shtt-mrvu-2.jpg` — nguồn: http://casic.vn/news/pic_news/CTDT%20DN%20SHTT-MrVu.jpg
49. `image/news/articles/ctdt-dn-shtt-mrvu.jpg` — nguồn: http://casic.vn/news/pic_news/CTDT_DN_SHTT_MrVu.jpg
50. `image/news/articles/ctdt-dn-shtt-toancanh.jpg` — nguồn: http://casic.vn/news/pic_news/CTDT%20DN%20SHTT-toancanh.jpg
51. `image/news/articles/ctdt-dn-shtt-toancanh1.jpg` — nguồn: http://casic.vn/news/pic_news/CTDT_DN_SHTT_toancanh1.jpg
52. `image/news/articles/ctdt-dn-shtt-toancanh2.jpg` — nguồn: http://casic.vn/news/pic_news/CTDT_DN_SHTT_toancanh2.jpg
53. `image/news/articles/dmst-5-6-2026-1.jpg` — nguồn: http://casic.vn/news/pic_news/dmst-5-6-2026-1.jpg
54. `image/news/articles/dmst-5-6-2026-2.png` — nguồn: http://casic.vn/news/pic_news/dmst-5-6-2026-2.png
55. `image/news/articles/dmst-5-6-2026-3.png` — nguồn: http://casic.vn/news/pic_news/dmst-5-6-2026-3.png
56. `image/news/articles/f1.png` — nguồn: http://casic.vn/news/pic_news/F1.PNG
57. `image/news/articles/f10.png` — nguồn: http://casic.vn/news/pic_news/F10.PNG
58. `image/news/articles/f2-1.jpg` — nguồn: http://casic.vn/news/pic_news/f2-1.jpg
59. `image/news/articles/f2-2.png` — nguồn: http://casic.vn/news/pic_news/f2-2.png
60. `image/news/articles/f2-3.png` — nguồn: http://casic.vn/news/pic_news/f2-3.png
61. `image/news/articles/f2-4.jpg` — nguồn: http://casic.vn/news/pic_news/f2-4.jpg
62. `image/news/articles/f2.png` — nguồn: http://casic.vn/news/pic_news/F2.PNG
63. `image/news/articles/f3-2.jpg` — nguồn: http://casic.vn/news/pic_news/F3-2.JPG
64. `image/news/articles/f3-3.jpg` — nguồn: http://casic.vn/news/pic_news/F3-3.JPG
65. `image/news/articles/f3-4.jpg` — nguồn: http://casic.vn/news/pic_news/F3-4.JPG
66. `image/news/articles/f3-5.jpg` — nguồn: http://casic.vn/news/pic_news/F3-5.JPG
67. `image/news/articles/f3.png` — nguồn: http://casic.vn/news/pic_news/F3.PNG
68. `image/news/articles/f4-2.jpg` — nguồn: http://casic.vn/news/pic_news/F4_2.jpg
69. `image/news/articles/f4-3.jpg` — nguồn: http://casic.vn/news/pic_news/F4_3.jpg
70. `image/news/articles/f4-4.jpg` — nguồn: http://casic.vn/news/pic_news/F4_4.jpg
71. `image/news/articles/f4-5.jpg` — nguồn: http://casic.vn/news/pic_news/F4_5.jpg
72. `image/news/articles/f4.png` — nguồn: http://casic.vn/news/pic_news/F4.PNG
73. `image/news/articles/f5-11.jpg` — nguồn: http://casic.vn/news/pic_news/F5-11.jpg
74. `image/news/articles/f5-2.jpg` — nguồn: http://casic.vn/news/pic_news/F5-2.jpg
75. `image/news/articles/f5-3.jpg` — nguồn: http://casic.vn/news/pic_news/F5-3.jpg
76. `image/news/articles/f5-4.jpg` — nguồn: http://casic.vn/news/pic_news/F5-4.jpg
77. `image/news/articles/f5-5.jpg` — nguồn: http://casic.vn/news/pic_news/F5-5.jpg
78. `image/news/articles/f5-6.jpg` — nguồn: http://casic.vn/news/pic_news/F5-6.jpg
79. `image/news/articles/f5-7.jpg` — nguồn: http://casic.vn/news/pic_news/F5-7.jpg
80. `image/news/articles/f5-8.jpg` — nguồn: http://casic.vn/news/pic_news/F5-8.jpg
81. `image/news/articles/f5-9.jpg` — nguồn: http://casic.vn/news/pic_news/F5-9.jpg
82. `image/news/articles/f5.png` — nguồn: http://casic.vn/news/pic_news/F5.PNG
83. `image/news/articles/f6.png` — nguồn: http://casic.vn/news/pic_news/F6.PNG
84. `image/news/articles/f7.png` — nguồn: http://casic.vn/news/pic_news/F7.PNG
85. `image/news/articles/f8.png` — nguồn: http://casic.vn/news/pic_news/F8.PNG
86. `image/news/articles/f9.png` — nguồn: http://casic.vn/news/pic_news/F9.PNG
87. `image/news/articles/h07-1.jpg` — nguồn: http://casic.vn/news/pic_news/H07-1.jpg
88. `image/news/articles/h07-2.jpg` — nguồn: http://casic.vn/news/pic_news/H07-2.jpg
89. `image/news/articles/h07-3.jpg` — nguồn: http://casic.vn/news/pic_news/H07-3.jpg
90. `image/news/articles/h07-4.jpg` — nguồn: http://casic.vn/news/pic_news/H07-4.jpg
91. `image/news/articles/h07-5.jpg` — nguồn: http://casic.vn/news/pic_news/H07-5.jpg
92. `image/news/articles/h07-6.jpg` — nguồn: http://casic.vn/news/pic_news/H07-6.jpg
93. `image/news/articles/hoat-dong-ket-noi-cung-cau-1.jpg` — nguồn: http://casic.vn/news/pic_news/hoat-dong-ket-noi-cung-cau-1.jpg
94. `image/news/articles/hoat-dong-ket-noi-cung-cau-2.jpg` — nguồn: http://casic.vn/news/pic_news/hoat-dong-ket-noi-cung-cau-2.jpg
95. `image/news/articles/ht-10-06-2026-2-mo-hinh-tt-dmst-tpct-1.jpg` — nguồn: http://casic.vn/news/pic_news/ht-10-06-2026-2-mo-hinh-tt-dmst-tpct-1.jpg
96. `image/news/articles/ht-10-06-2026-2-mo-hinh-tt-dmst-tpct-2.jpg` — nguồn: http://casic.vn/news/pic_news/ht-10-06-2026-2-mo-hinh-tt-dmst-tpct-2.jpg
97. `image/news/articles/ht-10-06-2026-2-mo-hinh-tt-dmst-tpct-3.jpg` — nguồn: http://casic.vn/news/pic_news/ht-10-06-2026-2-mo-hinh-tt-dmst-tpct-3.jpg
98. `image/news/articles/ht-10-06-2026-mo-hinh-tt-dmst-tpct-1.png` — nguồn: http://casic.vn/news/pic_news/ht-10-06-2026-mo-hinh-tt-dmst-tpct-1.png
99. `image/news/articles/ht-10-06-2026-mo-hinh-tt-dmst-tpct-2.jpg` — nguồn: http://casic.vn/news/pic_news/ht-10-06-2026-mo-hinh-tt-dmst-tpct-2.jpg
100. `image/news/articles/ht-10-06-2026-mo-hinh-tt-dmst-tpct-3.jpg` — nguồn: http://casic.vn/news/pic_news/ht-10-06-2026-mo-hinh-tt-dmst-tpct-3.jpg
101. `image/news/articles/ht-10-06-2026-mo-hinh-tt-dmst-tpct-4.jpg` — nguồn: http://casic.vn/news/pic_news/ht-10-06-2026-mo-hinh-tt-dmst-tpct-4.jpg
102. `image/news/articles/ht-10-06-2026-mo-hinh-tt-dmst-tpct-5.jpg` — nguồn: http://casic.vn/news/pic_news/ht-10-06-2026-mo-hinh-tt-dmst-tpct-5.jpg
103. `image/news/articles/ht-10-06-2026-mo-hinh-tt-dmst-tpct-6.jpg` — nguồn: http://casic.vn/news/pic_news/ht-10-06-2026-mo-hinh-tt-dmst-tpct-6.jpg
104. `image/news/articles/ht-10-06-2026-mo-hinh-tt-dmst-tpct-7.jpg` — nguồn: http://casic.vn/news/pic_news/ht-10-06-2026-mo-hinh-tt-dmst-tpct-7.jpg
105. `image/news/articles/ht-22-05-2026-01-01.jpg` — nguồn: http://casic.vn/news/pic_news/ht-22-05-2026-01-01.jpg
106. `image/news/articles/ht-22-05-2026-01-02.jpg` — nguồn: http://casic.vn/news/pic_news/ht-22-05-2026-01-02.jpg
107. `image/news/articles/ht-22-05-2026-01-03.jpg` — nguồn: http://casic.vn/news/pic_news/ht-22-05-2026-01-03.jpg
108. `image/news/articles/ht-22-05-2026-01-04.jpg` — nguồn: http://casic.vn/news/pic_news/ht-22-05-2026-01-04.jpg
109. `image/news/articles/ht-22-05-2026-01-05.jpg` — nguồn: http://casic.vn/news/pic_news/ht-22-05-2026-01-05.jpg
110. `image/news/articles/ht-22-05-2026-01.jpg` — nguồn: http://casic.vn/news/pic_news/ht-22-05-2026-01.jpg
111. `image/news/articles/ht-22-05-2026-02-01.jpg` — nguồn: http://casic.vn/news/pic_news/ht-22-05-2026-02-01.jpg
112. `image/news/articles/ht-22-05-2026-02-02.jpg` — nguồn: http://casic.vn/news/pic_news/ht-22-05-2026-02-02.jpg
113. `image/news/articles/ht-22-05-2026-02-03.jpg` — nguồn: http://casic.vn/news/pic_news/ht-22-05-2026-02-03.jpg
114. `image/news/articles/ht-22-05-2026-02-04.jpg` — nguồn: http://casic.vn/news/pic_news/ht-22-05-2026-02-04.jpg
115. `image/news/articles/ht-22-05-2026-02-05.jpg` — nguồn: http://casic.vn/news/pic_news/ht-22-05-2026-02-05.jpg
116. `image/news/articles/ht-22-05-2026-02-06.jpg` — nguồn: http://casic.vn/news/pic_news/ht-22-05-2026-02-06.jpg
117. `image/news/articles/qr-re-ht-22-05-2026-01.jpg` — nguồn: http://casic.vn/news/pic_news/Qr-re-ht-22-05-2026-01.jpg
118. `image/news/articles/qr-re-ht-22-05-2026-02.jpg` — nguồn: http://casic.vn/news/pic_news/Qr-re-ht-22-05-2026-02.jpg
119. `image/news/articles/s217-1.jpg` — nguồn: http://casic.vn/news/pic_news/S217-1.jpg
120. `image/news/articles/s217-2.jpg` — nguồn: http://casic.vn/news/pic_news/S217-2.jpg
121. `image/news/articles/s217-3.jpg` — nguồn: http://casic.vn/news/pic_news/S217-3.jpg
122. `image/news/articles/s217-4.jpg` — nguồn: http://casic.vn/news/pic_news/S217-4.jpg
123. `image/news/articles/s217-5.jpg` — nguồn: http://casic.vn/news/pic_news/S217-5.jpg
124. `image/news/articles/s217-6.jpg` — nguồn: http://casic.vn/news/pic_news/S217-6.jpg
125. `image/news/articles/s217-7.jpg` — nguồn: http://casic.vn/news/pic_news/S217-7.jpg
126. `image/news/articles/sk170726-db1.jpg` — nguồn: http://casic.vn/news/pic_news/SK170726-DB1.jpg
127. `image/news/articles/sk170726-db2.jpg` — nguồn: http://casic.vn/news/pic_news/SK170726-DB2.jpg
128. `image/news/articles/sk170726-kyket1.jpg` — nguồn: http://casic.vn/news/pic_news/SK170726-KyKet1.jpg
129. `image/news/articles/sk170726-kyket2.jpg` — nguồn: http://casic.vn/news/pic_news/SK170726-KyKet2.jpg
130. `image/news/articles/sk170726-leramat.jpg` — nguồn: http://casic.vn/news/pic_news/SK170726-LeRaMat.jpg
131. `image/news/articles/sk170726-luuniem.jpg` — nguồn: http://casic.vn/news/pic_news/SK170726-LuuNiem.jpg
132. `image/news/articles/sk170726-mr-cong.jpg` — nguồn: http://casic.vn/news/pic_news/SK170726-Mr.Cong.jpg
133. `image/news/articles/sk170726-mr-hai.jpg` — nguồn: http://casic.vn/news/pic_news/SK170726-Mr.Hai.jpg
134. `image/news/articles/sk170726-tc.png` — nguồn: http://casic.vn/news/pic_news/SK170726-TC.png
135. `image/news/articles/sk170726-tc2.jpg` — nguồn: http://casic.vn/news/pic_news/SK170726-TC2.jpg
136. `image/news/articles/sk170726-thaoluan.jpg` — nguồn: http://casic.vn/news/pic_news/SK170726-ThaoLuan.jpg
137. `image/news/articles/skhcn-lam-viec-voi-ct-group-1.jpg` — nguồn: http://casic.vn/news/pic_news/SKHCN%20lam%20viec%20voi%20CT%20Group-1.jpg
138. `image/news/articles/skhcn-lam-viec-voi-ct-group-10.jpg` — nguồn: http://casic.vn/news/pic_news/SKHCN%20lam%20viec%20voi%20CT%20Group-10.jpg
139. `image/news/articles/skhcn-lam-viec-voi-ct-group-11.jpg` — nguồn: http://casic.vn/news/pic_news/SKHCN%20lam%20viec%20voi%20CT%20Group-11.jpg
140. `image/news/articles/skhcn-lam-viec-voi-ct-group-12.jpg` — nguồn: http://casic.vn/news/pic_news/SKHCN%20lam%20viec%20voi%20CT%20Group-12.jpg
141. `image/news/articles/skhcn-lam-viec-voi-ct-group-13.jpg` — nguồn: http://casic.vn/news/pic_news/SKHCN%20lam%20viec%20voi%20CT%20Group-13.jpg
142. `image/news/articles/skhcn-lam-viec-voi-ct-group-2.jpg` — nguồn: http://casic.vn/news/pic_news/SKHCN%20lam%20viec%20voi%20CT%20Group-2.jpg
143. `image/news/articles/skhcn-lam-viec-voi-ct-group-3.jpg` — nguồn: http://casic.vn/news/pic_news/SKHCN%20lam%20viec%20voi%20CT%20Group-3.jpg
144. `image/news/articles/skhcn-lam-viec-voi-ct-group-4.jpg` — nguồn: http://casic.vn/news/pic_news/SKHCN%20lam%20viec%20voi%20CT%20Group-4.jpg
145. `image/news/articles/skhcn-lam-viec-voi-ct-group-5.jpg` — nguồn: http://casic.vn/news/pic_news/SKHCN%20lam%20viec%20voi%20CT%20Group-5.jpg
146. `image/news/articles/skhcn-lam-viec-voi-ct-group-6.jpg` — nguồn: http://casic.vn/news/pic_news/SKHCN%20lam%20viec%20voi%20CT%20Group-6.jpg
147. `image/news/articles/skhcn-lam-viec-voi-ct-group-7.jpg` — nguồn: http://casic.vn/news/pic_news/SKHCN%20lam%20viec%20voi%20CT%20Group-7.jpg
148. `image/news/articles/skhcn-lam-viec-voi-ct-group-8.jpg` — nguồn: http://casic.vn/news/pic_news/SKHCN%20lam%20viec%20voi%20CT%20Group-8.jpg
149. `image/news/articles/skhcn-lam-viec-voi-ct-group-9.jpg` — nguồn: http://casic.vn/news/pic_news/SKHCN%20lam%20viec%20voi%20CT%20Group-9.jpg
150. `image/news/articles/thuc-trang-thi-truong-khcn-1.jpg` — nguồn: http://casic.vn/news/pic_news/thuc-trang-thi-truong-KHCN-1.jpg
151. `image/news/articles/thuc-trang-thi-truong-khcn-2.jpg` — nguồn: http://casic.vn/news/pic_news/thuc-trang-thi-truong-KHCN-2.jpg
152. `image/news/articles/tiem-nang-thi-truong-khcn-1.jpg` — nguồn: http://casic.vn/news/pic_news/tiem-nang-thi-truong-KHCN-1.jpg
153. `image/news/articles/tiem-nang-thi-truong-khcn-2.jpg` — nguồn: http://casic.vn/news/pic_news/tiem-nang-thi-truong-KHCN-2.jpg
154. `image/news/articles/vai-tro-doanh-nghiep-1.jpg` — nguồn: http://casic.vn/news/pic_news/vai-tro-doanh-nghiep-1.jpg
155. `image/news/articles/vai-tro-doanh-nghiep-2.jpg` — nguồn: http://casic.vn/news/pic_news/vai-tro-doanh-nghiep-2.jpg
156. `image/news/articles/vqlab-03.png` — nguồn: http://casic.vn/news/pic_news/vqlab-03.png
157. `image/news/articles/vqlab-04.png` — nguồn: http://casic.vn/news/pic_news/vqlab-04.png
158. `image/news/articles/vqlab-30-10-mr-khoi.png` — nguồn: http://casic.vn/news/pic_news/VQLab%2030-10-Mr_Khoi.png

</details>

---

## 4. Các chức năng đã hoàn thành và kiểm thử

### Trang danh sách `tin-tuc.html`
1. **Header & Hero Banner đồng bộ CASIC:** Sử dụng `components/header.html` chung, tự động đánh dấu active mục **Tin tức**; Hero Banner dùng ảnh thực tế không gian Triển lãm Mekong Innotech 2026 (`image/news/featured/f4-1.jpg`) phủ gradient Navy–Blue thương hiệu, breadcrumb `Trang chủ / Tin tức & Sự kiện` và bộ chỉ số thống kê động từ dữ liệu thật (`34 bài viết`, `5 chuyên mục`, `23/11/2026`).
2. **Thanh tìm kiếm & Bộ lọc hoạt động thực tế:**
   - Tìm kiếm theo thời gian thực & khi nhấn `Enter`, hỗ trợ tìm tiếng Việt không dấu (ví dụ `"luong tu"` khớp 2 bài VQLab) trên tiêu đề, mô tả, địa điểm và từ khóa.
   - Bộ lọc 5 chuyên mục thực tế có đếm số lượng bài theo từng nhóm.
   - Bộ lọc thời gian gồm Tất cả thời gian, Năm hiện tại (`2026`), Năm trước (`2025` – hiển thị trạng thái rỗng rõ ràng khi chưa có bài) và từng tháng có dữ liệu thực tế (`05/2026` – `11/2026`).
   - Hỗ trợ kết hợp đồng thời Tìm kiếm + Danh mục + Thời gian, hiển thị thẻ lọc đang bật, số bài tìm được, trạng thái không có kết quả và nút **Xóa bộ lọc**.
3. **Tin tức nổi bật (Featured News):** Bố cục biên tập 1 bài lớn (~58% ảnh với hiệu ứng zoom mượt) + 2 bài phụ xếp tầng cho 3 sự kiện tiêu biểu mới nhất (`Tech Showcase 23/11/2026`, `Triển lãm Mekong Innotech 22/11/2026`, `AI hiện thân Mekong Innotech 22/11/2026`). Tự động ẩn khi người dùng đang lọc hoặc chuyển sang trang > 1 để tập trung vào kết quả.
4. **Lưới bài viết 16:9 đồng đều:** Desktop 3 cột, Tablet 2 cột, Mobile 1 cột; mỗi thẻ gồm ảnh 16:9 (`loading="lazy"`), badge danh mục, ngày đăng thực tế, tiêu đề, mô tả ngắn, nguồn và liên kết **Xem chi tiết** tới đúng file `tintuc/chi-tiet/<slug>.html`.
5. **Phân trang JavaScript thuần (không tải lại trang):** Mặc định **9 bài/trang** (4 trang: `9 + 9 + 9 + 7 = 34`), cho phép đổi sang `6 / 9 / 12 / 18 bài/trang`; có nút Trước/Sau, số trang nổi bật trang hiện tại, tự tính lại số trang và đưa về trang 1 khi thay đổi bộ lọc/từ khóa, đồng bộ URL query (`?category=...&q=...&page=...`).
6. **CTA Kết nối CASIC & Footer dùng chung:** Khối CTA đồng bộ màu Navy–Champagne với 2 nút `Khám phá hệ sinh thái` và `Liên hệ với CASIC`; sử dụng nguyên bản `components/footer.html` (kèm hệ thống 05 trụ sở).

### 34 trang chi tiết `tintuc/chi-tiet/<slug>.html`
- Đầy đủ 10 thành phần chuẩn: Breadcrumb 3 cấp, badge chuyên mục, tiêu đề `<h1>`, ngày đăng/địa điểm/thời lượng đọc + chia sẻ Facebook/Zalo/Sao chép liên kết có thông báo toast, đoạn sapo nổi bật, ảnh đại diện lớn có chú thích, toàn bộ nội dung bài viết và thư viện ảnh thực tế nhiều cột, hộp **Nguồn thông tin** kèm link đối chiếu trực tiếp `http://casic.vn/news/...`, khu vực **Tin tức liên quan** (3 bài cùng chuyên mục/mới nhất) và nút **Quay lại danh sách Tin tức**.
- Tích hợp thanh tiến độ đọc ở đỉnh màn hình (`#readingProgressBar`) và **Lightbox phóng to ảnh** hỗ trợ phím mũi tên Trái/Phải và `Escape` (`js/news-detail.js`).
- Đầy đủ thẻ SEO (`<title>`, `<meta name="description">`, Open Graph `og:type="article"`, `og:title`, `og:description`, `og:image`, `og:locale="vi_VN"`).

---

## 5. Kết quả kiểm thử tự động & Responsive (Headless Chrome + Local HTTP Server)

| Hạng mục kiểm thử | Kết quả | Chi tiết đo đạc |
| :--- | :---: | :--- |
| Kiểm tra cú pháp JS & cân bằng CSS | **ĐẠT** | 5 file JS (`node --check`), `css/news.css` (169 khối), `css/news-detail.css` (100 khối) |
| Đồng bộ `FALLBACK_HEADER` / `FALLBACK_FOOTER` | **ĐẠT** | Khớp từng byte với `components/header.html` & `components/footer.html` |
| Kiểm tra 34 trang chi tiết bài viết | **ĐẠT (34/34)** | Header/Footer, breadcrumb, H1, toàn bộ ảnh cục bộ, link nguồn, 3 tin liên quan, 0 lỗi console |
| Tìm kiếm, Bộ lọc, Phân trang & Lightbox | **ĐẠT** | Phân trang 9+9+9+7=34, đổi 12/trang, lọc danh mục/thời gian/tìm kiếm không dấu, empty state, reset, Lightbox |
| Kiểm tra HTTP 404 trên toàn phiên chạy | **ĐẠT (0 lỗi 404)** | Toàn bộ HTML, CSS, JS và ảnh cục bộ trả về HTTP 200 |

### Kết quả kiểm tra 5 kích thước Responsive

| Thiết bị / Kích thước | Lưới `tin-tuc.html` | `scrollWidth / innerWidth` (`tin-tuc.html`) | Tràn ngang (`tin-tuc.html` & Chi tiết) | Phân trang & Menu mobile |
| :--- | :---: | :---: | :---: | :---: |
| **Desktop 1440px** | 3 cột | 1425px / 1440px | Không tràn (0px) | Menu desktop đầy đủ, không tràn |
| **Laptop 1366px** | 3 cột | 1351px / 1366px | Không tràn (0px) | Menu desktop đầy đủ, không tràn |
| **Tablet 768px** | 2 cột | 768px / 768px | Không tràn (0px) | Hamburger hiển thị, không tràn |
| **Mobile 390px** | 1 cột | 390px / 390px | Không tràn (0px) | Hamburger hiển thị, không tràn |
| **Small Mobile 360px** | 1 cột | 360px / 360px | Không tràn (0px) | Hamburger hiển thị, không tràn |

---

## 6. Những vấn đề đã phát hiện và xử lý trong quá trình triển khai

1. **HTML gốc trên `casic.vn` có thẻ lồng/đóng chưa chuẩn:** Một số bài viết nguồn (như `news-detail-F5.html`, `news-detail-VQLab_01.html`, `news-detail-ht-pii.html`) bị lặp thẻ `<body>`/`<header>` hoặc sai vị trí `</header>`. Đã xử lý bằng bộ phân tích DOM HTML5 thực của trình duyệt để trích xuất sạch hoàn toàn nội dung semantic mà không làm mất câu chữ hay chú thích ảnh.
2. **Chuẩn hóa tên tệp hình ảnh có khoảng trắng và dấu:** Nhiều ảnh gốc trên `casic.vn` chứa khoảng trắng (`270726-HT PII-Mr_Khoi.jpg`, `SKHCN lam viec voi CT Group-3.jpg`) hoặc viết hoa phần mở rộng (`.JPG`, `.PNG`). Đã tải về cục bộ và chuẩn hóa toàn bộ sang tên tệp ASCII chữ thường không khoảng trắng trong `image/news/` để tương thích tuyệt đối với mọi máy chủ Linux/Apache/Nginx.
3. **Bài viết `news-detail-ban-giao-tru-so-tu-hg.html` không có thẻ ngày trong thanh meta:** Đã đối chiếu trực tiếp nội dung bài viết (`"Ngày 5-6"`) và đường dẫn nguồn báo Tuổi Trẻ trích dẫn ngay trong bài (`...20260605183016432.htm`) để ghi nhận chính xác ngày `05/06/2026` thay vì bỏ trống hoặc tự ước đoán.
4. **Tối ưu khởi tạo Lightbox trong `js/news-detail.js`:** Vòng kiểm thử đầu tiên phát hiện thẻ `<img class="news-lightbox__img" src="">` tạo sẵn khi Lightbox chưa mở gây cảnh báo ảnh rỗng trên DOM. Đã chuyển sang cơ chế khởi tạo lười (lazy-mount) chỉ gắn DOM Lightbox khi người dùng nhấp xem ảnh, giúp 34/34 trang chi tiết đạt 0 ảnh lỗi.

---

## 7. Những nội dung không lấy được từ nguồn (báo cáo minh bạch)

Trong tệp chỉ mục gốc `http://casic.vn/news/news-detail-news.txt` có tất cả **41 dòng** tên tệp bài viết. Khi truy cập trực tiếp máy chủ `http://casic.vn`, có **34 bài viết trả về HTTP 200** (đã tích hợp đầy đủ 100%) và **7 đường dẫn trả về lỗi HTTP 404 (Not Found)** ngay trên máy chủ nguồn `casic.vn`, do đó **không tự sáng tạo nội dung thay thế**:

1. `http://casic.vn/news/news-detail-217-show.html` — Trạng thái máy chủ nguồn: **HTTP 404**
2. `http://casic.vn/news/news-detail-ct-trung-tam-dmst-vung-dbscl.html` — Trạng thái máy chủ nguồn: **HTTP 404**
3. `http://casic.vn/news/news-detail-ct-trung-tam-dmst.html` — Trạng thái máy chủ nguồn: **HTTP 404**
4. `http://casic.vn/news/news-detail-0-2-1.html` — Trạng thái máy chủ nguồn: **HTTP 404**
5. `http://casic.vn/news/news-detail-22-05-2022-02.html` — Trạng thái máy chủ nguồn: **HTTP 404**
6. `http://casic.vn/news/news-detail-22-05-2022-03.html` — Trạng thái máy chủ nguồn: **HTTP 404**
7. `http://casic.vn/news/news-detail-CTDT_ket_qua_nghien_cuu.html` — Trạng thái máy chủ nguồn: **HTTP 404**

*Ghi chú:* Khi các bài viết này được đăng tải/khắc phục trên `casic.vn`, có thể bổ sung trực tiếp vào `js/news-data.js`, `tintuc/chi-tiet/` và `sitemap.xml` theo đúng cấu trúc hiện hành.
