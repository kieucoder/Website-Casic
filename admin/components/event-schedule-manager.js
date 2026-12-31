(function (global) {
  'use strict';

  function uid(prefix) {
    return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function addOneDay(dateValue) {
    if (!dateValue) return '';
    var d = new Date(String(dateValue).replace(/-/g, '/') + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return dateValue;
    d.setDate(d.getDate() + 1);
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }

  function esc(value) {
    var UI = global.CASIC_ADMIN_UI;
    return UI && typeof UI.esc === 'function' ? UI.esc(value) : String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function normalizeInitial(initial, fallbackDate) {
    var source = Array.isArray(initial) ? initial : [];
    if (!source.length) {
      return [{
        id: uid('day'),
        date: fallbackDate || '',
        collapsed: false,
        activities: []
      }];
    }
    return source.map(function (day) {
      return {
        id: day.id || uid('day'),
        date: day.date || fallbackDate || '',
        collapsed: Boolean(day.collapsed),
        activities: (Array.isArray(day.activities) ? day.activities : []).map(function (activity) {
          return {
            id: activity.id || uid('activity'),
            name: activity.name || '',
            startTime: activity.startTime || '',
            endTime: activity.endTime || '',
            description: activity.description || '',
            location: activity.location || '',
            editing: false,
            errors: {}
          };
        })
      };
    });
  }

  function mount(hostEl, opts) {
    var options = opts || {};
    var state = normalizeInitial(options.initialDays, options.eventDate);
    var fileName = '';

    function validateActivity(activity) {
      var errors = {};
      if (!String(activity.name || '').trim()) errors.name = 'Vui lòng nhập tên hoạt động.';
      if (!activity.startTime) errors.startTime = 'Vui lòng chọn giờ bắt đầu.';
      if (!activity.endTime) errors.endTime = 'Vui lòng chọn giờ kết thúc.';
      if (activity.startTime && activity.endTime && activity.endTime <= activity.startTime) {
        errors.endTime = 'Giờ kết thúc phải sau giờ bắt đầu.';
      }
      activity.errors = errors;
      return Object.keys(errors).length === 0;
    }

    function validate() {
      var valid = true;
      state.forEach(function (day) {
        if (!day.date) {
          day.dateError = 'Vui lòng chọn ngày tổ chức.';
          valid = false;
        } else {
          day.dateError = '';
        }
        day.activities.forEach(function (activity) {
          if (!validateActivity(activity)) valid = false;
        });
      });
      render();
      return valid;
    }

    function getState() {
      return state.map(function (day) {
        return {
          id: day.id,
          date: day.date,
          activities: day.activities.map(function (activity) {
            return {
              id: activity.id,
              name: activity.name,
              startTime: activity.startTime,
              endTime: activity.endTime,
              description: activity.description,
              location: activity.location
            };
          })
        };
      });
    }

    function buildTime24Options(selectedVal) {
      var cur = String(selectedVal || '').trim();
      var opts = [];
      for (var h = 0; h <= 24; h++) {
        var mins = (h === 24) ? [0] : [0, 15, 30, 45];
        for (var i = 0; i < mins.length; i++) {
          opts.push(String(h).padStart(2, '0') + ':' + String(mins[i]).padStart(2, '0'));
        }
      }
      if (cur && opts.indexOf(cur) === -1) opts.unshift(cur);
      return '<option value="">-- Chọn giờ (00:00 – 24:00) --</option>' + opts.map(function (t) {
        return '<option value="' + t + '"' + (t === cur ? ' selected' : '') + '>' + t + '</option>';
      }).join('');
    }

    function activityHtml(day, activity, index) {
      var errors = activity.errors || {};
      var disabled = activity.editing ? '' : ' disabled';
      return (
        '<div class="esm-activity ' + (activity.editing ? 'is-editing' : '') + '" data-activity-id="' + esc(activity.id) + '">' +
          '<div class="esm-activity__head">' +
            '<div><span class="esm-activity__number">Hoạt động ' + String(index + 1).padStart(2, '0') + '</span></div>' +
            '<div class="esm-activity__actions">' +
              (activity.editing
                ? '<button type="button" class="adm-btn adm-btn--success adm-btn--xs" data-activity-save="' + esc(activity.id) + '">Lưu hoạt động</button><button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-activity-cancel="' + esc(activity.id) + '">Hủy</button>'
                : '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-activity-edit="' + esc(activity.id) + '">Chỉnh sửa</button><button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-activity-copy="' + esc(activity.id) + '">Sao chép</button>') +
              '<button type="button" class="adm-btn adm-btn--danger-outline adm-btn--xs" data-activity-delete="' + esc(activity.id) + '">Xóa</button>' +
            '</div>' +
          '</div>' +
          '<div class="esm-activity__grid">' +
            '<div class="esm-field esm-field--full"><label>Tên hoạt động *</label><input type="text" data-field="name"' + disabled + ' value="' + esc(activity.name) + '" placeholder="Nhập tên hoạt động"><small class="esm-error">' + esc(errors.name || '') + '</small></div>' +
            '<div class="esm-field"><label>Giờ bắt đầu (24h) *</label><select class="adm-select" data-field="startTime"' + disabled + '>' + buildTime24Options(activity.startTime) + '</select><small class="esm-error">' + esc(errors.startTime || '') + '</small></div>' +
            '<div class="esm-field"><label>Giờ kết thúc (24h) *</label><select class="adm-select" data-field="endTime"' + disabled + '>' + buildTime24Options(activity.endTime) + '</select><small class="esm-error">' + esc(errors.endTime || '') + '</small></div>' +
            '<div class="esm-field esm-field--full"><label>Nội dung mô tả hoạt động</label><textarea rows="3" data-field="description"' + disabled + ' placeholder="Nhập nội dung giới thiệu chi tiết">' + esc(activity.description) + '</textarea></div>' +
            '<div class="esm-field esm-field--full"><label>Địa điểm / Phòng tổ chức</label><input type="text" data-field="location"' + disabled + ' value="' + esc(activity.location) + '" placeholder="Nhập địa điểm hoặc tên phòng tổ chức"></div>' +
          '</div>' +
        '</div>'
      );
    }

    function render() {
      hostEl.innerHTML =
        '<div class="esm-root">' +
          '<div class="esm-header">' +
            '<div><h3>F. LỊCH TRÌNH CHƯƠNG TRÌNH</h3><p>Quản lý thời gian và các hoạt động diễn ra trong từng ngày của sự kiện.</p></div>' +
            '<button type="button" class="adm-btn adm-btn--primary adm-btn--sm" data-day-add>+ Thêm ngày tổ chức</button>' +
          '</div>' +
          '<div class="esm-days">' +
            state.map(function (day, dayIndex) {
              return (
                '<section class="esm-day ' + (day.collapsed ? 'is-collapsed' : '') + '" data-day-id="' + esc(day.id) + '">' +
                  '<div class="esm-day__head">' +
                    '<button type="button" class="esm-day__toggle" data-day-toggle="' + esc(day.id) + '" aria-expanded="' + (!day.collapsed) + '">' +
                      '<span class="esm-day__caret">›</span><strong>NGÀY ' + (dayIndex + 1) + '</strong><span class="esm-day__count">' + day.activities.length + ' hoạt động</span>' +
                    '</button>' +
                    '<div class="esm-day__actions">' +
                      '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-day-up="' + esc(day.id) + '"' + (dayIndex === 0 ? ' disabled' : '') + '>Lên</button>' +
                      '<button type="button" class="adm-btn adm-btn--outline adm-btn--xs" data-day-down="' + esc(day.id) + '"' + (dayIndex === state.length - 1 ? ' disabled' : '') + '>Xuống</button>' +
                      '<button type="button" class="adm-btn adm-btn--danger-outline adm-btn--xs" data-day-delete="' + esc(day.id) + '">Xóa ngày</button>' +
                    '</div>' +
                  '</div>' +
                  '<div class="esm-day__body">' +
                    '<div class="esm-day-date"><label>Ngày tổ chức *</label><input type="date" data-day-date="' + esc(day.id) + '" value="' + esc(day.date) + '"><small class="esm-error">' + esc(day.dateError || '') + '</small></div>' +
                    '<div class="esm-activities">' +
                      (day.activities.length
                        ? day.activities.map(function (activity, activityIndex) { return activityHtml(day, activity, activityIndex); }).join('')
                        : '<div class="esm-empty">Chưa có hoạt động trong ngày này.</div>') +
                    '</div>' +
                    '<button type="button" class="esm-add-activity" data-activity-add="' + esc(day.id) + '">+ Thêm hoạt động</button>' +
                  '</div>' +
                '</section>'
              );
            }).join('') +
          '</div>' +
        '</div>';
      bind();
    }

    function findDay(dayId) {
      return state.find(function (day) { return day.id === dayId; });
    }

    function findActivity(day, activityId) {
      return day.activities.find(function (activity) { return activity.id === activityId; });
    }

    function bind() {
      var addDay = hostEl.querySelector('[data-day-add]');
      if (addDay) addDay.addEventListener('click', function (e) {
        e.preventDefault();
        var lastDay = state.length ? state[state.length - 1] : null;
        var suggestedDate = lastDay && lastDay.date
          ? addOneDay(lastDay.date)
          : (options.eventDate || '');
        state.push({ id: uid('day'), date: suggestedDate, collapsed: false, activities: [] });
        render();
      });

      hostEl.querySelectorAll('[data-day-toggle]').forEach(function (button) {
        button.addEventListener('click', function (e) {
          e.preventDefault();
          var day = findDay(button.getAttribute('data-day-toggle'));
          if (day) { day.collapsed = !day.collapsed; render(); }
        });
      });

      hostEl.querySelectorAll('[data-day-date]').forEach(function (input) {
        input.addEventListener('change', function () {
          var day = findDay(input.getAttribute('data-day-date'));
          if (day) { day.date = input.value; day.dateError = input.value ? '' : 'Vui lòng chọn ngày tổ chức.'; }
          input.nextElementSibling.textContent = day && day.dateError ? day.dateError : '';
        });
      });

      hostEl.querySelectorAll('[data-day-delete]').forEach(function (button) {
        button.addEventListener('click', function (e) {
          e.preventDefault();
          var dayId = button.getAttribute('data-day-delete');
          var day = findDay(dayId);
          if (!day) return;
          if (!window.confirm('Xóa ngày tổ chức này và toàn bộ hoạt động bên trong?')) return;
          state = state.filter(function (item) { return item.id !== dayId; });
          render();
        });
      });

      hostEl.querySelectorAll('[data-day-up]').forEach(function (button) {
        button.addEventListener('click', function (e) {
          e.preventDefault();
          var id = button.getAttribute('data-day-up');
          var index = state.findIndex(function (day) { return day.id === id; });
          if (index > 0) { var item = state.splice(index, 1)[0]; state.splice(index - 1, 0, item); render(); }
        });
      });

      hostEl.querySelectorAll('[data-day-down]').forEach(function (button) {
        button.addEventListener('click', function (e) {
          e.preventDefault();
          var id = button.getAttribute('data-day-down');
          var index = state.findIndex(function (day) { return day.id === id; });
          if (index >= 0 && index < state.length - 1) { var item = state.splice(index, 1)[0]; state.splice(index + 1, 0, item); render(); }
        });
      });

      hostEl.querySelectorAll('[data-activity-add]').forEach(function (button) {
        button.addEventListener('click', function (e) {
          e.preventDefault();
          var day = findDay(button.getAttribute('data-activity-add'));
          if (!day) return;
          day.activities.push({
            id: uid('activity'), name: '', startTime: '', endTime: '',
            description: '', location: '', editing: true, errors: {}
          });
          render();
        });
      });

      hostEl.querySelectorAll('[data-activity-edit]').forEach(function (button) {
        button.addEventListener('click', function (e) {
          e.preventDefault();
          var card = button.closest('[data-activity-id]');
          var dayCard = button.closest('[data-day-id]');
          var day = findDay(dayCard.getAttribute('data-day-id'));
          var activity = day && findActivity(day, card.getAttribute('data-activity-id'));
          if (activity) { activity.editing = true; activity.errors = {}; render(); }
        });
      });

      hostEl.querySelectorAll('[data-activity-save]').forEach(function (button) {
        button.addEventListener('click', function (e) {
          e.preventDefault();
          var card = button.closest('[data-activity-id]');
          var dayCard = button.closest('[data-day-id]');
          var day = findDay(dayCard.getAttribute('data-day-id'));
          var activity = day && findActivity(day, card.getAttribute('data-activity-id'));
          if (!activity) return;
          card.querySelectorAll('[data-field]').forEach(function (input) {
            activity[input.getAttribute('data-field')] = input.value;
          });
          if (validateActivity(activity)) { activity.editing = false; }
          render();
        });
      });

      hostEl.querySelectorAll('[data-activity-cancel]').forEach(function (button) {
        button.addEventListener('click', function (e) {
          e.preventDefault();
          var card = button.closest('[data-activity-id]');
          var dayCard = button.closest('[data-day-id]');
          var day = findDay(dayCard.getAttribute('data-day-id'));
          var activity = day && findActivity(day, card.getAttribute('data-activity-id'));
          if (activity) { activity.editing = false; activity.errors = {}; render(); }
        });
      });

      hostEl.querySelectorAll('[data-activity-delete]').forEach(function (button) {
        button.addEventListener('click', function (e) {
          e.preventDefault();
          var card = button.closest('[data-activity-id]');
          var dayCard = button.closest('[data-day-id]');
          var day = findDay(dayCard.getAttribute('data-day-id'));
          if (!day || !window.confirm('Xóa hoạt động này?')) return;
          day.activities = day.activities.filter(function (activity) { return activity.id !== card.getAttribute('data-activity-id'); });
          render();
        });
      });

      hostEl.querySelectorAll('[data-activity-copy]').forEach(function (button) {
        button.addEventListener('click', function (e) {
          e.preventDefault();
          var card = button.closest('[data-activity-id]');
          var dayCard = button.closest('[data-day-id]');
          var day = findDay(dayCard.getAttribute('data-day-id'));
          var activity = day && findActivity(day, card.getAttribute('data-activity-id'));
          if (!day || !activity) return;
          day.activities.push({
            id: uid('activity'),
            name: activity.name,
            startTime: activity.startTime,
            endTime: activity.endTime,
            description: activity.description,
            location: activity.location,
            editing: true,
            errors: {}
          });
          render();
        });
      });
    }

    render();
    return { validate: validate, getDays: getState };
  }

  global.CASIC_EVENT_SCHEDULE_MANAGER = { mount: mount };
})(window);
