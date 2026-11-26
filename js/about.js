/* ==========================================================================
   CASIC.VN — About Page Interactive Logic (about.html)
   - Verified Counter Animation (reuses window.CASIC_ABOUT_STATS)
   - Scroll-Triggered Timeline Progress Reveal
   - Interactive 8-Actor Ecosystem Orbit Diagram <-> Detail Spotlight
   ========================================================================== */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1. Verified Counter Animation in "CASIC là ai?" (from stats-config.js)
     ------------------------------------------------------------------------ */
  const statsWrap = document.getElementById('aboutWhoStats');
  if (statsWrap && Array.isArray(window.CASIC_ABOUT_STATS)) {
    statsWrap.innerHTML = window.CASIC_ABOUT_STATS.map(function (item) {
      const initial = prefersReducedMotion ? item.value + (item.suffix || '') : '0' + (item.suffix || '');
      return (
        '<div class="who-stat-item">' +
        '<span class="who-stat-item__val" data-about-target="' + item.value + '" data-about-suffix="' + (item.suffix || '') + '">' + initial + '</span>' +
        '<span class="who-stat-item__lbl">' + item.label + '</span>' +
        '</div>'
      );
    }).join('');

    const valEls = Array.from(statsWrap.querySelectorAll('[data-about-target]'));
    const rafIds = [];
    let counted = false;
    let observer = null;

    function cleanup() {
      while (rafIds.length) cancelAnimationFrame(rafIds.pop());
      if (observer) {
        observer.disconnect();
        observer = null;
      }
    }

    function runCounters() {
      if (counted) return;
      counted = true;
      valEls.forEach(function (el) {
        const target = parseInt(el.getAttribute('data-about-target'), 10);
        const suffix = el.getAttribute('data-about-suffix') || '';
        if (isNaN(target)) return;
        if (prefersReducedMotion) {
          el.textContent = target + suffix;
          return;
        }
        const start = performance.now();
        const duration = 1800;
        function tick(now) {
          const p = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(target * eased) + suffix;
          if (p < 1) {
            rafIds.push(requestAnimationFrame(tick));
          } else {
            el.textContent = target + suffix;
          }
        }
        rafIds.push(requestAnimationFrame(tick));
      });
      if (observer) {
        observer.disconnect();
        observer = null;
      }
    }

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      runCounters();
    } else {
      observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) runCounters();
          });
        },
        { threshold: 0.3 }
      );
      observer.observe(statsWrap);
    }

    window.addEventListener('pagehide', cleanup, { once: true });
    window.addEventListener('beforeunload', cleanup, { once: true });
  }

  /* ------------------------------------------------------------------------
     2. Timeline Scroll Progress Animation
     ------------------------------------------------------------------------ */
  const timelineWrap = document.getElementById('casicTimeline');
  if (timelineWrap) {
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      timelineWrap.classList.add('is-visible');
    } else {
      const tlObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              timelineWrap.classList.add('is-visible');
              tlObserver.disconnect();
            }
          });
        },
        { threshold: 0.25 }
      );
      tlObserver.observe(timelineWrap);
    }
  }

  /* ------------------------------------------------------------------------
     3. Interactive 8-Node Ecosystem Orbit Diagram <-> Spotlight Panel
     ------------------------------------------------------------------------ */
  const eco8Data = {
    gov: {
      tag: 'Thành phần 01 / 08',
      title: 'Cơ quan quản lý nhà nước',
      desc: 'Phối hợp chặt chẽ cùng UBND TP. Cần Thơ, Sở Khoa học và Công nghệ và các sở, ban, ngành trong việc cụ thể hóa cơ chế hỗ trợ, chính sách thử nghiệm và định hướng phát triển khoa học công nghệ cấp vùng.'
    },
    institute: {
      tag: 'Thành phần 02 / 08',
      title: 'Viện nghiên cứu',
      desc: 'Kết nối đội ngũ nghiên cứu khoa học ứng dụng, đưa các giống cây trồng, quy trình kỹ thuật và đề tài nghiên cứu từ phòng thí nghiệm vào thực tiễn sản xuất của vùng Đồng bằng sông Cửu Long.'
    },
    university: {
      tag: 'Thành phần 03 / 08',
      title: 'Trường đại học',
      desc: 'Liên kết đào tạo nguồn nhân lực khoa học công nghệ, đồng hành cùng giảng viên và sinh viên khởi nghiệp sáng tạo, ươm mầm ý tưởng nghiên cứu ngay từ giảng đường.'
    },
    business: {
      tag: 'Thành phần 04 / 08',
      title: 'Doanh nghiệp',
      desc: 'Hỗ trợ doanh nghiệp đổi mới thiết bị, chuyển đổi số, đăng ký tài sản trí tuệ, triển khai tem truy xuất nguồn gốc và nâng cao giá trị sản phẩm đặc thù địa phương.'
    },
    expert: {
      tag: 'Thành phần 05 / 08',
      title: 'Chuyên gia & cố vấn',
      desc: 'Huy động mạng lưới chuyên gia đa ngành tham gia tư vấn chuyên sâu, huấn luyện khởi nghiệp (INNO-COACH), phản biện giải pháp và định hướng thương mại hóa công nghệ.'
    },
    startup: {
      tag: 'Thành phần 06 / 08',
      title: 'Startup & dự án sáng tạo',
      desc: 'Cung cấp không gian làm việc chung, chương trình ươm tạo, phòng lab thử nghiệm mẫu và cầu nối tiếp cận khách hàng, thị trường cho các nhóm khởi nghiệp sáng tạo.'
    },
    investor: {
      tag: 'Thành phần 07 / 08',
      title: 'Nhà đầu tư & quỹ hỗ trợ',
      desc: 'Tổ chức các phiên kết nối gọi vốn, trình diễn sản phẩm và cầu nối giữa dự án tiềm năng với nhà đầu tư thiên thần, quỹ đầu tư và các chương trình tài trợ phát triển.'
    },
    community: {
      tag: 'Thành phần 08 / 08',
      title: 'Cộng đồng đổi mới sáng tạo',
      desc: 'Lan tỏa tinh thần sáng tạo tới thanh niên, hợp tác xã, câu lạc bộ khoa học và cộng đồng địa phương thông qua hội thảo, triển lãm công nghệ và ngày hội khởi nghiệp.'
    }
  };

  const eco8Nodes = Array.from(document.querySelectorAll('.eco8-node[data-eco8]'));
  const eco8Spokes = Array.from(document.querySelectorAll('.eco8-spoke[data-eco8]'));
  const eco8Pills = Array.from(document.querySelectorAll('.eco8-pill[data-eco8]'));
  const spotTag = document.getElementById('eco8Tag');
  const spotTitle = document.getElementById('eco8Title');
  const spotDesc = document.getElementById('eco8Desc');

  function selectEco8(key) {
    const info = eco8Data[key];
    if (!info) return;

    eco8Nodes.forEach((n) => n.classList.toggle('is-active', n.getAttribute('data-eco8') === key));
    eco8Spokes.forEach((s) => s.classList.toggle('is-active', s.getAttribute('data-eco8') === key));
    eco8Pills.forEach(function (p) {
      const active = p.getAttribute('data-eco8') === key;
      p.classList.toggle('is-active', active);
      p.setAttribute('aria-pressed', String(active));
    });

    if (spotTag) spotTag.textContent = info.tag;
    if (spotTitle) spotTitle.textContent = info.title;
    if (spotDesc) spotDesc.textContent = info.desc;
  }

  eco8Nodes.forEach(function (node) {
    const key = node.getAttribute('data-eco8');
    node.addEventListener('click', () => selectEco8(key));
    node.addEventListener('mouseenter', () => selectEco8(key));
    node.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectEco8(key);
      }
    });
  });

  eco8Pills.forEach(function (pill) {
    const key = pill.getAttribute('data-eco8');
    pill.addEventListener('click', () => selectEco8(key));
    pill.addEventListener('mouseenter', () => selectEco8(key));
  });
})();
