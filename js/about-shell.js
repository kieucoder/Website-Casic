/* ==========================================================================
   CASIC.VN — About Subpages Internal Navigation & Cross-Explore Helper
   Header & Footer are now loaded universally via js/components.js (Fetch API).
   This module mounts only the About-section sticky subnav bar & explore band.
   ========================================================================== */

(function () {
  'use strict';

  const body = document.body;
  const activeKey = body ? (body.getAttribute('data-about-page') || 've-casic') : 've-casic';

  const ABOUT_PAGES = [
    { key: 've-casic', label: 'Về CASIC', href: 've-casic.html', desc: 'Tổng quan 39 năm, vai trò & dấu ấn CASIC' },
    { key: 'su-menh-tam-nhin', label: 'Sứ mệnh – Tầm nhìn', href: 'su-menh-tam-nhin.html', desc: 'Sứ mệnh, tầm nhìn 2031–2035 & giá trị cốt lõi' },
    { key: 'lich-su-phat-trien', label: 'Lịch sử phát triển', href: 'lich-su-phat-trien.html', desc: '4 giai đoạn & 7 cột mốc hình thành 1987–2035' },
    { key: 'chuc-nang-nhiem-vu', label: 'Chức năng – Nhiệm vụ', href: 'chuc-nang-nhiem-vu.html', desc: '4 nhóm chức năng & nhiệm vụ chuyên môn trọng tâm' },
    { key: 'doi-ngu-nhan-su', label: 'Đội ngũ nhân sự', href: 'doi-ngu-nhan-su.html', desc: 'Lãnh đạo, cán bộ chuyên môn & mạng lưới cố vấn' }
  ];

  /* Sticky Internal Navigation Bar Across All 5 About Subpages */
  const subnavMount = document.getElementById('casicSubnavMount');
  if (subnavMount) {
    const navLinks = ABOUT_PAGES.map(function (p) {
      const active = p.key === activeKey;
      return (
        '<a class="about-subnav__link' + (active ? ' is-active' : '') + '" href="' + p.href + '"' +
        (active ? ' aria-current="page"' : '') + '>' + p.label + '</a>'
      );
    }).join('');

    subnavMount.outerHTML =
      '<div class="about-subbar" role="navigation" aria-label="Điều hướng nội bộ mục Giới thiệu CASIC">' +
      '  <div class="container about-subbar__inner">' +
      '    <div class="about-subnav">' + navLinks + '</div>' +
      '  </div>' +
      '</div>';
  }

  /* Cross-Navigation Explore Other About Pages Band */
  const exploreMount = document.getElementById('casicAboutExploreMount');
  if (exploreMount) {
    const others = ABOUT_PAGES.filter(function (p) { return p.key !== activeKey; }).slice(0, 3);
    const cards = others.map(function (p) {
      return (
        '<a class="sp-next-card" href="' + p.href + '">' +
        '  <strong>' + p.label + ' →</strong>' +
        '  <span>' + p.desc + '</span>' +
        '</a>'
      );
    }).join('');

    exploreMount.outerHTML =
      '<section class="sp-next-band" aria-label="Khám phá thêm về CASIC">' +
      '  <div class="container">' +
      '    <span class="section-eyebrow">Khám phá hệ thống Giới thiệu</span>' +
      '    <h2 class="section-title" style="margin-top:0.35rem;font-size:clamp(1.35rem,2vw,1.7rem);">TIẾP TỤC TÌM HIỂU VỀ CASIC</h2>' +
      '    <div class="sp-next-grid">' + cards + '</div>' +
      '  </div>' +
      '</section>';
  }
})();
