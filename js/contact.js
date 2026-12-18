/**
 * GS Trading & Engineering — Contact Page Script
 * Lightweight controller for lien-he.html (curtain deck & scroll orb live in deck.js):
 * - Minimalist overlay menu open/close + Escape + focus return
 * - Accessible client-side validation & instant Email / Zalo handoff
 */

(function () {
  'use strict';

  const menuToggle = document.getElementById('menu-toggle');
  const menuToggleLabel = document.getElementById('menu-toggle-label');
  const overlayMenu = document.getElementById('overlay-menu');
  const form = document.getElementById('gs-contact-form');
  const feedbackEl = document.getElementById('contact-feedback');
  const prefersReducedMotion =
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let isMenuOpen = false;
  let lastFocusedTrigger = null;

  function setMenuOpen(open) {
    if (!menuToggle || !overlayMenu) return;
    isMenuOpen = open;
    document.body.classList.toggle('menu-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute(
      'aria-label',
      open ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'
    );
    if (menuToggleLabel) {
      menuToggleLabel.textContent = open ? 'ĐÓNG' : 'MENU';
    }

    if (open) {
      lastFocusedTrigger = document.activeElement;
      overlayMenu.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      const firstLink = overlayMenu.querySelector('a, button');
      if (firstLink) firstLink.focus({ preventScroll: true });
    } else {
      if (overlayMenu.contains(document.activeElement)) {
        const target =
          lastFocusedTrigger && typeof lastFocusedTrigger.focus === 'function'
            ? lastFocusedTrigger
            : menuToggle;
        if (target) target.focus({ preventScroll: true });
      }
      overlayMenu.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }
  }

  if (menuToggle && overlayMenu) {
    menuToggle.addEventListener('click', () => {
      setMenuOpen(!isMenuOpen);
    });

    overlayMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        setMenuOpen(false);
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isMenuOpen) {
        setMenuOpen(false);
      }
    });
  }

  if (form && feedbackEl) {
    const nameInput = document.getElementById('contact-name');
    const phoneInput = document.getElementById('contact-phone');
    const emailInput = document.getElementById('contact-email');
    const messageInput = document.getElementById('contact-message');

    function setFieldError(input, message) {
      if (!input) return;
      const field = input.closest('.form-field');
      const errorEl = field ? field.querySelector('.form-error') : null;
      if (field) field.classList.toggle('has-error', Boolean(message));
      input.setAttribute('aria-invalid', message ? 'true' : 'false');
      if (errorEl) errorEl.textContent = message || '';
    }

    function clearFieldErrorOnInput(input) {
      if (!input) return;
      input.addEventListener('input', () => {
        if (input.getAttribute('aria-invalid') === 'true') {
          setFieldError(input, '');
        }
      });
    }

    clearFieldErrorOnInput(nameInput);
    clearFieldErrorOnInput(phoneInput);
    clearFieldErrorOnInput(emailInput);

    function buildMailtoHref(name, phone, email, message) {
      const subject = `[GS Website] Yêu cầu tư vấn từ ${name}`;
      const bodyLines = [
        `Họ tên: ${name}`,
        `Điện thoại: ${phone}`,
        `Email: ${email}`,
        '',
        'Yêu cầu tư vấn:',
        message || '(Khách hàng để lại thông tin liên hệ)',
      ];
      return (
        'mailto:trungnguyen112453@gmail.com?subject=' +
        encodeURIComponent(subject) +
        '&body=' +
        encodeURIComponent(bodyLines.join('\n'))
      );
    }

    function renderConfirmation(name, phone, email, message) {
      feedbackEl.textContent = '';

      const title = document.createElement('p');
      title.className = 'form-feedback__title';
      title.textContent = `Cảm ơn ${name}. GS đã ghi nhận thông tin liên hệ.`;

      const desc = document.createElement('p');
      desc.className = 'form-feedback__desc';
      desc.textContent =
        'Đội ngũ kỹ sư sẽ phản hồi qua điện thoại ' +
        phone +
        ' hoặc email ' +
        email +
        ' trong giờ làm việc (T2 – T7). Quý khách có thể gửi ngay nội dung qua Email hoặc kết nối Zalo bên dưới.';

      const actions = document.createElement('div');
      actions.className = 'form-feedback__actions';

      const mailLink = document.createElement('a');
      mailLink.className = 'btn-pill btn-pill--dark-subtle';
      mailLink.href = buildMailtoHref(name, phone, email, message);
      mailLink.textContent = 'Gửi qua Email';

      const zaloLink = document.createElement('a');
      zaloLink.className = 'btn-pill btn-pill--dark-subtle';
      zaloLink.href = 'https://zalo.me/0398716779';
      zaloLink.target = '_blank';
      zaloLink.rel = 'noopener noreferrer';
      zaloLink.textContent = 'Chat Zalo 0398 716 779';

      actions.appendChild(mailLink);
      actions.appendChild(zaloLink);

      feedbackEl.appendChild(title);
      feedbackEl.appendChild(desc);
      feedbackEl.appendChild(actions);
      feedbackEl.hidden = false;
      feedbackEl.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'nearest',
      });
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      feedbackEl.hidden = true;

      const name = nameInput ? nameInput.value.trim() : '';
      const phone = phoneInput ? phoneInput.value.trim() : '';
      const email = emailInput ? emailInput.value.trim() : '';
      const message = messageInput ? messageInput.value.trim() : '';

      let firstInvalid = null;

      if (!name) {
        setFieldError(nameInput, 'Vui lòng nhập họ và tên.');
        firstInvalid = firstInvalid || nameInput;
      } else {
        setFieldError(nameInput, '');
      }

      const cleanPhone = phone.replace(/[\s().-]/g, '');
      if (!phone) {
        setFieldError(phoneInput, 'Vui lòng nhập số điện thoại.');
        firstInvalid = firstInvalid || phoneInput;
      } else if (!/^\+?\d{8,15}$/.test(cleanPhone)) {
        setFieldError(phoneInput, 'Số điện thoại chưa đúng định dạng (8–15 chữ số).');
        firstInvalid = firstInvalid || phoneInput;
      } else {
        setFieldError(phoneInput, '');
      }

      if (!email) {
        setFieldError(emailInput, 'Vui lòng nhập địa chỉ email.');
        firstInvalid = firstInvalid || emailInput;
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setFieldError(emailInput, 'Địa chỉ email chưa đúng định dạng.');
        firstInvalid = firstInvalid || emailInput;
      } else {
        setFieldError(emailInput, '');
      }

      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      renderConfirmation(name, phone, email, message);
      form.reset();
    });
  }
})();
