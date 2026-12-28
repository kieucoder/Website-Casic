/* ============================================================================
   CASIC.VN — UNIFIED MULTIMEDIA UPLOAD & MEDIA LIBRARY SERVICE (server/media-upload.js)
   - Zero-dependency Node.js multipart/form-data binary parser
   - Real magic-byte & security validation:
       * Images: JPG/JPEG, PNG, WEBP, GIF, and Safe SVG (blocks <script>, on*, javascript:, <foreignObject>)
       * Audio:  MP3, WAV, M4A, AAC, OGG
       * Video:  MP4, WEBM, MOV
   - Saves actual files into <PROJECT_ROOT>/uploads/media/<folder>/ (and keeps legacy uploads/news/ compatible)
   - Persists metadata & folders in server/data/media-manifest.json
   - Returns portable relative URLs: uploads/media/...
   ============================================================================ */

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const SIZE_LIMITS = {
  image: 25 * 1024 * 1024,  // 25MB per image
  audio: 50 * 1024 * 1024,  // 50MB per audio
  video: 150 * 1024 * 1024  // 150MB per video
};
const MAX_BATCH_BYTES = 200 * 1024 * 1024; // 200MB per multipart request

const EXT_INFO = {
  '.jpg':  { type: 'image', mime: 'image/jpeg', format: 'JPG' },
  '.jpeg': { type: 'image', mime: 'image/jpeg', format: 'JPG' },
  '.png':  { type: 'image', mime: 'image/png',  format: 'PNG' },
  '.webp': { type: 'image', mime: 'image/webp', format: 'WEBP' },
  '.gif':  { type: 'image', mime: 'image/gif',  format: 'GIF' },
  '.svg':  { type: 'image', mime: 'image/svg+xml', format: 'SVG' },
  '.mp3':  { type: 'audio', mime: 'audio/mpeg', format: 'MP3' },
  '.wav':  { type: 'audio', mime: 'audio/wav',  format: 'WAV' },
  '.m4a':  { type: 'audio', mime: 'audio/mp4',  format: 'M4A' },
  '.aac':  { type: 'audio', mime: 'audio/aac',  format: 'AAC' },
  '.ogg':  { type: 'audio', mime: 'audio/ogg',  format: 'OGG' },
  '.mp4':  { type: 'video', mime: 'video/mp4',  format: 'MP4' },
  '.webm': { type: 'video', mime: 'video/webm', format: 'WEBM' },
  '.mov':  { type: 'video', mime: 'video/quicktime', format: 'MOV' }
};

