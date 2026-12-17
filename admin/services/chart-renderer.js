/* ============================================================================
   CASIC ADMIN — ZERO-DEPENDENCY SVG CHART RENDERER
   File: admin/services/chart-renderer.js
   Renders crisp, data-driven institutional SVG charts (grouped column,
   horizontal bar, and donut charts) directly from live DataService metrics.
   ============================================================================ */

(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /**
   * Multi-series grouped column chart (e.g., Hoạt động theo tháng)
   * series: [{ label, color, values: [n1, n2, ...] }]
   */
  function renderGroupedBarChart(labels, series) {
    var W = 600;
    var H = 235;
    var padL = 36;
    var padR = 14;
    var padT = 18;
    var padB = 34;
    var chartW = W - padL - padR;
    var chartH = H - padT - padB;

    var maxVal = 4;
    series.forEach(function (s) {
      s.values.forEach(function (v) { if (v > maxVal) maxVal = v; });
    });
    var niceMax = Math.ceil(maxVal / 4) * 4;

    var gridHtml = '';
    for (var g = 0; g <= 4; g += 1) {
      var yVal = Math.round((niceMax / 4) * g);
      var y = padT + chartH - (chartH * g) / 4;
      gridHtml +=
        '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="#E2E8F0" stroke-dasharray="' + (g === 0 ? '' : '3 3') + '" />' +
        '<text x="' + (padL - 8) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#64748B">' + yVal + '</text>';
    }

    var groupW = chartW / Math.max(1, labels.length);
    var barGap = 4;
    var barW = Math.min(20, Math.max(8, (groupW - 22) / Math.max(1, series.length) - barGap));
    var barsHtml = '';

    labels.forEach(function (lbl, idx) {
      var groupStart = padL + idx * groupW + (groupW - (series.length * barW + (series.length - 1) * barGap)) / 2;
      series.forEach(function (s, sIdx) {
        var val = s.values[idx] || 0;
        var h = niceMax > 0 ? (val / niceMax) * chartH : 0;
        var x = groupStart + sIdx * (barW + barGap);
        var y = padT + chartH - h;
        barsHtml +=
          '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(0, h).toFixed(1) + '" rx="4" fill="' + s.color + '">' +
            '<title>' + esc(lbl + ' — ' + s.label + ': ' + val) + '</title>' +
          '</rect>';
        if (val > 0) {
          barsHtml +=
            '<text x="' + (x + barW / 2).toFixed(1) + '" y="' + (y - 4).toFixed(1) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#334155">' + val + '</text>';
        }
      });
      var cx = padL + idx * groupW + groupW / 2;
      barsHtml +=
        '<text x="' + cx.toFixed(1) + '" y="' + (H - 11) + '" text-anchor="middle" font-size="11" font-weight="600" fill="#475569">' + esc(lbl) + '</text>';
    });

    var legendHtml =
      '<div class="adm-chart-legend">' +
        series.map(function (s) {
          return '<span class="adm-chart-legend__item"><span class="adm-chart-legend__dot" style="background:' + s.color + '"></span>' + esc(s.label) + '</span>';
        }).join('') +
      '</div>';

    return (
      '<div class="adm-chart-box">' +
        '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block;" role="img" aria-label="Biểu đồ hoạt động theo tháng">' +
          gridHtml + barsHtml +
        '</svg>' +
        legendHtml +
      '</div>'
    );
  }

  /**
   * Horizontal bar chart (e.g., Đặt phòng theo cơ sở, Đăng ký sự kiện)
   * items: [{ label, value, color, sub }]
   */
  function renderHorizontalBars(items) {
    if (!items || !items.length) {
      return '<div class="adm-empty"><div class="adm-empty__title">Chưa có dữ liệu biểu đồ</div></div>';
    }
    var maxVal = Math.max.apply(null, items.map(function (i) { return i.value || 0; }).concat([1]));
    var palette = ['#0B2A4A', '#1565C0', '#14B8A6', '#F4C95D', '#16A34A', '#64748B'];

    return (
      '<div style="display:flex;flex-direction:column;gap:12px;">' +
        items.map(function (item, idx) {
          var pct = Math.round(((item.value || 0) / maxVal) * 100);
          var color = item.color || palette[idx % palette.length];
          return (
            '<div>' +
              '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:4px;">' +
                '<span style="font-size:0.81rem;font-weight:700;color:#0B2A4A;">' + esc(item.label) +
                  (item.sub ? ' <span style="font-weight:500;color:#64748B;font-size:0.74rem;">(' + esc(item.sub) + ')</span>' : '') +
                '</span>' +
                '<span style="font-family:var(--adm-font-head);font-size:0.83rem;font-weight:800;color:#0B2A4A;">' + esc(item.value) + '</span>' +
              '</div>' +
              '<div style="height:10px;border-radius:999px;background:#EBF1F8;overflow:hidden;">' +
                '<div style="width:' + Math.max(pct, item.value > 0 ? 4 : 0) + '%;height:100%;border-radius:999px;background:' + color + ';transition:width 320ms ease;"></div>' +
              '</div>' +
            '</div>'
          );
        }).join('') +
      '</div>'
    );
  }

  /**
   * Donut chart with side legend (e.g., Thống kê tư vấn)
   * segments: [{ label, value, color }]
   */
  function renderDonutChart(segments, centerLabel) {
    var total = (segments || []).reduce(function (sum, s) { return sum + (s.value || 0); }, 0);
    var r = 64;
    var cx = 86;
    var cy = 86;
    var circ = 2 * Math.PI * r;
    var offset = 0;

    var arcs = '';
    if (total === 0) {
      arcs = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#E2E8F0" stroke-width="22" />';
    } else {
      segments.forEach(function (seg) {
        if (!seg.value) return;
        var frac = seg.value / total;
        var dash = frac * circ;
        arcs +=
          '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + seg.color + '" stroke-width="22" ' +
            'stroke-dasharray="' + dash.toFixed(2) + ' ' + (circ - dash).toFixed(2) + '" ' +
            'stroke-dashoffset="' + (-offset).toFixed(2) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')">' +
            '<title>' + esc(seg.label + ': ' + seg.value) + '</title>' +
          '</circle>';
        offset += dash;
      });
    }

    var legend = segments.map(function (seg) {
      var pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
      return (
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:0.8rem;">' +
          '<span style="display:inline-flex;align-items:center;gap:7px;color:#334155;font-weight:600;">' +
            '<span style="width:10px;height:10px;border-radius:3px;background:' + seg.color + ';flex-shrink:0;"></span>' +
            esc(seg.label) +
          '</span>' +
          '<strong style="color:#0B2A4A;white-space:nowrap;">' + seg.value + ' <span style="color:#64748B;font-weight:500;">(' + pct + '%)</span></strong>' +
        '</div>'
      );
    }).join('');

    return (
      '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:20px;">' +
        '<svg viewBox="0 0 172 172" style="width:162px;height:162px;flex-shrink:0;" role="img" aria-label="Biểu đồ tỷ trọng">' +
          arcs +
          '<text x="' + cx + '" y="' + (cy - 3) + '" text-anchor="middle" font-size="24" font-weight="800" fill="#0B2A4A" font-family="Be Vietnam Pro, sans-serif">' + total + '</text>' +
          '<text x="' + cx + '" y="' + (cy + 15) + '" text-anchor="middle" font-size="10.5" font-weight="600" fill="#64748B">' + esc(centerLabel || 'Tổng số') + '</text>' +
        '</svg>' +
        '<div style="flex:1;min-width:190px;display:flex;flex-direction:column;gap:8px;">' + legend + '</div>' +
      '</div>'
    );
  }

  global.CASIC_ADMIN_CHARTS = {
    renderGroupedBarChart: renderGroupedBarChart,
    renderHorizontalBars: renderHorizontalBars,
    renderDonutChart: renderDonutChart
  };
})(window);
