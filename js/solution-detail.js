/* ============================================================================
   CASIC.VN — Dedicated Flat Solution Detail Controller (js/solution-detail.js)
   - Reads ?id=01..08 or ?slug=... and populates chi-tiet-giai-phap.html
   - 100% flat standalone page — ZERO popups, ZERO modals, ZERO overlay
   - Uses official verbatim data from window.CASIC_SOLUTIONS (js/solutions-data.js)
   ============================================================================ */

(function () {
  'use strict';

  const api = window.CASIC_SOLUTIONS;
  if (!api || !Array.isArray(api.list) || !api.list.length) return;

  function getLiveList() {
    return typeof api.getLiveList === 'function' ? api.getLiveList() : api.list;
  }

  function resolveSolution() {
    const params = new URLSearchParams(window.location.search || '');
    const key = params.get('id') || params.get('slug') || params.get('giai-phap') || '';
    const live = getLiveList();
    if (!key) return live[0] || null;
    return api.getByIdOrSlug(key) || null;
  }

  function cleanLabel(raw) {
    return String(raw || '').replace(/:\s*$/, '').trim();
  }

  function renderSolution(sol) {
    if (!sol) {
      const titleEl = document.getElementById('sldTitle');
      const itemsListEl = document.getElementById('sldItemsList');
      if (titleEl) titleEl.textContent = 'Dịch vụ / Giải pháp hiện không hiển thị công khai';
      if (itemsListEl) itemsListEl.innerHTML = '<li class="sld-item-card"><div class="sld-item-card__body"><p class="sld-item-card__text">Dịch vụ này đang tạm ẩn hoặc ngừng hoạt động. Vui lòng quay lại danh mục để xem các giải pháp đang triển khai.</p></div></li>';
      const consultBtn = document.getElementById('sldConsultBtn');
      const asideConsultBtn = document.getElementById('sldAsideConsultBtn');
      if (consultBtn) { consultBtn.style.pointerEvents = 'none'; consultBtn.style.opacity = '0.5'; }
      if (asideConsultBtn) { asideConsultBtn.style.pointerEvents = 'none'; asideConsultBtn.style.opacity = '0.5'; }
      return;
    }
    const liveList = getLiveList();
    const totalStr = String(liveList.length).padStart(2, '0');
    const contactUrl = api.buildContactUrl(sol);
    const backUrl = api.buildBackCatalogUrl(sol);

    document.title = sol.title + ' — Giải pháp CASIC TP. Cần Thơ';

    const crumbCurrent = document.getElementById('sldCrumbCurrent');
    const indexBadge = document.getElementById('sldIndexBadge');
    const categoryBadge = document.getElementById('sldCategoryBadge');
    const titleEl = document.getElementById('sldTitle');
    const audienceEl = document.getElementById('sldAudience');
    const photoEl = document.getElementById('sldPhoto');
    const consultBtn = document.getElementById('sldConsultBtn');
    const asideConsultBtn = document.getElementById('sldAsideConsultBtn');
    const itemCountEl = document.getElementById('sldItemCount');
    const itemsListEl = document.getElementById('sldItemsList');

    if (crumbCurrent) crumbCurrent.textContent = sol.title;
    if (indexBadge) indexBadge.textContent = 'GIẢI PHÁP ' + sol.id + ' / ' + totalStr;
    if (categoryBadge) categoryBadge.textContent = sol.category;
    if (titleEl) titleEl.textContent = sol.title;
    if (audienceEl) audienceEl.textContent = sol.audience;

    if (photoEl) {
      photoEl.src = sol.image;
      photoEl.alt = sol.alt || sol.title;
      if (sol.imageMediaKey) {
        photoEl.setAttribute('data-media-key', sol.imageMediaKey);
      } else {
        photoEl.removeAttribute('data-media-key');
      }
      if (window.CASIC_MEDIA_STORE && typeof window.CASIC_MEDIA_STORE.hydrateImages === 'function') {
        window.CASIC_MEDIA_STORE.hydrateImages(photoEl.parentElement || document);
      }
    }

    if (consultBtn) consultBtn.href = contactUrl;
    if (asideConsultBtn) asideConsultBtn.href = contactUrl;

    document.querySelectorAll('[data-sld-back]').forEach(function (link) {
      link.href = backUrl;
    });

    const items = Array.isArray(sol.items) ? sol.items : [];
    if (itemCountEl) {
      itemCountEl.textContent = String(items.length).padStart(2, '0') + ' hạng mục';
    }

    if (itemsListEl) {
      itemsListEl.textContent = '';
      items.forEach(function (entry, idx) {
        const li = document.createElement('li');
        li.className = 'sld-item-card';

        const num = document.createElement('span');
        num.className = 'sld-item-card__num';
        num.textContent = String(idx + 1).padStart(2, '0');
        num.setAttribute('aria-hidden', 'true');

        const body = document.createElement('div');
        body.className = 'sld-item-card__body';

        if (entry.label) {
          const h3 = document.createElement('h3');
          h3.className = 'sld-item-card__title';
          h3.textContent = cleanLabel(entry.label);
          body.appendChild(h3);
        }

        if (entry.text) {
          const p = document.createElement('p');
          p.className = 'sld-item-card__text';
          p.textContent = entry.text;
          body.appendChild(p);
        }

        li.appendChild(num);
        li.appendChild(body);
        itemsListEl.appendChild(li);
      });
    }

    // Render the remaining 07 solutions cleanly
    const relatedGrid = document.getElementById('sldRelatedGrid');
    if (relatedGrid) {
      relatedGrid.textContent = '';
      liveList
        .filter(function (other) { return other.id !== sol.id; })
        .forEach(function (other) {
          const card = document.createElement('a');
          card.className = 'sld-rel-card';
          card.href = api.buildDetailUrl(other);

          const media = document.createElement('div');
          media.className = 'sld-rel-card__media';

          const img = document.createElement('img');
          img.src = other.image;
          img.alt = other.alt;
          img.loading = 'lazy';

          const numPill = document.createElement('span');
          numPill.className = 'sld-rel-card__num';
          numPill.textContent = 'GIẢI PHÁP ' + other.id;

          media.appendChild(img);
          media.appendChild(numPill);

          const body = document.createElement('div');
          body.className = 'sld-rel-card__body';

          const cat = document.createElement('span');
          cat.className = 'sld-rel-card__cat';
          cat.textContent = other.category;

          const title = document.createElement('h3');
          title.className = 'sld-rel-card__title';
          title.textContent = other.title;

          const linkCue = document.createElement('span');
          linkCue.className = 'sld-rel-card__link';
          linkCue.innerHTML =
            '<span>Xem chi tiết</span>' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">' +
            '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';

          body.appendChild(cat);
          body.appendChild(title);
          body.appendChild(linkCue);

          card.appendChild(media);
          card.appendChild(body);
          relatedGrid.appendChild(card);
        });
    }
  }

  renderSolution(resolveSolution());

  if (window.CASIC_FRONTEND_SERVICES && typeof window.CASIC_FRONTEND_SERVICES.subscribe === 'function') {
    window.CASIC_FRONTEND_SERVICES.subscribe(function () {
      renderSolution(resolveSolution());
    });
  }
})();
