/* ==========================================================================
   CASIC.VN — Unified About Page Controller (about.html)
   - Smooth 5-Facility Showcase Slider in Section 2
   - Verified Institutional Counter Animation (39 năm, 05 cơ sở, 500+, 50+)
   - Smooth In-Page Anchor Scroll for Hero Jump Pills
   ========================================================================== */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. 05-Facility Real Photo Showcase Slider */
  const sliderRoot = document.getElementById('abHubSlider');
  if (sliderRoot) {
    const slides = Array.from(sliderRoot.querySelectorAll('.ab-slide'));
    const dots = Array.from(sliderRoot.querySelectorAll('.ab-slider__dot'));
    const labelEl = document.getElementById('abSliderLabel');
    const prevBtn = document.getElementById('abSliderPrev');
    const nextBtn = document.getElementById('abSliderNext');
    let activeIdx = 0;
    let timerId = null;

    function goToSlide(index) {
      if (!slides.length) return;
      activeIdx = ((index % slides.length) + slides.length) % slides.length;
      slides.forEach(function (slide, idx) {
        slide.classList.toggle('is-active', idx === activeIdx);
      });
      dots.forEach(function (dot, idx) {
        const isCurrent = idx === activeIdx;
        dot.classList.toggle('is-active', isCurrent);
        dot.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
      });
      if (labelEl) {
        labelEl.textContent = 'Cơ sở 0' + (activeIdx + 1) + ' / 0' + slides.length;
      }
    }

    function stopAuto() {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
    }

    function startAuto() {
      if (prefersReducedMotion || slides.length <= 1) return;
      stopAuto();
      timerId = setInterval(function () {
        goToSlide(activeIdx + 1);
      }, 4500);
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        goToSlide(activeIdx - 1);
        startAuto();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        goToSlide(activeIdx + 1);
        startAuto();
      });
    }
    dots.forEach(function (dot, idx) {
      dot.addEventListener('click', function () {
        goToSlide(idx);
        startAuto();
      });
    });

    sliderRoot.addEventListener('mouseenter', stopAuto);
    sliderRoot.addEventListener('mouseleave', startAuto);
    goToSlide(0);
    startAuto();

    window.addEventListener('pagehide', stopAuto, { once: true });
    window.addEventListener('beforeunload', stopAuto, { once: true });
  }

  /* 2. Verified Counter Strip Animation */
  const metricsWrap = document.getElementById('abMetricsStrip');
  if (metricsWrap) {
    const valEls = Array.from(metricsWrap.querySelectorAll('[data-ab-target]'));
    let hasRun = false;

    function formatVal(num, pad, suffix) {
      const str = pad ? String(num).padStart(pad, '0') : String(num);
      return str + (suffix || '');
    }

    function runCounters() {
      if (hasRun) return;
      hasRun = true;
      valEls.forEach(function (el) {
        const target = parseInt(el.getAttribute('data-ab-target'), 10);
        const pad = parseInt(el.getAttribute('data-ab-pad'), 10) || 0;
        const suffix = el.getAttribute('data-ab-suffix') || '';
        if (Number.isNaN(target)) return;
        if (prefersReducedMotion) {
          el.textContent = formatVal(target, pad, suffix);
          return;
        }
        const start = performance.now();
        const duration = 1400;
        function tick(now) {
          const p = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = formatVal(Math.round(target * eased), pad, suffix);
          if (p < 1) {
            requestAnimationFrame(tick);
          } else {
            el.textContent = formatVal(target, pad, suffix);
          }
        }
        requestAnimationFrame(tick);
      });
    }

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      runCounters();
    } else {
      const obs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              runCounters();
              obs.disconnect();
            }
          });
        },
        { threshold: 0.25 }
      );
      obs.observe(metricsWrap);
    }
  }
})();
