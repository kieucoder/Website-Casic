/* ==========================================================================
   CASIC.VN — Zero-Dependency .env Loader (server/env.js)
   Loads key=value pairs from project root .env into process.env without
   overwriting variables already set by the host environment.
   ========================================================================== */

'use strict';

const fs = require('fs');
const path = require('path');

function loadEnv(envPath) {
  const target = envPath || path.resolve(__dirname, '..', '.env');
  if (!fs.existsSync(target)) return false;

  const raw = fs.readFileSync(target, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key && process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
  return true;
}

module.exports = { loadEnv };
