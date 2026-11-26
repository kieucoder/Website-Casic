/* ============================================================================
   CASIC.VN — Innovation Partner Network Controller
   - Precision dynamic SVG connector lines synced to live DOM card geometry
   - IntersectionObserver choreographed scroll reveal
   - Desktop hover + keyboard focus + touch tap highlight with clean reset
   - Supports ResizeObserver & prefers-reduced-motion
   ============================================================================ */

(function () {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const MOBILE_BREAKPOINT = 859;

  const section = document.getElementById('section-partners');
  const stage = document.getElementById('partnerNetworkStage');
  const svg = document.getElementById('partnerNetworkSvg');
  const hub = document.getElementById('partnerNetworkHub');
  const nodeButtons = stage ? Array.from(stage.querySelectorAll('.pn-node')) : [];

  if (!section || !stage || !svg || !hub || !nodeButtons.length) return;

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchDevice =
    window.matchMedia && window.matchMedia('(hover: none)').matches;

  let activePartnerId = null;
  let hasRevealed = prefersReducedMotion || isTouchDevice;
  const edgeMap = new Map();

  function createSvgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs).forEach(function (key) {
      el.setAttribute(key, String(attrs[key]));
    });
    return el;
  }

  /* Compute exact point on the perimeter of a partner card facing the CASIC hub */
  function getCardAnchor(cardRect, stageRect, hubCx, hubCy) {
    const cx = cardRect.left - stageRect.left + cardRect.width / 2;
    const cy = cardRect.top - stageRect.top + cardRect.height / 2;
    const dx = hubCx - cx;
    const dy = hubCy - cy;
    const halfW = cardRect.width / 2;
    const halfH = cardRect.height / 2;

    if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) {
      return { x: cx, y: cy, side: 'center' };
    }

    // Ray-box intersection from card center toward hub center so line never crosses logo
    const tx = Math.abs(dx) > 0.001 ? halfW / Math.abs(dx) : Infinity;
    const ty = Math.abs(dy) > 0.001 ? halfH / Math.abs(dy) : Infinity;
    const t = Math.min(tx, ty);

    return {
      x: cx + dx * t,
      y: cy + dy * t,
      cx: cx,
      cy: cy
    };
  }

  /* Build organic curved Bezier SVG connections aligned to live bounding boxes */
  function renderConnections() {
    if (window.innerWidth <= MOBILE_BREAKPOINT) {
      svg.innerHTML = '';
      edgeMap.clear();
      return;
    }

    const stageRect = stage.getBoundingClientRect();
    const hubRect = hub.getBoundingClientRect();
    if (stageRect.width <= 0 || stageRect.height <= 0) return;

    const w = stageRect.width;
    const h = stageRect.height;
    const hubCx = hubRect.left - stageRect.left + hubRect.width / 2;
    const hubCy = hubRect.top - stageRect.top + hubRect.height / 2;
    const hubRadius = hubRect.width / 2 + 12;

    svg.setAttribute('viewBox', '0 0 ' + w.toFixed(1) + ' ' + h.toFixed(1));
    svg.style.setProperty('--hub-cx', hubCx.toFixed(1) + 'px');
    svg.style.setProperty('--hub-cy', hubCy.toFixed(1) + 'px');

    svg.innerHTML = '';
    edgeMap.clear();

    // 1. Concentric subtle elliptical orbital rings around CASIC center
    const orbitsGroup = createSvgEl('g', { class: 'pn-orbits', 'aria-hidden': 'true' });

    const innerRx = Math.min(w * 0.25, 290);
    const innerRy = Math.min(h * 0.29, 192);
    const outerRx = Math.min(w * 0.415, 488);
    const outerRy = Math.min(h * 0.425, 282);

    orbitsGroup.appendChild(createSvgEl('ellipse', {
      class: 'pn-orbit-ring pn-orbit-ring--gold',
      cx: hubCx.toFixed(1),
      cy: hubCy.toFixed(1),
      rx: innerRx.toFixed(1),
      ry: innerRy.toFixed(1)
    }));

    orbitsGroup.appendChild(createSvgEl('ellipse', {
      class: 'pn-orbit-ring',
      cx: hubCx.toFixed(1),
      cy: hubCy.toFixed(1),
      rx: outerRx.toFixed(1),
      ry: outerRy.toFixed(1)
    }));

    // Subtle slow-orbiting accent dots on circular orbit radii
    const orbitTrack1 = createSvgEl('g', { class: 'pn-orbit-track' });
    const rOrbit1 = hubRadius + 34;
    orbitTrack1.appendChild(createSvgEl('circle', {
      cx: (hubCx + rOrbit1).toFixed(1),
      cy: hubCy.toFixed(1),
      r: '3.2',
      fill: '#F59E0B',
      opacity: '0.8'
    }));
    orbitTrack1.appendChild(createSvgEl('circle', {
      cx: (hubCx - rOrbit1).toFixed(1),
      cy: hubCy.toFixed(1),
      r: '2.6',
      fill: '#1565C0',
      opacity: '0.65'
    }));

    const orbitTrack2 = createSvgEl('g', { class: 'pn-orbit-track pn-orbit-track--reverse' });
    const rOrbit2 = hubRadius + 66;
    orbitTrack2.appendChild(createSvgEl('circle', {
      cx: hubCx.toFixed(1),
      cy: (hubCy - rOrbit2).toFixed(1),
      r: '2.8',
      fill: '#2BA89A',
      opacity: '0.7'
    }));

    orbitsGroup.appendChild(orbitTrack1);
    orbitsGroup.appendChild(orbitTrack2);
    svg.appendChild(orbitsGroup);

    // 2. Curved radial connectors from CASIC hub rim to every partner card edge
    const edgesGroup = createSvgEl('g', { class: 'pn-edges', 'aria-hidden': 'true' });

    nodeButtons.forEach(function (btn, idx) {
      const id = btn.getAttribute('data-partner-id') || ('partner-' + idx);
      const cardRect = btn.getBoundingClientRect();
      const target = getCardAnchor(cardRect, stageRect, hubCx, hubCy);

      const angle = Math.atan2(target.y - hubCy, target.x - hubCx);
      const startX = hubCx + Math.cos(angle) * hubRadius;
      const startY = hubCy + Math.sin(angle) * hubRadius;
      const endX = target.x;
      const endY = target.y;

      // Gentle quadratic curve bowed slightly along perpendicular for organic ecosystem feel
      const mx = (startX + endX) / 2;
      const my = (startY + endY) / 2;
      const dist = Math.hypot(endX - startX, endY - startY);
      const bendSign = (idx % 2 === 0 ? 1 : -1);
      const bendAmount = Math.min(dist * 0.12, 26) * bendSign;
      const nx = -(endY - startY) / (dist || 1);
      const ny = (endX - startX) / (dist || 1);
      const ctrlX = mx + nx * bendAmount;
      const ctrlY = my + ny * bendAmount;

      const d = 'M ' + startX.toFixed(1) + ' ' + startY.toFixed(1) +
                ' Q ' + ctrlX.toFixed(1) + ' ' + ctrlY.toFixed(1) +
                ' ' + endX.toFixed(1) + ' ' + endY.toFixed(1);

      // Midpoint on quadratic Bezier at t = 0.5
      const midX = 0.25 * startX + 0.5 * ctrlX + 0.25 * endX;
      const midY = 0.25 * startY + 0.5 * ctrlY + 0.25 * endY;

      const isGoldEdge = idx % 3 === 1;
      const edgeG = createSvgEl('g', {
        class: 'pn-edge' + (isGoldEdge ? ' pn-edge--gold' : '') + (activePartnerId === id ? ' is-active' : ''),
        'data-partner-id': id
      });

      const dotDelay = (0.55 + (idx % 5) * 0.06).toFixed(2) + 's';
      edgeG.style.setProperty('--dot-delay', dotDelay);

      const pathEl = createSvgEl('path', {
        class: 'pn-edge-path',
        d: d
      });
      edgeG.appendChild(pathEl);

      // Anchor node at CASIC rim + terminal node at card edge + subtle flow node mid-path
      edgeG.appendChild(createSvgEl('circle', {
        class: 'pn-edge-dot',
        cx: startX.toFixed(1),
        cy: startY.toFixed(1),
        r: '3.2'
      }));

      edgeG.appendChild(createSvgEl('circle', {
        class: 'pn-edge-mid',
        cx: midX.toFixed(1),
        cy: midY.toFixed(1),
        r: '2.4'
      }));

      edgeG.appendChild(createSvgEl('circle', {
        class: 'pn-edge-dot',
        cx: endX.toFixed(1),
        cy: endY.toFixed(1),
        r: '3.6'
      }));

      // Active highlight ring pulse on midpoint when hovered
      edgeG.appendChild(createSvgEl('circle', {
        class: 'pn-edge-pulse',
        cx: midX.toFixed(1),
        cy: midY.toFixed(1),
        r: '4.2'
      }));

      edgesGroup.appendChild(edgeG);
      edgeMap.set(id, { group: edgeG, path: pathEl });
    });

    svg.appendChild(edgesGroup);

    // Apply stroke-dash animation lengths accurately after insertion into DOM
    edgeMap.forEach(function (entry, id) {
      const length = entry.path.getTotalLength();
      entry.path.style.strokeDasharray = length.toFixed(1);
      if (hasRevealed) {
        entry.path.style.strokeDashoffset = '0';
      } else {
        entry.path.style.strokeDashoffset = length.toFixed(1);
      }
      if (activePartnerId === id) {
        entry.group.classList.add('is-active');
      }
    });
  }

  /* Choreographed Scroll Reveal */
  function triggerReveal() {
    if (section.classList.contains('is-visible')) return;
    hasRevealed = true;
    section.classList.add('is-visible');

    // Draw lines outward from CASIC hub slightly after hub appears
    window.setTimeout(function () {
      let i = 0;
      edgeMap.forEach(function (entry) {
        const delay = prefersReducedMotion ? 0 : (i % 5) * 45;
        window.setTimeout(function () {
          entry.path.style.strokeDashoffset = '0';
        }, delay);
        i += 1;
      });
    }, prefersReducedMotion ? 0 : 280);

    // Mark ready after entrance finishes so hover transitions have zero delay
    window.setTimeout(function () {
      section.classList.add('is-ready');
    }, prefersReducedMotion ? 0 : 1200);
  }

  /* Active Highlight State (Hover / Focus / Touch Tap) */
  function setActivePartner(partnerId) {
    activePartnerId = partnerId;
    const hasActive = Boolean(partnerId);
    stage.classList.toggle('has-active', hasActive);

    nodeButtons.forEach(function (btn) {
      const id = btn.getAttribute('data-partner-id');
      const active = hasActive && id === partnerId;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    edgeMap.forEach(function (entry, id) {
      entry.group.classList.toggle('is-active', hasActive && id === partnerId);
    });
  }

  nodeButtons.forEach(function (btn) {
    const id = btn.getAttribute('data-partner-id');

    btn.addEventListener('mouseenter', function () {
      if (isTouchDevice) return;
      setActivePartner(id);
    });

    btn.addEventListener('mouseleave', function () {
      if (isTouchDevice) return;
      if (activePartnerId === id) {
        setActivePartner(null);
      }
    });

    btn.addEventListener('focus', function () {
      setActivePartner(id);
    });

    btn.addEventListener('blur', function () {
      if (activePartnerId === id) {
        setActivePartner(null);
      }
    });

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (activePartnerId === id) {
        setActivePartner(null);
      } else {
        setActivePartner(id);
      }
    });
  });

  // Clear active state cleanly when leaving the stage or tapping outside
  stage.addEventListener('mouseleave', function () {
    if (!isTouchDevice) {
      setActivePartner(null);
    }
  });

  document.addEventListener('click', function (e) {
    if (activePartnerId && !stage.contains(e.target)) {
      setActivePartner(null);
    }
  });

  // Initial render + dynamic resize sync so SVG connectors never drift
  renderConnections();

  let resizeRaf = 0;
  function scheduleRender() {
    if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
    resizeRaf = window.requestAnimationFrame(function () {
      resizeRaf = 0;
      renderConnections();
    });
  }

  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(scheduleRender);
    ro.observe(stage);
  }
  window.addEventListener('resize', scheduleRender, { passive: true });
  window.addEventListener('load', scheduleRender, { passive: true });

  // Scroll trigger via IntersectionObserver
  if (prefersReducedMotion || isTouchDevice || !('IntersectionObserver' in window)) {
    triggerReveal();
  } else {
    const io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            triggerReveal();
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.16, rootMargin: '0px 0px -40px 0px' }
    );
    io.observe(section);
  }
})();
