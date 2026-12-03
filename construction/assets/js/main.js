/* RNZ Construction — site behaviour
   Vanilla JS, no dependencies. Safe to load on every page. */
(function () {
  'use strict';

  var on = function (el, ev, fn) { if (el) el.addEventListener(ev, fn); };
  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- Mobile navigation ---------- */
  var burger = $('.burger');
  var nav = $('.nav');
  on(burger, 'click', function () {
    var open = nav.classList.toggle('is-open');
    burger.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  $$('.nav__link').forEach(function (link) {
    on(link, 'click', function () {
      if (!nav) return;
      nav.classList.remove('is-open');
      if (burger) {
        burger.classList.remove('is-open');
        burger.setAttribute('aria-expanded', 'false');
      }
    });
  });

  /* ---------- Sticky header shadow ---------- */
  var header = $('.header');
  var onScroll = function () {
    if (header) header.classList.toggle('is-stuck', window.scrollY > 10);
  };
  on(window, 'scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Mark the active nav item ---------- */
  var here = location.pathname.split('/').pop() || 'index.html';
  $$('.nav__link').forEach(function (link) {
    var href = (link.getAttribute('href') || '').split('/').pop();
    if (href && href === here) link.classList.add('is-active');
  });

  /* ---------- Reveal on scroll ---------- */
  var reveals = $$('.reveal');
  if (reveals.length) {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px' });
      reveals.forEach(function (el) { io.observe(el); });
    } else {
      reveals.forEach(function (el) { el.classList.add('is-in'); });
    }
  }

  /* ---------- Testimonial slider ---------- */
  var slider = $('.quote-slider');
  if (slider) {
    var quotes = $$('.quote', slider);
    var dots = $$('.dot', slider);
    var idx = 0, timer = null;

    var show = function (i) {
      idx = (i + quotes.length) % quotes.length;
      quotes.forEach(function (q, n) { q.classList.toggle('is-active', n === idx); });
      dots.forEach(function (d, n) {
        d.classList.toggle('is-active', n === idx);
        d.setAttribute('aria-selected', n === idx ? 'true' : 'false');
      });
    };
    var start = function () {
      if (quotes.length < 2) return;
      stop();
      timer = setInterval(function () { show(idx + 1); }, 6500);
    };
    var stop = function () { if (timer) { clearInterval(timer); timer = null; } };

    dots.forEach(function (d, n) {
      on(d, 'click', function () { show(n); start(); });
    });
    on(slider, 'mouseenter', stop);
    on(slider, 'mouseleave', start);
    show(0);
    start();
  }

  /* ---------- FAQ accordion ---------- */
  $$('.faq__item').forEach(function (item) {
    var q = $('.faq__q', item);
    var a = $('.faq__a', item);
    on(q, 'click', function () {
      var open = item.classList.toggle('is-open');
      q.setAttribute('aria-expanded', open ? 'true' : 'false');
      a.style.maxHeight = open ? a.scrollHeight + 'px' : null;
    });
  });

  /* ---------- File upload label ---------- */
  $$('.upload').forEach(function (box) {
    var input = $('input[type=file]', box);
    var text = $('.upload__text', box);
    if (!input || !text) return;
    var original = text.textContent;
    on(input, 'change', function () {
      var n = input.files ? input.files.length : 0;
      text.textContent = n === 0 ? original
        : n === 1 ? input.files[0].name
        : n + ' files selected';
    });
  });

  /* ---------- Form validation (front-end only) ----------
     Staging build: no mail handler is wired up yet. Hook the form
     up to your PHP/API endpoint by setting action + method on the
     <form> and removing the preventDefault below.                   */
  $$('form[data-validate]').forEach(function (form) {
    var status = $('.form-status', form);

    var invalid = function (field) {
      var input = $('input, select, textarea', field);
      if (!input || !input.required) return false;
      var val = (input.value || '').trim();
      if (!val) return true;
      if (input.type === 'email') return !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val);
      if (input.type === 'tel') return val.replace(/[^\d]/g, '').length < 7;
      return false;
    };

    $$('.field', form).forEach(function (field) {
      var input = $('input, select, textarea', field);
      on(input, 'input', function () { field.classList.remove('has-error'); });
      on(input, 'blur', function () {
        if ((input.value || '').trim()) field.classList.toggle('has-error', invalid(field));
      });
    });

    on(form, 'submit', function (e) {
      var bad = 0;
      $$('.field', form).forEach(function (field) {
        var isBad = invalid(field);
        field.classList.toggle('has-error', isBad);
        if (isBad) bad++;
      });

      if (bad) {
        e.preventDefault();
        var first = $('.field.has-error input, .field.has-error select, .field.has-error textarea', form);
        if (first) first.focus();
        if (status) {
          status.textContent = 'Please complete the highlighted fields.';
          status.classList.add('is-visible');
        }
        return;
      }

      // Staging placeholder — replace with a real submission endpoint.
      e.preventDefault();
      if (status) {
        status.textContent = 'Thank you — your request has been received. We will be in touch within one business day.';
        status.classList.add('is-visible');
      }
      form.reset();
      $$('.upload__text', form).forEach(function (t) {
        if (t.dataset.original) t.textContent = t.dataset.original;
      });
    });
  });

  /* ---------- Prefill the quote form from the home-page estimator ---------- */
  if (location.search && 'URLSearchParams' in window) {
    var params = new URLSearchParams(location.search);
    var form = $('form[data-validate]');
    if (form) {
      ['project_type', 'budget', 'timeline'].forEach(function (name) {
        var val = params.get(name);
        var sel = $('select[name="' + name + '"]', form);
        if (!val || !sel) return;
        $$('option', sel).forEach(function (opt) {
          if ((opt.value || opt.textContent).trim() === val.trim()) sel.value = opt.value;
        });
      });
      var prop = params.get('property');
      var details = $('textarea[name="details"]', form);
      if (prop && details && !details.value) details.value = 'Property type: ' + prop + '\n';
    }
  }

  /* ---------- Footer year ---------- */
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