function stripVietnamese(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function sanitizeFolderPath(raw) {
  const clean = String(raw || '').trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  if (!clean) return '';
  const safeParts = clean.split('/').map((p) => stripVietnamese(p)).filter(Boolean);
  return safeParts.slice(0, 4).join('/');
}

/**
 * Strict SVG security check: rejects any SVG containing <script>, event handlers (on*),
 * javascript: URIs, <foreignObject>, <iframe>, <object>, <embed>, or external entity declarations.
 */
function validateSafeSvg(buf) {
  const text = buf.toString('utf8');
  if (!/<svg[\s>]/i.test(text)) return { ok: false, reason: 'Tệp SVG không có thẻ gốc <svg> hợp lệ.' };
  const dangerous = [
    /<script\b/i,
    /\bon[a-z]+\s*=/i,
    /javascript\s*:/i,
    /vbscript\s*:/i,
    /<foreignObject\b/i,
    /<iframe\b/i,
    /<object\b/i,
    /<embed\b/i,
    /<!ENTITY\b/i,
    /data\s*:\s*text\/html/i
  ];
  for (const re of dangerous) {
    if (re.test(text)) {
      return { ok: false, reason: 'Tệp SVG bị từ chối vì chứa mã kịch bản hoặc thẻ không an toàn (chống XSS).' };
    }
  }
  return { ok: true };
}

/**
 * Inspect binary magic bytes to verify true image/audio/video format.
 * Blocks disguised scripts/executables renamed to media extensions.
 */
function verifyMediaMagic(buf, extInfo) {
  if (!Buffer.isBuffer(buf) || buf.length < 4) return { ok: false, reason: 'Dữ liệu tệp không hợp lệ.' };

  if (extInfo.format === 'SVG') {
    return validateSafeSvg(buf);
  }
  if (extInfo.format === 'JPG') {
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ok: true, format: 'JPG', ext: '.jpg', mime: 'image/jpeg' };
    // Allow if actually PNG/WEBP/GIF saved with .jpg extension
    if (buf.length >= 12 && buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 && buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50) {
      return { ok: true, format: 'WEBP', ext: '.webp', mime: 'image/webp' };
    }
    if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
      return { ok: true, format: 'PNG', ext: '.png', mime: 'image/png' };
    }
    return { ok: false, reason: 'Tệp không phải hình ảnh JPG hợp lệ (sai chữ ký nhị phân).' };
  }
  if (extInfo.format === 'PNG') {
    if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 && buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a) {
      return { ok: true, format: 'PNG', ext: '.png', mime: 'image/png' };
    }
    return { ok: false, reason: 'Tệp không phải hình ảnh PNG hợp lệ.' };
  }
  if (extInfo.format === 'WEBP') {
    if (buf.length >= 12 && buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 && buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50) {
      return { ok: true, format: 'WEBP', ext: '.webp', mime: 'image/webp' };
    }
    return { ok: false, reason: 'Tệp không phải hình ảnh WEBP hợp lệ.' };
  }
  if (extInfo.format === 'GIF') {
    const sig = buf.slice(0, 6).toString('ascii');
    if (sig === 'GIF87a' || sig === 'GIF89a') return { ok: true, format: 'GIF', ext: '.gif', mime: 'image/gif' };
    return { ok: false, reason: 'Tệp không phải hình ảnh GIF hợp lệ.' };
  }
  // Audio
  if (extInfo.format === 'MP3') {
    const isId3 = buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33; // ID3
    const isSync = buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0;         // MPEG frame sync
    if (isId3 || isSync) return { ok: true };
    return { ok: false, reason: 'Tệp không phải âm thanh MP3 hợp lệ.' };
  }
  if (extInfo.format === 'WAV') {
    if (buf.length >= 12 && buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WAVE') return { ok: true };
    return { ok: false, reason: 'Tệp không phải âm thanh WAV hợp lệ.' };
  }
  if (extInfo.format === 'OGG') {
    if (buf.slice(0, 4).toString('ascii') === 'OggS') return { ok: true };
    return { ok: false, reason: 'Tệp không phải âm thanh OGG hợp lệ.' };
  }
  if (extInfo.format === 'AAC') {
    const isAdts = buf[0] === 0xff && (buf[1] & 0xf0) === 0xf0;
    const isAdif = buf.slice(0, 4).toString('ascii') === 'ADIF';
    const isFtyp = buf.length >= 8 && buf.slice(4, 8).toString('ascii') === 'ftyp';
    if (isAdts || isAdif || isFtyp) return { ok: true };
    return { ok: false, reason: 'Tệp không phải âm thanh AAC hợp lệ.' };
  }
  if (extInfo.format === 'M4A' || extInfo.format === 'MP4' || extInfo.format === 'MOV') {
    if (buf.length >= 8 && (buf.slice(4, 8).toString('ascii') === 'ftyp' || buf.slice(4, 8).toString('ascii') === 'moov' || buf.slice(4, 8).toString('ascii') === 'mdat' || buf.slice(4, 8).toString('ascii') === 'wide')) {
      return { ok: true };
    }
    return { ok: false, reason: 'Tệp không phải định dạng ' + extInfo.format + ' hợp lệ.' };
  }
  if (extInfo.format === 'WEBM') {
    // EBML header: 1A 45 DF A3
    if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return { ok: true };
    return { ok: false, reason: 'Tệp không phải video WEBM hợp lệ.' };
  }
  return { ok: false, reason: 'Định dạng tệp không được hỗ trợ.' };
}

