/* ==========================================================================
   CASIC.VN — Contact Page Interactive Logic (contact.html)
   - Support Card -> Auto-select Contact Topic
   - Form Validation + Loading + Double-Submit Lock + Honest API Integration
   - Interactive 5-Hub Official Location Switcher + Google Maps Iframe Sync
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     API Configuration (Set real backend endpoint URL when ready)
     ------------------------------------------------------------------------ */
  const CONTACT_API_ENDPOINT = window.CASIC_CONTACT_API_URL || null;

  /* ------------------------------------------------------------------------
     1. Support Cards & CTA Buttons -> Smooth Scroll + Pre-select Form Topic
     ------------------------------------------------------------------------ */
  const topicSelect = document.getElementById('contactTopic');
  const formSection = document.getElementById('contact-form');
  const fullNameInput = document.getElementById('contactName');

  document.querySelectorAll('[data-select-topic]').forEach(function (trigger) {
    trigger.addEventListener('click', function (e) {
      const topicVal = trigger.getAttribute('data-select-topic');
      if (topicSelect && topicVal) {
        topicSelect.value = topicVal;
        topicSelect.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (formSection) {
        e.preventDefault();
        formSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (fullNameInput) {
          setTimeout(() => fullNameInput.focus({ preventScroll: true }), 450);
        }
      }
    });
  });

  /* ------------------------------------------------------------------------
     2. Contact Form Validation, Loading State & Honest API Handling
     ------------------------------------------------------------------------ */
  const contactForm = document.getElementById('casicContactForm');
  const submitBtn = document.getElementById('contactSubmitBtn');
  const submitLabel = document.getElementById('contactSubmitLabel');
  const formStatus = document.getElementById('contactFormStatus');
  let isSubmitting = false;

  const validators = {
    contactName: function (v) {
      if (!v.trim()) return 'Vui lòng nhập họ và tên.';
      if (v.trim().length < 2) return 'Họ và tên cần ít nhất 2 ký tự.';
      return '';
    },
    contactEmail: function (v) {
      if (!v.trim()) return 'Vui lòng nhập địa chỉ email.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())) {
        return 'Địa chỉ email chưa đúng định dạng (ví dụ: ten@donvi.vn).';
      }
      return '';
    },
    contactPhone: function (v) {
      const cleaned = v.replace(/[\s.\-()]/g, '');
      if (!cleaned) return 'Vui lòng nhập số điện thoại liên hệ.';
      if (!/^(\+84|0)[0-9]{8,10}$/.test(cleaned)) {
        return 'Số điện thoại không hợp lệ (cần 9–11 chữ số, bắt đầu bằng 0 hoặc +84).';
      }
      return '';
    },
    contactTopic: function (v) {
      if (!v.trim()) return 'Vui lòng chọn chủ đề liên hệ.';
      return '';
    },
    contactMessage: function (v) {
      if (!v.trim()) return 'Vui lòng nhập nội dung yêu cầu của bạn.';
      if (v.trim().length < 10) return 'Nội dung yêu cầu nên có ít nhất 10 ký tự để CASIC hỗ trợ chính xác.';
      return '';
    }
  };

  function validateField(fieldId) {
    const input = document.getElementById(fieldId);
    const errorEl = document.getElementById(fieldId + 'Error');
    if (!input || !validators[fieldId]) return true;
    const msg = validators[fieldId](input.value);
    input.classList.toggle('is-invalid', Boolean(msg));
    input.setAttribute('aria-invalid', String(Boolean(msg)));
    if (errorEl) errorEl.textContent = msg;
    return !msg;
  }

  function showStatus(type, html) {
    if (!formStatus) return;
    formStatus.className = 'form-status is-visible form-status--' + type;
    formStatus.innerHTML = html;
  }

  if (contactForm) {
    Object.keys(validators).forEach(function (id) {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('blur', () => validateField(id));
      el.addEventListener('input', function () {
        if (el.classList.contains('is-invalid')) validateField(id);
      });
      el.addEventListener('change', function () {
        if (el.classList.contains('is-invalid')) validateField(id);
      });
    });

    contactForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (isSubmitting) return;

      const results = Object.keys(validators).map((id) => validateField(id));
      if (results.includes(false)) {
        const firstInvalid = contactForm.querySelector('.is-invalid');
        if (firstInvalid) firstInvalid.focus();
        showStatus('error', '<strong>Vui lòng kiểm tra lại thông tin:</strong> Một số trường bắt buộc chưa hợp lệ.');
        return;
      }

      const payload = {
        fullName: document.getElementById('contactName').value.trim(),
        email: document.getElementById('contactEmail').value.trim(),
        phone: document.getElementById('contactPhone').value.trim(),
        organization: (document.getElementById('contactOrg').value || '').trim(),
        topic: document.getElementById('contactTopic').value,
        message: document.getElementById('contactMessage').value.trim(),
        submittedAt: new Date().toISOString()
      };

      isSubmitting = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.classList.add('is-loading');
      }
      if (submitLabel) submitLabel.textContent = 'ĐANG XỬ LÝ...';

      try {
        // Real API integration path when backend endpoint is configured
        if (CONTACT_API_ENDPOINT) {
          const response = await fetch(CONTACT_API_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (!response.ok) {
            throw new Error('HTTP ' + response.status);
          }
          showStatus(
            'success',
            '<strong>Gửi yêu cầu thành công!</strong> CASIC đã tiếp nhận thông tin của bạn và sẽ phản hồi qua email hoặc điện thoại trong thời gian sớm nhất.'
          );
          contactForm.reset();
        } else {
          // Persist contact inquiry to shared CASIC Frontend store so CASIC ADMIN receives it live!
          const Storage = window.CASIC_STORAGE_SERVICE;
          const pubContactsKey = (Storage && Storage.PUB_KEYS && Storage.PUB_KEYS.publicContacts) || 'casic_public_contacts_v1';
          let existingPub = [];
          try {
            existingPub = JSON.parse(localStorage.getItem(pubContactsKey) || '[]') || [];
          } catch (_) { existingPub = []; }

          const db = Storage ? Storage.readDb() : null;
          const allContacts = existingPub.concat((db && Array.isArray(db.contacts)) ? db.contacts : []);
          const contactCode = Storage
            ? Storage.generateSequentialCode('LH', new Date().getFullYear(), allContacts, 3)
            : ('LH-' + new Date().getFullYear() + '-' + String(allContacts.length + 1).padStart(3, '0'));

          const contactRecord = {
            id: Storage ? Storage.generateUniqueId('ct-pub', allContacts) : ('ct-pub-' + Date.now().toString(36)),
            code: contactCode,
            fullName: payload.fullName,
            email: payload.email,
            phone: payload.phone,
            organization: payload.organization || '',
            topic: payload.topic,
            title: payload.topic + ' — ' + payload.fullName,
            content: payload.message,
            sentAt: payload.submittedAt,
            status: 'new',
            fromPublicWebsite: true,
            history: [{ at: payload.submittedAt, text: 'Khách gửi yêu cầu liên hệ từ trang contact.html.' }]
          };

          existingPub.unshift(contactRecord);
          if (Storage && typeof Storage.writePublicList === 'function') {
            Storage.writePublicList(pubContactsKey, existingPub, 'contacts', 'create', contactRecord);
          } else {
            try { localStorage.setItem(pubContactsKey, JSON.stringify(existingPub)); } catch (_) {}
          }

          if (db && Array.isArray(db.contacts)) {
            db.contacts.unshift(contactRecord);
            Storage.writeDb(db, { collection: 'contacts', action: 'create', id: contactRecord.id, record: contactRecord, source: 'public' });
          }

          const mailSubject = encodeURIComponent('[CASIC.VN][' + contactCode + '] ' + payload.topic + ' — ' + payload.fullName);
          const mailBody = encodeURIComponent(
            'Mã liên hệ: ' + contactCode +
            '\nHọ và tên: ' + payload.fullName +
            '\nEmail: ' + payload.email +
            '\nSố điện thoại: ' + payload.phone +
            '\nTổ chức/Đơn vị: ' + (payload.organization || 'Không ghi rõ') +
            '\nChủ đề: ' + payload.topic +
            '\n\nNội dung yêu cầu:\n' + payload.message
          );
          showStatus(
            'success',
            '<strong>Đã tiếp nhận yêu cầu liên hệ (Mã: <code>' + contactCode + '</code>)!</strong> Thông tin đã được ghi nhận trên hệ thống đồng bộ CASIC (chế độ Frontend cùng trình duyệt — hiển thị ngay trong <strong>CASIC Admin → Quản lý liên hệ</strong>). Bạn cũng có thể liên hệ trực tiếp ngay qua email hoặc hotline:' +
            '<div class="form-status__actions">' +
            '<a class="btn btn--orange btn--sm" href="mailto:casic@cantho.gov.vn?subject=' + mailSubject + '&body=' + mailBody + '">Gửi bản sao qua Email casic@cantho.gov.vn</a>' +
            '<a class="btn btn--outline btn--sm" href="tel:02923824031">Gọi Hotline 02923 824 031</a>' +
            '</div>'
          );
          contactForm.reset();
        }
      } catch (err) {
        showStatus(
          'error',
          '<strong>Không thể gửi yêu cầu lúc này.</strong> Vui lòng thử lại sau hoặc liên hệ trực tiếp qua hotline <a href="tel:02923824031" style="text-decoration:underline;font-weight:700;">02923 824 031</a> / email <a href="mailto:casic@cantho.gov.vn" style="text-decoration:underline;font-weight:700;">casic@cantho.gov.vn</a>.'
        );
      } finally {
        isSubmitting = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.classList.remove('is-loading');
        }
        if (submitLabel) submitLabel.textContent = 'GỬI YÊU CẦU LIÊN HỆ';
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. Official 5-Location Switcher + Live Google Maps Iframe Sync
     ------------------------------------------------------------------------ */
  const locationCards = Array.from(document.querySelectorAll('.location-card[data-map-query]'));
  const mapIframe = document.getElementById('casicMapIframe');
  const mapActiveTitle = document.getElementById('mapActiveTitle');
  const mapActiveAddr = document.getElementById('mapActiveAddr');
  const mapDirectionsBtn = document.getElementById('mapDirectionsBtn');

  locationCards.forEach(function (card) {
    card.addEventListener('click', function () {
      const query = card.getAttribute('data-map-query');
      const embedUrl = card.getAttribute('data-map-embed');
      const directionsUrl = card.getAttribute('data-map-directions');
      const title = card.getAttribute('data-map-title');
      const addr = card.getAttribute('data-map-addr');
      if (!query && !embedUrl) return;

      locationCards.forEach(function (c) {
        const active = c === card;
        c.classList.toggle('is-active', active);
        c.setAttribute('aria-pressed', String(active));
      });

      const encoded = query ? encodeURIComponent(query) : '';
      if (mapIframe) {
        mapIframe.src = embedUrl || ('https://maps.google.com/maps?q=' + encoded + '&t=&z=16&ie=UTF8&iwloc=&output=embed');
        mapIframe.title = 'Bản đồ Google Maps — ' + title;
      }
      if (mapActiveTitle) mapActiveTitle.textContent = title;
      if (mapActiveAddr) mapActiveAddr.textContent = addr;
      if (mapDirectionsBtn) {
        mapDirectionsBtn.href = directionsUrl || ('https://www.google.com/maps/search/?api=1&query=' + encoded);
      }
    });
  });

  /* Support deep-linking from Footer 05-Facility cards (?hub=1..5 or [data-select-hub]) */
  function selectHubByNumber(hubNum) {
    const idx = parseInt(hubNum, 10) - 1;
    if (!Number.isNaN(idx) && locationCards[idx]) {
      locationCards[idx].click();
    }
  }

  document.addEventListener('click', function (e) {
    const link = e.target.closest('[data-select-hub]');
    if (!link) return;
    selectHubByNumber(link.getAttribute('data-select-hub'));
  });

  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.has('hub')) {
    selectHubByNumber(urlParams.get('hub'));
  }

  /* Support deep-linking from Solutions & News pages (?topic=...&solution=...) */
  const LEGACY_TOPIC_MAP = {
    'Hợp tác và kết nối': 'Hợp tác phát triển',
    'Tư vấn khoa học công nghệ': 'Tư vấn Sở hữu trí tuệ',
    'Chuyển giao công nghệ': 'Hợp tác phát triển'
  };
  const requestedTopicRaw = urlParams.get('topic');
  const requestedTopic = requestedTopicRaw ? (LEGACY_TOPIC_MAP[requestedTopicRaw] || requestedTopicRaw) : '';
  if (topicSelect && requestedTopic) {
    const hasMatch = Array.from(topicSelect.options).some(function (opt) {
      return opt.value === requestedTopic;
    });
    if (hasMatch) {
      topicSelect.value = requestedTopic;
    }
  }

  const requestedSolution = urlParams.get('solution');
  const messageInput = document.getElementById('contactMessage');
  if (messageInput && requestedSolution && !messageInput.value.trim()) {
    messageInput.value = 'Tôi quan tâm tìm hiểu và đăng ký tư vấn về nhóm giải pháp: ' + requestedSolution + '. ';
  }
})();
