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
    header.classList.toggle('menu-open', open);
    $('.sr-only', toggle).textContent = open ? '메뉴 닫기' : '메뉴 열기';
  }
  toggle.addEventListener('click', function () { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); });
  $all('a', nav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  // 현재 섹션 표시
  if (hasIO) {
    var links = {};
    $all('a[href^="#"]', nav).forEach(function (a) { if (!a.classList.contains('btn')) links[a.getAttribute('href').slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var link = links[e.target.id];
        if (!link) {
          // 문의·참여 이력처럼 메뉴에 없는 섹션에 들어오면 표시를 지움
          if (e.isIntersecting) Object.keys(links).forEach(function (k) { links[k].classList.remove('is-current'); });
          return;
        }
        if (e.isIntersecting) {
          Object.keys(links).forEach(function (k) { links[k].classList.remove('is-current'); });
          link.classList.add('is-current');
        } else if (link.classList.contains('is-current') && e.boundingClientRect.top > 0) {
          link.classList.remove('is-current');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(links).concat(['top', 'clients', 'contact']).forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });
  }

  // ---------- 스크롤 진입 ----------
  var reveals = $all('.reveal');
  if (reduceMotion || !hasIO) {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    // 같은 부모 안의 형제끼리 80ms 간격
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
  ['#spectrum', '#roles', '#case-flow', '#names'].forEach(function (sel) {
    onceInView($(sel), function (el) { el.classList.add('in-view'); }, { threshold: 0.35 });
  });

  // ---------- SPECODE 구조도: 진입 + 느린 펄스 ----------
  var flow = $('#specode-flow');
  if (flow) {
    onceInView(flow, function () {
      flow.classList.add('in-view');
      var anim = document.getElementById('fl-pulse-anim');
      var svg = $('.flow-svg', flow);
      if (reduceMotion || !anim || !anim.beginElement) return;
      var visible = true, timer = null;
      if (hasIO) {
        new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: 0.1 }).observe(flow);
      }
      function pulse() {
        if (visible && svg.getBoundingClientRect().width > 0 && !document.hidden) {
          flow.classList.add('is-pulsing');
          try { anim.beginElement(); } catch (err) { /* 무시 */ }
        }
        timer = setTimeout(pulse, 6000);
      }
      anim.addEventListener('endEvent', function () { flow.classList.remove('is-pulsing'); });
      timer = setTimeout(pulse, 2200);
    }, { threshold: 0.3 });
  }

  // ---------- Hero 분담 보드: 2회 재생 후 완료 상태로 정지 ----------
  var board = $('#board');
  if (board) {
    var rows = $all('.board-row', board);
    var finish = function () {
      rows.forEach(function (r) { r.classList.remove('is-run'); r.classList.add('is-done'); });
      board.classList.add('is-complete');
    };
    var isSmall = window.matchMedia('(max-width: 767px)').matches;
    if (reduceMotion || isSmall) {
      finish();
    } else {
      var cycle = 0;
      var reset = function () {
        board.classList.remove('is-complete');
        rows.forEach(function (r) { r.classList.remove('is-run', 'is-done'); });
      };
      var runRow = function (i) {
        if (i >= rows.length) {
          board.classList.add('is-complete');
          cycle++;
          if (cycle < 2) setTimeout(function () { reset(); setTimeout(function () { runRow(0); }, 500); }, 4000);
          return;
        }
        var r = rows[i];
        var dur = parseInt(r.getAttribute('data-dur'), 10) || 1200;
        r.style.setProperty('--dur', dur + 'ms');
        // 강제 리플로 후 시작해야 막대 전환이 보임
        void r.offsetWidth;
        r.classList.add('is-run');
        setTimeout(function () {
          r.classList.remove('is-run');
          r.classList.add('is-done');
          setTimeout(function () { runRow(i + 1); }, 220);
        }, dur + 60);
      };
      onceInView(board, function () { setTimeout(function () { runRow(0); }, 600); }, { threshold: 0.4 });
    }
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
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(address).then(done, fallback);
      } else {
        fallback();
      }
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = address; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (err) { toast(address); }
        document.body.removeChild(ta);
      }
    });
  }
})();
