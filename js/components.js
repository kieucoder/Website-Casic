/* ==========================================================================
   CASIC.VN — Reusable Header & Footer Component Loader (Fetch API + file:// Fallback)
   - On HTTP/HTTPS: Always fetches components/header.html & components/footer.html live
   - On file:// (if browser blocks Fetch CORS): Seamlessly falls back to synced template
   - Automatically resolves relative paths ("" / "../" / "../../") & active menu states
   - Guards against duplicate fetches and duplicate event initialization
   ========================================================================== */

(function () {
  'use strict';

  if (window.__CASIC_COMPONENTS_PROMISE__) return;

  // Cấu hình tập trung cho FloatingContactButtons (Zalo & Hotline CASIC)
  // Có thể ghi đè trước khi tải script bằng window.CASIC_FLOATING_CONTACT = { zaloUrl: 'https://zalo.me/...' }
  const FLOATING_CONTACT_DEFAULTS = {
    // [CẤU HÌNH CHÍNH THỨC] Dán đường dẫn Zalo OA hoặc Zalo chính thức của CASIC tại đây (ví dụ: 'https://zalo.me/...')
    zaloUrl: '',
    zaloFallbackPath: 'contact.html#contact-form',
    phoneDisplay: '02923 824 031',
    phoneHref: 'tel:02923824031'
  };

  // Synced fallback templates (used ONLY when Fetch API is blocked on file:// protocol)
  const FALLBACK_FLOATING_CONTACT = "<!-- ======================================================================\n     CASIC.VN — SHARED FLOATING CONTACT BUTTONS (components/floating-contact.html)\n     Component dùng chung toàn hệ thống (Zalo + Hotline Điện thoại)\n     Được nạp tự động qua js/components.js trên tất cả các trang (trừ trang lỗi/quản trị).\n     ====================================================================== -->\n<aside class=\"floating-contact\" id=\"floatingContact\" aria-label=\"Kênh liên hệ nhanh CASIC\">\n  <!-- 1. Nút Zalo (Phía trên) -->\n  <a class=\"fc-btn fc-btn--zalo\" id=\"fcZaloBtn\" href=\"{{ROOT}}contact.html#contact-form\"\n    aria-label=\"Chat với CASIC qua Zalo\" data-fc-zalo>\n    <span class=\"fc-btn__pulse\" aria-hidden=\"true\"></span>\n    <span class=\"fc-btn__icon\" aria-hidden=\"true\">\n      <svg viewBox=\"0 0 48 48\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\" role=\"img\">\n        <path\n          d=\"M24 6C13.507 6 5 13.52 5 22.78c0 5.28 2.765 9.99 7.09 13.065-.228 2.185-1.158 4.492-2.29 5.955-.272.351.028.86.462.784 3.215-.56 6.45-1.71 8.63-3.046A21.5 21.5 0 0 0 24 39.56c10.493 0 19-7.52 19-16.78S34.493 6 24 6Z\"\n          fill=\"#FFFFFF\" />\n        <text x=\"24\" y=\"27.2\" text-anchor=\"middle\" fill=\"#0068FF\"\n          font-family=\"'Be Vietnam Pro', 'Inter', Arial, sans-serif\" font-size=\"13\" font-weight=\"800\"\n          letter-spacing=\"-0.4\">Zalo</text>\n      </svg>\n    </span>\n    <span class=\"fc-tooltip\" role=\"tooltip\">\n      <strong>Chat với CASIC qua Zalo</strong>\n    </span>\n  </a>\n\n  <!-- 2. Nút Điện thoại Hotline (Phía dưới) -->\n  <a class=\"fc-btn fc-btn--phone\" id=\"fcPhoneBtn\" href=\"tel:02923824031\"\n    aria-label=\"Gọi hotline CASIC 02923 824 031\" data-fc-phone>\n    <span class=\"fc-btn__icon\" aria-hidden=\"true\">\n      <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\"\n        stroke-linejoin=\"round\">\n        <path\n          d=\"M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z\" />\n      </svg>\n    </span>\n    <span class=\"fc-tooltip\" role=\"tooltip\">\n      <strong>Gọi hotline CASIC</strong>\n      <span>02923 824 031</span>\n    </span>\n  </a>\n</aside>\n";
  const FALLBACK_HEADER = "<!-- ======================================================================\n     CASIC.VN — SHARED HEADER COMPONENT (components/header.html)\n     Thứ tự chuẩn (7 mục): Trang chủ | Giới thiệu | Hệ sinh thái | Dịch vụ | Tin tức | Giải pháp | Liên hệ\n     Cụm phải: [Button Đặt lịch làm việc] | [Chuông thông báo]\n     ====================================================================== -->\n<header class=\"site-header\" id=\"siteHeader\">\n  <div class=\"container header__inner\">\n    <!-- Left: Official Logo -->\n    <a class=\"header__brand\" href=\"{{ROOT}}index.html\" data-home-anchor=\"#top\"\n      aria-label=\"Trang chủ CASIC — Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ\">\n      <img class=\"header__logo\" src=\"{{ROOT}}image/logo-casic.png\" alt=\"Logo CASIC — From Vision To Value\" width=\"164\"\n        height=\"38\">\n    </a>\n\n    <!-- Center: 7 Evenly-Spaced Nav Links + Right: CTA Button & Notification Bell -->\n    <div class=\"header__right\">\n      <nav class=\"primary-nav\" aria-label=\"Điều hướng chính\">\n        <ul class=\"primary-nav__list\">\n          <!-- 1. TRANG CHỦ -->\n          <li class=\"primary-nav__item\">\n            <a class=\"primary-nav__link\" href=\"{{ROOT}}index.html\" data-nav=\"home\" data-home-anchor=\"#top\">Trang chủ</a>\n          </li>\n\n          <!-- 2. GIỚI THIỆU -->\n          <li class=\"primary-nav__item\" data-dropdown>\n            <a class=\"primary-nav__link\" href=\"{{ROOT}}gioithieu/ve-casic.html\" data-nav=\"about\"\n              aria-expanded=\"false\" aria-haspopup=\"true\">\n              <span>Giới thiệu</span>\n              <svg class=\"primary-nav__chevron\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"\n                aria-hidden=\"true\">\n                <path d=\"m6 9 6 6 6-6\" />\n              </svg>\n            </a>\n            <div class=\"dropdown-menu\">\n              <div class=\"dropdown-menu__panel\">\n                <a class=\"dropdown-link\" href=\"{{ROOT}}gioithieu/ve-casic.html\" data-subpage=\"ve-casic\">\n                  <strong>Về CASIC</strong>\n                  <span>Tổng quan 39 năm, vai trò &amp; dấu ấn CASIC</span>\n                </a>\n                <a class=\"dropdown-link\" href=\"{{ROOT}}gioithieu/su-menh-tam-nhin.html\"\n                  data-subpage=\"su-menh-tam-nhin\">\n                  <strong>Sứ mệnh – Tầm nhìn</strong>\n                  <span>Sứ mệnh, tầm nhìn 2031–2035 &amp; giá trị cốt lõi</span>\n                </a>\n                <a class=\"dropdown-link\" href=\"{{ROOT}}gioithieu/lich-su-phat-trien.html\"\n                  data-subpage=\"lich-su-phat-trien\">\n                  <strong>Lịch sử phát triển</strong>\n                  <span>4 giai đoạn &amp; 7 cột mốc hình thành 1987–2035</span>\n                </a>\n                <a class=\"dropdown-link\" href=\"{{ROOT}}gioithieu/chuc-nang-nhiem-vu.html\"\n                  data-subpage=\"chuc-nang-nhiem-vu\">\n                  <strong>Chức năng – Nhiệm vụ</strong>\n                  <span>4 nhóm chức năng &amp; nhiệm vụ chuyên môn trọng tâm</span>\n                </a>\n                <a class=\"dropdown-link\" href=\"{{ROOT}}gioithieu/doi-ngu-nhan-su.html\"\n                  data-subpage=\"doi-ngu-nhan-su\">\n                  <strong>Đội ngũ nhân sự</strong>\n                  <span>Lãnh đạo, cán bộ chuyên môn &amp; mạng lưới cố vấn</span>\n                </a>\n              </div>\n            </div>\n          </li>\n\n          <!-- 3. HỆ SINH THÁI -->\n          <li class=\"primary-nav__item\">\n            <a class=\"primary-nav__link\" href=\"{{ROOT}}he-sinh-thai.html\" data-nav=\"ecosystem\">Hệ sinh thái</a>\n          </li>\n\n          <!-- 4. DỊCH VỤ (CASIC INNOVATION SERVICE HUB — 2-Column Mega Menu) -->\n          <li class=\"primary-nav__item primary-nav__item--mega\" data-dropdown>\n            <a class=\"primary-nav__link\" href=\"{{ROOT}}tu-van-giai-phap.html\" data-nav=\"services\" aria-expanded=\"false\"\n              aria-haspopup=\"true\">\n              <span>Dịch vụ</span>\n              <svg class=\"primary-nav__chevron\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"\n                aria-hidden=\"true\">\n                <path d=\"m6 9 6 6 6-6\" />\n              </svg>\n            </a>\n            <div class=\"dropdown-menu mega-menu--services\" role=\"region\" aria-label=\"CASIC Innovation Service Hub\">\n              <div class=\"mega-services__panel\">\n                <!-- LEFT COLUMN (40%): Editorial Feature & Overview CTA -->\n                <div class=\"mega-services__feature\">\n                  <div class=\"mega-services__feature-top\">\n                    <div class=\"mega-services__media\">\n                      <img src=\"{{ROOT}}image/media/about-casic.jpg\"\n                        alt=\"Chuyên gia và đại diện doanh nghiệp trao đổi giải pháp đổi mới sáng tạo tại CASIC\"\n                        width=\"480\" height=\"300\" loading=\"lazy\">\n                      <span class=\"mega-services__media-badge\">\n                        <span class=\"mega-services__badge-dot\" aria-hidden=\"true\"></span>\n                        <span>CASIC • TP. Cần Thơ</span>\n                      </span>\n                    </div>\n                    <div class=\"mega-services__intro\">\n                      <span class=\"mega-services__eyebrow\">CASIC INNOVATION SERVICE HUB</span>\n                      <p class=\"mega-services__title\">DỊCH VỤ ĐỔI MỚI SÁNG TẠO</p>\n                      <p class=\"mega-services__desc\">\n                        Đầu mối tư vấn giải pháp công nghệ, kết nối chuyên gia và đồng hành cùng doanh nghiệp, tổ chức\n                        trong hệ sinh thái đổi mới sáng tạo.\n                      </p>\n                    </div>\n                  </div>\n                  <a class=\"mega-services__cta\" href=\"{{ROOT}}gioi-thieu-giai-phap.html\">\n                    <span>KHÁM PHÁ TẤT CẢ DỊCH VỤ</span>\n                    <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" aria-hidden=\"true\">\n                      <path d=\"M5 12h14\" />\n                      <path d=\"m12 5 7 7-7 7\" />\n                    </svg>\n                  </a>\n                </div>\n\n                <!-- RIGHT COLUMN (60%): 06 Core Innovation Service Groups + Support Strip -->\n                <div class=\"mega-services__directory\">\n                  <div class=\"mega-services__dir-head\">\n                    <span class=\"mega-services__dir-label\">DANH MỤC DỊCH VỤ TRỌNG TÂM</span>\n                    <span class=\"mega-services__dir-count\">06 Nhóm dịch vụ</span>\n                  </div>\n\n                  <div class=\"mega-services__grid\">\n                    <!-- 01. Tư vấn giải pháp -->\n                    <a class=\"mega-srv-item\" href=\"{{ROOT}}tu-van-giai-phap.html\" data-consulting-subpage=\"tu-van\">\n                      <span class=\"mega-srv-item__icon\" aria-hidden=\"true\">\n                        <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\">\n                          <path\n                            d=\"M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z\" />\n                        </svg>\n                      </span>\n                      <span class=\"mega-srv-item__body\">\n                        <span class=\"mega-srv-item__top\">\n                          <span class=\"mega-srv-item__num\">01</span>\n                          <strong class=\"mega-srv-item__title\">Tư vấn giải pháp</strong>\n                          <svg class=\"mega-srv-item__arrow\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\"\n                            stroke-width=\"2.1\" aria-hidden=\"true\">\n                            <path d=\"M5 12h14\" />\n                            <path d=\"m12 5 7 7-7 7\" />\n                          </svg>\n                        </span>\n                        <span class=\"mega-srv-item__desc\">Tư vấn đổi mới công nghệ, chuyển đổi số, sở hữu trí tuệ và\n                          phát triển doanh nghiệp.</span>\n                      </span>\n                    </a>\n\n                    <!-- 02. Kết nối chuyên gia -->\n                    <a class=\"mega-srv-item\" href=\"{{ROOT}}gioi-thieu-giai-phap.html?giai-phap=05#section-solutions\">\n                      <span class=\"mega-srv-item__icon\" aria-hidden=\"true\">\n                        <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\">\n                          <circle cx=\"18\" cy=\"5\" r=\"3\" />\n                          <circle cx=\"6\" cy=\"12\" r=\"3\" />\n                          <circle cx=\"18\" cy=\"19\" r=\"3\" />\n                          <line x1=\"8.59\" y1=\"13.51\" x2=\"15.42\" y2=\"17.49\" />\n                          <line x1=\"15.41\" y1=\"6.51\" x2=\"8.59\" y2=\"10.49\" />\n                        </svg>\n                      </span>\n                      <span class=\"mega-srv-item__body\">\n                        <span class=\"mega-srv-item__top\">\n                          <span class=\"mega-srv-item__num\">02</span>\n                          <strong class=\"mega-srv-item__title\">Kết nối chuyên gia</strong>\n                          <svg class=\"mega-srv-item__arrow\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\"\n                            stroke-width=\"2.1\" aria-hidden=\"true\">\n                            <path d=\"M5 12h14\" />\n                            <path d=\"m12 5 7 7-7 7\" />\n                          </svg>\n                        </span>\n                        <span class=\"mega-srv-item__desc\">Kết nối chuyên gia, nhà khoa học, cố vấn và đối tác.</span>\n                      </span>\n                    </a>\n\n                    <!-- 03. Chuyển giao công nghệ -->\n                    <a class=\"mega-srv-item\" href=\"{{ROOT}}gioi-thieu-giai-phap.html?giai-phap=03#section-solutions\">\n                      <span class=\"mega-srv-item__icon\" aria-hidden=\"true\">\n                        <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\">\n                          <rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"2\" />\n                          <rect x=\"9\" y=\"9\" width=\"6\" height=\"6\" />\n                          <path d=\"M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3\" />\n                        </svg>\n                      </span>\n                      <span class=\"mega-srv-item__body\">\n                        <span class=\"mega-srv-item__top\">\n                          <span class=\"mega-srv-item__num\">03</span>\n                          <strong class=\"mega-srv-item__title\">Chuyển giao công nghệ</strong>\n                          <svg class=\"mega-srv-item__arrow\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\"\n                            stroke-width=\"2.1\" aria-hidden=\"true\">\n                            <path d=\"M5 12h14\" />\n                            <path d=\"m12 5 7 7-7 7\" />\n                          </svg>\n                        </span>\n                        <span class=\"mega-srv-item__desc\">Kết nối cung cầu, giới thiệu và thương mại hóa công\n                          nghệ.</span>\n                      </span>\n                    </a>\n\n                    <!-- 04. Hỗ trợ khởi nghiệp -->\n                    <a class=\"mega-srv-item\" href=\"{{ROOT}}gioi-thieu-giai-phap.html?giai-phap=04#section-solutions\">\n                      <span class=\"mega-srv-item__icon\" aria-hidden=\"true\">\n                        <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\">\n                          <path d=\"M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2\" />\n                          <path d=\"m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11\" />\n                        </svg>\n                      </span>\n                      <span class=\"mega-srv-item__body\">\n                        <span class=\"mega-srv-item__top\">\n                          <span class=\"mega-srv-item__num\">04</span>\n                          <strong class=\"mega-srv-item__title\">Hỗ trợ khởi nghiệp</strong>\n                          <svg class=\"mega-srv-item__arrow\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\"\n                            stroke-width=\"2.1\" aria-hidden=\"true\">\n                            <path d=\"M5 12h14\" />\n                            <path d=\"m12 5 7 7-7 7\" />\n                          </svg>\n                        </span>\n                        <span class=\"mega-srv-item__desc\">Hỗ trợ startup, ươm tạo và phát triển mô hình kinh\n                          doanh.</span>\n                      </span>\n                    </a>\n\n                    <!-- 05. Đào tạo & Tập huấn -->\n                    <a class=\"mega-srv-item\" href=\"{{ROOT}}gioi-thieu-giai-phap.html?giai-phap=08#section-solutions\">\n                      <span class=\"mega-srv-item__icon\" aria-hidden=\"true\">\n                        <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\">\n                          <path d=\"M22 10v6M2 10l10-5 10 5-10 5z\" />\n                          <path d=\"M6 12v5c3 3 9 3 12 0v-5\" />\n                        </svg>\n                      </span>\n                      <span class=\"mega-srv-item__body\">\n                        <span class=\"mega-srv-item__top\">\n                          <span class=\"mega-srv-item__num\">05</span>\n                          <strong class=\"mega-srv-item__title\">Đào tạo &amp; Tập huấn</strong>\n                          <svg class=\"mega-srv-item__arrow\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\"\n                            stroke-width=\"2.1\" aria-hidden=\"true\">\n                            <path d=\"M5 12h14\" />\n                            <path d=\"m12 5 7 7-7 7\" />\n                          </svg>\n                        </span>\n                        <span class=\"mega-srv-item__desc\">Đào tạo công nghệ, quản trị và đổi mới sáng tạo.</span>\n                      </span>\n                    </a>\n\n                    <!-- 06. Không gian & Hạ tầng -->\n                    <a class=\"mega-srv-item\" href=\"{{ROOT}}about.html#khong-gian-casic\">\n                      <span class=\"mega-srv-item__icon\" aria-hidden=\"true\">\n                        <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\">\n                          <path d=\"M3 21h18\" />\n                          <path d=\"M5 21V7l8-4v18\" />\n                          <path d=\"M19 21V11l-6-4\" />\n                        </svg>\n                      </span>\n                      <span class=\"mega-srv-item__body\">\n                        <span class=\"mega-srv-item__top\">\n                          <span class=\"mega-srv-item__num\">06</span>\n                          <strong class=\"mega-srv-item__title\">Không gian &amp; Hạ tầng</strong>\n                          <svg class=\"mega-srv-item__arrow\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\"\n                            stroke-width=\"2.1\" aria-hidden=\"true\">\n                            <path d=\"M5 12h14\" />\n                            <path d=\"m12 5 7 7-7 7\" />\n                          </svg>\n                        </span>\n                        <span class=\"mega-srv-item__desc\">Giới thiệu không gian làm việc, hội thảo và trưng bày công\n                          nghệ.</span>\n                      </span>\n                    </a>\n                  </div>\n\n                  <!-- Support Footer Bar -->\n                  <div class=\"mega-services__support\">\n                    <div class=\"mega-services__support-copy\">\n                      <span class=\"mega-services__support-dot\" aria-hidden=\"true\"></span>\n                      <span><strong>CASIC Service Support</strong> — Kết nối chuyên viên để chọn dịch vụ &amp; nguồn\n                        lực phù hợp.</span>\n                    </div>\n                    <a class=\"mega-services__support-link\" href=\"{{ROOT}}contact.html#contact-form\"\n                      data-contact-anchor=\"#contact-form\">\n                      <span>Liên hệ tư vấn</span>\n                      <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" aria-hidden=\"true\">\n                        <path d=\"M5 12h14\" />\n                        <path d=\"m12 5 7 7-7 7\" />\n                      </svg>\n                    </a>\n                  </div>\n                </div>\n              </div>\n            </div>\n          </li>\n\n          <!-- 5. TIN TỨC -->\n          <li class=\"primary-nav__item\">\n            <a class=\"primary-nav__link\" href=\"{{ROOT}}tin-tuc.html\" data-nav=\"news\">Tin tức</a>\n          </li>\n\n          <!-- 6. GIẢI PHÁP (Giới thiệu giải pháp & Tư vấn giải pháp) -->\n          <li class=\"primary-nav__item\" data-dropdown>\n            <a class=\"primary-nav__link\" href=\"{{ROOT}}gioi-thieu-giai-phap.html\" data-nav=\"solutions\"\n              aria-expanded=\"false\" aria-haspopup=\"true\">\n              <span>Giải pháp</span>\n              <svg class=\"primary-nav__chevron\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"\n                aria-hidden=\"true\">\n                <path d=\"m6 9 6 6 6-6\" />\n              </svg>\n            </a>\n            <div class=\"dropdown-menu dropdown-menu--solutions\">\n              <div class=\"dropdown-menu__panel\">\n                <a class=\"dropdown-link dropdown-link--icon\" href=\"{{ROOT}}gioi-thieu-giai-phap.html\"\n                  data-solutions-subpage=\"gioi-thieu\">\n                  <span class=\"dropdown-link__icon\" aria-hidden=\"true\"><svg viewBox=\"0 0 24 24\" fill=\"none\"\n                      stroke=\"currentColor\" stroke-width=\"1.9\">\n                      <rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"2\" />\n                      <rect x=\"9\" y=\"9\" width=\"6\" height=\"6\" />\n                    </svg></span>\n                  <span class=\"dropdown-link__content\"><strong>Giới thiệu giải pháp</strong><span>Tổng quan giải pháp\n                      KH&amp;CN, chuyển đổi số &amp; ĐMST</span></span>\n                </a>\n                <a class=\"dropdown-link dropdown-link--icon\" href=\"{{ROOT}}tu-van-giai-phap.html\"\n                  data-consulting-subpage=\"tu-van\">\n                  <span class=\"dropdown-link__icon\" aria-hidden=\"true\"><svg viewBox=\"0 0 24 24\" fill=\"none\"\n                      stroke=\"currentColor\" stroke-width=\"1.9\">\n                      <path\n                        d=\"M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z\" />\n                    </svg></span>\n                  <span class=\"dropdown-link__content\"><strong>Tư vấn giải pháp</strong><span>Kết nối chuyên gia tư vấn\n                      giải pháp phù hợp doanh nghiệp</span></span>\n                </a>\n              </div>\n            </div>\n          </li>\n\n          <!-- 7. LIÊN HỆ -->\n          <li class=\"primary-nav__item\">\n            <a class=\"primary-nav__link\" href=\"{{ROOT}}contact.html\" data-nav=\"contact\">Liên hệ</a>\n          </li>\n        </ul>\n      </nav>\n\n      <!-- Button ĐẶT LỊCH LÀM VIỆC + CHUÔNG THÔNG BÁO + HAMBURGER -->\n      <div class=\"header__actions\">\n        <a class=\"btn header__cta header__cta-schedule\" href=\"{{ROOT}}dat-lich.html\" data-nav=\"booking\">\n          <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\" aria-hidden=\"true\">\n            <rect x=\"3\" y=\"4\" width=\"18\" height=\"18\" rx=\"2\" />\n            <line x1=\"16\" y1=\"2\" x2=\"16\" y2=\"6\" />\n            <line x1=\"8\" y1=\"2\" x2=\"8\" y2=\"6\" />\n            <line x1=\"3\" y1=\"10\" x2=\"21\" y2=\"10\" />\n          </svg>\n          <span>Đặt lịch làm việc</span>\n        </a>\n\n        <div class=\"notif-wrap\" id=\"notifWrap\">\n          <button type=\"button\" class=\"notif-btn\" id=\"notifToggle\"\n            aria-label=\"Thông báo (5 chưa đọc)\" aria-expanded=\"false\" aria-haspopup=\"true\" aria-controls=\"notifPanel\">\n            <svg class=\"notif-btn__svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"\n              stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\">\n              <path d=\"M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9\" />\n              <path d=\"M10.3 21a1.94 1.94 0 0 0 3.4 0\" />\n            </svg>\n            <span class=\"notif-ping\" id=\"notifPing\" aria-hidden=\"true\"></span>\n            <span class=\"notif-badge\" id=\"notifBadge\">5</span>\n            <span class=\"notif-tooltip\" role=\"tooltip\">Thông báo</span>\n          </button>\n\n          <div class=\"notif-panel\" id=\"notifPanel\" role=\"region\" aria-label=\"Trung tâm thông báo CASIC\">\n            <div class=\"notif-panel__head\">\n              <div class=\"notif-panel__title-group\">\n                <span class=\"notif-panel__title\">Thông báo</span>\n                <span class=\"notif-head-badge\" id=\"notifHeadCount\">5 mới</span>\n              </div>\n              <button type=\"button\" class=\"notif-panel__mark\" id=\"notifMarkAll\">\n                <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\"\n                  stroke-linejoin=\"round\" aria-hidden=\"true\">\n                  <path d=\"M18 6 7 17l-5-5\" />\n                  <path d=\"m22 10-7.5 7.5L13 16\" />\n                </svg>\n                <span>Đánh dấu đã đọc</span>\n              </button>\n            </div>\n\n            <div class=\"notif-panel__tabs\" role=\"group\" aria-label=\"Lọc nhanh thông báo\">\n              <button type=\"button\" class=\"notif-tab is-active\" data-notif-filter=\"all\" aria-pressed=\"true\">\n                <span>Tất cả</span>\n              </button>\n              <button type=\"button\" class=\"notif-tab\" data-notif-filter=\"unread\" aria-pressed=\"false\">\n                <span>Chưa đọc</span>\n                <span class=\"notif-tab__count\">5</span>\n              </button>\n            </div>\n\n            <div class=\"notif-panel__list\" id=\"notifList\" aria-live=\"polite\"></div>\n\n            <div class=\"notif-panel__foot\">\n              <a class=\"notif-panel__booking-btn\" id=\"notifMyBookings\" href=\"{{ROOT}}lich-cua-toi.html\">\n                <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" aria-hidden=\"true\">\n                  <rect x=\"3\" y=\"4\" width=\"18\" height=\"18\" rx=\"2\" />\n                  <line x1=\"16\" y1=\"2\" x2=\"16\" y2=\"6\" />\n                  <line x1=\"8\" y1=\"2\" x2=\"8\" y2=\"6\" />\n                  <line x1=\"3\" y1=\"10\" x2=\"21\" y2=\"10\" />\n                </svg>\n                <span>Lịch hẹn của tôi</span>\n              </a>\n              <a class=\"notif-panel__all-btn\" id=\"notifViewAll\" href=\"{{ROOT}}thong-bao.html\">\n                <span>Xem tất cả thông báo</span>\n                <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" aria-hidden=\"true\">\n                  <path d=\"M5 12h14\" />\n                  <path d=\"m12 5 7 7-7 7\" />\n                </svg>\n              </a>\n            </div>\n          </div>\n        </div>\n\n        <button type=\"button\" class=\"hamburger-btn\" id=\"openMobileMenu\" aria-label=\"Mở menu điều hướng\"\n          aria-expanded=\"false\" aria-controls=\"mobileDrawer\">\n          <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\">\n            <line x1=\"3\" y1=\"6\" x2=\"21\" y2=\"6\" />\n            <line x1=\"3\" y1=\"12\" x2=\"21\" y2=\"12\" />\n            <line x1=\"3\" y1=\"18\" x2=\"21\" y2=\"18\" />\n          </svg>\n        </button>\n      </div>\n    </div>\n  </div>\n</header>\n\n<!-- Mobile Navigation Drawer -->\n<div class=\"drawer-backdrop\" id=\"drawerBackdrop\" aria-hidden=\"true\"></div>\n<aside class=\"mobile-drawer\" id=\"mobileDrawer\" aria-label=\"Menu di động\">\n  <div class=\"mobile-drawer__head\">\n    <img class=\"mobile-drawer__logo\" src=\"{{ROOT}}image/logo-casic.png\" alt=\"CASIC Logo\">\n    <button type=\"button\" class=\"icon-btn\" id=\"closeMobileMenu\" aria-label=\"Đóng menu\">\n      <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\">\n        <line x1=\"18\" y1=\"6\" x2=\"6\" y2=\"18\" />\n        <line x1=\"6\" y1=\"6\" x2=\"18\" y2=\"18\" />\n      </svg>\n    </button>\n  </div>\n  <div class=\"mobile-drawer__body\">\n    <div class=\"m-acc__item\">\n      <a class=\"m-acc__direct\" href=\"{{ROOT}}index.html\" data-mobile-nav=\"home\" data-home-anchor=\"#top\">Trang chủ</a>\n    </div>\n    <div class=\"m-acc__item\" data-mobile-group=\"about\">\n      <button type=\"button\" class=\"m-acc__trigger\" data-mobile-nav=\"about\" aria-expanded=\"false\">\n        Giới thiệu\n        <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\">\n          <path d=\"m6 9 6 6 6-6\" />\n        </svg>\n      </button>\n      <div class=\"m-acc__panel\">\n        <a class=\"m-acc__sublink\" href=\"{{ROOT}}gioithieu/ve-casic.html\" data-mobile-subpage=\"ve-casic\">Về\n          CASIC</a>\n        <a class=\"m-acc__sublink\" href=\"{{ROOT}}gioithieu/su-menh-tam-nhin.html\"\n          data-mobile-subpage=\"su-menh-tam-nhin\">Sứ mệnh – Tầm nhìn</a>\n        <a class=\"m-acc__sublink\" href=\"{{ROOT}}gioithieu/lich-su-phat-trien.html\"\n          data-mobile-subpage=\"lich-su-phat-trien\">Lịch sử phát triển</a>\n        <a class=\"m-acc__sublink\" href=\"{{ROOT}}gioithieu/chuc-nang-nhiem-vu.html\"\n          data-mobile-subpage=\"chuc-nang-nhiem-vu\">Chức năng – Nhiệm vụ</a>\n        <a class=\"m-acc__sublink\" href=\"{{ROOT}}gioithieu/doi-ngu-nhan-su.html\"\n          data-mobile-subpage=\"doi-ngu-nhan-su\">Đội ngũ nhân sự</a>\n      </div>\n    </div>\n    <div class=\"m-acc__item\">\n      <a class=\"m-acc__direct\" href=\"{{ROOT}}he-sinh-thai.html\" data-mobile-nav=\"ecosystem\">Hệ sinh thái</a>\n    </div>\n    <div class=\"m-acc__item\" data-mobile-group=\"services\">\n      <button type=\"button\" class=\"m-acc__trigger\" data-mobile-nav=\"services\" aria-expanded=\"false\">\n        Dịch vụ\n        <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\">\n          <path d=\"m6 9 6 6 6-6\" />\n        </svg>\n      </button>\n      <div class=\"m-acc__panel\">\n        <a class=\"m-acc__sublink\" href=\"{{ROOT}}tu-van-giai-phap.html\" data-mobile-consulting-subpage=\"tu-van\">01. Tư\n          vấn giải pháp</a>\n        <a class=\"m-acc__sublink\" href=\"{{ROOT}}gioi-thieu-giai-phap.html?giai-phap=05#section-solutions\">02. Kết nối\n          chuyên gia</a>\n        <a class=\"m-acc__sublink\" href=\"{{ROOT}}gioi-thieu-giai-phap.html?giai-phap=03#section-solutions\">03. Chuyển\n          giao công nghệ</a>\n        <a class=\"m-acc__sublink\" href=\"{{ROOT}}gioi-thieu-giai-phap.html?giai-phap=04#section-solutions\">04. Hỗ trợ\n          khởi nghiệp</a>\n        <a class=\"m-acc__sublink\" href=\"{{ROOT}}gioi-thieu-giai-phap.html?giai-phap=08#section-solutions\">05. Đào tạo\n          &amp; Tập huấn</a>\n        <a class=\"m-acc__sublink\" href=\"{{ROOT}}about.html#khong-gian-casic\">06. Không gian &amp; Hạ tầng</a>\n        <a class=\"m-acc__sublink\" href=\"{{ROOT}}gioi-thieu-giai-phap.html\">Khám phá tất cả dịch vụ →</a>\n      </div>\n    </div>\n    <div class=\"m-acc__item\">\n      <a class=\"m-acc__direct\" href=\"{{ROOT}}tin-tuc.html\" data-mobile-nav=\"news\">Tin tức</a>\n    </div>\n    <div class=\"m-acc__item\" data-mobile-group=\"solutions\">\n      <button type=\"button\" class=\"m-acc__trigger\" data-mobile-nav=\"solutions\" aria-expanded=\"false\">\n        Giải pháp\n        <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\">\n          <path d=\"m6 9 6 6 6-6\" />\n        </svg>\n      </button>\n      <div class=\"m-acc__panel\">\n        <a class=\"m-acc__sublink\" href=\"{{ROOT}}gioi-thieu-giai-phap.html\"\n          data-mobile-solutions-subpage=\"gioi-thieu\">Giới thiệu giải pháp</a>\n        <a class=\"m-acc__sublink\" href=\"{{ROOT}}tu-van-giai-phap.html\"\n          data-mobile-consulting-subpage=\"tu-van\">Tư vấn giải pháp</a>\n      </div>\n    </div>\n    <div class=\"m-acc__item\">\n      <a class=\"m-acc__direct\" href=\"{{ROOT}}contact.html\" data-mobile-nav=\"contact\">Liên hệ</a>\n    </div>\n    <div class=\"m-acc__item\">\n      <a class=\"m-acc__direct\" href=\"{{ROOT}}dat-lich.html\" data-mobile-nav=\"booking\">Đặt lịch làm\n        việc</a>\n    </div>\n    <div class=\"m-acc__item\">\n      <a class=\"m-acc__direct\" href=\"{{ROOT}}lich-cua-toi.html\" data-mobile-nav=\"my-bookings\">Lịch hẹn của tôi</a>\n    </div>\n  </div>\n  <div class=\"mobile-drawer__foot\">\n    <a class=\"btn header__cta-schedule\" href=\"{{ROOT}}dat-lich.html\">Đặt\n      lịch làm việc</a>\n    <div class=\"mobile-drawer__contact\">\n      <span>Hotline: 02923 824 031</span>\n      <span>casic@cantho.gov.vn</span>\n    </div>\n  </div>\n</aside>";
  const FALLBACK_FOOTER = "<!-- ======================================================================\n     CASIC.VN — SHARED FOOTER COMPONENT (Multi-Location 05-Hub Headquarters)\n     Loaded via js/components.js (Fetch API). Paths use {{ROOT}} token.\n     ====================================================================== -->\n<footer class=\"site-footer\" id=\"footer-contact\">\n  <div class=\"container\">\n    <!-- KHU VỰC A: FOOTER INFORMATION -->\n    <div class=\"footer__grid\">\n      <!-- Cột 1: Logo + Tên đơn vị + Mô tả ngắn -->\n      <div>\n        <a class=\"footer__logo-wrap\" href=\"{{ROOT}}index.html\" data-home-anchor=\"#top\" aria-label=\"CASIC.VN\">\n          <img class=\"footer__logo\" src=\"{{ROOT}}image/logo-casic.png\" alt=\"Logo CASIC — From Vision To Value\">\n        </a>\n        <div class=\"footer__unit-name\">Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ</div>\n        <p class=\"footer__about\">\n          Đơn vị sự nghiệp công lập trực thuộc Sở Khoa học và Công nghệ TP. Cần Thơ — Đầu mối kết nối khoa học công nghệ,\n          khởi nghiệp và đổi mới sáng tạo vùng Đồng bằng sông Cửu Long.\n        </p>\n      </div>\n\n      <!-- Cột 2: Giới thiệu -->\n      <div>\n        <h3 class=\"footer__title\">Giới thiệu</h3>\n        <ul class=\"footer__links\">\n          <li><a href=\"{{ROOT}}gioithieu/ve-casic.html\">Về CASIC</a></li>\n          <li><a href=\"{{ROOT}}gioithieu/su-menh-tam-nhin.html\">Sứ mệnh – Tầm nhìn</a></li>\n          <li><a href=\"{{ROOT}}gioithieu/lich-su-phat-trien.html\">Lịch sử phát triển</a></li>\n          <li><a href=\"{{ROOT}}gioithieu/chuc-nang-nhiem-vu.html\">Chức năng – Nhiệm vụ</a></li>\n          <li><a href=\"{{ROOT}}gioithieu/doi-ngu-nhan-su.html\">Đội ngũ nhân sự</a></li>\n        </ul>\n      </div>\n\n      <!-- Cột 3: Liên kết nhanh -->\n      <div>\n        <h3 class=\"footer__title\">Liên kết nhanh</h3>\n        <ul class=\"footer__links\">\n          <li><a href=\"{{ROOT}}he-sinh-thai.html\">Hệ sinh thái</a></li>\n          <li><a href=\"{{ROOT}}tu-van-giai-phap.html\">Dịch vụ</a></li>\n          <li><a href=\"{{ROOT}}tin-tuc.html\">Tin tức</a></li>\n          <li><a href=\"{{ROOT}}gioi-thieu-giai-phap.html\">Giải pháp</a></li>\n        </ul>\n      </div>\n\n      <!-- Cột 4: Thông tin liên hệ chính thức -->\n      <div>\n        <h3 class=\"footer__title\">Thông tin liên hệ</h3>\n        <div class=\"footer__contacts\">\n          <div class=\"footer__contact-item\">\n            <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" aria-hidden=\"true\">\n              <path d=\"M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z\" />\n              <circle cx=\"12\" cy=\"10\" r=\"3\" />\n            </svg>\n            <span>118/3 Trần Phú, P. Cái Khế, TP. Cần Thơ (Trụ sở chính)</span>\n          </div>\n          <div class=\"footer__contact-item\">\n            <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" aria-hidden=\"true\">\n              <path\n                d=\"M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z\" />\n            </svg>\n            <a href=\"tel:02923824031\">02923 824 031</a>\n          </div>\n          <div class=\"footer__contact-item\">\n            <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" aria-hidden=\"true\">\n              <rect width=\"20\" height=\"16\" x=\"2\" y=\"4\" rx=\"2\" />\n              <path d=\"m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7\" />\n            </svg>\n            <a href=\"mailto:casic@cantho.gov.vn\">casic@cantho.gov.vn</a>\n          </div>\n        </div>\n        <div class=\"footer__socials\">\n          <a class=\"footer__social\" href=\"https://www.facebook.com/\" target=\"_blank\" rel=\"noopener noreferrer\"\n            aria-label=\"Facebook CASIC\">\n            <svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"currentColor\">\n              <path\n                d=\"M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z\" />\n            </svg>\n          </a>\n          <a class=\"footer__social\" href=\"https://www.youtube.com/\" target=\"_blank\" rel=\"noopener noreferrer\"\n            aria-label=\"YouTube CASIC\">\n            <svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"currentColor\">\n              <path\n                d=\"M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.38.56A3.02 3.02 0 0 0 .5 6.2 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.8 3.02 3.02 0 0 0 2.12 2.14c1.88.56 9.38.56 9.38.56s7.5 0 9.38-.56a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.8zM9.6 15.6V8.4l6.25 3.6-6.25 3.6z\" />\n            </svg>\n          </a>\n          <a class=\"footer__social\" href=\"{{ROOT}}contact.html#section-locations\"\n            data-contact-anchor=\"#section-locations\" aria-label=\"Bản đồ 5 cơ sở CASIC\" title=\"Xem bản đồ 5 cơ sở\">\n            <svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\">\n              <path d=\"M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z\" />\n              <circle cx=\"12\" cy=\"10\" r=\"3\" />\n            </svg>\n          </a>\n        </div>\n      </div>\n    </div>\n\n    <!-- KHU VỰC B: HỆ THỐNG 05 CƠ SỞ CASIC -->\n    <div class=\"footer-locations\" aria-labelledby=\"footerLocationsHeading\">\n      <div class=\"footer-locations__head\">\n        <div class=\"footer-locations__heading-group\">\n          <h3 class=\"footer-locations__title\" id=\"footerLocationsHeading\">HỆ THỐNG 05 CƠ SỞ CASIC</h3>\n          <p class=\"footer-locations__subtitle\">Mạng lưới cơ sở hoạt động và kết nối đổi mới sáng tạo tại Cần Thơ.</p>\n        </div>\n        <a class=\"footer-locations__map-link\" href=\"{{ROOT}}contact.html#section-locations\"\n          data-contact-anchor=\"#section-locations\">\n          <span>Xem bản đồ chỉ đường</span>\n          <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" aria-hidden=\"true\">\n            <path d=\"M5 12h14\" />\n            <path d=\"m12 5 7 7-7 7\" />\n          </svg>\n        </a>\n      </div>\n\n      <div class=\"footer-locations__grid\">\n        <a class=\"footer-loc-card\" href=\"{{ROOT}}contact.html?hub=1#section-locations\" data-hub-card=\"1\"\n          aria-label=\"01. CASIC HUB — 29 Cách Mạng Tháng Tám, P. Ninh Kiều, TP. Cần Thơ\">\n          <div class=\"footer-loc-card__top\">\n            <span class=\"footer-loc-card__num\">01</span>\n            <span class=\"footer-loc-card__pin\" aria-hidden=\"true\">\n              <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\">\n                <path d=\"M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z\" />\n                <circle cx=\"12\" cy=\"10\" r=\"3\" />\n              </svg>\n            </span>\n          </div>\n          <h4 class=\"footer-loc-card__name\">CASIC HUB</h4>\n          <p class=\"footer-loc-card__addr\">29 Cách Mạng Tháng Tám, P. Ninh Kiều, TP. Cần Thơ.</p>\n        </a>\n\n        <a class=\"footer-loc-card\" href=\"{{ROOT}}contact.html?hub=2#section-locations\" data-hub-card=\"2\"\n          aria-label=\"02. CASIC COWORKING SPACE — 118/3 Trần Phú, P. Cái Khế, TP. Cần Thơ\">\n          <div class=\"footer-loc-card__top\">\n            <span class=\"footer-loc-card__num\">02</span>\n            <span class=\"footer-loc-card__pin\" aria-hidden=\"true\">\n              <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\">\n                <path d=\"M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z\" />\n                <circle cx=\"12\" cy=\"10\" r=\"3\" />\n              </svg>\n            </span>\n          </div>\n          <h4 class=\"footer-loc-card__name\">CASIC COWORKING SPACE</h4>\n          <p class=\"footer-loc-card__addr\">118/3 Trần Phú, P. Cái Khế, TP. Cần Thơ.</p>\n        </a>\n\n        <a class=\"footer-loc-card\" href=\"{{ROOT}}contact.html?hub=3#section-locations\" data-hub-card=\"3\"\n          aria-label=\"03. CASIC SERVICES HUB — 07 Điện Biên Phủ, P. Vị Tân, TP. Cần Thơ\">\n          <div class=\"footer-loc-card__top\">\n            <span class=\"footer-loc-card__num\">03</span>\n            <span class=\"footer-loc-card__pin\" aria-hidden=\"true\">\n              <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\">\n                <path d=\"M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z\" />\n                <circle cx=\"12\" cy=\"10\" r=\"3\" />\n              </svg>\n            </span>\n          </div>\n          <h4 class=\"footer-loc-card__name\">CASIC SERVICES HUB</h4>\n          <p class=\"footer-loc-card__addr\">07 Điện Biên Phủ, P. Vị Tân, TP. Cần Thơ.</p>\n        </a>\n\n        <a class=\"footer-loc-card\" href=\"{{ROOT}}contact.html?hub=4#section-locations\" data-hub-card=\"4\"\n          aria-label=\"04. CASIC LOCAL HUB — 217 Trần Bình Trọng, P. Phú Lợi, TP. Cần Thơ\">\n          <div class=\"footer-loc-card__top\">\n            <span class=\"footer-loc-card__num\">04</span>\n            <span class=\"footer-loc-card__pin\" aria-hidden=\"true\">\n              <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\">\n                <path d=\"M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z\" />\n                <circle cx=\"12\" cy=\"10\" r=\"3\" />\n              </svg>\n            </span>\n          </div>\n          <h4 class=\"footer-loc-card__name\">CASIC LOCAL HUB</h4>\n          <p class=\"footer-loc-card__addr\">217 Trần Bình Trọng, P. Phú Lợi, TP. Cần Thơ.</p>\n        </a>\n\n        <a class=\"footer-loc-card\" href=\"{{ROOT}}contact.html?hub=5#section-locations\" data-hub-card=\"5\"\n          aria-label=\"05. CASIC COMPLEX HUB — Đường Nguyễn Huệ, phường Vị Tân, TP. Cần Thơ\">\n          <div class=\"footer-loc-card__top\">\n            <span class=\"footer-loc-card__num\">05</span>\n            <span class=\"footer-loc-card__pin\" aria-hidden=\"true\">\n              <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\">\n                <path d=\"M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z\" />\n                <circle cx=\"12\" cy=\"10\" r=\"3\" />\n              </svg>\n            </span>\n          </div>\n          <h4 class=\"footer-loc-card__name\">CASIC COMPLEX HUB</h4>\n          <p class=\"footer-loc-card__addr\">Đường Nguyễn Huệ, phường Vị Tân, TP. Cần Thơ.</p>\n        </a>\n      </div>\n    </div>\n\n    <!-- KHU VỰC COPYRIGHT -->\n    <div class=\"footer__bottom\">\n      <div>© 2026 CASIC – Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ.</div>\n      <div class=\"footer__legal\">\n        <a href=\"#/chinh-sach-bao-mat\" data-route=\"/chinh-sach-bao-mat\">Chính sách bảo mật</a>\n        <a href=\"#/dieu-khoan-su-dung\" data-route=\"/dieu-khoan-su-dung\">Điều khoản sử dụng</a>\n      </div>\n    </div>\n  </div>\n</footer>\n\n<!-- Route Preview Modal (No Dead Links) -->\n<div class=\"modal\" id=\"routeModal\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"routeModalTitle\" aria-hidden=\"true\">\n  <div class=\"modal__dialog\">\n    <div class=\"modal__header\">\n      <h2 class=\"modal__title\" id=\"routeModalTitle\">Thông tin trang con</h2>\n      <button type=\"button\" class=\"icon-btn\" data-close-modal aria-label=\"Đóng cửa sổ\">\n        <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\">\n          <line x1=\"18\" y1=\"6\" x2=\"6\" y2=\"18\" />\n          <line x1=\"6\" y1=\"6\" x2=\"18\" y2=\"18\" />\n        </svg>\n      </button>\n    </div>\n    <div class=\"modal__body\" id=\"routeModalBody\"></div>\n  </div>\n</div>\n\n<!-- Back To Top -->\n<button type=\"button\" class=\"back-to-top\" id=\"backToTop\" aria-label=\"Cuộn lên đầu trang\">\n  <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\"\n    stroke-linejoin=\"round\">\n    <path d=\"m18 15-6-6-6 6\" />\n  </svg>\n</button>\n";

  function detectRootPath() {
    const explicitRoot =
      (document.body && document.body.getAttribute('data-root')) ||
      (document.getElementById('header-placeholder') &&
        document.getElementById('header-placeholder').getAttribute('data-root'));
    if (explicitRoot !== null && explicitRoot !== undefined && explicitRoot !== '') {
      return explicitRoot.endsWith('/') ? explicitRoot : explicitRoot + '/';
    }

    const currentScript =
      document.currentScript ||
      document.querySelector('script[src*="js/components.js"]');

    if (currentScript) {
      const rawSrc = currentScript.getAttribute('src') || '';
      const cleanSrc = rawSrc.split('?')[0].split('#')[0];
      const idx = cleanSrc.lastIndexOf('js/components.js');
      if (idx >= 0) {
        return cleanSrc.slice(0, idx);
      }
    }

    return '';
  }

  function detectActivePage() {
    const body = document.body;
    const aboutSubKey = body ? body.getAttribute('data-about-page') : null;
    if (aboutSubKey) {
      return { navKey: 'about', aboutSubKey: aboutSubKey, isAboutRoot: false };
    }

    const explicitPage = body ? body.getAttribute('data-page') : null;
    if (explicitPage === 'consulting') {
      return { navKey: 'services', aboutSubKey: null, isAboutRoot: false, isConsulting: true };
    }
    if (explicitPage) {
      return {
        navKey: explicitPage,
        aboutSubKey: null,
        isAboutRoot: explicitPage === 'about',
        isConsulting: false
      };
    }

    const path = (window.location.pathname || '').toLowerCase();
    if (path.includes('/gioithieu/')) {
      const match = path.match(/\/gioithieu\/([^/]+?)(?:\.html)?$/);
      return { navKey: 'about', aboutSubKey: match ? match[1] : null, isAboutRoot: false, isConsulting: false };
    }
    if (path.endsWith('/about.html') || path === '/about') {
      return { navKey: 'about', aboutSubKey: null, isAboutRoot: true, isConsulting: false };
    }
    if (path.endsWith('/contact.html') || path === '/contact') {
      return { navKey: 'contact', aboutSubKey: null, isAboutRoot: false, isConsulting: false };
    }
    if (path.endsWith('/tin-tuc.html') || path === '/tin-tuc' || path.includes('/tintuc/')) {
      return { navKey: 'news', aboutSubKey: null, isAboutRoot: false, isConsulting: false };
    }
    if (path.endsWith('/gioi-thieu-giai-phap.html') || path === '/gioi-thieu-giai-phap' || path.endsWith('/in-services.html')) {
      return { navKey: 'solutions', aboutSubKey: null, isAboutRoot: false, isConsulting: false };
    }
    if (path.endsWith('/tu-van-giai-phap.html') || path === '/tu-van-giai-phap' || path.endsWith('/services.html')) {
      return { navKey: 'services', aboutSubKey: null, isAboutRoot: false, isConsulting: true };
    }
    if (path.endsWith('/he-sinh-thai.html') || path === '/he-sinh-thai') {
      return { navKey: 'ecosystem', aboutSubKey: null, isAboutRoot: false, isConsulting: false };
    }
    if (
      path.endsWith('/thong-bao.html') ||
      path === '/thong-bao' ||
      path.endsWith('/chi-tiet-thong-bao.html') ||
      path === '/chi-tiet-thong-bao'
    ) {
      return { navKey: 'notifications', aboutSubKey: null, isAboutRoot: false, isConsulting: false };
    }
    if (
      path.endsWith('/lich-cua-toi.html') ||
      path === '/lich-cua-toi'
    ) {
      return { navKey: 'my-bookings', aboutSubKey: null, isAboutRoot: false, isConsulting: false };
    }
    if (
      path.endsWith('/dat-lich.html') ||
      path === '/dat-lich' ||
      path.endsWith('/quan-tri-lich-hen.html') ||
      path === '/quan-tri-lich-hen'
    ) {
      return { navKey: 'booking', aboutSubKey: null, isAboutRoot: false, isConsulting: false };
    }
    return { navKey: 'home', aboutSubKey: null, isAboutRoot: false, isConsulting: false };
  }

  async function fetchComponentHtml(url, fallbackHtml, componentName) {
    if (window.location && window.location.protocol === 'file:') {
      return fallbackHtml;
    }
    try {
      const sep = url.indexOf('?') === -1 ? '?' : '&';
      const freshUrl = url + sep + '_v=20261126b_' + Date.now();
      const response = await fetch(freshUrl, {
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' }
      });
      if (!response.ok) {
        throw new Error('HTTP ' + response.status + ' khi tải ' + url);
      }
      const html = await response.text();
      if (
        componentName === 'Header' &&
        (!html.includes('data-nav="contact"') ||
          !html.includes('header__cta-schedule') ||
          !html.includes('dat-lich.html') ||
          !html.includes('notifMyBookings') ||
          !html.includes('notifToggle') ||
          !html.includes('notifList') ||
          !html.includes('notifViewAll') ||
          !html.includes('gioithieu/ve-casic.html') ||
          !html.includes('tin-tuc.html') ||
          !html.includes('gioi-thieu-giai-phap.html') ||
          !html.includes('tu-van-giai-phap.html') ||
          !html.includes('he-sinh-thai.html') ||
          !html.includes('mega-menu--services'))
      ) {
        console.warn('[CASIC Components] Phát hiện header.html cũ từ cache, tự động dùng bản mới đồng bộ.');
        return fallbackHtml;
      }
      if (
        componentName === 'Footer' &&
        (!html.includes('gioithieu/ve-casic.html') ||
          !html.includes('Liên kết nhanh') ||
          !html.includes('he-sinh-thai.html') ||
          !html.includes('tin-tuc.html') ||
          !html.includes('footer-locations') ||
          !html.includes('CASIC COMPLEX HUB'))
      ) {
        console.warn('[CASIC Components] Phát hiện footer.html cũ hoặc thiếu 5 cơ sở, tự động dùng bản mới đồng bộ.');
        return fallbackHtml;
      }
      if (
        componentName === 'FloatingContact' &&
        (!html.includes('floatingContact') || !html.includes('fc-btn--zalo') || !html.includes('fc-btn--phone'))
      ) {
        return fallbackHtml;
      }
      return html;
    } catch (err) {
      console.warn('[CASIC Components] Fetch ' + componentName + ' không khả dụng, sử dụng bản dự phòng đồng bộ:', err);
      return fallbackHtml;
    }
  }

  function hydrateHeader(container, pageState) {
    if (pageState.navKey === 'home') {
      container.querySelectorAll('[data-home-anchor]').forEach(function (link) {
        link.setAttribute('href', link.getAttribute('data-home-anchor'));
      });
    }
    if (pageState.navKey === 'contact') {
      container.querySelectorAll('[data-contact-anchor]').forEach(function (link) {
        link.setAttribute('href', link.getAttribute('data-contact-anchor'));
      });
    }

    const activeDesktop = container.querySelector('[data-nav="' + pageState.navKey + '"]');
    if (activeDesktop) {
      activeDesktop.classList.add('is-active');
      if (pageState.isAboutRoot) activeDesktop.classList.add('is-active--about');
      if (pageState.navKey === 'contact') activeDesktop.classList.add('is-active--contact');
      activeDesktop.setAttribute('aria-current', 'page');
    }

    if (pageState.aboutSubKey) {
      const activeSub = container.querySelector('.dropdown-link[data-subpage="' + pageState.aboutSubKey + '"]');
      if (activeSub) {
        activeSub.classList.add('is-current-sub');
        activeSub.setAttribute('aria-current', 'page');
      }
    }

    const activeMobileDirect = container.querySelector('.m-acc__direct[data-mobile-nav="' + pageState.navKey + '"]');
    if (activeMobileDirect) {
      activeMobileDirect.classList.add('is-active-mobile');
      activeMobileDirect.setAttribute('aria-current', 'page');
    }

    if (pageState.navKey === 'about') {
      const aboutGroup = container.querySelector('.m-acc__item[data-mobile-group="about"]');
      const aboutTrigger = container.querySelector('.m-acc__trigger[data-mobile-nav="about"]');
      if (aboutGroup) aboutGroup.classList.add('is-open');
      if (aboutTrigger) {
        aboutTrigger.setAttribute('aria-expanded', 'true');
        aboutTrigger.classList.add('is-active-mobile');
      }
      if (pageState.aboutSubKey) {
        const activeMobileSub = container.querySelector(
          '.m-acc__sublink[data-mobile-subpage="' + pageState.aboutSubKey + '"]'
        );
        if (activeMobileSub) {
          activeMobileSub.classList.add('is-active-mobile');
          activeMobileSub.setAttribute('aria-current', 'page');
        }
      }
    }

    if (pageState.navKey === 'solutions') {
      const activeSolSub = container.querySelector('.dropdown-link[data-solutions-subpage="gioi-thieu"]');
      if (activeSolSub) {
        activeSolSub.classList.add('is-current-sub');
        activeSolSub.setAttribute('aria-current', 'page');
      }
      const solGroup = container.querySelector('.m-acc__item[data-mobile-group="solutions"]');
      const solTrigger = container.querySelector('.m-acc__trigger[data-mobile-nav="solutions"]');
      const solMobileSub = container.querySelector('.m-acc__sublink[data-mobile-solutions-subpage="gioi-thieu"]');
      if (solGroup) solGroup.classList.add('is-open');
      if (solTrigger) {
        solTrigger.setAttribute('aria-expanded', 'true');
        solTrigger.classList.add('is-active-mobile');
      }
      if (solMobileSub) {
        solMobileSub.classList.add('is-active-mobile');
        solMobileSub.setAttribute('aria-current', 'page');
      }
    }

    if (pageState.isConsulting) {
      container.querySelectorAll('[data-consulting-subpage="tu-van"]').forEach(function (el) {
        el.classList.add('is-current-sub');
        el.setAttribute('aria-current', 'page');
      });
      const srvGroup = container.querySelector('.m-acc__item[data-mobile-group="services"]');
      const srvTrigger = container.querySelector('.m-acc__trigger[data-mobile-nav="services"]');
      if (srvGroup) srvGroup.classList.add('is-open');
      if (srvTrigger) {
        srvTrigger.setAttribute('aria-expanded', 'true');
        srvTrigger.classList.add('is-active-mobile');
      }
      container.querySelectorAll('.m-acc__sublink[data-mobile-consulting-subpage="tu-van"]').forEach(function (el) {
        el.classList.add('is-active-mobile');
        el.setAttribute('aria-current', 'page');
      });
    }
  }

  function hydrateFooter(container, pageState) {
    if (pageState.navKey === 'home') {
      container.querySelectorAll('[data-home-anchor]').forEach(function (link) {
        link.setAttribute('href', link.getAttribute('data-home-anchor'));
      });
    }

    if (pageState.navKey === 'contact') {
      const footerEl = container.querySelector('.site-footer');
      if (footerEl) footerEl.classList.add('site-footer--contact');

      container.querySelectorAll('[data-contact-anchor]').forEach(function (link) {
        link.setAttribute('href', link.getAttribute('data-contact-anchor'));
      });

      container.querySelectorAll('.footer-loc-card[data-hub-card]').forEach(function (card) {
        const hubNum = card.getAttribute('data-hub-card');
        card.setAttribute('href', '#section-locations');
        card.setAttribute('data-select-hub', hubNum);
      });
    }
  }

  function shouldMountFloatingContact() {
    if (!document.body) return false;
    if (document.body.hasAttribute('data-hide-floating-contact')) return false;
    const p = (window.location.pathname || '').toLowerCase();
    if (/\/(404|500|error|admin)(\.html|\/|$)/.test(p)) return false;
    return true;
  }

  function hydrateFloatingContact(widgetEl, rootPath) {
    if (!widgetEl) return;
    const cfg = Object.assign({}, FLOATING_CONTACT_DEFAULTS, window.CASIC_FLOATING_CONTACT || {});
    const zaloBtn = widgetEl.querySelector('[data-fc-zalo]');
    const phoneBtn = widgetEl.querySelector('[data-fc-phone]');

    if (zaloBtn) {
      const cleanZalo = (cfg.zaloUrl || '').trim();
      if (cleanZalo) {
        zaloBtn.setAttribute('href', cleanZalo);
        zaloBtn.setAttribute('target', '_blank');
        zaloBtn.setAttribute('rel', 'noopener noreferrer');
        zaloBtn.removeAttribute('data-zalo-pending');
      } else {
        const isContactPage = /(?:^|\/)contact\.html$/i.test(window.location.pathname || '');
        zaloBtn.setAttribute('href', isContactPage ? '#contact-form' : rootPath + cfg.zaloFallbackPath);
        zaloBtn.removeAttribute('target');
        zaloBtn.removeAttribute('rel');
        zaloBtn.setAttribute('data-zalo-pending', 'true');
      }
    }

    if (phoneBtn) {
      phoneBtn.setAttribute('href', cfg.phoneHref);
      phoneBtn.setAttribute('aria-label', 'Gọi hotline CASIC ' + cfg.phoneDisplay);
      const numSpan = phoneBtn.querySelector('.fc-tooltip span');
      if (numSpan) numSpan.textContent = cfg.phoneDisplay;
    }

    // Adjust vertical clearance subtly when footer bottom strip enters viewport
    const footerEl = document.getElementById('footer-contact');
    const bottomBar = footerEl ? footerEl.querySelector('.footer__bottom') : null;
    if (bottomBar && 'IntersectionObserver' in window) {
      const obs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            widgetEl.classList.toggle('is-above-footer', entry.isIntersecting);
          });
        },
        { threshold: 0.1 }
      );
      obs.observe(bottomBar);
    }
  }

  function ensureExternalScript(src) {
    return new Promise(function (resolve) {
      const cleanPath = src.split('?')[0];
      const existing = Array.from(document.querySelectorAll('script[src]')).find(function (s) {
        return (s.getAttribute('src') || '').split('?')[0] === cleanPath;
      });
      if (existing) {
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.src = src;
      script.async = false;
      script.onload = function () { resolve(); };
      script.onerror = function () { resolve(); };
      document.head.appendChild(script);
    });
  }

  function ensureExternalStylesheet(href) {
    const cleanPath = href.split('?')[0];
    const existing = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).find(function (l) {
      return (l.getAttribute('href') || '').split('?')[0] === cleanPath;
    });
    if (existing) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }

  async function ensureNotificationHeaderReady(rootPath) {
    if (!window.CASIC_NOTIFICATIONS_API) {
      await ensureExternalScript(rootPath + 'js/notifications-data.js?v=20261126b');
    }
    if (!window.CASIC_INIT_NOTIFICATIONS_HEADER) {
      await ensureExternalScript(rootPath + 'js/notifications-header.js?v=20261126b');
    }
    if (typeof window.CASIC_INIT_NOTIFICATIONS_HEADER === 'function') {
      window.CASIC_INIT_NOTIFICATIONS_HEADER(rootPath);
    }
    // Load shared Floating Event Registration Modal globally across all pages
    ensureExternalStylesheet(rootPath + 'css/event-register-modal.css?v=20261126a');
    if (!window.__CASIC_EVENT_MODAL_INIT__) {
      await ensureExternalScript(rootPath + 'js/event-register-modal.js?v=20261126a');
    }
  }

  async function loadSharedComponents() {
    const headerPlaceholder = document.getElementById('header-placeholder');
    const footerPlaceholder = document.getElementById('footer-placeholder');

    if (!headerPlaceholder && !footerPlaceholder) {
      return { rootPath: '', loaded: false };
    }

    const rootPath = detectRootPath();
    const pageState = detectActivePage();
    const tasks = [];

    if (headerPlaceholder && headerPlaceholder.getAttribute('data-loaded') !== 'true') {
      tasks.push(
        fetchComponentHtml(rootPath + 'components/header.html', FALLBACK_HEADER, 'Header').then(function (rawHtml) {
          headerPlaceholder.innerHTML = rawHtml.replace(/\{\{ROOT\}\}/g, rootPath);
          headerPlaceholder.setAttribute('data-loaded', 'true');
          hydrateHeader(headerPlaceholder, pageState);
        })
      );
    }

    if (footerPlaceholder && footerPlaceholder.getAttribute('data-loaded') !== 'true') {
      tasks.push(
        fetchComponentHtml(rootPath + 'components/footer.html', FALLBACK_FOOTER, 'Footer').then(function (rawHtml) {
          footerPlaceholder.innerHTML = rawHtml.replace(/\{\{ROOT\}\}/g, rootPath);
          footerPlaceholder.setAttribute('data-loaded', 'true');
          hydrateFooter(footerPlaceholder, pageState);
        })
      );
    }

    if (shouldMountFloatingContact() && !document.getElementById('floatingContact')) {
      tasks.push(
        fetchComponentHtml(
          rootPath + 'components/floating-contact.html',
          FALLBACK_FLOATING_CONTACT,
          'FloatingContact'
        ).then(function (rawHtml) {
          if (!rawHtml || document.getElementById('floatingContact')) return;
          const mount = document.createElement('div');
          mount.innerHTML = rawHtml.replace(/\{\{ROOT\}\}/g, rootPath).trim();
          const widget = mount.firstElementChild;
          if (widget) {
            document.body.appendChild(widget);
          }
        })
      );
    }

    await Promise.all(tasks);

    const floatingWidget = document.getElementById('floatingContact');
    if (floatingWidget) {
      hydrateFloatingContact(floatingWidget, rootPath);
    }

    await ensureNotificationHeaderReady(rootPath);

    if (typeof window.CASIC_INIT_SHELL === 'function') {
      window.CASIC_INIT_SHELL();
    }

    document.dispatchEvent(
      new CustomEvent('casic:components:loaded', {
        detail: {
          rootPath: rootPath,
          navKey: pageState.navKey,
          aboutSubKey: pageState.aboutSubKey
        }
      })
    );

    return { rootPath: rootPath, pageState: pageState, loaded: true };
  }

  function startLoader() {
    window.__CASIC_COMPONENTS_PROMISE__ = loadSharedComponents();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startLoader, { once: true });
  } else {
    startLoader();
  }
})();
