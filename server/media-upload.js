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
  image: (parseInt(process.env.CASIC_MAX_IMAGE_MB || '20', 10) || 20) * 1024 * 1024,       // 20MB per image
  audio: (parseInt(process.env.CASIC_MAX_AUDIO_MB || '100', 10) || 100) * 1024 * 1024,    // 100MB per audio
  video: (parseInt(process.env.CASIC_MAX_VIDEO_MB || '500', 10) || 500) * 1024 * 1024,    // 500MB per video
  document: (parseInt(process.env.CASIC_MAX_DOC_MB || '100', 10) || 100) * 1024 * 1024    // 100MB per document
};
const MAX_BATCH_BYTES = (parseInt(process.env.CASIC_MAX_BATCH_MB || '550', 10) || 550) * 1024 * 1024;

const EXT_INFO = {
  // Images
  '.jpg':  { type: 'image', mime: 'image/jpeg', format: 'JPG' },
  '.jpeg': { type: 'image', mime: 'image/jpeg', format: 'JPG' },
  '.png':  { type: 'image', mime: 'image/png',  format: 'PNG' },
  '.webp': { type: 'image', mime: 'image/webp', format: 'WEBP' },
  '.gif':  { type: 'image', mime: 'image/gif',  format: 'GIF' },
  '.svg':  { type: 'image', mime: 'image/svg+xml', format: 'SVG' },
  // Audio
  '.mp3':  { type: 'audio', mime: 'audio/mpeg', format: 'MP3' },
  '.wav':  { type: 'audio', mime: 'audio/wav',  format: 'WAV' },
  '.ogg':  { type: 'audio', mime: 'audio/ogg',  format: 'OGG' },
  '.m4a':  { type: 'audio', mime: 'audio/mp4',  format: 'M4A' },
  '.aac':  { type: 'audio', mime: 'audio/aac',  format: 'AAC' },
  '.flac': { type: 'audio', mime: 'audio/flac', format: 'FLAC' },
  '.opus': { type: 'audio', mime: 'audio/opus', format: 'OPUS' },
  // Video
  '.mp4':  { type: 'video', mime: 'video/mp4',  format: 'MP4' },
  '.webm': { type: 'video', mime: 'video/webm', format: 'WEBM' },
  '.mov':  { type: 'video', mime: 'video/quicktime', format: 'MOV' },
  '.m4v':  { type: 'video', mime: 'video/x-m4v', format: 'M4V' },
  '.avi':  { type: 'video', mime: 'video/x-msvideo', format: 'AVI' },
  '.mkv':  { type: 'video', mime: 'video/x-matroska', format: 'MKV' },
  '.ogv':  { type: 'video', mime: 'video/ogg', format: 'OGV' },
  // Documents
  '.pdf':  { type: 'document', mime: 'application/pdf', format: 'PDF' },
  '.doc':  { type: 'document', mime: 'application/msword', format: 'DOC' },
  '.docx': { type: 'document', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', format: 'DOCX' },
  '.xls':  { type: 'document', mime: 'application/vnd.ms-excel', format: 'XLS' },
  '.xlsx': { type: 'document', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', format: 'XLSX' },
  '.ppt':  { type: 'document', mime: 'application/vnd.ms-powerpoint', format: 'PPT' },
  '.pptx': { type: 'document', mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', format: 'PPTX' },
  '.zip':  { type: 'document', mime: 'application/zip', format: 'ZIP' }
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
  if (extInfo.format === 'OGG' || extInfo.format === 'OPUS' || extInfo.format === 'OGV') {
    if (buf.slice(0, 4).toString('ascii') === 'OggS') return { ok: true };
    return { ok: false, reason: 'Tệp không phải định dạng ' + extInfo.format + ' hợp lệ (thiếu chữ ký OggS).' };
  }
  if (extInfo.format === 'FLAC') {
    if (buf.slice(0, 4).toString('ascii') === 'fLaC') return { ok: true };
    return { ok: false, reason: 'Tệp không phải âm thanh FLAC hợp lệ.' };
  }
  if (extInfo.format === 'AAC') {
    const isAdts = buf[0] === 0xff && (buf[1] & 0xf0) === 0xf0;
    const isAdif = buf.slice(0, 4).toString('ascii') === 'ADIF';
    const isFtyp = buf.length >= 8 && buf.slice(4, 8).toString('ascii') === 'ftyp';
    if (isAdts || isAdif || isFtyp) return { ok: true };
    return { ok: false, reason: 'Tệp không phải âm thanh AAC hợp lệ.' };
  }
  if (extInfo.format === 'M4A' || extInfo.format === 'MP4' || extInfo.format === 'MOV' || extInfo.format === 'M4V') {
    if (buf.length >= 8 && (buf.slice(4, 8).toString('ascii') === 'ftyp' || buf.slice(4, 8).toString('ascii') === 'moov' || buf.slice(4, 8).toString('ascii') === 'mdat' || buf.slice(4, 8).toString('ascii') === 'wide')) {
      return { ok: true };
    }
    return { ok: false, reason: 'Tệp không phải định dạng ' + extInfo.format + ' hợp lệ.' };
  }
  if (extInfo.format === 'WEBM' || extInfo.format === 'MKV') {
    // EBML header: 1A 45 DF A3
    if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return { ok: true };
    return { ok: false, reason: 'Tệp không phải video ' + extInfo.format + ' hợp lệ.' };
  }
  if (extInfo.format === 'AVI') {
    if (buf.length >= 12 && buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'AVI ') {
      return { ok: true };
    }
    return { ok: false, reason: 'Tệp không phải video AVI hợp lệ.' };
  }
  // Documents
  if (extInfo.format === 'PDF') {
    if (buf.length >= 5 && buf.slice(0, 5).toString('ascii') === '%PDF-') return { ok: true };
    return { ok: false, reason: 'Tệp không phải tài liệu PDF hợp lệ (sai chữ ký %PDF-).' };
  }
  if (extInfo.format === 'DOC' || extInfo.format === 'XLS' || extInfo.format === 'PPT') {
    // OLE2 Compound Binary Document: D0 CF 11 E0 A1 B1 1A E1
    if (buf.length >= 8 && buf[0] === 0xd0 && buf[1] === 0xcf && buf[2] === 0x11 && buf[3] === 0xe0) return { ok: true };
    return { ok: false, reason: 'Tệp không phải tài liệu ' + extInfo.format + ' hợp lệ.' };
  }
  if (extInfo.format === 'DOCX' || extInfo.format === 'XLSX' || extInfo.format === 'PPTX' || extInfo.format === 'ZIP') {
    // OOXML / ZIP archive: PK\x03\x04 or PK\x05\x06
    if (buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && (buf[2] === 0x03 || buf[2] === 0x05)) return { ok: true };
    return { ok: false, reason: 'Tệp không phải định dạng ' + extInfo.format + ' hợp lệ.' };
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
          new Error(`Tệp "${origName}" không hợp lệ. Chỉ chấp nhận Ảnh (JPG, PNG, WEBP, GIF, SVG), Video (MP4, WEBM, MOV, M4V, AVI, MKV, OGV), Âm thanh (MP3, WAV, OGG, M4A, AAC, FLAC, OPUS) hoặc Tài liệu (PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, ZIP).`),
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

      const defaultSub = extInfo.type === 'audio'
        ? 'audio/introductions'
        : (extInfo.type === 'video' ? 'videos/introductions' : (extInfo.type === 'document' ? 'documents/general' : 'images/news'));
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

      // Mirror copy into workspace uploads/ so Live Server (:5500) serves images even when Node (:3000) is stopped
      try {
        const wsMirrorPath = path.join(projectRoot, ...relUrl.split('/'));
        if (wsMirrorPath.startsWith(projectRoot) && wsMirrorPath !== fullPath) {
          fs.mkdirSync(path.dirname(wsMirrorPath), { recursive: true });
          fs.writeFileSync(wsMirrorPath, f.buffer);
        }
      } catch (_) {}

      const dims = extInfo.type === 'image' ? readImageDimensions(f.buffer, finalFormat) : { width: 0, height: 0 };
      const uploadedBy = String((fields && fields.uploadedBy) || 'CASIC Administrator').trim();
      const rawTags = String((fields && fields.tags) || '').trim();
      const tags = rawTags ? rawTags.split(',').map((t) => t.trim()).filter(Boolean) : [];
      const rawStatus = String((fields && fields.status) || 'public').trim().toLowerCase();
      const status = rawStatus === 'hidden' ? 'hidden' : 'public';
      const desc = String((fields && fields.description) || '').trim();
      const record = {
        id: 'med-srv-' + Date.now().toString(36) + '-' + uniq,
        title: titleHint || origName.replace(/\.[^.]+$/, ''),
        fileName: storedName,
        originalName: origName,
        storedName: storedName,
        mimeType: finalMime,
        extension: finalExt.replace(/^\./, '').toLowerCase(),
        fileSize: stat.size,
        sizeBytes: stat.size,
        width: dims.width || 0,
        height: dims.height || 0,
        dimensions: dims.width && dims.height ? `${dims.width} × ${dims.height} px` : '—',
        storagePath: relUrl,
        publicUrl: '/' + relUrl,
        url: relUrl,
        thumbnailUrl: '',
        mediaType: extInfo.type, // 'image' | 'audio' | 'video' | 'document'
        folder: targetSubFolder,
        category: category,
        tags: tags,
        format: finalFormat,
        duration: '',
        alt: '',
        altText: '',
        description: desc,
        usageCount: 0,
        status: status, // 'public' | 'hidden'
        archived: status === 'hidden',
        uploadedAt: now.toISOString(),
        uploadedBy: uploadedBy,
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
    if (patch && typeof patch.alt === 'string') { target.alt = patch.alt.trim(); target.altText = target.alt; }
    if (patch && typeof patch.altText === 'string') { target.altText = patch.altText.trim(); target.alt = target.altText; }
    if (patch && typeof patch.description === 'string') target.description = patch.description.trim();
    if (patch && typeof patch.category === 'string' && patch.category.trim()) target.category = patch.category.trim();
    if (patch && Array.isArray(patch.tags)) target.tags = patch.tags.map((t) => String(t || '').trim()).filter(Boolean);
    else if (patch && typeof patch.tags === 'string') target.tags = patch.tags.split(',').map((t) => t.trim()).filter(Boolean);
    if (patch && typeof patch.folder === 'string' && patch.folder.trim()) {
      const nextFolder = sanitizeFolderPath(patch.folder);
      if (nextFolder && nextFolder !== target.folder) {
        const oldDisk = resolveDiskPath(target.url);
        const fileName = target.storedName || target.fileName || path.basename(String(target.url || ''));
        if (oldDisk && fs.existsSync(oldDisk) && fileName) {
          const useLegacyNewsDir = nextFolder === 'news';
          const newAbsDir = useLegacyNewsDir ? newsUploadsDir : path.join(mediaRootDir, ...nextFolder.split('/'));
          fs.mkdirSync(newAbsDir, { recursive: true });
          const newDisk = path.join(newAbsDir, fileName);
          if (oldDisk !== newDisk) {
            try {
              fs.renameSync(oldDisk, newDisk);
            } catch (_) {
              fs.copyFileSync(oldDisk, newDisk);
              try { fs.unlinkSync(oldDisk); } catch (__) {}
            }
          }
          const newRelUrl = useLegacyNewsDir
            ? ('uploads/news/' + fileName)
            : ('uploads/media/' + nextFolder + '/' + fileName);

          // Mirror move in workspace uploads/
          try {
            const oldRel = String(target.url || '').replace(/^\/+/, '').replace(/\\/g, '/');
            if (oldRel.indexOf('uploads/') === 0) {
              const oldWs = path.resolve(projectRoot, ...oldRel.split('/'));
              if (oldWs.startsWith(projectRoot) && fs.existsSync(oldWs)) fs.unlinkSync(oldWs);
            }
            const newWs = path.join(projectRoot, ...newRelUrl.split('/'));
            if (newWs.startsWith(projectRoot) && newWs !== newDisk) {
              fs.mkdirSync(path.dirname(newWs), { recursive: true });
              fs.copyFileSync(newDisk, newWs);
            }
          } catch (_) {}

          target.url = newRelUrl;
          target.storagePath = newRelUrl;
          target.publicUrl = '/' + newRelUrl;
        }
        target.folder = nextFolder;
      }
    }
    if (patch && typeof patch.duration === 'string') target.duration = patch.duration.trim();
    if (patch && typeof patch.dimensions === 'string' && patch.dimensions.trim()) target.dimensions = patch.dimensions.trim();
    if (patch && typeof patch.thumbnailUrl === 'string') target.thumbnailUrl = patch.thumbnailUrl.trim();
    if (patch && typeof patch.status === 'string') {
      target.status = patch.status === 'hidden' ? 'hidden' : 'public';
      target.archived = target.status === 'hidden';
    } else if (patch && typeof patch.archived === 'boolean') {
      target.archived = patch.archived;
      target.status = patch.archived ? 'hidden' : 'public';
    }
    writeManifest(manifest);
    return target;
  }

  function replaceMediaFile(id, file) {
    if (!file) throw Object.assign(new Error('Vui lòng chọn tệp thay thế.'), { statusCode: 400 });
    const manifest = listMedia();
    const target = manifest.find((m) => m.id === id);
    if (!target) throw Object.assign(new Error('Không tìm thấy tệp cần thay thế.'), { statusCode: 404 });

    const saved = saveUploadedFiles([file], {
      title: target.title,
      category: target.category || 'Thư viện',
      folder: target.folder || '',
      description: target.description || '',
      tags: Array.isArray(target.tags) ? target.tags.join(', ') : '',
      status: target.status || (target.archived ? 'hidden' : 'public'),
      uploadedBy: target.uploadedBy || 'CASIC Administrator'
    })[0];

    // Remove the newly appended duplicate manifest entry and update the original record in place
    const freshManifest = listMedia();
    const dupIdx = freshManifest.findIndex((m) => m.id === saved.id);
    if (dupIdx !== -1) freshManifest.splice(dupIdx, 1);

    const orig = freshManifest.find((m) => m.id === id);
    if (!orig) throw Object.assign(new Error('Không thể cập nhật tệp sau khi thay thế.'), { statusCode: 500 });

    const oldUrl = orig.url;
    orig.fileName = saved.fileName;
    orig.originalName = saved.originalName;
    orig.storedName = saved.storedName;
    orig.mimeType = saved.mimeType;
    orig.extension = saved.extension;
    orig.fileSize = saved.fileSize;
    orig.sizeBytes = saved.sizeBytes;
    orig.width = saved.width;
    orig.height = saved.height;
    orig.dimensions = saved.dimensions;
    orig.storagePath = saved.storagePath;
    orig.publicUrl = saved.publicUrl;
    orig.url = saved.url;
    orig.mediaType = saved.mediaType;
    orig.format = saved.format;
    orig.updatedAt = new Date().toISOString();
    writeManifest(freshManifest);

    // Clean up previous physical file if different
    if (oldUrl && oldUrl !== saved.url) {
      try {
        const oldDisk = resolveDiskPath(oldUrl);
        if (oldDisk && fs.existsSync(oldDisk)) fs.unlinkSync(oldDisk);
        const cleanRel = String(oldUrl).replace(/^\/+/, '').replace(/\\/g, '/');
        if (cleanRel.indexOf('uploads/') === 0) {
          const wsOld = path.resolve(projectRoot, ...cleanRel.split('/'));
          if (wsOld.startsWith(projectRoot) && fs.existsSync(wsOld)) fs.unlinkSync(wsOld);
        }
      } catch (_) {}
    }
    return orig;
  }

  function saveThumbnailForMedia(id, imageFile) {
    if (!imageFile) throw Object.assign(new Error('Vui lòng chọn ảnh thumbnail.'), { statusCode: 400 });
    const origExt = path.extname(String(imageFile.originalName || '')).toLowerCase();
    const info = EXT_INFO[origExt];
    if (!info || info.type !== 'image') {
      throw Object.assign(new Error('Ảnh thumbnail phải là định dạng JPG, PNG, WEBP, GIF hoặc SVG.'), { statusCode: 400 });
    }
    const saved = saveUploadedFiles([imageFile], { folder: 'thumbnails', category: 'Thumbnail', status: 'public' })[0];
    // Remove thumbnail from main media manifest so it doesn't clutter the library grid
    const freshManifest = listMedia();
    const thumbIdx = freshManifest.findIndex((m) => m.id === saved.id);
    if (thumbIdx !== -1) freshManifest.splice(thumbIdx, 1);
    const target = freshManifest.find((m) => m.id === id);
    if (!target) throw Object.assign(new Error('Không tìm thấy tệp đích để gắn thumbnail.'), { statusCode: 404 });
    target.thumbnailUrl = saved.url;
    writeManifest(freshManifest);
    return target;
  }

  function listPublicMedia() {
    return listMedia().filter((m) => m && !m.archived && m.status !== 'hidden');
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
    try {
      const cleanRel = String(target.url || '').replace(/^\/+/, '').replace(/\\/g, '/');
      if (cleanRel.indexOf('uploads/') === 0) {
        const wsMirror = path.resolve(projectRoot, ...cleanRel.split('/'));
        if (wsMirror.startsWith(projectRoot) && fs.existsSync(wsMirror)) fs.unlinkSync(wsMirror);
      }
    } catch (_) {}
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
    listPublicMedia,
    saveUploadedFiles,
    updateMediaMeta,
    replaceMediaFile,
    saveThumbnailForMedia,
    renameMedia,
    deleteMedia,
    SIZE_LIMITS,
    EXT_INFO
  };
}

module.exports = { initMediaUploadService, SIZE_LIMITS, EXT_INFO };
