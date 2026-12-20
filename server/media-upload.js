/* ============================================================================
   CASIC.VN — REAL IMAGE UPLOAD & MEDIA LIBRARY MODULE (server/media-upload.js)
   - Zero-dependency Node.js multipart/form-data binary parser
   - Real magic-byte MIME verification (JPEG / PNG / WEBP only, blocks executables)
   - Saves actual image files into <PROJECT_ROOT>/uploads/news/
   - Persists metadata in server/data/media-manifest.json
   - Returns portable relative URLs: uploads/news/<unique-filename>.<ext>
   ============================================================================ */

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10MB per image
const MAX_BATCH_BYTES = 60 * 1024 * 1024; // 60MB per multipart batch

const ALLOWED_EXT_MAP = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml'
};

const ALLOWED_FOLDERS = new Set([
  'news', 'events', 'facilities', 'partners', 'staff', 'services', 'banner', 'general'
]);

function safeFolder(value) {
  const folder = String(value || 'general').trim().toLowerCase();
  return ALLOWED_FOLDERS.has(folder) ? folder : 'general';
}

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

/**
 * Inspect actual binary header (magic bytes) to verify true image format.
 * Blocks disguised scripts/executables renamed to .jpg/.png/.webp.
 */
function detectImageMagic(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg', format: 'JPG' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: '.png', format: 'PNG' };
  }
  // WEBP: RIFF....WEBP
  if (
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
  ) {
    return { mime: 'image/webp', ext: '.webp', format: 'WEBP' };
  }
  return null;
}

function validateSvgBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length > MAX_FILE_BYTES) return false;
  const text = buf.toString('utf8').slice(0, 500000).toLowerCase();
  const looksSvg = text.trim().startsWith('<?xml') || text.trim().startsWith('<svg');
  return looksSvg
    && !/<script[\s>]/i.test(text)
    && !/\son[a-z]+\s*=/i.test(text)
    && !/(javascript\s*:|data\s*:.*script)/i.test(text);
}

/**
 * Extract pixel dimensions from PNG / JPEG / WEBP header if available (best-effort).
 */
