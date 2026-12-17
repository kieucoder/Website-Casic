/* ==========================================================================
   CASIC.VN — Staff Profile Detail Controller (nhan-su.html)
   - Reads ?id=<1..31> or ?slug=<slug> from URL
   - Reuses window.CASIC_STAFF_DATA (31 verified official profiles)
   - Zero modal popups, zero fabricated career dates
   - Preserves return scroll/filter/page state back to about.html#doi-ngu-nhan-su
   ========================================================================== */

(function () {
  'use strict';

  const DATA = window.CASIC_STAFF_DATA;
  if (!DATA) return;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getRequestedParam() {
    const params = new URLSearchParams(window.location.search || '');
    const byId = params.get('id');
    if (byId !== null && byId.trim() !== '') return byId.trim();
    const bySlug = params.get('slug');
    if (bySlug !== null && bySlug.trim() !== '') return bySlug.trim();
    const hash = (window.location.hash || '').replace(/^#/, '').trim();
    if (hash && /^\d+$/.test(hash)) return hash;
    return null;
  }

  function wireBackLinks() {
    let hasReturnState = false;
    try {
      const raw = sessionStorage.getItem(DATA.RETURN_STATE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.ts && Date.now() - parsed.ts < 30 * 60 * 1000) {
          hasReturnState = true;
        }
      }
    } catch {}

    document.querySelectorAll('[data-staff-back-link]').forEach(function (link) {
      link.setAttribute('href', hasReturnState ? 'about.html?restoreStaff=1#doi-ngu-nhan-su' : 'about.html#doi-ngu-nhan-su');
    });
  }

  function renderProfile(person) {
    const profileRoot = document.getElementById('sdProfileRoot');
    const notFound = document.getElementById('sdNotFound');

    if (!person) {
      if (profileRoot) profileRoot.hidden = true;
      if (notFound) notFound.hidden = false;
      document.title = 'Không tìm thấy hồ sơ nhân sự — CASIC TP. Cần Thơ';
      return;
    }

    if (profileRoot) profileRoot.hidden = false;
    if (notFound) notFound.hidden = true;

    document.title = person.name + ' — ' + person.role + ' | Chi tiết hồ sơ nhân sự CASIC';

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        person.name + ' — ' + person.role + ' tại Trung tâm Khởi nghiệp và Đổi mới sáng tạo TP. Cần Thơ (CASIC). ' + (person.strength || '')
      );
    }

    // 1. Portrait & Department Badge
    const imgEl = document.getElementById('sdPortraitImg');
    if (imgEl) {
      imgEl.src = DATA.resolveImg(person.img, false);
      imgEl.alt = person.name + ' — ' + person.role + ' tại CASIC TP. Cần Thơ';
      if (person.imageMediaKey) {
        imgEl.setAttribute('data-media-key', person.imageMediaKey);
        if (window.CASIC_MEDIA_STORE && typeof window.CASIC_MEDIA_STORE.hydrateImages === 'function') {
          window.CASIC_MEDIA_STORE.hydrateImages(imgEl.parentElement || document.body);
        }
      } else {
        imgEl.removeAttribute('data-media-key');
      }
    }

    const deptEl = document.getElementById('sdPortraitDept');
    if (deptEl) deptEl.textContent = person.category;

    const tagEl = document.getElementById('sdPortraitTag');
    if (tagEl) {
      if (person.tag && person.tag !== person.category) {
        tagEl.textContent = person.tag;
        tagEl.hidden = false;
      } else {
        tagEl.textContent = person.role;
        tagEl.hidden = false;
      }
    }

    // 2. Hero Identity
    const nameEl = document.getElementById('sdStaffName');
    if (nameEl) nameEl.textContent = person.name;

    const roleEl = document.getElementById('sdStaffRole');
    if (roleEl) roleEl.textContent = person.role;

    const deptRowEl = document.getElementById('sdStaffDepartment');
    if (deptRowEl) {
      deptRowEl.textContent =
        person.tag && person.tag !== person.category
          ? person.category + ' — ' + person.tag
          : person.category;
    }

    // Optional short intro ONLY if explicit verified bio/intro exists in source data
    const introEl = document.getElementById('sdStaffIntro');
    if (introEl) {
      if (person.intro && String(person.intro).trim()) {
        introEl.textContent = person.intro;
        introEl.hidden = false;
      } else {
        introEl.hidden = true;
      }
    }

    // 3. Section 3 — Thông tin chuyên môn (3 structured cards; hide Degree card cleanly when not present in data)
    const expertiseGrid = document.getElementById('sdExpertiseGrid');
    const degreeCard = document.getElementById('sdDegreeCard');
    const degreeVal = document.getElementById('sdDegreeValue');
    const expVal = document.getElementById('sdExpValue');
    const strengthVal = document.getElementById('sdStrengthValue');

    const hasDegree = Boolean(person.degree && String(person.degree).trim());
    if (degreeCard && degreeVal) {
      if (hasDegree) {
        degreeCard.hidden = false;
        degreeVal.textContent = person.degree;
      } else {
        degreeCard.hidden = true;
      }
    }
    if (expertiseGrid) {
      expertiseGrid.classList.toggle('is-two-col', !hasDegree);
    }

    if (expVal) {
      expVal.textContent = person.exp || DATA.DEFAULT_EXP;
    }

    if (strengthVal) {
      strengthVal.textContent =
        person.strength ||
        'Hỗ trợ triển khai nhiệm vụ chuyên môn và kết nối hệ sinh thái khởi nghiệp – đổi mới sáng tạo TP. Cần Thơ.';
    }
  }

  function initScrollReveal() {
    const items = document.querySelectorAll('.sd-reveal');
    if (!items.length) return;
    if (!('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    const obs = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -24px 0px' }
    );
    items.forEach(function (el) {
      if (!el.classList.contains('is-visible')) obs.observe(el);
    });
  }

  function loadAndRender() {
    const param = getRequestedParam();
    const person = (window.CASIC_FRONTEND_STAFF && typeof window.CASIC_FRONTEND_STAFF.findPerson === 'function')
      ? window.CASIC_FRONTEND_STAFF.findPerson(DATA, param)
      : DATA.findByIdOrSlug(param);
    renderProfile(person);
  }

  loadAndRender();
  wireBackLinks();
  initScrollReveal();

  if (window.CASIC_FRONTEND_STAFF && typeof window.CASIC_FRONTEND_STAFF.subscribe === 'function') {
    window.CASIC_FRONTEND_STAFF.subscribe(loadAndRender);
  }
})();
