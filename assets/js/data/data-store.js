/* ============================================================================
   CASIC — GENERIC REPOSITORY FACTORY & UNIFIED DATA STORE
   File: assets/js/data/data-store.js
   Provides a consistent CRUD + Status + Subscription + Preservation contract
   for every manageable CASIC entity:
     - getAll(options)
     - getPublicVisible()
     - getById(id)
     - create(data)
     - update(id, data)
     - delete(id)
     - updateStatus(id, status, extra)
     - subscribe(callback)
   ============================================================================ */

(function (global) {
  'use strict';

  var Storage = global.CASIC_STORAGE_SERVICE;
  if (!Storage) return;

  function createStore(spec) {
    var cfg = spec || {};
    var collection = cfg.collection;
    var prefix = cfg.prefix || collection.slice(0, 3);
    var moduleLabel = cfg.moduleLabel || collection;

    function getDb() {
      if (global.CASIC_ADMIN_DATA && typeof global.CASIC_ADMIN_DATA.getDb === 'function') {
        return global.CASIC_ADMIN_DATA.getDb();
      }
      return Storage.readDb({ autoSeed: Boolean(global.CASIC_ADMIN_DEMO_SEED) });
    }

    function getRawList() {
      var db = getDb();
      if (!db || !Array.isArray(db[collection])) return [];
      return db[collection];
    }

    function getAll(options) {
      var opts = options || {};
      var list = getRawList().slice();
      if (typeof opts.filter === 'function') {
        list = list.filter(opts.filter);
      }
      if (typeof opts.sort === 'function') {
        list.sort(opts.sort);
      }
      return list.map(Storage.clone);
    }

    function getPublicVisible() {
      var list = getRawList();
      if (typeof cfg.isPublicVisible === 'function') {
        return list.filter(cfg.isPublicVisible).map(Storage.clone);
      }
      return list.filter(function (item) {
        var st = String((item && item.status) || 'active').toLowerCase();
        return st !== 'hidden' && st !== 'inactive' && st !== 'draft' && st !== 'archived';
      }).map(Storage.clone);
    }

    function getById(id) {
      if (id == null || id === '') return null;
      var target = String(id).trim();
      var list = getRawList();
      var found = list.find(function (item) {
        if (!item) return false;
        if (String(item.id) === target) return true;
        if (cfg.matchBySlug && item.slug && String(item.slug).toLowerCase() === target.toLowerCase()) return true;
        if (cfg.matchByCode && item.code && String(item.code).toLowerCase() === target.toLowerCase()) return true;
        return false;
      });
      return found ? Storage.clone(found) : null;
    }

    function canDelete(id) {
      var db = getDb();
      if (!db || !Array.isArray(db[collection])) {
        return { ok: false, blocked: true, reason: 'Không thể truy cập kho dữ liệu.' };
      }
      var target = db[collection].find(function (x) { return x && String(x.id) === String(id); });
      if (!target) return { ok: false, blocked: false, reason: 'Không tìm thấy bản ghi.' };
      if (typeof cfg.canDelete === 'function') {
        return cfg.canDelete(target, db);
      }
      return { ok: true, blocked: false, refCount: 0 };
    }

    function create(data) {
      var payload = Object.assign({}, data || {});
      if (typeof cfg.validate === 'function') {
        var val = cfg.validate(payload, { isEdit: false, list: getRawList() });
        if (!val.ok) return { ok: false, message: val.message || 'Dữ liệu không hợp lệ.' };
      }
      if (typeof cfg.prepareCreate === 'function') {
        payload = cfg.prepareCreate(payload, getDb() || {});
      }

      if (global.CASIC_ADMIN_DATA && typeof global.CASIC_ADMIN_DATA.upsertItem === 'function') {
        var res = global.CASIC_ADMIN_DATA.upsertItem(collection, null, payload, {
          module: moduleLabel,
          prefix: prefix,
          action: 'Tạo dữ liệu',
          detail: 'Thêm mới ' + (payload.title || payload.name || payload.code || '')
        });
        return res;
      }

      var db = getDb();
      if (!db) return { ok: false, message: 'Kho dữ liệu quản trị chưa được khởi tạo.' };
      if (!Array.isArray(db[collection])) db[collection] = [];
      var nowIso = new Date().toISOString();
      var record = Object.assign({
        id: Storage.generateUniqueId(prefix, db[collection]),
        createdAt: nowIso,
        updatedAt: nowIso
      }, payload);
      db[collection].unshift(record);
      Storage.writeDb(db, { collection: collection, action: 'create', id: record.id, record: record });
      return { ok: true, item: Storage.clone(record) };
    }

    function update(id, patch) {
      if (!id) return { ok: false, message: 'Thiếu ID bản ghi cần cập nhật.' };
      var existing = getById(id);
      if (!existing) return { ok: false, message: 'Không tìm thấy bản ghi cần cập nhật.' };
      var nextData = Object.assign({}, existing, patch || {});
      // Never allow mutating id or createdAt
      nextData.id = existing.id;
      if (existing.createdAt) nextData.createdAt = existing.createdAt;

      if (typeof cfg.validate === 'function') {
        var val = cfg.validate(nextData, { isEdit: true, existing: existing, list: getRawList() });
        if (!val.ok) return { ok: false, message: val.message || 'Dữ liệu cập nhật không hợp lệ.' };
      }

      if (global.CASIC_ADMIN_DATA && typeof global.CASIC_ADMIN_DATA.upsertItem === 'function') {
        return global.CASIC_ADMIN_DATA.upsertItem(collection, existing.id, patch, {
          module: moduleLabel,
          prefix: prefix,
          action: 'Sửa dữ liệu',
          detail: 'Cập nhật ' + (nextData.title || nextData.name || nextData.code || existing.id)
        });
      }

      var db = getDb();
      if (!db || !Array.isArray(db[collection])) return { ok: false, message: 'Không thể lưu dữ liệu.' };
      var idx = db[collection].findIndex(function (x) { return x && String(x.id) === String(existing.id); });
      if (idx === -1) return { ok: false, message: 'Không tìm thấy bản ghi.' };
      var saved = Object.assign({}, db[collection][idx], patch, {
        id: existing.id,
        createdAt: existing.createdAt || db[collection][idx].createdAt,
        updatedAt: new Date().toISOString()
      });
      db[collection][idx] = saved;
      Storage.writeDb(db, { collection: collection, action: 'update', id: saved.id, record: saved });
      return { ok: true, item: Storage.clone(saved) };
    }

    function updateStatus(id, status, extraPatch) {
      var patch = Object.assign({ status: status }, extraPatch || {});
      if (typeof cfg.onStatusPatch === 'function') {
        patch = cfg.onStatusPatch(status, patch);
      }
      return update(id, patch);
    }

    function remove(id) {
      var check = canDelete(id);
      if (!check.ok) {
        return {
          ok: false,
          blocked: Boolean(check.blocked),
          refCount: check.refCount || 0,
          suggestedStatus: check.suggestedStatus || 'inactive',
          message: check.reason || 'Bản ghi đang có dữ liệu lịch sử liên kết nên không thể xóa.'
        };
      }

      if (global.CASIC_ADMIN_DATA && typeof global.CASIC_ADMIN_DATA.deleteItem === 'function') {
        return global.CASIC_ADMIN_DATA.deleteItem(collection, id, {
          module: moduleLabel,
          detail: 'Xóa bản ghi ' + id
        });
      }

      var db = getDb();
      if (!db || !Array.isArray(db[collection])) return { ok: false, message: 'Không thể xóa dữ liệu.' };
      var beforeLen = db[collection].length;
      db[collection] = db[collection].filter(function (x) { return !x || String(x.id) !== String(id); });
      if (db[collection].length === beforeLen) return { ok: false, message: 'Không tìm thấy bản ghi cần xóa.' };
      Storage.writeDb(db, { collection: collection, action: 'delete', id: id });
      return { ok: true };
    }

    function subscribe(callback) {
      return Storage.subscribe(collection, callback);
    }

    return {
      collection: collection,
      getAll: getAll,
      getPublicVisible: getPublicVisible,
      getById: getById,
      canDelete: canDelete,
      create: create,
      update: update,
      updateStatus: updateStatus,
      delete: remove,
      subscribe: subscribe
    };
  }

  global.CASIC_DATA_STORE = {
    createStore: createStore
  };
})(window);
