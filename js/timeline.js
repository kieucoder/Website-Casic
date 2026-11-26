/* ==========================================================================
   CASIC.VN — Scroll-Driven Interactive Timeline Engine (js/timeline.js)
   - Progressive Enhancement (100% visible if JS is off)
   - IntersectionObserver reveal for cards & images (never hides once revealed)
   - RAF-synchronized vertical spine fill & active milestone tracking (up & down)
   - Sticky Year Quick-Jump Navigation
   - Respects prefers-reduced-motion & cleans up listeners cleanly
   ========================================================================== */

(function () {
  'use strict';

  const timelineRoot = document.getElementById('casicVerticalTimeline');
  const spineFill = document.getElementById('vtlSpineFill');
  const items = Array.from(document.querySelectorAll('.vtl__item[data-milestone]'));
  const navBtns = Array.from(document.querySelectorAll('.tl-nav__btn[data-jump]'));

  if (!timelineRoot || !items.length) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Enable progressive reveal state only when motion is allowed
  if (!prefersReducedMotion) {
    timelineRoot.classList.add('js-tl-ready');
  } else {
    items.forEach((item) => item.classList.add('is-revealed', 'is-passed'));
    if (spineFill) spineFill.style.height = '100%';
  }

  /* ------------------------------------------------------------------------
     1. IntersectionObserver — Reveal Each Milestone Smoothly (One-Way Reveal)
     ------------------------------------------------------------------------ */
  let revealObserver = null;
  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.16, rootMargin: '0px 0px -48px 0px' }
    );
    items.forEach((item) => revealObserver.observe(item));
  } else {
    items.forEach((item) => item.classList.add('is-revealed'));
  }

  /* ------------------------------------------------------------------------
     2. Scroll-Synchronized Vertical Progress Spine & Active Node (Up & Down)
     ------------------------------------------------------------------------ */
  let rafPending = false;

  function updateTimelineProgress() {
    rafPending = false;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const focusY = vh * 0.44;
    const rootRect = timelineRoot.getBoundingClientRect();

    // Calculate continuous spine fill percentage (0% to 100%)
    if (spineFill && !prefersReducedMotion) {
      const totalSpan = Math.max(rootRect.height - 60, 1);
      const progressed = focusY - rootRect.top;
      const pct = Math.max(0, Math.min(100, (progressed / totalSpan) * 100));
      spineFill.style.height = pct.toFixed(2) + '%';
    }

    // Determine active milestone & passed milestones (handles scroll down & up smoothly)
    let activeIdx = 0;
    items.forEach(function (item, idx) {
      const rect = item.getBoundingClientRect();
      const nodeY = rect.top + 40;
      const passed = nodeY <= focusY + 40;
      item.classList.toggle('is-passed', passed);
      if (passed) {
        activeIdx = idx;
      }
    });

    const activeKey = items[activeIdx].getAttribute('data-milestone');
    items.forEach(function (item, idx) {
      item.classList.toggle('is-active', idx === activeIdx);
      if (idx <= activeIdx) item.classList.add('is-revealed');
    });

    navBtns.forEach(function (btn) {
      const isMatch = btn.getAttribute('data-jump') === activeKey;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-current', isMatch ? 'step' : 'false');
    });
  }

  function requestProgressUpdate() {
    if (!rafPending) {
      rafPending = true;
      window.requestAnimationFrame(updateTimelineProgress);
    }
  }

  window.addEventListener('scroll', requestProgressUpdate, { passive: true });
  window.addEventListener('resize', requestProgressUpdate, { passive: true });
  updateTimelineProgress();

  /* ------------------------------------------------------------------------
     3. Sticky Year Navigation — Smooth Jump to Any Milestone
     ------------------------------------------------------------------------ */
  navBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const targetId = btn.getAttribute('data-jump');
      const targetEl = document.getElementById('milestone-' + targetId);
      if (!targetEl) return;

      const offset = 136;
      const top = targetEl.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({
        top: Math.max(0, top),
        behavior: prefersReducedMotion ? 'auto' : 'smooth'
      });
    });
  });

  /* ------------------------------------------------------------------------
     4. Cleanup on Page Unload
     ------------------------------------------------------------------------ */
  function cleanup() {
    window.removeEventListener('scroll', requestProgressUpdate);
    window.removeEventListener('resize', requestProgressUpdate);
    if (revealObserver) {
      revealObserver.disconnect();
      revealObserver = null;
    }
  }

  window.addEventListener('pagehide', cleanup, { once: true });
  window.addEventListener('beforeunload', cleanup, { once: true });
})();
