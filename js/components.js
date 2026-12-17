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
  // Có thể ghi đè trước khi tải script bằng window.CASIC_FLOATING_CONTACT = { zaloUrl: 'https://zalo.me/3395758010853855607' }
  const FLOATING_CONTACT_DEFAULTS = {
    // [CẤU HÌNH CHÍNH THỨC] Đường dẫn Zalo OA chính thức của CASIC
    zaloUrl: 'https://zalo.me/3395758010853855607',
    zaloFallbackPath: 'contact.html#contact-form',
    phoneDisplay: '02923 824 031',
    phoneHref: 'tel:02923824031'
  };

  // Synced fallback templates (used ONLY when Fetch API is blocked on file:// protocol)
  const FALLBACK_FLOATING_CONTACT = "<!-- ======================================================================\n     CASIC.VN — SHARED FLOATING CONTACT BUTTONS (components/floating-contact.html)\n     Component dùng chung toàn hệ thống (Zalo + Hotline Điện thoại)\n     Được nạp tự động qua js/components.js trên tất cả các trang (trừ trang lỗi/quản trị).\n     ====================================================================== -->\n<aside class=\"floating-contact\" id=\"floatingContact\" aria-label=\"Kênh liên hệ nhanh CASIC\">\n  <!-- 1. Nút Zalo (Phía trên) -->\n  <a class=\"fc-btn fc-btn--zalo\" id=\"fcZaloBtn\" href=\"https://zalo.me/3395758010853855607\"\n    target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Chat với CASIC qua Zalo\" data-fc-zalo>\n    <span class=\"fc-btn__pulse\" aria-hidden=\"true\"></span>\n    <span class=\"fc-btn__icon\" aria-hidden=\"true\">\n      <svg viewBox=\"0 0 48 48\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\" role=\"img\">\n        <path\n          d=\"M24 6C13.507 6 5 13.52 5 22.78c0 5.28 2.765 9.99 7.09 13.065-.228 2.185-1.158 4.492-2.29 5.955-.272.351.028.86.462.784 3.215-.56 6.45-1.71 8.63-3.046A21.5 21.5 0 0 0 24 39.56c10.493 0 19-7.52 19-16.78S34.493 6 24 6Z\"\n          fill=\"#FFFFFF\" />\n        <text x=\"24\" y=\"27.2\" text-anchor=\"middle\" fill=\"#0068FF\"\n          font-family=\"'Be Vietnam Pro', 'Inter', Arial, sans-serif\" font-size=\"13\" font-weight=\"800\"\n          letter-spacing=\"-0.4\">Zalo</text>\n      </svg>\n    </span>\n    <span class=\"fc-tooltip\" role=\"tooltip\">\n      <strong>Chat với CASIC qua Zalo</strong>\n    </span>\n  </a>\n\n  <!-- 2. Nút Điện thoại Hotline (Phía dưới) -->\n  <a class=\"fc-btn fc-btn--phone\" id=\"fcPhoneBtn\" href=\"tel:02923824031\"\n    title=\"Gọi hotline CASIC: 02923 824 031\" aria-label=\"Gọi hotline CASIC 02923 824 031\" data-fc-phone>\n    <span class=\"fc-btn__icon\" aria-hidden=\"true\">\n      <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\"\n        stroke-linejoin=\"round\">\n        <path\n          d=\"M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z\" />\n      </svg>\n    </span>\n    <span class=\"fc-tooltip\" role=\"tooltip\">\n      <strong>Gọi hotline CASIC</strong>\n      <span>02923 824 031</span>\n    </span>\n  </a>\n</aside>\n";
  const FALLBACK_HEADER = "<!-- ======================================================================\n     CASIC.VN — SHARED HEADER COMPONENT (components/header.html)\n     Thứ tự chuẩn (6 mục phẳng, không dropdown):\n       Trang chủ | Giới thiệu | Tin tức | Giải pháp | Về CASIC | Liên hệ\n     Cụm phải: [📅 Đặt lịch] | [👤 Tài khoản] | [🔔 Chuông thông báo]\n     ====================================================================== -->\n<header class=\"site-header\" id=\"siteHeader\">\n  <div class=\"container header__inner\">\n    <!-- Left: Official Logo -->\n    <a class=\"header__brand\" href=\"{{ROOT}}index.html\"\n      aria-label=\"CASIC — Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ\">\n      <img class=\"header__logo\" src=\"{{ROOT}}image/logo-casic.png\" alt=\"Logo CASIC — From Vision To Value\" width=\"164\"\n        height=\"38\">\n    </a>\n\n    <!-- Center: 6 Evenly-Spaced Flat Nav Links + Right: Đặt lịch | Tài khoản | Thông báo -->\n    <div class=\"header__right\">\n      <nav class=\"primary-nav\" aria-label=\"Điều hướng chính\">\n        <ul class=\"primary-nav__list\">\n          <!-- 1. TRANG CHỦ -->\n          <li class=\"primary-nav__item\">\n            <a class=\"primary-nav__link\" href=\"{{ROOT}}index.html\" data-nav=\"home\" data-home-anchor=\"#top\">Trang chủ</a>\n          </li>\n\n          <!-- 2. GIỚI THIỆU -->\n          <li class=\"primary-nav__item\">\n            <a class=\"primary-nav__link\" href=\"{{ROOT}}about.html\" data-nav=\"about\">Giới thiệu</a>\n          </li>\n\n          <!-- 3. TIN TỨC -->\n          <li class=\"primary-nav__item\">\n            <a class=\"primary-nav__link\" href=\"{{ROOT}}tin-tuc.html\" data-nav=\"news\">Tin tức</a>\n          </li>\n\n          <!-- 4. GIẢI PHÁP -->\n          <li class=\"primary-nav__item\">\n            <a class=\"primary-nav__link\" href=\"{{ROOT}}gioi-thieu-giai-phap.html\" data-nav=\"solutions\">Giải pháp</a>\n          </li>\n\n          <!-- 5. VỀ CASIC -->\n          <li class=\"primary-nav__item\">\n            <a class=\"primary-nav__link\" href=\"{{ROOT}}he-sinh-thai.html\" data-nav=\"ecosystem\">Về CASIC</a>\n          </li>\n\n          <!-- 6. LIÊN HỆ -->\n          <li class=\"primary-nav__item\">\n            <a class=\"primary-nav__link\" href=\"{{ROOT}}contact.html\" data-nav=\"contact\">Liên hệ</a>\n          </li>\n        </ul>\n      </nav>\n\n      <!-- Right Action Cluster: [📅 Đặt lịch] | [👤 Tài khoản] | [🔔 Chuông thông báo] | [☰ Mobile] -->\n      <div class=\"header__actions\">\n        <a class=\"btn header__cta header__cta-schedule\" href=\"{{ROOT}}dat-lich.html\" data-nav=\"booking\">\n          <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\" aria-hidden=\"true\">\n            <rect x=\"3\" y=\"4\" width=\"18\" height=\"18\" rx=\"2\" />\n            <line x1=\"16\" y1=\"2\" x2=\"16\" y2=\"6\" />\n            <line x1=\"8\" y1=\"2\" x2=\"8\" y2=\"6\" />\n            <line x1=\"3\" y1=\"10\" x2=\"21\" y2=\"10\" />\n          </svg>\n          <span>Đặt lịch</span>\n        </a>\n\n        <a class=\"btn header__account-cta\" href=\"{{ROOT}}tai-khoan.html?mode=login\" data-nav=\"account\"\n          aria-label=\"Tài khoản CASIC — Đăng nhập hoặc Đăng ký\">\n          <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\" stroke-linecap=\"round\"\n            stroke-linejoin=\"round\" aria-hidden=\"true\">\n            <path d=\"M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2\" />\n            <circle cx=\"12\" cy=\"7\" r=\"4\" />\n          </svg>\n          <span>Tài khoản</span>\n        </a>\n\n        <div class=\"notif-wrap\" id=\"notifWrap\">\n          <button type=\"button\" class=\"notif-btn\" id=\"notifToggle\" aria-label=\"Thông báo (5 chưa đọc)\"\n            aria-expanded=\"false\" aria-haspopup=\"true\" aria-controls=\"notifPanel\">\n            <svg class=\"notif-btn__svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"\n              stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\">\n              <path d=\"M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9\" />\n              <path d=\"M10.3 21a1.94 1.94 0 0 0 3.4 0\" />\n            </svg>\n            <span class=\"notif-ping\" id=\"notifPing\" aria-hidden=\"true\"></span>\n            <span class=\"notif-badge\" id=\"notifBadge\">5</span>\n            <span class=\"notif-tooltip\" role=\"tooltip\">Thông báo</span>\n          </button>\n\n          <div class=\"notif-backdrop\" id=\"notifBackdrop\" aria-hidden=\"true\"></div>\n\n          <div class=\"notif-panel\" id=\"notifPanel\" role=\"region\" aria-label=\"Trung tâm thông báo CASIC\">\n            <span class=\"notif-panel__handle\" aria-hidden=\"true\"></span>\n\n            <!-- A. Fixed Header -->\n            <div class=\"notif-panel__head\">\n              <div class=\"notif-panel__head-left\">\n                <div class=\"notif-panel__title-group\">\n                  <span class=\"notif-panel__title\">Thông báo</span>\n                  <span class=\"notif-head-badge\" id=\"notifHeadCount\">5 mới</span>\n                </div>\n                <p class=\"notif-panel__subtitle\">Cập nhật mới nhất từ CASIC</p>\n              </div>\n\n              <div class=\"notif-panel__head-right\">\n                <button type=\"button\" class=\"notif-panel__mark\" id=\"notifMarkAll\" title=\"Đánh dấu tất cả đã đọc\">\n                  <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\"\n                    stroke-linejoin=\"round\" aria-hidden=\"true\">\n                    <path d=\"M18 6 7 17l-5-5\" />\n                    <path d=\"m22 10-7.5 7.5L13 16\" />\n                  </svg>\n                  <span>Đánh dấu tất cả đã đọc</span>\n                </button>\n                <button type=\"button\" class=\"notif-panel__close\" id=\"notifMobileClose\" aria-label=\"Đóng thông báo\">\n                  <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" aria-hidden=\"true\">\n                    <line x1=\"18\" y1=\"6\" x2=\"6\" y2=\"18\" />\n                    <line x1=\"6\" y1=\"6\" x2=\"18\" y2=\"18\" />\n                  </svg>\n                </button>\n              </div>\n            </div>\n\n            <!-- B. Fixed Filter Tabs -->\n            <div class=\"notif-panel__tabs\" role=\"group\" aria-label=\"Lọc nhanh thông báo\">\n              <button type=\"button\" class=\"notif-tab is-active\" data-notif-filter=\"all\" aria-pressed=\"true\">\n                <span>Tất cả</span>\n                <span class=\"notif-tab__count\" id=\"notifAllCount\">13</span>\n              </button>\n              <button type=\"button\" class=\"notif-tab\" data-notif-filter=\"unread\" aria-pressed=\"false\">\n                <span>Chưa đọc</span>\n                <span class=\"notif-tab__count\" id=\"notifUnreadCount\">5</span>\n              </button>\n            </div>\n\n            <!-- C. Scrollable List Body -->\n            <div class=\"notif-panel__list\" id=\"notifList\" aria-live=\"polite\"></div>\n\n            <!-- D. Fixed Footer CTA (Always Visible) -->\n            <div class=\"notif-panel__foot\">\n              <a class=\"notif-panel__all-btn\" id=\"notifViewAll\" href=\"{{ROOT}}thong-bao.html\">\n                <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\" stroke-linecap=\"round\"\n                  stroke-linejoin=\"round\" aria-hidden=\"true\">\n                  <path d=\"M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9\" />\n                  <path d=\"M10.3 21a1.94 1.94 0 0 0 3.4 0\" />\n                </svg>\n                <span>Xem tất cả thông báo</span>\n                <svg class=\"notif-all-btn__arrow\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\"\n                  stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\">\n                  <path d=\"M5 12h14\" />\n                  <path d=\"m12 5 7 7-7 7\" />\n                </svg>\n              </a>\n            </div>\n          </div>\n        </div>\n\n        <button type=\"button\" class=\"hamburger-btn\" id=\"openMobileMenu\" aria-label=\"Mở menu điều hướng\"\n          aria-expanded=\"false\" aria-controls=\"mobileDrawer\">\n          <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\">\n            <line x1=\"3\" y1=\"6\" x2=\"21\" y2=\"6\" />\n            <line x1=\"3\" y1=\"12\" x2=\"21\" y2=\"12\" />\n            <line x1=\"3\" y1=\"18\" x2=\"21\" y2=\"18\" />\n          </svg>\n        </button>\n      </div>\n    </div>\n  </div>\n</header>\n\n<!-- Mobile Navigation Drawer -->\n<div class=\"drawer-backdrop\" id=\"drawerBackdrop\" aria-hidden=\"true\"></div>\n<aside class=\"mobile-drawer\" id=\"mobileDrawer\" aria-label=\"Menu di động\">\n  <div class=\"mobile-drawer__head\">\n    <a href=\"{{ROOT}}index.html\" aria-label=\"CASIC.VN\" style=\"display:inline-flex;align-items:center;\">\n      <img class=\"mobile-drawer__logo\" src=\"{{ROOT}}image/logo-casic.png\" alt=\"CASIC Logo\">\n    </a>\n    <button type=\"button\" class=\"icon-btn\" id=\"closeMobileMenu\" aria-label=\"Đóng menu\">\n      <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\">\n        <line x1=\"18\" y1=\"6\" x2=\"6\" y2=\"18\" />\n        <line x1=\"6\" y1=\"6\" x2=\"18\" y2=\"18\" />\n      </svg>\n    </button>\n  </div>\n  <div class=\"mobile-drawer__body\">\n    <div class=\"m-acc__item\">\n      <a class=\"m-acc__direct\" href=\"{{ROOT}}index.html\" data-mobile-nav=\"home\" data-home-anchor=\"#top\">Trang chủ</a>\n    </div>\n    <div class=\"m-acc__item\">\n      <a class=\"m-acc__direct\" href=\"{{ROOT}}about.html\" data-mobile-nav=\"about\">Giới thiệu</a>\n    </div>\n    <div class=\"m-acc__item\">\n      <a class=\"m-acc__direct\" href=\"{{ROOT}}tin-tuc.html\" data-mobile-nav=\"news\">Tin tức</a>\n    </div>\n    <div class=\"m-acc__item\">\n      <a class=\"m-acc__direct\" href=\"{{ROOT}}gioi-thieu-giai-phap.html\" data-mobile-nav=\"solutions\">Giải pháp</a>\n    </div>\n    <div class=\"m-acc__item\">\n      <a class=\"m-acc__direct\" href=\"{{ROOT}}he-sinh-thai.html\" data-mobile-nav=\"ecosystem\">Về CASIC</a>\n    </div>\n    <div class=\"m-acc__item\">\n      <a class=\"m-acc__direct\" href=\"{{ROOT}}contact.html\" data-mobile-nav=\"contact\">Liên hệ</a>\n    </div>\n  </div>\n  <div class=\"mobile-drawer__foot\">\n    <a class=\"btn mobile-drawer__account-btn\" href=\"{{ROOT}}tai-khoan.html?mode=login\">\n      <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\" stroke-linecap=\"round\"\n        stroke-linejoin=\"round\" aria-hidden=\"true\">\n        <path d=\"M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2\" />\n        <circle cx=\"12\" cy=\"7\" r=\"4\" />\n      </svg>\n      <span>Tài khoản</span>\n    </a>\n    <a class=\"btn header__cta-schedule\" href=\"{{ROOT}}dat-lich.html\">Đặt lịch</a>\n    <div class=\"mobile-drawer__contact\">\n      <a href=\"tel:02923824031\" title=\"Gọi hotline CASIC: 02923 824 031\">Hotline: 02923 824 031</a>\n      <a href=\"mailto:casic@cantho.gov.vn\">casic@cantho.gov.vn</a>\n    </div>\n  </div>\n</aside>\n";
  const FALLBACK_FOOTER = "<!-- ======================================================================\n     CASIC.VN — SHARED FOOTER COMPONENT (Multi-Location 05-Hub Headquarters)\n     Loaded via js/components.js (Fetch API). Paths use {{ROOT}} token.\n     ====================================================================== -->\n<footer class=\"site-footer\" id=\"footer-contact\">\n  <div class=\"container\">\n    <!-- KHU VỰC A: FOOTER INFORMATION -->\n    <div class=\"footer__grid\">\n      <!-- Cột 1: Logo + Tên đơn vị + Mô tả ngắn -->\n      <div>\n        <a class=\"footer__logo-wrap\" href=\"{{ROOT}}about.html\"\n          aria-label=\"Giới thiệu CASIC — Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ\">\n          <img class=\"footer__logo\" src=\"{{ROOT}}image/logo-casic.png\" alt=\"Logo CASIC — From Vision To Value\">\n        </a>\n        <div class=\"footer__unit-name\">Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ</div>\n        <p class=\"footer__about\">\n          Đơn vị sự nghiệp công lập trực thuộc Sở Khoa học và Công nghệ TP. Cần Thơ — Đầu mối kết nối khoa học công nghệ,\n          khởi nghiệp và đổi mới sáng tạo vùng Đồng bằng sông Cửu Long.\n        </p>\n      </div>\n\n      <!-- Cột 2: Giới thiệu -->\n      <div>\n        <h3 class=\"footer__title\">Giới thiệu</h3>\n        <ul class=\"footer__links\">\n          <li><a href=\"{{ROOT}}about.html#tong-quan\">Tổng quan về CASIC</a></li>\n          <li><a href=\"{{ROOT}}about.html#hanh-trinh-phat-trien\">Hành trình phát triển</a></li>\n          <li><a href=\"{{ROOT}}about.html#doi-ngu-nhan-su\">Đội ngũ nhân sự</a></li>\n          <li><a href=\"{{ROOT}}contact.html\">Kết nối &amp; Hợp tác</a></li>\n        </ul>\n      </div>\n\n      <!-- Cột 3: Liên kết nhanh -->\n      <div>\n        <h3 class=\"footer__title\">Liên kết nhanh</h3>\n        <ul class=\"footer__links\">\n          <li><a href=\"{{ROOT}}tin-tuc.html\">Tin tức</a></li>\n          <li><a href=\"{{ROOT}}gioi-thieu-giai-phap.html\">Giải pháp</a></li>\n          <li><a href=\"{{ROOT}}he-sinh-thai.html\">Về CASIC</a></li>\n          <li><a href=\"{{ROOT}}dat-lich.html\">Đặt lịch</a></li>\n        </ul>\n      </div>\n\n      <!-- Cột 4: Thông tin liên hệ chính thức -->\n      <div>\n        <h3 class=\"footer__title\">Thông tin liên hệ</h3>\n        <div class=\"footer__contacts\">\n          <div class=\"footer__contact-item\">\n            <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" aria-hidden=\"true\">\n              <path d=\"M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z\" />\n              <circle cx=\"12\" cy=\"10\" r=\"3\" />\n            </svg>\n            <span>118/3 Trần Phú, P. Cái Khế, TP. Cần Thơ (Trụ sở chính)</span>\n          </div>\n          <a class=\"footer__contact-item\" href=\"tel:02923824031\" title=\"Gọi hotline CASIC: 02923 824 031\"\n            aria-label=\"Gọi hotline CASIC 02923 824 031\">\n            <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" aria-hidden=\"true\">\n              <path\n                d=\"M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z\" />\n            </svg>\n            <span>02923 824 031</span>\n          </a>\n          <div class=\"footer__contact-item\">\n            <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" aria-hidden=\"true\">\n              <rect width=\"20\" height=\"16\" x=\"2\" y=\"4\" rx=\"2\" />\n              <path d=\"m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7\" />\n            </svg>\n            <a href=\"mailto:casic@cantho.gov.vn\">casic@cantho.gov.vn</a>\n          </div>\n        </div>\n        <div class=\"footer__socials\">\n          <a class=\"footer__social\" href=\"https://www.facebook.com/dmstcantho/?locale=vi_VN\" target=\"_blank\"\n            rel=\"noopener noreferrer\" aria-label=\"Fanpage Facebook CASIC\" title=\"Fanpage Facebook CASIC\">\n            <svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"currentColor\">\n              <path\n                d=\"M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z\" />\n            </svg>\n          </a>\n          <a class=\"footer__social\" href=\"https://www.youtube.com/@thongtinkhcnphong1464\" target=\"_blank\"\n            rel=\"noopener noreferrer\" aria-label=\"Kênh YouTube CASIC\" title=\"Kênh YouTube CASIC\">\n            <svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"currentColor\">\n              <path\n                d=\"M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.38.56A3.02 3.02 0 0 0 .5 6.2 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.8 3.02 3.02 0 0 0 2.12 2.14c1.88.56 9.38.56 9.38.56s7.5 0 9.38-.56a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.8zM9.6 15.6V8.4l6.25 3.6-6.25 3.6z\" />\n            </svg>\n          </a>\n          <a class=\"footer__social\" href=\"https://zalo.me/3395758010853855607\" target=\"_blank\"\n            rel=\"noopener noreferrer\" aria-label=\"Zalo chính thức CASIC\" title=\"Zalo chính thức CASIC\">\n            <svg width=\"18\" height=\"18\" viewBox=\"0 0 48 48\" fill=\"none\" aria-hidden=\"true\">\n              <path\n                d=\"M24 6C13.507 6 5 13.52 5 22.78c0 5.28 2.765 9.99 7.09 13.065-.228 2.185-1.158 4.492-2.29 5.955-.272.351.028.86.462.784 3.215-.56 6.45-1.71 8.63-3.046A21.5 21.5 0 0 0 24 39.56c10.493 0 19-7.52 19-16.78S34.493 6 24 6Z\"\n                fill=\"currentColor\" />\n              <text x=\"24\" y=\"27.2\" text-anchor=\"middle\" fill=\"#0B2A4A\"\n                font-family=\"'Be Vietnam Pro', 'Inter', Arial, sans-serif\" font-size=\"13\" font-weight=\"800\"\n                letter-spacing=\"-0.4\">Zalo</text>\n            </svg>\n          </a>\n          <a class=\"footer__social\" href=\"{{ROOT}}contact.html#section-locations\"\n            data-contact-anchor=\"#section-locations\" aria-label=\"Bản đồ 5 cơ sở CASIC\" title=\"Xem bản đồ 5 cơ sở\">\n            <svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\">\n              <path d=\"M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z\" />\n              <circle cx=\"12\" cy=\"10\" r=\"3\" />\n            </svg>\n          </a>\n        </div>\n      </div>\n    </div>\n\n    <!-- KHU VỰC B: HỆ THỐNG 05 CƠ SỞ CASIC -->\n    <div class=\"footer-locations\" aria-labelledby=\"footerLocationsHeading\">\n      <div class=\"footer-locations__head\">\n        <div class=\"footer-locations__heading-group\">\n          <h3 class=\"footer-locations__title\" id=\"footerLocationsHeading\">HỆ THỐNG 05 CƠ SỞ CASIC</h3>\n          <p class=\"footer-locations__subtitle\">Mạng lưới cơ sở hoạt động và kết nối đổi mới sáng tạo tại Cần Thơ.</p>\n        </div>\n        <a class=\"footer-locations__map-link\" href=\"{{ROOT}}contact.html#section-locations\"\n          data-contact-anchor=\"#section-locations\">\n          <span>Xem bản đồ chỉ đường</span>\n          <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" aria-hidden=\"true\">\n            <path d=\"M5 12h14\" />\n            <path d=\"m12 5 7 7-7 7\" />\n          </svg>\n        </a>\n      </div>\n\n      <div class=\"footer-locations__grid\">\n        <a class=\"footer-loc-card\" href=\"{{ROOT}}contact.html?hub=1#section-locations\" data-hub-card=\"1\"\n          aria-label=\"01. CASIC HUB — 29 Cách Mạng Tháng Tám, P. Ninh Kiều, TP. Cần Thơ\">\n          <div class=\"footer-loc-card__top\">\n            <span class=\"footer-loc-card__num\">01</span>\n            <span class=\"footer-loc-card__pin\" aria-hidden=\"true\">\n              <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\">\n                <path d=\"M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z\" />\n                <circle cx=\"12\" cy=\"10\" r=\"3\" />\n              </svg>\n            </span>\n          </div>\n          <h4 class=\"footer-loc-card__name\">CASIC HUB</h4>\n          <p class=\"footer-loc-card__addr\">29 Cách Mạng Tháng Tám, P. Ninh Kiều, TP. Cần Thơ.</p>\n        </a>\n\n        <a class=\"footer-loc-card\" href=\"{{ROOT}}contact.html?hub=2#section-locations\" data-hub-card=\"2\"\n          aria-label=\"02. CASIC COWORKING SPACE — 118/3 Trần Phú, P. Cái Khế, TP. Cần Thơ\">\n          <div class=\"footer-loc-card__top\">\n            <span class=\"footer-loc-card__num\">02</span>\n            <span class=\"footer-loc-card__pin\" aria-hidden=\"true\">\n              <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\">\n                <path d=\"M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z\" />\n                <circle cx=\"12\" cy=\"10\" r=\"3\" />\n              </svg>\n            </span>\n          </div>\n          <h4 class=\"footer-loc-card__name\">CASIC COWORKING SPACE</h4>\n          <p class=\"footer-loc-card__addr\">118/3 Trần Phú, P. Cái Khế, TP. Cần Thơ.</p>\n        </a>\n\n        <a class=\"footer-loc-card\" href=\"{{ROOT}}contact.html?hub=3#section-locations\" data-hub-card=\"3\"\n          aria-label=\"03. CASIC SERVICES HUB — 07 Điện Biên Phủ, P. Vị Tân, TP. Cần Thơ\">\n          <div class=\"footer-loc-card__top\">\n            <span class=\"footer-loc-card__num\">03</span>\n            <span class=\"footer-loc-card__pin\" aria-hidden=\"true\">\n              <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\">\n                <path d=\"M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z\" />\n                <circle cx=\"12\" cy=\"10\" r=\"3\" />\n              </svg>\n            </span>\n          </div>\n          <h4 class=\"footer-loc-card__name\">CASIC SERVICES HUB</h4>\n          <p class=\"footer-loc-card__addr\">07 Điện Biên Phủ, P. Vị Tân, TP. Cần Thơ.</p>\n        </a>\n\n        <a class=\"footer-loc-card\" href=\"{{ROOT}}contact.html?hub=4#section-locations\" data-hub-card=\"4\"\n          aria-label=\"04. CASIC LOCAL HUB — 217 Trần Bình Trọng, P. Phú Lợi, TP. Cần Thơ\">\n          <div class=\"footer-loc-card__top\">\n            <span class=\"footer-loc-card__num\">04</span>\n            <span class=\"footer-loc-card__pin\" aria-hidden=\"true\">\n              <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\">\n                <path d=\"M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z\" />\n                <circle cx=\"12\" cy=\"10\" r=\"3\" />\n              </svg>\n            </span>\n          </div>\n          <h4 class=\"footer-loc-card__name\">CASIC LOCAL HUB</h4>\n          <p class=\"footer-loc-card__addr\">217 Trần Bình Trọng, P. Phú Lợi, TP. Cần Thơ.</p>\n        </a>\n\n        <a class=\"footer-loc-card\" href=\"{{ROOT}}contact.html?hub=5#section-locations\" data-hub-card=\"5\"\n          aria-label=\"05. CASIC COMPLEX HUB — Đường Nguyễn Huệ, phường Vị Tân, TP. Cần Thơ\">\n          <div class=\"footer-loc-card__top\">\n            <span class=\"footer-loc-card__num\">05</span>\n            <span class=\"footer-loc-card__pin\" aria-hidden=\"true\">\n              <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\">\n                <path d=\"M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z\" />\n                <circle cx=\"12\" cy=\"10\" r=\"3\" />\n              </svg>\n            </span>\n          </div>\n          <h4 class=\"footer-loc-card__name\">CASIC COMPLEX HUB</h4>\n          <p class=\"footer-loc-card__addr\">Đường Nguyễn Huệ, phường Vị Tân, TP. Cần Thơ.</p>\n        </a>\n      </div>\n    </div>\n\n    <!-- KHU VỰC COPYRIGHT -->\n    <div class=\"footer__bottom\">\n      <div>© 2026 CASIC – Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ.</div>\n      <div class=\"footer__legal\">\n        <a href=\"#/chinh-sach-bao-mat\" data-route=\"/chinh-sach-bao-mat\">Chính sách bảo mật</a>\n        <a href=\"#/dieu-khoan-su-dung\" data-route=\"/dieu-khoan-su-dung\">Điều khoản sử dụng</a>\n      </div>\n    </div>\n  </div>\n</footer>\n\n<!-- Route Preview Modal (No Dead Links) -->\n<div class=\"modal\" id=\"routeModal\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"routeModalTitle\" aria-hidden=\"true\">\n  <div class=\"modal__dialog\">\n    <div class=\"modal__header\">\n      <h2 class=\"modal__title\" id=\"routeModalTitle\">Thông tin trang con</h2>\n      <button type=\"button\" class=\"icon-btn\" data-close-modal aria-label=\"Đóng cửa sổ\">\n        <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\">\n          <line x1=\"18\" y1=\"6\" x2=\"6\" y2=\"18\" />\n          <line x1=\"6\" y1=\"6\" x2=\"18\" y2=\"18\" />\n        </svg>\n      </button>\n    </div>\n    <div class=\"modal__body\" id=\"routeModalBody\"></div>\n  </div>\n</div>\n\n<!-- Back To Top -->\n<button type=\"button\" class=\"back-to-top\" id=\"backToTop\" aria-label=\"Cuộn lên đầu trang\">\n  <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\"\n    stroke-linejoin=\"round\">\n    <path d=\"m18 15-6-6-6 6\" />\n  </svg>\n</button>\n";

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
      return { navKey: 'solutions', aboutSubKey: null, isAboutRoot: false, isConsulting: true };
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
    if (path.endsWith('/about.html') || path === '/about' || path.endsWith('/nhan-su.html') || path === '/nhan-su') {
      return { navKey: 'about', aboutSubKey: null, isAboutRoot: true, isConsulting: false };
    }
    if (path.endsWith('/contact.html') || path === '/contact') {
      return { navKey: 'contact', aboutSubKey: null, isAboutRoot: false, isConsulting: false };
    }
    if (
      path.endsWith('/tin-tuc.html') ||
      path === '/tin-tuc' ||
      path.includes('/tintuc/') ||
      path.includes('/su-kien/') ||
      path.endsWith('/su-kien.html') ||
      path.endsWith('/dang-ky-su-kien.html') ||
      path === '/dang-ky-su-kien' ||
      path.endsWith('/dang-ky-thanh-cong.html')
    ) {
      return { navKey: 'news', aboutSubKey: null, isAboutRoot: false, isConsulting: false };
    }
    if (
      path.endsWith('/gioi-thieu-giai-phap.html') ||
      path === '/gioi-thieu-giai-phap' ||
      path.endsWith('/chi-tiet-giai-phap.html') ||
      path === '/chi-tiet-giai-phap' ||
      path.endsWith('/in-services.html')
    ) {
      return { navKey: 'solutions', aboutSubKey: null, isAboutRoot: false, isConsulting: false };
    }
    if (path.endsWith('/tu-van-giai-phap.html') || path === '/tu-van-giai-phap' || path.endsWith('/services.html')) {
      return { navKey: 'solutions', aboutSubKey: null, isAboutRoot: false, isConsulting: true };
    }
    if (
      path.endsWith('/he-sinh-thai.html') ||
      path === '/he-sinh-thai' ||
      path.endsWith('/chi-tiet-co-so.html') ||
      path === '/chi-tiet-co-so'
    ) {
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
      path.endsWith('/tai-khoan.html') ||
      path === '/tai-khoan' ||
      path.endsWith('/ho-so.html') ||
      path === '/ho-so'
    ) {
      return { navKey: 'account', aboutSubKey: null, isAboutRoot: false, isConsulting: false };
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
      path.endsWith('/dat-lich-thanh-cong.html') ||
      path === '/dat-lich-thanh-cong' ||
      path.endsWith('/dat-phong.html') ||
      path === '/dat-phong' ||
      path.endsWith('/chi-tiet-phong.html') ||
      path === '/chi-tiet-phong' ||
      path.endsWith('/dang-ky-dat-phong.html') ||
      path === '/dang-ky-dat-phong' ||
      path.endsWith('/dat-cho.html') ||
      path === '/dat-cho' ||
      path.endsWith('/dat-lich-tu-van.html') ||
      path === '/dat-lich-tu-van' ||
      path.endsWith('/xac-nhan-dat-lich.html') ||
      path === '/xac-nhan-dat-lich' ||
      path.endsWith('/tra-cuu-dat-lich.html') ||
      path === '/tra-cuu-dat-lich' ||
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
      const freshUrl = url + sep + '_v=20261213d_' + Date.now();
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
          !html.includes('notifAllCount') ||
          !html.includes('notifBackdrop') ||
          !html.includes('href="{{ROOT}}about.html" data-nav="about"') ||
          !html.includes('tin-tuc.html') ||
          !html.includes('href="{{ROOT}}gioi-thieu-giai-phap.html" data-nav="solutions"') ||
          !html.includes('he-sinh-thai.html') ||
          !html.includes('data-nav="ecosystem">Về CASIC</a>') ||
          !html.includes('header__account-cta') ||
          html.includes('header__account-menu') ||
          html.includes('data-dropdown=') ||
          !html.includes('<span>Đặt lịch</span>') ||
          html.includes('Đặt lịch làm việc') ||
          html.includes('dropdown-menu--solutions') ||
          html.includes('data-mobile-group="solutions"') ||
          html.includes('data-subpage="ve-casic"') ||
          html.includes('mega-menu--services'))
      ) {
        console.warn('[CASIC Components] Phát hiện header.html cũ từ cache, tự động dùng bản mới đồng bộ.');
        return fallbackHtml;
      }
      if (
        componentName === 'Footer' &&
        (!html.includes('about.html#tong-quan') ||
          !html.includes('class="footer__logo-wrap" href="{{ROOT}}about.html"') ||
          !html.includes('Liên kết nhanh') ||
          !html.includes('he-sinh-thai.html') ||
          !html.includes('tin-tuc.html') ||
          html.includes('tu-van-giai-phap.html') ||
          !html.includes('footer-locations') ||
          !html.includes('CASIC COMPLEX HUB') ||
          html.includes('Đặt lịch làm việc'))
      ) {
        console.warn('[CASIC Components] Phát hiện footer.html cũ hoặc thiếu 5 cơ sở, tự động dùng bản mới đồng bộ.');
        return fallbackHtml;
      }
      if (
        componentName === 'FloatingContact' &&
        (!html.includes('floatingContact') || !html.includes('fc-btn--zalo') || !html.includes('fc-btn--phone') || !html.includes('3395758010853855607'))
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
    const notificationWrap = container.querySelector('#notifWrap');
    if (notificationWrap) notificationWrap.hidden = true;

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

    if (pageState.navKey === 'solutions' && !pageState.isConsulting) {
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
      const solGroup = container.querySelector('.m-acc__item[data-mobile-group="solutions"]');
      const solTrigger = container.querySelector('.m-acc__trigger[data-mobile-nav="solutions"]');
      if (solGroup) solGroup.classList.add('is-open');
      if (solTrigger) {
        solTrigger.setAttribute('aria-expanded', 'true');
        solTrigger.classList.add('is-active-mobile');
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

  function applyAdminLiveFooterAndSettings(rootPath, pageState) {
    var db = null;
    try {
      var raw = window.localStorage.getItem('casic_admin_db_v1');
      if (raw) db = JSON.parse(raw);
    } catch (_) {}
    if (!db || typeof db !== 'object') return;

    var s = db.settings || {};
    var footerEl = document.getElementById('footer-contact');
    if (footerEl) {
      if (s.casicName) {
        var unitEl = footerEl.querySelector('.footer__unit-name');
        if (unitEl) unitEl.textContent = s.casicName;
      }
      if (s.headquarters) {
        var addrSpan = footerEl.querySelector('.footer__contacts .footer__contact-item:first-child span');
        if (addrSpan) addrSpan.textContent = s.headquarters;
      }
      if (s.hotline) {
        var cleanTel = 'tel:' + String(s.hotline).replace(/[^\d+]/g, '');
        var telLink = footerEl.querySelector('a.footer__contact-item[href^="tel:"]');
        if (telLink) {
          telLink.setAttribute('href', cleanTel);
          telLink.setAttribute('title', 'Gọi hotline CASIC: ' + s.hotline);
          telLink.setAttribute('aria-label', 'Gọi hotline CASIC ' + s.hotline);
          var telSpan = telLink.querySelector('span');
          if (telSpan) telSpan.textContent = s.hotline;
        }
      }
      if (s.email) {
        var mailLink = footerEl.querySelector('a[href^="mailto:"]');
        if (mailLink) {
          mailLink.setAttribute('href', 'mailto:' + s.email);
          mailLink.textContent = s.email;
        }
      }

      // Sync Footer Facilities grid dynamically when Admin edits/adds/hides facilities
      if (Array.isArray(db.facilities) && db.facilities.length) {
        var activeFacs = db.facilities.filter(function (f) {
          return f && String(f.status || 'active').toLowerCase() === 'active';
        });
        var locTitle = footerEl.querySelector('#footerLocationsHeading');
        if (locTitle && activeFacs.length) {
          locTitle.textContent = 'HỆ THỐNG ' + String(activeFacs.length).padStart(2, '0') + ' CƠ SỞ CASIC';
        }
        var locGrid = footerEl.querySelector('.footer-locations__grid');
        if (locGrid && activeFacs.length) {
          var isContact = pageState && pageState.navKey === 'contact';
          var esc = function (str) {
            return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
          };
          locGrid.innerHTML = activeFacs.map(function (f, idx) {
            var numStr = String(idx + 1).padStart(2, '0');
            var hubNum = f.hubNumber || (idx + 1);
            var href = isContact ? '#section-locations' : (rootPath + 'chi-tiet-co-so.html?id=' + encodeURIComponent(f.id));
            return (
              '<a class="footer-loc-card" href="' + esc(href) + '" data-hub-card="' + hubNum + '"' +
              (isContact ? (' data-select-hub="' + hubNum + '"') : '') +
              ' aria-label="' + numStr + '. ' + esc(f.name) + ' — ' + esc(f.address) + '">' +
                '<div class="footer-loc-card__top">' +
                  '<span class="footer-loc-card__num">' + numStr + '</span>' +
                  '<span class="footer-loc-card__pin" aria-hidden="true">' +
                    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
                      '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />' +
                      '<circle cx="12" cy="10" r="3" />' +
                    '</svg>' +
                  '</span>' +
                '</div>' +
                '<h4 class="footer-loc-card__name">' + esc(String(f.name || '').toUpperCase()) + '</h4>' +
                '<p class="footer-loc-card__addr">' + esc(f.address) + '</p>' +
              '</a>'
            );
          }).join('');
        }
      }
    }

    // Sync Floating Hotline & Mobile Drawer Contact
    if (s.hotline) {
      var cleanTelFc = 'tel:' + String(s.hotline).replace(/[^\d+]/g, '');
      var phoneBtn = document.querySelector('#floatingContact [data-fc-phone]');
      if (phoneBtn) {
        phoneBtn.setAttribute('href', cleanTelFc);
        phoneBtn.setAttribute('title', 'Gọi hotline CASIC: ' + s.hotline);
        phoneBtn.setAttribute('aria-label', 'Gọi hotline CASIC ' + s.hotline);
        var fcSpan = phoneBtn.querySelector('.fc-tooltip span');
        if (fcSpan) fcSpan.textContent = s.hotline;
      }
      var mobTel = document.querySelector('#mobileDrawer .mobile-drawer__contact a[href^="tel:"]');
      if (mobTel) {
        mobTel.setAttribute('href', cleanTelFc);
        mobTel.textContent = 'Hotline: ' + s.hotline;
      }
    }
    if (s.email) {
      var mobMail = document.querySelector('#mobileDrawer .mobile-drawer__contact a[href^="mailto:"]');
      if (mobMail) {
        mobMail.setAttribute('href', 'mailto:' + s.email);
        mobMail.textContent = s.email;
      }
    }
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
      phoneBtn.setAttribute('title', 'Gọi hotline CASIC: ' + cfg.phoneDisplay);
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

  async function ensureAuthHeaderReady(rootPath) {
    ensureExternalStylesheet(rootPath + 'css/auth-header.css?v=20261213o');
    if (!window.CASIC_DEMO_ACCOUNTS_SEED) {
      await ensureExternalScript(rootPath + 'js/auth-demo-data.js?v=20261213m');
    }
    if (!window.CASIC_AUTH_SESSION) {
      await ensureExternalScript(rootPath + 'js/auth-session.js?v=20261213m');
    }
    if (window.CASIC_AUTH_SESSION && typeof window.CASIC_AUTH_SESSION.mountHeader === 'function') {
      window.CASIC_AUTH_SESSION.mountHeader(rootPath);
    }
  }

  async function ensureNotificationHeaderReady(rootPath) {
    ensureExternalStylesheet(rootPath + 'css/notif-popup.css?v=20261127a');
    if (!window.CASIC_MEDIA_STORE) {
      await ensureExternalScript(rootPath + 'js/media-store.js?v=20261215b');
    }
    if (!window.CASIC_STORAGE_SERVICE) {
      await ensureExternalScript(rootPath + 'assets/js/data/storage-service.js?v=20261215b');
    }
    if (!window.CASIC_DATA_STORE) {
      await ensureExternalScript(rootPath + 'assets/js/data/data-store.js?v=20261215b');
    }
    if (!window.CASIC_NOTIFICATION_STORE) {
      await ensureExternalScript(rootPath + 'assets/js/data/notification-store.js?v=20261215b');
    }
    if (!window.CASIC_NOTIFICATIONS_API) {
      await ensureExternalScript(rootPath + 'js/notifications-data.js?v=20261215b');
    }
    if (!window.CASIC_INIT_NOTIFICATIONS_HEADER) {
      await ensureExternalScript(rootPath + 'js/notifications-header.js?v=20261127a');
    }
    if (typeof window.CASIC_INIT_NOTIFICATIONS_HEADER === 'function') {
      window.CASIC_INIT_NOTIFICATIONS_HEADER(rootPath);
    }
    await ensureAuthHeaderReady(rootPath);
    // Load global flat Event Registration Page router (zero modal popup)
    if (!window.__CASIC_EVENT_MODAL_INIT__) {
      await ensureExternalScript(rootPath + 'js/event-register-modal.js?v=20261202c');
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

    applyAdminLiveFooterAndSettings(rootPath, pageState);
    if (!window.__CASIC_FOOTER_SYNC_BOUND__) {
      window.__CASIC_FOOTER_SYNC_BOUND__ = true;
      window.addEventListener('storage', function (e) {
        if (e && e.key === 'casic_admin_db_v1') {
          applyAdminLiveFooterAndSettings(rootPath, pageState);
        }
      });
      window.addEventListener('casic:data:changed', function (e) {
        var col = e && e.detail ? e.detail.collection : '*';
        if (col === '*' || col === 'settings' || col === 'facilities') {
          applyAdminLiveFooterAndSettings(rootPath, pageState);
        }
      });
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