function readImageDimensions(buf, format) {
  try {
    if (format === 'PNG' && buf.length >= 24) {
      return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    }
    if (format === 'GIF' && buf.length >= 10) {
      return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
    }
    if (format === 'JPEG' || format === 'JPG') {
      let i = 2;
      while (i + 9 < buf.length) {
        if (buf[i] !== 0xff) break;
        const marker = buf[i + 1];
        const len = buf.readUInt16BE(i + 2);
        if (marker >= 0xc0 && marker <= 0xc3) {
          return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
        }
        if (len < 2) break;
        i += 2 + len;
      }
    }
  } catch (_) {}
  return { width: 0, height: 0 };
}

function parseMultipartRequest(req, maxBytes = MAX_BATCH_BYTES) {
  return new Promise((resolve, reject) => {
    const contentType = String(req.headers['content-type'] || '');
    const match = contentType.match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);
    if (!match) {
      return reject(Object.assign(new Error('Yêu cầu phải sử dụng multipart/form-data hợp lệ.'), { statusCode: 400 }));
    }
    const boundaryStr = match[1] || match[2];
    const boundaryBuf = Buffer.from('--' + boundaryStr);

    const chunks = [];
    let total = 0;
    let aborted = false;

    req.on('data', (chunk) => {
      if (aborted) return;
      total += chunk.length;
      if (total > maxBytes) {
        aborted = true;
        reject(Object.assign(new Error('Tổng dung lượng tệp tải lên vượt quá giới hạn cho phép (tối đa 200MB mỗi lượt).'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('error', (err) => {
      if (!aborted) reject(err);
    });

    req.on('end', () => {
      if (aborted) return;
      try {
        const body = Buffer.concat(chunks);
        const fields = {};
        const files = [];
        const headerSep = Buffer.from('\r\n\r\n');

        let pos = body.indexOf(boundaryBuf);
        while (pos !== -1) {
          pos += boundaryBuf.length;
          if (body[pos] === 0x2d && body[pos + 1] === 0x2d) break;
          if (body[pos] === 0x0d && body[pos + 1] === 0x0a) pos += 2;

          const nextPos = body.indexOf(boundaryBuf, pos);
          if (nextPos === -1) break;

          let partEnd = nextPos;
          if (partEnd >= 2 && body[partEnd - 2] === 0x0d && body[partEnd - 1] === 0x0a) {
            partEnd -= 2;
          }

          const sepIdx = body.indexOf(headerSep, pos);
          if (sepIdx !== -1 && sepIdx < partEnd) {
            const rawHeaders = body.slice(pos, sepIdx).toString('utf8');
            const contentBuf = body.slice(sepIdx + 4, partEnd);

            const dispMatch = rawHeaders.match(/Content-Disposition:\s*form-data;([^\r\n]+)/i);
            if (dispMatch) {
              const nameMatch = dispMatch[1].match(/name="([^"]+)"/i);
              const fileMatch = dispMatch[1].match(/filename="([^"]*)"/i);
              const typeMatch = rawHeaders.match(/Content-Type:\s*([^\r\n]+)/i);
              const fieldName = nameMatch ? nameMatch[1] : '';

              if (fileMatch) {
                const origFileName = path.basename(fileMatch[1] || 'upload.bin');
                files.push({
                  fieldName,
                  originalName: origFileName,
                  mimeType: typeMatch ? typeMatch[1].trim().toLowerCase() : 'application/octet-stream',
                  buffer: contentBuf
                });
              } else if (fieldName) {
                fields[fieldName] = contentBuf.toString('utf8').trim();
              }
            }
          }
          pos = nextPos;
        }

        resolve({ fields, files });
      } catch (err) {
        reject(Object.assign(new Error('Không thể phân tích dữ liệu tệp tải lên.'), { statusCode: 400 }));
      }
    });
  });
}

function initMediaUploadService(projectRoot) {
  // Store uploaded files OUTSIDE the workspace folder so VS Code Live Server
  // NEVER triggers a WebSocket page reload when an admin uploads an image!
  const externalUploadsRoot = process.env.CASIC_UPLOADS_DIR
    ? path.resolve(process.env.CASIC_UPLOADS_DIR)
    : path.join(os.homedir(), '.casic-uploads');
  const newsUploadsDir = path.join(externalUploadsRoot, 'news');
  const mediaRootDir = path.join(externalUploadsRoot, 'media');
  const manifestPath = path.join(externalUploadsRoot, 'media-manifest.json');

  fs.mkdirSync(newsUploadsDir, { recursive: true });
  fs.mkdirSync(mediaRootDir, { recursive: true });

  function resolveDiskPath(relUrl) {
    const clean = String(relUrl || '').replace(/^\/+/, '').replace(/\\/g, '/');
    if (clean.indexOf('uploads/') === 0) {
      const sub = clean.slice('uploads/'.length);
      const extCandidate = path.resolve(externalUploadsRoot, sub);
      if (extCandidate.startsWith(externalUploadsRoot) && fs.existsSync(extCandidate)) {
        return extCandidate;
      }
    }
    const legacyCandidate = path.resolve(projectRoot, clean);
    if (legacyCandidate.startsWith(projectRoot) && fs.existsSync(legacyCandidate)) {
      return legacyCandidate;
    }
    return '';
  }

  function readManifest() {
    try {
      if (!fs.existsSync(manifestPath)) return [];
      const raw = fs.readFileSync(manifestPath, 'utf8');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function writeManifest(list) {
    fs.writeFileSync(manifestPath, JSON.stringify(list, null, 2), 'utf8');
  }

  function listMedia() {
    const manifest = readManifest();
    const valid = [];

    manifest.forEach((item) => {
      if (!item || !item.url) return;
      const fullPath = resolveDiskPath(item.url);
      if (fullPath && fs.existsSync(fullPath)) {
        const stat = fs.statSync(fullPath);
        item.sizeBytes = stat.size;
        if (!item.mediaType) {
          const ext = path.extname(fullPath).toLowerCase();
          item.mediaType = (EXT_INFO[ext] && EXT_INFO[ext].type) || 'image';
        }
        valid.push(item);
      }
    });

    valid.sort((a, b) => String(b.createdAt || b.uploadedAt || '').localeCompare(String(a.createdAt || a.uploadedAt || '')));
    if (valid.length !== manifest.length) writeManifest(valid);
    return valid;
  }

  function saveUploadedFiles(files, fields) {
    if (!Array.isArray(files) || !files.length) {
      throw Object.assign(new Error('Không có tệp nào được gửi lên.'), { statusCode: 400 });
    }

    const titleHint = String((fields && fields.title) || '').trim();
    const category = String((fields && fields.category) || 'Thư viện').trim();
    const folderReq = sanitizeFolderPath(fields && fields.folder);
    const manifest = listMedia();
    const savedItems = [];

    for (const f of files) {
      const origName = path.basename(String(f.originalName || 'file.bin'));
      const origExt = path.extname(origName).toLowerCase();
      const extInfo = EXT_INFO[origExt];

      if (!extInfo) {
        throw Object.assign(
          new Error(`Tệp "${origName}" không hợp lệ. Chỉ chấp nhận Ảnh (JPG, PNG, WEBP, GIF, SVG), Âm thanh (MP3, WAV, M4A, AAC, OGG) hoặc Video (MP4, WEBM, MOV).`),
          { statusCode: 400 }
        );
      }

      if (!f.buffer || f.buffer.length === 0) {
        throw Object.assign(new Error(`Tệp "${origName}" bị rỗng (0 byte).`), { statusCode: 400 });
      }

      const maxBytes = SIZE_LIMITS[extInfo.type] || SIZE_LIMITS.image;
      if (f.buffer.length > maxBytes) {
        const limMb = Math.round(maxBytes / (1024 * 1024));
        throw Object.assign(
          new Error(`Tệp "${origName}" (${(f.buffer.length / (1024 * 1024)).toFixed(2)} MB) vượt quá giới hạn ${limMb}MB cho loại ${extInfo.type}.`),
          { statusCode: 413 }
        );
      }

      const magic = verifyMediaMagic(f.buffer, extInfo);
      if (!magic.ok) {
        throw Object.assign(new Error(`Tệp "${origName}": ${magic.reason}`), { statusCode: 400 });
      }

      const finalExt = magic.ext || origExt;
      const finalFormat = magic.format || extInfo.format;
      const finalMime = magic.mime || extInfo.mime;

      const defaultSub = extInfo.type === 'audio' ? 'audio/introductions' : (extInfo.type === 'video' ? 'videos/introductions' : 'images/news');
      const targetSubFolder = folderReq || defaultSub;
      const useLegacyNewsDir = targetSubFolder === 'news';
      const targetAbsDir = useLegacyNewsDir
        ? newsUploadsDir
        : path.join(mediaRootDir, ...targetSubFolder.split('/'));
      fs.mkdirSync(targetAbsDir, { recursive: true });

      const baseSlug = stripVietnamese(titleHint || origName.replace(/\.[^.]+$/, '')) || ('casic-' + extInfo.type);
      const now = new Date();
      const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
      const uniq = crypto.randomBytes(4).toString('hex');
      const storedName = `${baseSlug}-${stamp}-${uniq}${finalExt}`;
      const fullPath = path.join(targetAbsDir, storedName);

      fs.writeFileSync(fullPath, f.buffer);
      const stat = fs.statSync(fullPath);

      const relUrl = useLegacyNewsDir
        ? ('uploads/news/' + storedName)
        : ('uploads/media/' + targetSubFolder + '/' + storedName);

      const dims = extInfo.type === 'image' ? readImageDimensions(f.buffer, finalFormat) : { width: 0, height: 0 };
      const record = {
        id: 'med-srv-' + Date.now().toString(36) + '-' + uniq,
        title: titleHint || origName.replace(/\.[^.]+$/, ''),
        fileName: storedName,
        originalName: origName,
        storedName: storedName,
        url: relUrl,
        mediaType: extInfo.type, // 'image' | 'audio' | 'video'
        folder: targetSubFolder,
        category: category,
        format: finalFormat,
        mimeType: finalMime,
        sizeBytes: stat.size,
        dimensions: dims.width && dims.height ? `${dims.width} × ${dims.height} px` : '—',
        duration: '',
        alt: '',
        description: '',
        archived: false,
        uploadedAt: now.toISOString().slice(0, 10),
        createdAt: now.toISOString(),
        serverStored: true
      };

      manifest.unshift(record);
      savedItems.push(record);
    }

    writeManifest(manifest);
    return savedItems;
  }

  function updateMediaMeta(id, patch) {
    const manifest = listMedia();
    const target = manifest.find((m) => m.id === id);
    if (!target) {
      throw Object.assign(new Error('Không tìm thấy tệp trong thư viện máy chủ.'), { statusCode: 404 });
    }
    if (patch && typeof patch.title === 'string' && patch.title.trim()) target.title = patch.title.trim();
    if (patch && typeof patch.alt === 'string') target.alt = patch.alt.trim();
    if (patch && typeof patch.description === 'string') target.description = patch.description.trim();
    if (patch && typeof patch.folder === 'string' && patch.folder.trim()) target.folder = sanitizeFolderPath(patch.folder) || target.folder;
    if (patch && typeof patch.duration === 'string') target.duration = patch.duration.trim();
    if (patch && typeof patch.dimensions === 'string' && patch.dimensions.trim()) target.dimensions = patch.dimensions.trim();
    if (patch && typeof patch.archived === 'boolean') target.archived = patch.archived;
    writeManifest(manifest);
    return target;
  }

  function renameMedia(id, newTitle) {
    const cleanTitle = String(newTitle || '').trim();
    if (!cleanTitle) {
      throw Object.assign(new Error('Tên hiển thị tệp không được để trống.'), { statusCode: 400 });
    }
    return updateMediaMeta(id, { title: cleanTitle });
  }

  function deleteMedia(id) {
    const manifest = listMedia();
    const idx = manifest.findIndex((m) => m.id === id);
    if (idx === -1) {
      throw Object.assign(new Error('Không tìm thấy tệp cần xóa.'), { statusCode: 404 });
    }
    const target = manifest[idx];
    const fullPath = resolveDiskPath(target.url);
    if (fullPath && fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
    manifest.splice(idx, 1);
    writeManifest(manifest);
    return target;
  }

  return {
    externalUploadsRoot,
    newsUploadsDir,
    mediaRootDir,
    resolveDiskPath,
    parseMultipartRequest,
    listMedia,
    saveUploadedFiles,
    updateMediaMeta,
    renameMedia,
    deleteMedia
  };
}

module.exports = { initMediaUploadService, SIZE_LIMITS, EXT_INFO };
