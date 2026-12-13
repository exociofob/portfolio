// Переключатель языка (тексты в i18n.js) и анимации страницы.
(function () {
  var root = document.documentElement;
  var T = window.I18N || {};
  var nodes = document.querySelectorAll('[data-i18n]');
  var toggle = document.getElementById('lang');
  var bu = document.getElementById('bu');
  var be = document.getElementById('be');
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function text(key, l) {
    var item = T[key];
    if (!item || item[l] == null) {
      console.warn('Немає перекладу:', key, l);
      return null;
    }
    return item[l];
  }

  function setLang(l) {
    root.lang = l;
    nodes.forEach(function (n) {
      var v = text(n.getAttribute('data-i18n'), l);
      if (v !== null) n.innerHTML = v;
    });

    var title = text('meta.title', l);
    if (title) {
      document.title = title;
      var og = document.querySelector('meta[property="og:title"]');
      if (og) og.setAttribute('content', title);
    }
    var desc = text('meta.description', l);
    var meta = document.querySelector('meta[name="description"]');
    if (desc && meta) meta.setAttribute('content', desc);

    toggle.setAttribute('data-lang', l);
    bu.setAttribute('aria-pressed', l === 'uk');
    be.setAttribute('aria-pressed', l === 'en');
    try { localStorage.setItem('lang', l); } catch (e) {}
    if (window.__setShift) window.__setShift();
  }

  var saved = null;
  try { saved = localStorage.getItem('lang'); } catch (e) {}
  var browser = (navigator.language || '').toLowerCase().indexOf('uk') === 0 ? 'uk' : 'en';
  setLang(saved === 'uk' || saved === 'en' ? saved : browser);

  // Клик в любом месте кнопки: плашка сразу едет, текст плавно гаснет и проявляется уже на другом языке.
  var busy = false;
  toggle.addEventListener('click', function () {
    var next = root.lang === 'uk' ? 'en' : 'uk';
    toggle.setAttribute('data-lang', next);
    if (calm) { setLang(next); return; }
    if (busy) return;
    busy = true;
    root.classList.add('i18n-out');
    setTimeout(function () {
      setLang(toggle.getAttribute('data-lang'));
      root.classList.remove('i18n-out');
      busy = false;
    }, 200);
  });

  // Тень у шапки после прокрутки.
  var top = document.querySelector('.top');

  // Меню на телефоне: кнопка-гамбургер открывает и закрывает список разделов.
  var burger = document.getElementById('burger');
  var menu = document.getElementById('menu');
  function setMenu(open) {
    top.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
  }
  burger.addEventListener('click', function () { setMenu(!top.classList.contains('open')); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && top.classList.contains('open')) { setMenu(false); burger.focus(); }
  });
  document.addEventListener('click', function (e) {
    if (top.classList.contains('open') && !top.contains(e.target)) setMenu(false);
  });
  window.matchMedia('(min-width:761px)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });

  // Кнопка «Написати» в шапці з'являється, коли кнопки головного екрана сховалися за шапку.
  var heroBtns = document.querySelector('.hero .actions');
  var ctaBtn = top.querySelector('.pill.hide-m');
  // На скільки зсунути перемикач мови вправо, щоб він став на місце кнопки.
  function setShift() {
    if (!ctaBtn) return;
    var gap = parseFloat(getComputedStyle(ctaBtn.parentNode).columnGap) || 0;
    top.style.setProperty('--cta-shift', (ctaBtn.offsetWidth + gap) + 'px');
  }
  window.__setShift = setShift;
  setShift();
  window.addEventListener('resize', setShift);
  if (document.fonts) document.fonts.ready.then(setShift);
  function onScroll() {
    top.classList.toggle('scrolled', window.scrollY > 10);
    var past = heroBtns ? heroBtns.getBoundingClientRect().bottom < top.offsetHeight : window.scrollY > 400;
    top.classList.toggle('show-cta', past);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Появление блоков при прокрутке; соседи появляются по очереди.
  var groups = [
    '.sec > h2', '.about-head > h2', '.about-text p', '.facts > .card', '.works > .work',
    '.plans > .card', '.sub', '.steps > li', '.stack > div', '.cta', '.links li', '.strip-in span'
  ];
  var items = [];
  groups.forEach(function (sel) {
    document.querySelectorAll(sel).forEach(function (el) {
      var i = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.setProperty('--d', Math.min(i, 6) * 0.09 + 's');
      el.classList.add('rv');
      items.push(el);
    });
  });

  // Цифры в «Обо мне» досчитываются от нуля.
  function countUp(b) {
    var t = b.firstChild;
    if (!t || t.nodeType !== 3) return;
    var m = t.nodeValue.match(/^(\d+)(.*)$/);
    if (!m) return;
    var end = +m[1], rest = m[2], start = null;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / 1200, 1);
      t.nodeValue = Math.round(end * (1 - Math.pow(1 - p, 3))) + rest;
      if (p < 1) requestAnimationFrame(step);
    }
    t.nodeValue = '0' + rest;
    requestAnimationFrame(step);
  }

  function show(el) {
    el.classList.add('in');
    if (!calm && el.matches('.facts > .card')) countUp(el.querySelector('b'));
  }

  if (!('IntersectionObserver' in window)) {
    items.forEach(show);
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { show(e.target); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  items.forEach(function (el) { io.observe(el); });
})();
