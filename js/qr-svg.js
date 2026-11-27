/* ==========================================================================
   CASIC.VN — Lightweight Zero-Dependency ISO/IEC 18004 QR Code SVG Generator
   Supports Byte Mode Versions 1–6 (EC Level M) — Renders Crisp Vector SVG
   for E-Ticket Check-in ("SCAN TO CHECK-IN") without external heavy libraries.
   ========================================================================== */
(function (global) {
  'use strict';

  // GF(256) exp/log tables (polynomial 0x11d)
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
  }

  function polyMul(a, b) {
    const out = new Uint8Array(a.length + b.length - 1);
    for (let i = 0; i < a.length; i++) {
      for (let j = 0; j < b.length; j++) {
        out[i + j] ^= gfMul(a[i], b[j]);
      }
    }
    return out;
  }

  function rsGenPoly(ecLen) {
    let g = new Uint8Array([1]);
    for (let i = 0; i < ecLen; i++) {
      g = polyMul(g, new Uint8Array([1, EXP[i]]));
    }
    return g;
  }

  function rsCompute(data, ecLen) {
    const gen = rsGenPoly(ecLen);
    const rem = new Uint8Array(ecLen);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ rem[0];
      rem.copyWithin(0, 1);
      rem[ecLen - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < ecLen; j++) {
          rem[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return rem;
  }

  // QR Version Specs (EC Level M: 15% recovery)
  // [version, size, totalDataCW, ecCWPerBlock, numBlocks, alignCoords]
  const VERSIONS = [
    [1, 21, 16, 10, 1, []],
    [2, 25, 28, 16, 1, [6, 18]],
    [3, 29, 44, 26, 1, [6, 22]],
    [4, 33, 64, 18, 2, [6, 26]],
    [5, 37, 86, 24, 2, [6, 30]],
    [6, 41, 108, 16, 4, [6, 34]]
  ];

  function encodeUtf8Bytes(text) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(String(text)));
    }
    const str = unescape(encodeURIComponent(String(text)));
    const arr = [];
    for (let i = 0; i < str.length; i++) arr.push(str.charCodeAt(i));
    return arr;
  }

  function makeQRMatrix(text) {
    const bytes = encodeUtf8Bytes(text || 'CASIC');
    let spec = VERSIONS[VERSIONS.length - 1];
    for (let i = 0; i < VERSIONS.length; i++) {
      // Byte mode overhead: 4-bit mode + 8-bit count + 4-bit terminator = 2 bytes max
      if (bytes.length + 2 <= VERSIONS[i][2]) {
        spec = VERSIONS[i];
        break;
      }
    }
    const size = spec[1];
    const totalDataCW = spec[2];
    const ecLen = spec[3];
    const numBlocks = spec[4];
    const alignCoords = spec[5];

    const payload = bytes.slice(0, totalDataCW - 2);
    const bits = [];
    const pushBits = function (val, len) {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    pushBits(0x4, 4); // Byte mode
    pushBits(payload.length, 8);
    for (let i = 0; i < payload.length; i++) pushBits(payload[i], 8);
    // Terminator
    const capBits = totalDataCW * 8;
    for (let i = 0; i < 4 && bits.length < capBits; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataCW = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      dataCW.push(b);
    }
    const padBytes = [0xec, 0x11];
    let padIdx = 0;
    while (dataCW.length < totalDataCW) {
      dataCW.push(padBytes[padIdx % 2]);
      padIdx++;
    }

    // Split into blocks & compute RS EC
    const blockSize = Math.floor(totalDataCW / numBlocks);
    const dataBlocks = [];
    const ecBlocks = [];
    for (let b = 0; b < numBlocks; b++) {
      const slice = new Uint8Array(dataCW.slice(b * blockSize, (b + 1) * blockSize));
      dataBlocks.push(slice);
      ecBlocks.push(rsCompute(slice, ecLen));
    }

    const finalCW = [];
    for (let i = 0; i < blockSize; i++) {
      for (let b = 0; b < numBlocks; b++) finalCW.push(dataBlocks[b][i]);
    }
    for (let i = 0; i < ecLen; i++) {
      for (let b = 0; b < numBlocks; b++) finalCW.push(ecBlocks[b][i]);
    }

    // Matrix setup: 0 = light, 1 = dark, -1 = unset
    const mod = Array.from({ length: size }, function () { return new Int8Array(size).fill(-1); });
    const isFunc = Array.from({ length: size }, function () { return new Uint8Array(size); });

    const setFunc = function (r, c, dark) {
      if (r < 0 || r >= size || c < 0 || c >= size) return;
      mod[r][c] = dark ? 1 : 0;
      isFunc[r][c] = 1;
    };

    const drawFinder = function (tr, tc) {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = tr + dr;
          const c = tc + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const on =
            dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 &&
            (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
          setFunc(r, c, on);
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Alignment patterns
    for (let i = 0; i < alignCoords.length; i++) {
      for (let j = 0; j < alignCoords.length; j++) {
        const cr = alignCoords[i];
        const cc = alignCoords[j];
        if (isFunc[cr][cc]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const on = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
            setFunc(cr + dr, cc + dc, on);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      if (!isFunc[6][i]) setFunc(6, i, i % 2 === 0);
      if (!isFunc[i][6]) setFunc(i, 6, i % 2 === 0);
    }

    // Reserve format info + dark module
    for (let i = 0; i < 9; i++) {
      if (!isFunc[8][i]) setFunc(8, i, false);
      if (!isFunc[i][8]) setFunc(i, 8, false);
    }
    for (let i = size - 8; i < size; i++) {
      if (!isFunc[8][i]) setFunc(8, i, false);
      if (!isFunc[i][8]) setFunc(i, 8, false);
    }
    setFunc(size - 8, 8, true);

    // Place data bits (zigzag) + apply mask 0 ((r + c) % 2 === 0)
    const allBits = [];
    for (let i = 0; i < finalCW.length; i++) {
      for (let b = 7; b >= 0; b--) allBits.push((finalCW[i] >> b) & 1);
    }

    let bitIdx = 0;
    let upward = true;
    for (let col = size - 1; col >= 1; col -= 2) {
      if (col === 6) col = 5;
      for (let step = 0; step < size; step++) {
        const row = upward ? size - 1 - step : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = col - dx;
          if (isFunc[row][c]) continue;
          const bit = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
          const masked = ((row + c) % 2 === 0) ? (bit ^ 1) : bit;
          mod[row][c] = masked;
        }
      }
      upward = !upward;
    }

    // Format info for EC Level M (00) + Mask 0 (000) -> 15-bit BCH + XOR 0x5412 = 0x5412
    const fmt = 0x5412;
    for (let i = 0; i <= 5; i++) setFunc(8, i, ((fmt >> (14 - i)) & 1) === 1);
    setFunc(8, 7, ((fmt >> 8) & 1) === 1);
    setFunc(8, 8, ((fmt >> 7) & 1) === 1);
    setFunc(7, 8, ((fmt >> 6) & 1) === 1);
    for (let i = 9; i < 15; i++) setFunc(14 - i, 8, ((fmt >> (14 - i)) & 1) === 1);

    for (let i = 0; i < 8; i++) setFunc(8, size - 1 - i, ((fmt >> i) & 1) === 1);
    for (let i = 0; i < 7; i++) setFunc(size - 7 + i, 8, ((fmt >> (14 - i)) & 1) === 1);

    return mod;
  }

  function renderQrSvg(text, options) {
    const opts = options || {};
    const fg = opts.fg || 'var(--ink, #17140F)';
    const bg = opts.bg || 'var(--surface, #FFFFFF)';
    const label = opts.ariaLabel || ('Mã QR check-in ' + text);
    const matrix = makeQRMatrix(text);
    const size = matrix.length;
    const quiet = 2;
    const total = size + quiet * 2;
    let d = '';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (matrix[r][c] === 1) {
          d += 'M' + (c + quiet) + ' ' + (r + quiet) + 'h1v1h-1z';
        }
      }
    }
    return (
      '<svg class="casic-qr-svg" viewBox="0 0 ' + total + ' ' + total + '" ' +
      'width="' + (opts.size || 184) + '" height="' + (opts.size || 184) + '" ' +
      'role="img" aria-label="' + String(label).replace(/"/g, '&quot;') + '" ' +
      'shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="' + total + '" height="' + total + '" fill="' + bg + '"/>' +
      '<path d="' + d + '" fill="' + fg + '"/>' +
      '</svg>'
    );
  }

  global.CASIC_QR = {
    makeMatrix: makeQRMatrix,
    renderSvg: renderQrSvg
  };
})(typeof window !== 'undefined' ? window : globalThis);
