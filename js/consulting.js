/* ============================================================================
   CASIC.VN — TƯ VẤN GIẢI PHÁP Interactive Controller (js/consulting.js)
   - 06 Solution Consulting Cards -> Interactive Detail Modal + Pre-fill CTA
   - Consultation Registration Form Modal (6-field strict validation + API-ready)
   - Honest API handling: real POST when window.CASIC_CONSULT_API_URL is set,
     never fakes backend delivery when endpoint is not configured
   - Scroll-triggered 5-Step Timeline observer (prefers-reduced-motion safe)
   ============================================================================ */

(function () {
  'use strict';

  const CONSULT_API_ENDPOINT = window.CASIC_CONSULT_API_URL || null;

  const SOLUTION_DETAILS = {
    '01': {
      badge: 'GIẢI PHÁP 01',
      title: 'CHUYỂN ĐỔI SỐ DOANH NGHIỆP',
      domainValue: 'Chuyển đổi số doanh nghiệp',
      overviewLink: 'gioi-thieu-giai-phap.html?giai-phap=01',
      image: 'image/media/digital-library.jpg',
      alt: 'Tư vấn chuyển đổi số doanh nghiệp tại CASIC',
      lead: 'Hỗ trợ doanh nghiệp đánh giá mức độ sẵn sàng số, định hình lộ trình ứng dụng công nghệ số, AI và tự động hóa nhằm chuẩn hóa dữ liệu và tối ưu hiệu suất vận hành.',
      scope: [
        'Khảo sát hiện trạng quy trình, đề xuất lộ trình ứng dụng công nghệ số và giải pháp phần mềm quản lý phù hợp quy mô doanh nghiệp.',
        'Tư vấn ứng dụng AI, tự động hóa tác vụ và giải pháp số hóa, chỉnh lý, chuẩn hóa dữ liệu lưu trữ theo quy chuẩn.',
        'Hỗ trợ thiết kế website, giao diện người dùng UI/UX, thương mại điện tử và kết nối đối tác hạ tầng công nghệ số.'
      ]
    },
    '02': {
      badge: 'GIẢI PHÁP 02',
      title: 'ĐỔI MỚI CÔNG NGHỆ',
      domainValue: 'Đổi mới công nghệ',
      overviewLink: 'gioi-thieu-giai-phap.html?giai-phap=03',
      image: 'image/media/hero-2.jpg',
      alt: 'Tư vấn đổi mới công nghệ và ứng dụng kết quả nghiên cứu',
      lead: 'Kết nối doanh nghiệp với giải pháp kỹ thuật mới, hỗ trợ lựa chọn công nghệ phù hợp, cải tiến dây chuyền sản xuất và đưa kết quả nghiên cứu khoa học vào ứng dụng thực tế.',
      scope: [
        'Tư vấn đánh giá, lựa chọn công nghệ và thiết bị phù hợp bài toán sản xuất – kinh doanh của doanh nghiệp.',
        'Kết nối cung – cầu công nghệ với viện nghiên cứu, trường đại học và đơn vị sở hữu giải pháp công nghệ mới.',
        'Đồng hành quá trình thử nghiệm, tiếp nhận chuyển giao và thương mại hóa kết quả nghiên cứu khoa học công nghệ.'
      ]
    },
    '03': {
      badge: 'GIẢI PHÁP 03',
      title: 'SỞ HỮU TRÍ TUỆ',
      domainValue: 'Sở hữu trí tuệ',
      overviewLink: 'gioi-thieu-giai-phap.html?giai-phap=02',
      image: 'image/news/articles/ctdt-dn-shtt-hocvien1.jpg',
      alt: 'Tư vấn bảo hộ và khai thác tài sản trí tuệ tại CASIC',
      lead: 'Đồng hành cùng doanh nghiệp và tác giả trong toàn bộ vòng đời tài sản trí tuệ: từ tra cứu, xác lập quyền bảo hộ đến quản trị danh mục, định giá và thương mại hóa công nghệ.',
      scope: [
        'Tư vấn lập hồ sơ đăng ký bảo hộ, gia hạn, chuyển nhượng và li-xăng nhãn hiệu, kiểu dáng công nghiệp, sáng chế và giải pháp hữu ích.',
        'Hỗ trợ đăng ký quyền tác giả đối với tác phẩm khoa học, chương trình máy tính, bản vẽ kỹ thuật và tác phẩm ứng dụng.',
        'Tư vấn xây dựng chiến lược bảo vệ thương hiệu, khai thác và thương mại hóa tài sản trí tuệ bền vững.'
      ]
    },
    '04': {
      badge: 'GIẢI PHÁP 04',
      title: 'KHỞI NGHIỆP VÀ PHÁT TRIỂN DOANH NGHIỆP',
      domainValue: 'Khởi nghiệp và phát triển doanh nghiệp',
      overviewLink: 'gioi-thieu-giai-phap.html?giai-phap=04',
      image: 'image/media/startup-ecosystem.jpg',
      alt: 'Tư vấn mô hình kinh doanh và đồng hành khởi nghiệp tại CASIC',
      lead: 'Hỗ trợ dự án khởi nghiệp và doanh nghiệp trẻ hoàn thiện mô hình kinh doanh, phát triển sản phẩm, hoạch định chiến lược tiếp cận thị trường và kết nối nguồn lực ươm tạo.',
      scope: [
        'Tư vấn hoàn thiện mô hình kinh doanh, định vị giá trị sản phẩm mẫu (MVP) và kiểm chứng nhu cầu thị trường.',
        'Kết nối đội ngũ cố vấn khởi nghiệp (Mentors & Coaches), không gian làm việc chung CASIC Co-working Space và khu trưng bày sản phẩm.',
        'Hỗ trợ thương mại hóa sản phẩm khởi nghiệp đổi mới sáng tạo và tham gia diễn đàn, ngày hội trình diễn công nghệ.'
      ]
    },
    '05': {
      badge: 'GIẢI PHÁP 05',
      title: 'NĂNG SUẤT VÀ PHÁT TRIỂN BỀN VỮNG',
      domainValue: 'Năng suất và phát triển bền vững',
      overviewLink: 'gioi-thieu-giai-phap.html?giai-phap=01',
      image: 'image/media/hub-local.jpg',
      alt: 'Tư vấn nâng cao năng suất, cải tiến chất lượng và định hướng ESG',
      lead: 'Đồng hành cùng doanh nghiệp cải tiến chất lượng sản phẩm, chuẩn hóa hệ thống truy xuất nguồn gốc, nâng cao năng suất vận hành và từng bước tiếp cận định hướng phát triển xanh – ESG.',
      scope: [
        'Tư vấn cải tiến quy trình, chuẩn hóa tiêu chuẩn an toàn sản xuất (VietGAP, HACCP) và nâng cao năng suất tổng thể.',
        'Triển khai giải pháp mã số mã vạch, QR Code và tem truy xuất nguồn gốc minh bạch chuỗi giá trị sản phẩm.',
        'Kết nối chuyên gia và chương trình đào tạo chuyên đề hướng tới sản xuất xanh, giảm phát thải và phát triển bền vững (ESG).'
      ]
    },
    '06': {
      badge: 'GIẢI PHÁP 06',
      title: 'KẾT NỐI NGUỒN LỰC VÀ CHUYÊN GIA',
      domainValue: 'Kết nối nguồn lực và chuyên gia',
      overviewLink: 'gioi-thieu-giai-phap.html?giai-phap=05',
      image: 'image/media/hero-1.jpg',
      alt: 'Kết nối chuyên gia, viện trường và đối tác công nghệ cùng CASIC',
      lead: 'Mở rộng cánh cửa hợp tác giúp doanh nghiệp kết nối nhanh với đội ngũ chuyên gia đa ngành, viện nghiên cứu, trường đại học, đối tác công nghệ và các chương trình hỗ trợ đổi mới sáng tạo.',
      scope: [
        'Kết nối chuyên gia công nghệ, nhà khoa học và cố vấn doanh nghiệp theo đúng bài toán kỹ thuật – quản trị cụ thể.',
        'Điều phối hợp tác nghiên cứu, thử nghiệm và đào tạo nguồn nhân lực giữa doanh nghiệp với các viện, trường đối tác.',
        'Thông tin và hỗ trợ tiếp cận các chương trình khoa học công nghệ, thư viện số và nguồn lực hỗ trợ hệ sinh thái.'
      ]
    }
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* --------------------------------------------------------------------------
     1. Modal Manager (Solution Detail Modal & Consultation Registration Modal)
     -------------------------------------------------------------------------- */
  const solModal = document.getElementById('csSolutionModal');
  const consultModal = document.getElementById('csConsultModal');
  const domainSelect = document.getElementById('csDomain');
  const fullNameInput = document.getElementById('csFullName');

  let activeModal = null;
  let lastTriggerEl = null;

  function openModal(modalEl, triggerEl) {
    if (!modalEl) return;
    if (activeModal && activeModal !== modalEl) {
      activeModal.classList.remove('is-open');
      activeModal.setAttribute('aria-hidden', 'true');
    }
    lastTriggerEl = triggerEl || document.activeElement;
    activeModal = modalEl;
    modalEl.classList.add('is-open');
    modalEl.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    const dialog = modalEl.querySelector('.cs-modal__dialog');
    if (dialog) {
      setTimeout(function () {
        if (modalEl === consultModal && fullNameInput) {
          fullNameInput.focus({ preventScroll: true });
        } else {
          dialog.focus({ preventScroll: true });
        }
      }, 50);
    }
  }

  function closeModal(modalEl) {
    const target = modalEl || activeModal;
    if (!target || !target.classList.contains('is-open')) return;
    target.classList.remove('is-open');
    target.setAttribute('aria-hidden', 'true');
    if (activeModal === target) activeModal = null;
    document.body.style.overflow = '';
    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus();
    }
  }

  function openSolutionDetail(id, triggerEl) {
    const data = SOLUTION_DETAILS[id];
    if (!data || !solModal) return;

    const img = document.getElementById('csSolModalImg');
    const badge = document.getElementById('csSolModalBadge');
    const title = document.getElementById('csSolModalTitle');
    const lead = document.getElementById('csSolModalLead');
    const scope = document.getElementById('csSolModalScope');
    const consultBtn = document.getElementById('csSolModalConsultBtn');
    const overviewLink = document.getElementById('csSolModalOverviewLink');

    if (img) { img.src = data.image; img.alt = data.alt; }
    if (badge) badge.textContent = data.badge;
    if (title) title.textContent = data.title;
    if (lead) lead.textContent = data.lead;
    if (scope) {
      scope.innerHTML = data.scope.map(function (item) {
        return '<li>' + escapeHtml(item) + '</li>';
      }).join('');
    }
    if (consultBtn) consultBtn.setAttribute('data-prefill-domain', data.domainValue);
    if (overviewLink) overviewLink.setAttribute('href', data.overviewLink);

    openModal(solModal, triggerEl);
  }

  function openConsultForm(prefillDomain, triggerEl) {
    if (domainSelect && prefillDomain) {
      const hasOpt = Array.from(domainSelect.options).some(function (o) {
        return o.value === prefillDomain;
      });
      if (hasOpt) domainSelect.value = prefillDomain;
    }
    openModal(consultModal, triggerEl);
  }

  // Event delegation for Cards, Detail CTA, Consult CTAs & Modal Close
  document.addEventListener('click', function (e) {
    const closeBtn = e.target.closest('[data-close-cs-modal]');
    if (closeBtn) {
      e.preventDefault();
      const targetId = closeBtn.getAttribute('data-close-cs-modal');
      closeModal(targetId ? document.getElementById(targetId) : activeModal);
      return;
    }

    const consultTrigger = e.target.closest('[data-open-consult]');
    if (consultTrigger) {
      e.preventDefault();
      openConsultForm(consultTrigger.getAttribute('data-prefill-domain') || '', consultTrigger);
      return;
    }

    const modalConsultBtn = e.target.closest('#csSolModalConsultBtn');
    if (modalConsultBtn) {
      e.preventDefault();
      const domain = modalConsultBtn.getAttribute('data-prefill-domain') || '';
      openConsultForm(domain, modalConsultBtn);
      return;
    }

    const openSolBtn = e.target.closest('[data-open-sol]');
    if (openSolBtn) {
      e.preventDefault();
      openSolutionDetail(openSolBtn.getAttribute('data-open-sol'), openSolBtn);
      return;
    }

    const card = e.target.closest('[data-sol-card]');
    if (card && !e.target.closest('a, button')) {
      openSolutionDetail(card.getAttribute('data-sol-card'), card);
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && activeModal) {
      closeModal(activeModal);
    }
  });

  /* --------------------------------------------------------------------------
     2. Consultation Registration Form Validation & Honest API-Ready Handler
     -------------------------------------------------------------------------- */
  const form = document.getElementById('csConsultForm');
  const submitBtn = document.getElementById('csSubmitBtn');
  const submitLabel = document.getElementById('csSubmitLabel');
  const statusBox = document.getElementById('csFormStatus');
  let isSubmitting = false;

  const validators = {
    csFullName: function (v) {
      if (!v.trim()) return 'Vui lòng nhập họ và tên.';
      if (v.trim().length < 2) return 'Họ và tên cần ít nhất 2 ký tự.';
      return '';
    },
    csOrgName: function (v) {
      if (!v.trim()) return 'Vui lòng nhập tên doanh nghiệp hoặc tổ chức.';
      if (v.trim().length < 2) return 'Tên doanh nghiệp / tổ chức cần ít nhất 2 ký tự.';
      return '';
    },
    csEmail: function (v) {
      if (!v.trim()) return 'Vui lòng nhập địa chỉ email.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())) {
        return 'Địa chỉ email chưa đúng định dạng (ví dụ: ten@doanhnghiep.vn).';
      }
      return '';
    },
    csPhone: function (v) {
      const cleaned = v.replace(/[\s.\-()]/g, '');
      if (!cleaned) return 'Vui lòng nhập số điện thoại liên hệ.';
      if (!/^(\+84|0)[0-9]{8,10}$/.test(cleaned)) {
        return 'Số điện thoại không hợp lệ (cần 9–11 chữ số, bắt đầu bằng 0 hoặc +84).';
      }
      return '';
    },
    csDomain: function (v) {
      if (!v.trim()) return 'Vui lòng chọn lĩnh vực cần tư vấn.';
      return '';
    },
    csNeed: function (v) {
      if (!v.trim()) return 'Vui lòng mô tả nội dung nhu cầu tư vấn.';
      if (v.trim().length < 15) {
        return 'Vui lòng mô tả tối thiểu 15 ký tự để CASIC nắm rõ nhu cầu của doanh nghiệp.';
      }
      return '';
    }
  };

  function validateField(id) {
    const input = document.getElementById(id);
    const errEl = document.getElementById(id + 'Error');
    if (!input || !validators[id]) return true;
    const msg = validators[id](input.value);
    input.classList.toggle('is-invalid', Boolean(msg));
    input.setAttribute('aria-invalid', String(Boolean(msg)));
    if (errEl) errEl.textContent = msg;
    return !msg;
  }

  function showFormStatus(type, html) {
    if (!statusBox) return;
    statusBox.className = 'cs-form-status is-visible cs-form-status--' + type;
    statusBox.innerHTML = html;
  }

  if (form) {
    Object.keys(validators).forEach(function (id) {
      const input = document.getElementById(id);
      if (!input) return;
      input.addEventListener('blur', function () { validateField(id); });
      input.addEventListener('input', function () {
        if (input.classList.contains('is-invalid')) validateField(id);
      });
    });

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (isSubmitting) return;

      const checks = Object.keys(validators).map(validateField);
      if (checks.includes(false)) {
        const firstBad = form.querySelector('.is-invalid');
        if (firstBad) firstBad.focus();
        showFormStatus(
          'error',
          '<strong>Thông tin chưa hợp lệ:</strong> Vui lòng kiểm tra và hoàn thiện các trường bắt buộc được đánh dấu đỏ.'
        );
        return;
      }

      const payload = {
        fullName: document.getElementById('csFullName').value.trim(),
        organization: document.getElementById('csOrgName').value.trim(),
        email: document.getElementById('csEmail').value.trim(),
        phone: document.getElementById('csPhone').value.trim(),
        domain: document.getElementById('csDomain').value,
        need: document.getElementById('csNeed').value.trim(),
        source: 'tu-van-giai-phap.html',
        submittedAt: new Date().toISOString()
      };

      isSubmitting = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.classList.add('is-loading');
      }
      if (submitLabel) submitLabel.textContent = 'ĐANG XỬ LÝ...';

      try {
        if (CONSULT_API_ENDPOINT) {
          const response = await fetch(CONSULT_API_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (!response.ok) throw new Error('HTTP ' + response.status);
          showFormStatus(
            'success',
            '<strong>Đăng ký tư vấn thành công!</strong> CASIC đã tiếp nhận yêu cầu của đơn vị và sẽ liên hệ trao đổi trong thời gian sớm nhất.'
          );
          form.reset();
        } else {
          // Honest API-ready status: never simulate a fake backend submission
          const mailSubject = encodeURIComponent('[CASIC Tư vấn giải pháp] ' + payload.domain + ' — ' + payload.organization);
          const mailBody = encodeURIComponent(
            'Họ và tên: ' + payload.fullName +
            '\nDoanh nghiệp / Tổ chức: ' + payload.organization +
            '\nEmail: ' + payload.email +
            '\nSố điện thoại: ' + payload.phone +
            '\nLĩnh vực tư vấn: ' + payload.domain +
            '\n\nNội dung nhu cầu tư vấn:\n' + payload.need
          );
          showFormStatus(
            'pending',
            '<strong>Biểu mẫu đã được xác thực hợp lệ — Sẵn sàng tích hợp API Backend:</strong> Cấu trúc gửi dữ liệu <code>POST</code> (qua biến <code>window.CASIC_CONSULT_API_URL</code>) đã hoàn thiện. Do máy chủ tiếp nhận chưa được cấu hình, yêu cầu <strong>chưa được gửi tự động</strong>. Doanh nghiệp có thể gửi ngay nội dung này qua email chính thức hoặc hotline CASIC:' +
            '<div class="cs-form-status__actions">' +
            '  <a class="cs-btn cs-btn--primary" href="mailto:casic@cantho.gov.vn?subject=' + mailSubject + '&body=' + mailBody + '">Gửi Email casic@cantho.gov.vn</a>' +
            '  <a class="cs-btn cs-btn--outline" href="tel:02923824031">Gọi Hotline 02923 824 031</a>' +
            '</div>'
          );
        }
      } catch (err) {
        showFormStatus(
          'error',
          '<strong>Không thể gửi yêu cầu lúc này.</strong> Vui lòng thử lại sau hoặc liên hệ trực tiếp CASIC qua hotline <a href="tel:02923824031" style="text-decoration:underline;font-weight:700;">02923 824 031</a> / email <a href="mailto:casic@cantho.gov.vn" style="text-decoration:underline;font-weight:700;">casic@cantho.gov.vn</a>.'
        );
      } finally {
        isSubmitting = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.classList.remove('is-loading');
        }
        if (submitLabel) submitLabel.textContent = 'GỬI YÊU CẦU';
      }
    });
  }

  /* --------------------------------------------------------------------------
     3. 5-Step Timeline Scroll Reveal Observer & Smooth Internal Anchor Scroll
     -------------------------------------------------------------------------- */
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timeline = document.getElementById('csTimeline');
  if (timeline) {
    if (reducedMotion || !('IntersectionObserver' in window)) {
      timeline.classList.add('is-visible');
    } else {
      const obs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              timeline.classList.add('is-visible');
              obs.unobserve(timeline);
            }
          });
        },
        { threshold: 0.16, rootMargin: '0px 0px -40px 0px' }
      );
      obs.observe(timeline);
    }
  }

  document.querySelectorAll('.cs-page a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      const id = link.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      const headerH = document.getElementById('siteHeader')
        ? document.getElementById('siteHeader').offsetHeight
        : 80;
      const top = target.getBoundingClientRect().top + window.scrollY - headerH - 12;
      window.scrollTo({ top: Math.max(0, top), behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  });

  // Optional query trigger (?dang-ky=1 or ?linh-vuc=...)
  const params = new URLSearchParams(window.location.search);
  if (params.get('dang-ky') === '1') {
    openConsultForm(params.get('linh-vuc') || '');
  }
})();