function readImageDimensions(buf, format) {
  try {
    if (format === 'PNG' && buf.length >= 24) {
      return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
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

/**
 * Parse multipart/form-data request into { fields, files }.
 */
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
        reject(Object.assign(new Error('Tổng dung lượng tệp tải lên vượt quá giới hạn cho phép (tối đa 150MB mỗi lượt).'), { statusCode: 413 }));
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
          // End boundary: --
          if (body[pos] === 0x2d && body[pos + 1] === 0x2d) break;
          // Skip leading CRLF
          if (body[pos] === 0x0d && body[pos + 1] === 0x0a) pos += 2;

          const nextPos = body.indexOf(boundaryBuf, pos);
          if (nextPos === -1) break;

          // Part ends with CRLF before next boundary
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
                const origFileName = path.basename(fileMatch[1] || 'upload.jpg');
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
  const uploadsRoot = path.join(projectRoot, 'uploads');
  const newsUploadsDir = path.join(uploadsRoot, 'news');
  const manifestPath = path.join(projectRoot, 'server', 'data', 'media-manifest.json');

  fs.mkdirSync(uploadsRoot, { recursive: true });
  ALLOWED_FOLDERS.forEach((folder) => fs.mkdirSync(path.join(uploadsRoot, folder), { recursive: true }));
  fs.mkdirSync(newsUploadsDir, { recursive: true });
  fs.mkdirSync(path.dirname(manifestPath), { recursive: true });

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
    const byFileName = {};
    const valid = [];

    manifest.forEach((item) => {
      if (!item || !item.storedName) return;
      const folder = safeFolder(item.folder);
      const fullPath = path.join(uploadsRoot, folder, path.basename(item.storedName));
      if (fs.existsSync(fullPath)) {
        const stat = fs.statSync(fullPath);
        item.sizeBytes = stat.size;
        item.folder = folder;
        item.url = `uploads/${folder}/` + path.basename(item.storedName);
        byFileName[item.storedName] = true;
        valid.push(item);
      }
    });

    // Auto-discover physical files in every managed uploads folder
    let changed = valid.length !== manifest.length;
    ALLOWED_FOLDERS.forEach((folder) => {
      const dir = path.join(uploadsRoot, folder);
      try {
        fs.readdirSync(dir).forEach((fname) => {
          if (byFileName[fname]) return;
          const ext = path.extname(fname).toLowerCase();
          if (!ALLOWED_EXT_MAP[ext]) return;
          const fullPath = path.join(dir, fname);
          const stat = fs.statSync(fullPath);
          if (!stat.isFile()) return;
          valid.push({
            id: 'med-srv-' + crypto.createHash('md5').update(folder + '/' + fname).digest('hex').slice(0, 10),
            title: fname.replace(/\.[^.]+$/, ''),
            fileName: fname,
            storedName: fname,
            folder,
            url: 'uploads/' + folder + '/' + fname,
            category: folder === 'news' ? 'Tin tức' : folder,
            format: ext === '.jpeg' ? 'JPG' : ext === '.svg' ? 'SVG' : ext.slice(1).toUpperCase(),
            mimeType: ALLOWED_EXT_MAP[ext],
            sizeBytes: stat.size,
            dimensions: '—',
            uploadedAt: stat.mtime.toISOString().slice(0, 10),
            createdAt: stat.mtime.toISOString(),
            serverStored: true
          });
          changed = true;
        });
      } catch (_) {}
    });

    valid.sort((a, b) => String(b.createdAt || b.uploadedAt || '').localeCompare(String(a.createdAt || a.uploadedAt || '')));
    if (changed) writeManifest(valid);
    return valid;
  }

  function saveUploadedFiles(files, fields) {
    if (!Array.isArray(files) || !files.length) {
      throw Object.assign(new Error('Không có hình ảnh nào được gửi lên.'), { statusCode: 400 });
    }

    const titleHint = String((fields && fields.title) || '').trim();
    const category = String((fields && fields.category) || 'Tin tức').trim();
    const folder = safeFolder((fields && (fields.folder || fields.categoryFolder)) || category);
    const manifest = listMedia();
    const savedItems = [];

    for (const f of files) {
      const origName = path.basename(String(f.originalName || 'image.jpg'));
      const origExt = path.extname(origName).toLowerCase();

      if (!ALLOWED_EXT_MAP[origExt]) {
        throw Object.assign(
          new Error(`Tệp "${origName}" không hợp lệ. Chỉ chấp nhận định dạng JPG, JPEG, PNG, WEBP.`),
          { statusCode: 400 }
        );
      }

      if (!f.buffer || f.buffer.length === 0) {
        throw Object.assign(new Error(`Tệp "${origName}" bị rỗng (0 byte).`), { statusCode: 400 });
      }

      if (f.buffer.length > MAX_FILE_BYTES) {
        throw Object.assign(
          new Error(`Tệp "${origName}" (${(f.buffer.length / (1024 * 1024)).toFixed(2)} MB) vượt quá giới hạn 10MB/ảnh.`),
          { statusCode: 413 }
        );
      }

      // Real magic-byte / safe-SVG inspection
      let magic = detectImageMagic(f.buffer);
      if (origExt === '.svg') {
        if (!validateSvgBuffer(f.buffer)) {
          throw Object.assign(
            new Error(`Tệp "${origName}" không phải SVG an toàn hợp lệ (không được chứa script hoặc event handler).`),
            { statusCode: 400 }
          );
        }
        magic = { mime: 'image/svg+xml', ext: '.svg', format: 'SVG' };
      }
      if (!magic) {
        throw Object.assign(
          new Error(`Tệp "${origName}" không phải là dữ liệu hình ảnh JPG/PNG/WEBP/SVG hợp lệ (từ chối vì lý do bảo mật).`),
          { statusCode: 400 }
        );
      }

      const baseSlug = stripVietnamese(titleHint || origName.replace(/\.[^.]+$/, '')) || 'casic-news';
      const now = new Date();
      const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
      const uniq = crypto.randomBytes(4).toString('hex');
      const storedName = `${baseSlug}-${stamp}-${uniq}${magic.ext}`;
      const fullPath = path.join(uploadsRoot, folder, storedName);

      // Write real physical file to disk
      fs.writeFileSync(fullPath, f.buffer);

      // Double-check file exists on disk with exact size
      const stat = fs.statSync(fullPath);
      if (!stat.isFile() || stat.size !== f.buffer.length) {
        throw Object.assign(new Error('Không thể xác nhận tệp đã được lưu trên máy chủ.'), { statusCode: 500 });
      }

      const dims = readImageDimensions(f.buffer, magic.format);
      const record = {
        id: 'med-srv-' + Date.now().toString(36) + '-' + uniq,
        title: titleHint || origName.replace(/\.[^.]+$/, ''),
        fileName: storedName,
        originalName: origName,
        storedName: storedName,
        folder,
        url: 'uploads/' + folder + '/' + storedName,
        category: category,
        format: magic.format,
        mimeType: magic.mime,
        sizeBytes: stat.size,
        dimensions: dims.width && dims.height ? `${dims.width} × ${dims.height} px` : '—',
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

  function renameMedia(id, newTitle) {
    const cleanTitle = String(newTitle || '').trim();
    if (!cleanTitle) {
      throw Object.assign(new Error('Tên hiển thị hình ảnh không được để trống.'), { statusCode: 400 });
    }
    const manifest = listMedia();
    const target = manifest.find((m) => m.id === id);
    if (!target) {
      throw Object.assign(new Error('Không tìm thấy hình ảnh trong thư viện máy chủ.'), { statusCode: 404 });
    }
    target.title = cleanTitle;
    writeManifest(manifest);
    return target;
  }

  function deleteMedia(id) {
    const manifest = listMedia();
    const idx = manifest.findIndex((m) => m.id === id);
    if (idx === -1) {
      throw Object.assign(new Error('Không tìm thấy hình ảnh cần xóa.'), { statusCode: 404 });
    }
    const target = manifest[idx];
    const fullPath = path.join(uploadsRoot, safeFolder(target.folder), path.basename(target.storedName));
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
    manifest.splice(idx, 1);
    writeManifest(manifest);
    return target;
  }

  function deleteMediaByFilename(filename) {
    const manifest = listMedia();
    const cleanName = path.basename(String(filename || '').trim());
    const target = manifest.find((m) =>
      m && (m.storedName === cleanName || m.fileName === cleanName)
    );
    if (!target) {
      throw Object.assign(new Error('Không tìm thấy ảnh cần xóa.'), { statusCode: 404 });
    }
    return deleteMedia(target.id);
  }

  return {
    uploadsRoot,
    newsUploadsDir,
    parseMultipartRequest,
    listMedia,
    saveUploadedFiles,
    renameMedia,
    deleteMedia,
    deleteMediaByFilename
  };
}

module.exports = { initMediaUploadService };
