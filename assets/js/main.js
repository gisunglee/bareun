/* 바른아이오 — main.js
 * 헤더·메뉴, 스크롤 진입 연출, 인포그래픽 재생, 메일 주소 조합·복사
 */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  // 화면에 들어오면 한 번 실행
  function onceInView(el, cb, opts) {
    if (!el) return;
    if (!hasIO) { cb(el); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { io.unobserve(e.target); cb(e.target); }
      });
    }, opts || { threshold: 0.25 });
    io.observe(el);
  }

  // ---------- 헤더 ----------
  var header = $('#header');
  function onScroll() { header.classList.toggle('is-scrolled', window.scrollY > 8); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  var toggle = $('.nav-toggle');
  var nav = $('#site-nav');
  function setMenu(open) {
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    nav.classList.toggle('is-open', open);
    $('.sr-only', toggle).textContent = open ? '메뉴 닫기' : '메뉴 열기';
  }
  toggle.addEventListener('click', function () { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); });
  $all('a', nav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  // 현재 섹션 표시
  if (hasIO) {
    var links = {};
    $all('a[href^="#"]', nav).forEach(function (a) { if (!a.classList.contains('pill')) links[a.getAttribute('href').slice(1)] = a; });
    var clearAll = function () { Object.keys(links).forEach(function (k) { links[k].classList.remove('is-current'); }); };
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var link = links[e.target.id];
        if (!link) { if (e.isIntersecting) clearAll(); return; }
        if (e.isIntersecting) { clearAll(); link.classList.add('is-current'); }
        else if (link.classList.contains('is-current') && e.boundingClientRect.top > 0) link.classList.remove('is-current');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(links).concat(['top', 'why', 'contact']).forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });
  }

  // ---------- 스크롤 진입 ----------
  var reveals = $all('.reveal');
  if (reduceMotion || !hasIO) {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    reveals.forEach(function (el) {
      var sibs = $all(':scope > .reveal', el.parentNode);
      var idx = sibs.indexOf(el);
      if (idx > 0) el.style.setProperty('--d', Math.min(idx, 6) * 0.08 + 's');
    });
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); rio.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) { rio.observe(el); });
  }

  // ---------- 인포그래픽(진입 1회) ----------
  ['#berg', '#curve', '#lanes', '#spec-mock', '#names', '.cv-map'].forEach(function (sel) {
    onceInView($(sel), function (el) { el.classList.add('in-view'); }, { threshold: 0.35 });
  });

  // ---------- Hero 입체 그림: 화면 밖이면 정지 ----------
  var stack = $('.stack');
  if (stack && stack.pauseAnimations) {
    if (reduceMotion) {
      stack.pauseAnimations();
    } else if (hasIO) {
      new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) stack.unpauseAnimations(); else stack.pauseAnimations();
      }, { threshold: 0 }).observe(stack);
    }
  }

  // ---------- 사례 A 흐름: 진입 + 느린 펄스 ----------
  var flow = $('#case-flow');
  if (flow) {
    onceInView(flow, function () {
      flow.classList.add('in-view');
      var anim = document.getElementById('cf-anim');
      if (reduceMotion || !anim || !anim.beginElement) return;
      var visible = true;
      if (hasIO) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: 0.1 }).observe(flow);
      function pulse() {
        if (visible && !document.hidden) {
          flow.classList.add('is-pulsing');
          try { anim.beginElement(); } catch (err) { /* 무시 */ }
        }
        setTimeout(pulse, 6000);
      }
      anim.addEventListener('endEvent', function () { flow.classList.remove('is-pulsing'); });
      setTimeout(pulse, 1400);
    }, { threshold: 0.4 });
  }

  // ---------- 메일 ----------
  var toastEl = $('.toast');
  var toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2200);
  }

  var mailBox = $('.contact-mail');
  if (mailBox) {
    var address = mailBox.getAttribute('data-user') + '@' + mailBox.getAttribute('data-domain');
    var body = '회사명:\n하시는 업무:\n필요한 시스템:\n희망 일정:\n';
    var mailto = function (subject) {
      return 'mailto:' + address + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    };

    var addrLink = $('.mail-address', mailBox);
    addrLink.textContent = address;
    addrLink.href = mailto('[프로젝트 문의]');
    $('.mail-send', mailBox).href = mailto('[프로젝트 문의]');
    $all('[data-mail-subject]').forEach(function (a) { a.href = mailto(a.getAttribute('data-mail-subject')); });

    var footMail = $('.footer-mail');
    if (footMail) {
      var fa = document.createElement('a');
      fa.href = 'mailto:' + address;
      fa.textContent = address;
      footMail.appendChild(fa);
    }

    $('.mail-copy', mailBox).addEventListener('click', function () {
      var done = function () { toast('주소를 복사했습니다'); };
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = address; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (err) { toast(address); }
        document.body.removeChild(ta);
      }
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(address).then(done, fallback);
      else fallback();
    });
  }
})();
