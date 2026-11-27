/* ==========================================================================
   CASIC.VN — Homepage Interactive Controller (Clean Modular Vanilla ES6+)
   ========================================================================== */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1–3 & 7. Reusable Shell Initializer (Header, Dropdowns, Notif, Drawer, Modal, BackToTop)
     Safe to invoke both on initial DOM parse AND after Fetch API injects components.
     Guards prevent duplicate event bindings.
     ------------------------------------------------------------------------ */
  let globalShellListenersBound = false;
  let ticking = false;
  let closeTimer = null;

  function onScrollFrame() {
    const siteHeader = document.getElementById('siteHeader');
    const backToTop = document.getElementById('backToTop');
    const y = window.scrollY || window.pageYOffset;
    if (siteHeader) siteHeader.classList.toggle('is-compact', y > 36);
    if (backToTop) backToTop.classList.toggle('is-visible', y > 460);
    ticking = false;
  }

  function closeAllDropdowns(except) {
    document.querySelectorAll('.primary-nav__item[data-dropdown]').forEach(function (item) {
      if (item !== except) {
        item.classList.remove('is-open');
        const trigger = item.querySelector('.primary-nav__link');
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function setNotifOpen(open) {
    const notifWrap = document.getElementById('notifWrap');
    const notifToggle = document.getElementById('notifToggle');
    if (!notifWrap || !notifToggle) return;
    notifWrap.classList.toggle('is-open', open);
    notifToggle.setAttribute('aria-expanded', String(open));
  }

  function toggleDrawer(open) {
    const mobileDrawer = document.getElementById('mobileDrawer');
    const drawerBackdrop = document.getElementById('drawerBackdrop');
    const openDrawerBtn = document.getElementById('openMobileMenu');
    if (!mobileDrawer || !drawerBackdrop) return;
    mobileDrawer.classList.toggle('is-open', open);
    drawerBackdrop.classList.toggle('is-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (openDrawerBtn) openDrawerBtn.setAttribute('aria-expanded', String(open));
  }

  function closeModal() {
    const routeModal = document.getElementById('routeModal');
    const mobileDrawer = document.getElementById('mobileDrawer');
    if (!routeModal) return;
    routeModal.classList.remove('is-open');
    routeModal.setAttribute('aria-hidden', 'true');
    if (!mobileDrawer || !mobileDrawer.classList.contains('is-open')) {
      document.body.style.overflow = '';
    }
  }

  function openRouteModal(path) {
    const routeModal = document.getElementById('routeModal');
    const routeModalTitle = document.getElementById('routeModalTitle');
    const routeModalBody = document.getElementById('routeModalBody');
    if (!routeModal || !routeModalTitle || !routeModalBody) return;
    const meta = (window.CASIC_ROUTES && window.CASIC_ROUTES[path]) || {
      group: 'Hệ sinh thái CASIC',
      title: 'Trang con thuộc hệ thống CASIC.VN',
      description: 'Tuyến nội dung đã được quy hoạch sẵn sàng mở rộng trong giai đoạn triển khai trang con.'
    };

    routeModalTitle.textContent = meta.title;
    routeModalBody.innerHTML =
      '<div class="route-meta">' +
      '<span class="badge badge--blue">' + meta.group + '</span>' +
      '<span class="route-code">' + path + '</span>' +
      '</div>' +
      '<p style="font-size:0.93rem;color:var(--color-text);line-height:1.68;">' + meta.description + '</p>' +
      '<div class="route-notice">' +
      '<strong>Ghi chú giai đoạn 1:</strong> Hiện tại dự án đang hoàn thiện giao diện <strong>Website CASIC.VN</strong>. Tuyến trang con <code>' + path + '</code> đã được định nghĩa sẵn để kết nối trực tiếp khi mở rộng hệ thống.' +
      '</div>' +
      '<div class="route-actions">' +
      '<a href="tel:02923824031" class="btn btn--champagne btn--sm">Hotline: 02923 824 031</a>' +
      '<a href="mailto:casic@cantho.gov.vn" class="btn btn--outline btn--sm">Email: casic@cantho.gov.vn</a>' +
      '</div>';

    routeModal.classList.add('is-open');
    routeModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function bindGlobalShellListenersOnce() {
    if (globalShellListenersBound) return;
    globalShellListenersBound = true;

    window.addEventListener(
      'scroll',
      function () {
        if (!ticking) {
          window.requestAnimationFrame(onScrollFrame);
          ticking = true;
        }
      },
      { passive: true }
    );

    document.addEventListener('click', function (e) {
      if (!e.target.closest('.primary-nav')) closeAllDropdowns();
      if (!e.target.closest('.notif-wrap')) setNotifOpen(false);

      const link = e.target.closest('[data-route]');
      if (link) {
        const path = link.getAttribute('data-route');
        if (path) {
          e.preventDefault();
          closeAllDropdowns();
          toggleDrawer(false);
          openRouteModal(path);
        }
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        const notifWrap = document.getElementById('notifWrap');
        const notifToggle = document.getElementById('notifToggle');
        if (notifWrap && notifWrap.classList.contains('is-open')) {
          setNotifOpen(false);
          if (notifToggle) notifToggle.focus();
        }
        const openDropdown = document.querySelector('.primary-nav__item[data-dropdown].is-open');
        const returnFocusToTrigger = openDropdown && openDropdown.contains(document.activeElement);
        closeAllDropdowns();
        if (returnFocusToTrigger) {
          const trig = openDropdown.querySelector('.primary-nav__link');
          if (trig) trig.focus();
        }
        closeModal();
        toggleDrawer(false);
      }
    });
  }

  function initShellUI() {
    bindGlobalShellListenersOnce();
    onScrollFrame();

    // 1. Back-to-Top button
    const backToTop = document.getElementById('backToTop');
    if (backToTop && backToTop.dataset.casicBound !== '1') {
      backToTop.dataset.casicBound = '1';
      backToTop.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      });
    }

    // 2. Desktop Dropdown Menus & Services Mega Menu
    document.querySelectorAll('.primary-nav__item[data-dropdown]').forEach(function (item) {
      if (item.dataset.casicBound === '1') return;
      item.dataset.casicBound = '1';
      const trigger = item.querySelector('.primary-nav__link');
      const panel = item.querySelector('.dropdown-menu');

      function openItem() {
        clearTimeout(closeTimer);
        closeAllDropdowns(item);
        setNotifOpen(false);
        item.classList.add('is-open');
        if (trigger) trigger.setAttribute('aria-expanded', 'true');
      }

      function scheduleClose() {
        clearTimeout(closeTimer);
        closeTimer = setTimeout(function () {
          item.classList.remove('is-open');
          if (trigger) trigger.setAttribute('aria-expanded', 'false');
        }, 220);
      }

      item.addEventListener('mouseenter', function () {
        if (window.innerWidth <= 992) return;
        openItem();
      });

      item.addEventListener('mouseleave', function () {
        if (window.innerWidth <= 992) return;
        scheduleClose();
      });

      if (panel) {
        panel.addEventListener('mouseenter', function () {
          if (window.innerWidth <= 992) return;
          clearTimeout(closeTimer);
        });
      }

      // Keyboard navigation & focus management for accessibility
      item.addEventListener('focusout', function (e) {
        if (window.innerWidth <= 992) return;
        if (!item.contains(e.relatedTarget)) {
          item.classList.remove('is-open');
          if (trigger) trigger.setAttribute('aria-expanded', 'false');
        }
      });

      if (trigger) {
        trigger.addEventListener('keydown', function (e) {
          if (window.innerWidth <= 992) return;
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            openItem();
            const firstLink = panel && panel.querySelector('a, button');
            if (firstLink) firstLink.focus();
          }
        });

        trigger.addEventListener('click', function (e) {
          if (window.innerWidth <= 992) return;
          const href = trigger.getAttribute('href') || '';
          const isNavigable =
            href.startsWith('#section-') ||
            href.endsWith('.html') ||
            href.includes('.html#');
          if (!isNavigable) {
            e.preventDefault();
            const wasOpen = item.classList.contains('is-open');
            closeAllDropdowns();
            if (!wasOpen) {
              item.classList.add('is-open');
              trigger.setAttribute('aria-expanded', 'true');
            }
          }
        });
      }
    });

    // 2B. Header Notification Center (Delegated to shared js/notifications-header.js when loaded)
    const notifWrap = document.getElementById('notifWrap');
    const notifToggle = document.getElementById('notifToggle');
    if (typeof window.CASIC_INIT_NOTIFICATIONS_HEADER === 'function' && window.CASIC_NOTIFICATIONS_API) {
      const detectedRoot = (notifWrap && notifWrap.dataset.rootPath) || '';
      window.CASIC_INIT_NOTIFICATIONS_HEADER(detectedRoot);
    } else if (notifToggle && notifWrap && notifWrap.dataset.notifWidgetBound !== '1' && notifWrap.dataset.casicBound !== '1') {
      // Lightweight fallback only if shared notification widget script hasn't mounted yet
      notifWrap.dataset.casicBound = '1';
      notifToggle.addEventListener('click', function (e) {
        if (notifWrap.dataset.notifWidgetBound === '1') return;
        e.stopPropagation();
        const willOpen = !notifWrap.classList.contains('is-open');
        closeAllDropdowns();
        setNotifOpen(willOpen);
      });
    }

    // 3. Mobile Drawer & Accordion
    const mobileDrawer = document.getElementById('mobileDrawer');
    const drawerBackdrop = document.getElementById('drawerBackdrop');
    const openDrawerBtn = document.getElementById('openMobileMenu');
    const closeDrawerBtn = document.getElementById('closeMobileMenu');

    if (openDrawerBtn && openDrawerBtn.dataset.casicBound !== '1') {
      openDrawerBtn.dataset.casicBound = '1';
      openDrawerBtn.addEventListener('click', function () {
        toggleDrawer(true);
      });
    }
    if (closeDrawerBtn && closeDrawerBtn.dataset.casicBound !== '1') {
      closeDrawerBtn.dataset.casicBound = '1';
      closeDrawerBtn.addEventListener('click', function () {
        toggleDrawer(false);
      });
    }
    if (drawerBackdrop && drawerBackdrop.dataset.casicBound !== '1') {
      drawerBackdrop.dataset.casicBound = '1';
      drawerBackdrop.addEventListener('click', function () {
        toggleDrawer(false);
      });
    }

    if (mobileDrawer && mobileDrawer.dataset.casicBound !== '1') {
      mobileDrawer.dataset.casicBound = '1';
      mobileDrawer.querySelectorAll('.m-acc__trigger').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const parent = btn.closest('.m-acc__item');
          const wasOpen = parent.classList.contains('is-open');
          mobileDrawer.querySelectorAll('.m-acc__item').forEach(function (item) {
            item.classList.remove('is-open');
            const t = item.querySelector('.m-acc__trigger');
            if (t) t.setAttribute('aria-expanded', 'false');
          });
          if (!wasOpen) {
            parent.classList.add('is-open');
            btn.setAttribute('aria-expanded', 'true');
          }
        });
      });

      mobileDrawer
        .querySelectorAll('a[href^="#section-"], a[href="#top"], a[href="#contact-form"]')
        .forEach(function (a) {
          a.addEventListener('click', function () {
            toggleDrawer(false);
          });
        });
    }

    // 7. Route Modal Close Controls
    const routeModal = document.getElementById('routeModal');
    if (routeModal && routeModal.dataset.casicBound !== '1') {
      routeModal.dataset.casicBound = '1';
      routeModal.querySelectorAll('[data-close-modal]').forEach(function (b) {
        b.addEventListener('click', closeModal);
      });
      routeModal.addEventListener('click', function (e) {
        if (e.target === routeModal) closeModal();
      });
    }
  }

  window.CASIC_INIT_SHELL = initShellUI;
  initShellUI();
  document.addEventListener('casic:components:loaded', initShellUI);

  /* ------------------------------------------------------------------------
     4. Section 2 — HeroV2 Interactive Controller (Count-Up + 4-Segment Auto-Tab Dock)
     ------------------------------------------------------------------------ */
  const heroV2 = document.getElementById('heroV2');
  const heroV2Dock = document.getElementById('heroV2Dock');
  const heroV2DockDesc = document.getElementById('heroV2DockDesc');
  const heroV2Segs = document.getElementById('heroV2Segs');

  if (heroV2) {
    // 4A. Cubic Ease-Out Count-Up for 08 / 28+ / 39+
    const countNodes = Array.from(heroV2.querySelectorAll('[data-hero-count]'));
    if (countNodes.length > 0 && !prefersReducedMotion) {
      let step = 0;
      const totalSteps = 40;
      const cntTimer = window.setInterval(function () {
        step += 1;
        const p = Math.min(1, step / totalSteps);
        const eased = 1 - Math.pow(1 - p, 3);
        countNodes.forEach(function (node) {
          const target = parseInt(node.getAttribute('data-hero-count') || '0', 10);
          const pad = parseInt(node.getAttribute('data-hero-pad') || '0', 10);
          const val = Math.round(target * eased);
          node.textContent = pad > 0 ? String(val).padStart(pad, '0') : String(val);
        });
        if (p >= 1) window.clearInterval(cntTimer);
      }, 40);
    }

    // 4B. Interactive Auto-Cycling 4-Tab Ecosystem Dock with 4-Segment Progress
    if (heroV2Dock && heroV2DockDesc && heroV2Segs) {
      const tabBtns = Array.from(heroV2Dock.querySelectorAll('.hero-v2__tab'));
      const segEls = Array.from(heroV2Segs.querySelectorAll('.hero-v2__seg'));
      if (tabBtns.length > 0) {
        let activeIdx = 0;
        let tabTimer = null;

        function setHeroV2Tab(index) {
          activeIdx = (index + tabBtns.length) % tabBtns.length;
          tabBtns.forEach(function (btn, i) {
            const isAct = i === activeIdx;
            btn.classList.toggle('is-active', isAct);
            btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
          });
          segEls.forEach(function (seg, i) {
            seg.classList.remove('is-done', 'is-active');
            const fill = seg.querySelector('.hero-v2__seg-fill');
            if (fill) {
              fill.style.animation = 'none';
              void fill.offsetWidth;
              fill.style.animation = '';
            }
            if (i < activeIdx) seg.classList.add('is-done');
            if (i === activeIdx) seg.classList.add('is-active');
          });
          const curBtn = tabBtns[activeIdx];
          const lbl = curBtn.getAttribute('data-tab-label') || '';
          const desc = curBtn.getAttribute('data-tab-desc') || '';
          heroV2DockDesc.innerHTML = '';
          const strong = document.createElement('strong');
          strong.textContent = lbl + ': ';
          heroV2DockDesc.appendChild(strong);
          heroV2DockDesc.appendChild(document.createTextNode(desc));
        }

        function startHeroV2Cycle() {
          if (prefersReducedMotion) return;
          window.clearInterval(tabTimer);
          tabTimer = window.setInterval(function () {
            setHeroV2Tab(activeIdx + 1);
          }, 4600);
        }

        tabBtns.forEach(function (btn, i) {
          btn.addEventListener('click', function () {
            setHeroV2Tab(i);
            startHeroV2Cycle();
          });
        });

        heroV2Dock.addEventListener('mouseenter', function () {
          window.clearInterval(tabTimer);
        });
        heroV2Dock.addEventListener('mouseleave', startHeroV2Cycle);

        setHeroV2Tab(0);
        startHeroV2Cycle();
      }
    }
  }

  /* ------------------------------------------------------------------------
     4B. Section 3 — Animated 5-Headquarters Showcase Slider (Full-Frame, Smooth Fade)
     ------------------------------------------------------------------------ */
  const aboutSlider = document.getElementById('aboutHubSlider');
  const aboutSlides = aboutSlider ? Array.from(aboutSlider.querySelectorAll('.about-slide')) : [];
  const aboutPrevBtn = document.getElementById('aboutPrevBtn');
  const aboutNextBtn = document.getElementById('aboutNextBtn');
  const aboutProgress = document.getElementById('aboutProgressFill');

  let aboutIdx = 0;
  let aboutTimer = null;

  function restartAboutProgress() {
    if (!aboutProgress || prefersReducedMotion) return;
    aboutProgress.classList.remove('is-running');
    void aboutProgress.offsetWidth;
    aboutProgress.classList.add('is-running');
  }

  function setAboutSlide(index) {
    if (!aboutSlides.length) return;
    const prevIdx = aboutIdx;
    aboutIdx = (index + aboutSlides.length) % aboutSlides.length;
    if (prevIdx === aboutIdx) return;

    aboutSlides.forEach(function (slide, i) {
      slide.classList.toggle('is-prev', i === prevIdx);
      slide.classList.toggle('is-active', i === aboutIdx);
    });
    restartAboutProgress();
  }

  function startAboutCycle() {
    if (prefersReducedMotion || aboutSlides.length < 2) return;
    clearInterval(aboutTimer);
    restartAboutProgress();
    aboutTimer = setInterval(function () {
      setAboutSlide(aboutIdx + 1);
    }, 4600);
  }

  if (aboutSlider && aboutSlides.length) {
    if (aboutPrevBtn) {
      aboutPrevBtn.addEventListener('click', function () {
        setAboutSlide(aboutIdx - 1);
        startAboutCycle();
      });
    }

    if (aboutNextBtn) {
      aboutNextBtn.addEventListener('click', function () {
        setAboutSlide(aboutIdx + 1);
        startAboutCycle();
      });
    }

    aboutSlider.addEventListener('mouseenter', function () {
      clearInterval(aboutTimer);
    });

    aboutSlider.addEventListener('mouseleave', function () {
      startAboutCycle();
    });

    startAboutCycle();
  }

  /* ------------------------------------------------------------------------
     5. Section 5 — Interactive Ecosystem 6-Actor Diagram <-> Card Sync
     ------------------------------------------------------------------------ */
  const ecoActors = Array.from(document.querySelectorAll('.eco-actor[data-actor]'));
  const ecoNodes = Array.from(document.querySelectorAll('.eco-svg-node[data-actor]'));

  function activateActor(key) {
    ecoActors.forEach((el) => el.classList.toggle('is-active', el.getAttribute('data-actor') === key));
    ecoNodes.forEach((el) => el.classList.toggle('is-active', el.getAttribute('data-actor') === key));
  }

  ecoActors.forEach(function (btn) {
    btn.addEventListener('click', () => activateActor(btn.getAttribute('data-actor')));
    btn.addEventListener('mouseenter', () => activateActor(btn.getAttribute('data-actor')));
  });

  ecoNodes.forEach(function (node) {
    node.addEventListener('click', () => activateActor(node.getAttribute('data-actor')));
    node.addEventListener('mouseenter', () => activateActor(node.getAttribute('data-actor')));
  });

  /* ------------------------------------------------------------------------
     6. Section 6 — News & Events 9-Category Icon Filter + Live Count
     ------------------------------------------------------------------------ */
  const filterTabs = Array.from(document.querySelectorAll('.news-filter-tab'));
  const newsCards = Array.from(document.querySelectorAll('.news-card[data-category]'));
  const newsCountBadge = document.getElementById('newsCountBadge');

  filterTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      const filter = tab.getAttribute('data-filter');
      let visibleCount = 0;

      filterTabs.forEach(function (t) {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-pressed', String(active));
      });

      newsCards.forEach(function (card) {
        const cats = (card.getAttribute('data-category') || '').split(',');
        const show = filter === 'all' || cats.includes(filter);
        card.classList.toggle('is-hidden', !show);
        if (show) visibleCount += 1;
      });

      if (newsCountBadge) {
        newsCountBadge.textContent = 'Hiển thị ' + visibleCount + ' bài viết';
      }
    });
  });

  /* ------------------------------------------------------------------------
     8. Subtle Scroll Reveal
     ------------------------------------------------------------------------ */
  const revealEls = Array.from(document.querySelectorAll('.reveal, #aboutIntroBlock'));
  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -30px 0px' }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* ------------------------------------------------------------------------
     9. Inline Counter Stats inside "Về chúng tôi" (Config + Scroll Counter)
     IntersectionObserver (once) + requestAnimationFrame (2000ms) + Cleanup
     ------------------------------------------------------------------------ */
  const statsSection = document.getElementById('casicStatsSection');
  const statsGrid = document.getElementById('casicStatsGrid');

  if (statsSection && statsGrid) {
    if (Array.isArray(window.CASIC_ABOUT_STATS) && window.CASIC_ABOUT_STATS.length) {
      statsGrid.innerHTML = window.CASIC_ABOUT_STATS.map(function (item) {
        const initialText = prefersReducedMotion ? item.value + (item.suffix || '') : '0' + (item.suffix || '');
        return (
          '<div class="stat-inline-item" data-stat-id="' + item.id + '">' +
          '<span class="stat-inline-item__value" data-stat-target="' + item.value + '" data-stat-suffix="' + (item.suffix || '') + '">' + initialText + '</span>' +
          '<span class="stat-inline-item__label">' + item.label + '</span>' +
          '</div>'
        );
      }).join('');
    }

    const valueEls = Array.from(statsGrid.querySelectorAll('.stat-inline-item__value[data-stat-target]'));
    const activeRafIds = [];
    let hasCounted = false;
    let statsObserver = null;

    function cleanupCounters() {
      while (activeRafIds.length) {
        cancelAnimationFrame(activeRafIds.pop());
      }
      if (statsObserver) {
        statsObserver.disconnect();
        statsObserver = null;
      }
    }

    function animateCounter(el, target, suffix, duration) {
      const startTime = performance.now();

      function tick(now) {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(target * eased) + suffix;

        if (progress < 1) {
          activeRafIds.push(requestAnimationFrame(tick));
        } else {
          el.textContent = target + suffix;
        }
      }

      activeRafIds.push(requestAnimationFrame(tick));
    }

    function triggerStatsOnce() {
      if (hasCounted) return;
      hasCounted = true;

      valueEls.forEach(function (el) {
        const target = parseInt(el.getAttribute('data-stat-target'), 10);
        const suffix = el.getAttribute('data-stat-suffix') || '';
        if (isNaN(target)) return;
        if (prefersReducedMotion) {
          el.textContent = target + suffix;
        } else {
          animateCounter(el, target, suffix, 2000);
        }
      });

      if (statsObserver) {
        statsObserver.disconnect();
        statsObserver = null;
      }
    }

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      triggerStatsOnce();
    } else {
      statsObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) triggerStatsOnce();
          });
        },
        { threshold: 0.25 }
      );
      statsObserver.observe(statsSection);
    }

    window.addEventListener('pagehide', cleanupCounters, { once: true });
    window.addEventListener('beforeunload', cleanupCounters, { once: true });
  }

  /* ------------------------------------------------------------------------
     10. Auto-Counting Institutional Figures Strip ([data-counter-strip])
     Runs automatically on page load/reload when visible AND when scrolling into view
     ------------------------------------------------------------------------ */
  const counterStrips = Array.from(document.querySelectorAll('[data-counter-strip]'));

  counterStrips.forEach(function (strip) {
    const items = Array.from(strip.querySelectorAll('[data-counter-target]'));
    if (!items.length) return;

    let rafIds = [];
    let isCurrentlyVisible = false;

    function formatValue(val, pad, suffix) {
      const numStr = pad > 0 ? String(val).padStart(pad, '0') : String(val);
      return numStr + suffix;
    }

    function stopStripAnimations() {
      while (rafIds.length) {
        cancelAnimationFrame(rafIds.pop());
      }
    }

    function resetToZero() {
      items.forEach(function (el) {
        const pad = parseInt(el.getAttribute('data-counter-pad') || '0', 10) || 0;
        const suffix = el.getAttribute('data-counter-suffix') || '';
        el.textContent = formatValue(0, pad, suffix);
      });
    }

    function runStripCount() {
      stopStripAnimations();
      const duration = 1600;

      items.forEach(function (el, index) {
        const target = parseInt(el.getAttribute('data-counter-target'), 10);
        const pad = parseInt(el.getAttribute('data-counter-pad') || '0', 10) || 0;
        const suffix = el.getAttribute('data-counter-suffix') || '';
        if (isNaN(target)) return;

        if (prefersReducedMotion) {
          el.textContent = formatValue(target, pad, suffix);
          return;
        }

        el.textContent = formatValue(0, pad, suffix);
        const startDelay = index * 90;
        const startTime = performance.now() + startDelay;

        function tick(now) {
          if (now < startTime) {
            rafIds.push(requestAnimationFrame(tick));
            return;
          }
          const progress = Math.min((now - startTime) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          const current = Math.round(target * eased);
          el.textContent = formatValue(current, pad, suffix);

          if (progress < 1) {
            rafIds.push(requestAnimationFrame(tick));
          } else {
            el.textContent = formatValue(target, pad, suffix);
          }
        }

        rafIds.push(requestAnimationFrame(tick));
      });
    }

    function isStripInViewport() {
      const rect = strip.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;
      return rect.top < vh * 0.96 && rect.bottom > 0;
    }

    if (prefersReducedMotion) {
      runStripCount();
      return;
    }

    if ('IntersectionObserver' in window) {
      const stripObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              if (!isCurrentlyVisible) {
                isCurrentlyVisible = true;
                runStripCount();
              }
            } else {
              isCurrentlyVisible = false;
              stopStripAnimations();
              resetToZero();
            }
          });
        },
        { threshold: 0.2 }
      );
      stripObserver.observe(strip);

      // Ensure reload / bfcache restore triggers cleanly when strip is already visible
      window.addEventListener('pageshow', function (event) {
        if (event.persisted) {
          isCurrentlyVisible = false;
          stripObserver.observe(strip);
        }
        if (isStripInViewport() && (!isCurrentlyVisible || event.persisted)) {
          isCurrentlyVisible = true;
          runStripCount();
        }
      });

      window.addEventListener('pagehide', function () {
        stopStripAnimations();
      });
    } else {
      runStripCount();
    }
  });
})();
