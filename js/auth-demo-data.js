/* ============================================================================
   CASIC.VN — FRONTEND DEMO ACCOUNTS DATASET (js/auth-demo-data.js)
   ----------------------------------------------------------------------------
   LƯU Ý BẢO MẬT QUAN TRỌNG:
   - Tệp này CHỈ chứa dữ liệu tài khoản giả lập phục vụ kiểm thử giao diện
     Frontend khi chưa kết nối Backend và Cơ sở dữ liệu.
   - TUYỆT ĐỐI KHÔNG sử dụng cơ chế lưu mật khẩu dạng văn bản (plaintext)
     hoặc xác thực phía trình duyệt trong môi trường triển khai thực tế
     (Production). Khi tích hợp Backend, thay thế bằng API xác thực + mật khẩu
     được băm an toàn (bcrypt/Argon2) và HTTP-only session/JWT phía máy chủ.
   ============================================================================ */

(function (global) {
  'use strict';

  var DEMO_ACCOUNTS_SEED = [
    {
      id: 'usr-casic-001',
      username: 'nguyenvana',
      email: 'nguyenvana@gmail.com',
      password: 'Casic@123',
      role: 'user',
      fullName: 'Nguyễn Văn A',
      phone: '0912345678',
      dob: '1994-05-18',
      gender: 'Nam',
      address: 'P. Ninh Kiều, TP. Cần Thơ',
      avatar: '',
      status: 'ACTIVE',
      created_at: '2026-01-15T08:30:00+07:00',
      last_login_at: '',
      isDemoSeed: true
    }
  ];

  global.CASIC_DEMO_ACCOUNTS_SEED = DEMO_ACCOUNTS_SEED;
})(window);
