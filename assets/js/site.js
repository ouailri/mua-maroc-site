/* MUA Maroc site prototype: Lenis smooth scroll, shrinking logo header, parallax pictures ([data-par]), product carousel,
   collections hover, fade-up reveals on inner pages, image swap on hover (CSS), shade switch with a fade.
   No other dependency than assets/js/lenis.min.js (Lenis 1.1.13, self-hosted). */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* ?static = no motion (used for full-page review screenshots) */
  if (/[?&]static/.test(location.search)) { reduce = true; document.documentElement.classList.add('is-static'); }
  /* ?y=N = frame capture for the demo video: page shown at scroll N, no smooth scroll, no autoplay, reveals visible, parallax on */
  var demoY = (location.search.match(/[?&]y=(\d+)/) || [])[1];
  if (demoY !== undefined) document.documentElement.classList.add('is-static');
  var SLIDE_MS = 6500;

  /* ---- deadline date (variable until logistics confirms it), e.g. '20 DÉC.' ---- */
  var DATE_LIMITE = '';
  if (DATE_LIMITE) $$('[data-var="date-limite"]').forEach(function (el) { el.textContent = DATE_LIMITE; el.classList.remove('var'); });

  /* ---- smooth scroll ---- */
  var lenis = null;
  if (window.Lenis && !reduce && demoY === undefined) {
    lenis = new window.Lenis({ duration: 1.2, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }

  /* ---- home header: logo shrinks into the menu, bar turns solid past the slider ---- */
  var header = $('.header--home'), logo = header && $('[data-logo]', header), heroEl = $('.hero') || $('.slider--hero');
  var desk = window.matchMedia('(min-width: 1081px)');
  var paintHeader = function (y) {
    if (!header) return;
    if (!desk.matches) { logo.style.transform = ''; header.classList.remove('is-dark', 'is-solid'); return; }
    var bigW = logo.offsetWidth || 1;                      /* layout width (the transform does not change it) */
    var sMin = 78 / bigW;                                   /* menu logo = 78 px wide (34 px high) */
    var dist = 600, p = Math.min(1, Math.max(0, y / dist));
    var s = 1 - (1 - sMin) * p;
    var ty = (1 - p) * 62;                                  /* hangs under the menu bar at the top, back in it at the end */
    logo.style.transform = 'translate3d(0,' + ty.toFixed(1) + 'px,0) scale(' + s.toFixed(4) + ')';
    var heroEnd = heroEl ? heroEl.offsetHeight - 68 : 0;
    header.classList.toggle('is-solid', y > heroEnd);
    var act = $('.slide.is-active');
    header.classList.toggle('is-dark', !!act && act.getAttribute('data-dark') === '1' && y <= heroEnd);
  };
  /* parallax: every big picture moves slower than the page. translate = (viewport centre - element centre) x speed */
  var pars = $$('[data-par]');
  var sizePars = function () {
    var vh = window.innerHeight;
    pars.forEach(function (el) {
      var sp = parseFloat(el.getAttribute('data-par')) || 0;
      var atTop = el.getBoundingClientRect().top + (window.scrollY || 0) < 10;
      /* a picture at the very top (hero) only ever moves down while it leaves the screen: it needs just the starting offset (-60 px) */
      var ext = atTop ? Math.abs((vh - el.offsetHeight) / 2 * sp) : sp * (vh + el.offsetHeight) / 2;
      el.style.setProperty('--ext', Math.ceil(ext + 2) + 'px');
    });
  };
  var parallax = function () {
    if (reduce && demoY === undefined) return;
    var vh = window.innerHeight;
    pars.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      var sp = parseFloat(el.getAttribute('data-par')) || 0;
      el.style.setProperty('--ty', ((vh / 2 - (r.top + r.height / 2)) * sp).toFixed(1) + 'px');
    });
  };
  sizePars();
  var onScroll = function (y) { paintHeader(y); parallax(); };
  if (lenis) lenis.on('scroll', function (e) { onScroll(e.scroll); });
  else window.addEventListener('scroll', function () { onScroll(window.scrollY); }, { passive: true });
  window.addEventListener('resize', function () { sizePars(); onScroll(demoY !== undefined ? +demoY : (lenis ? lenis.scroll : window.scrollY)); });
  onScroll(window.scrollY);
  /* headless screenshots ignore window scroll, so the demo moves <main> instead and drives the header + parallax with the same value */
  if (demoY !== undefined) { var mn = $('main'); if (mn) mn.style.transform = 'translateY(' + (-demoY) + 'px)'; onScroll(+demoY); }

  /* ---- drawer ---- */
  var drawer = $('#drawer');
  var openD = function (on) { drawer.classList.toggle('is-open', on); drawer.setAttribute('aria-hidden', on ? 'false' : 'true'); if (lenis) { on ? lenis.stop() : lenis.start(); } };
  $$('[data-drawer-open]').forEach(function (b) { b.addEventListener('click', function () { openD(true); }); });
  $$('[data-drawer-close], #drawer nav a').forEach(function (b) { b.addEventListener('click', function () { openD(false); }); });

  /* ---- slider ---- */
  var slider = $('.slider');
  if (slider) {
    slider.style.setProperty('--slide-ms', SLIDE_MS + 'ms');
    var slides = $$('.slide', slider), dots = $$('.dots button', slider), cur = $('[data-cur]', slider), i = 0, timer;
    var go = function (n) {
      slides[i].classList.remove('is-active'); dots[i].classList.remove('is-active');
      i = (n + slides.length) % slides.length;
      void dots[i].offsetWidth;                          /* restart the progress line */
      slides[i].classList.add('is-active'); dots[i].classList.add('is-active');
      cur.textContent = ('0' + (i + 1)).slice(-2);
      slider.classList.toggle('on-dark', slides[i].getAttribute('data-dark') === '1');
      if (typeof paintHeader === 'function') paintHeader(demoY !== undefined ? +demoY : (lenis ? lenis.scroll : window.scrollY));
    };
    var play = function () { clearInterval(timer); if (!reduce && demoY === undefined) timer = setInterval(function () { go(i + 1); }, SLIDE_MS); };
    $('[data-next]', slider).addEventListener('click', function () { go(i + 1); play(); });
    $('[data-prev]', slider).addEventListener('click', function () { go(i - 1); play(); });
    dots.forEach(function (d, k) { d.addEventListener('click', function () { go(k); play(); }); });
    var x0 = null;
    slider.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    slider.addEventListener('touchend', function (e) {
      if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) { go(i + (dx < 0 ? 1 : -1)); play(); }
    });
    go(0); play();
  }

  /* ---- product carousel: tabs, native snap scroll, arrows scroll one card ---- */
  var car = $('.carousel');
  if (car) {
    var tabs = $$('.ctab', car), tracks = $$('.carousel__track', car), prev = $('[data-cprev]', car), next = $('[data-cnext]', car);
    var cur = function () { return $('.carousel__track.is-on', car); };
    var arrows = function () {
      var t = cur(); if (!t) return;
      prev.disabled = t.scrollLeft < 4; next.disabled = t.scrollLeft + t.clientWidth > t.scrollWidth - 4;
    };
    tabs.forEach(function (b, k) {
      b.addEventListener('click', function () {
        tabs.forEach(function (o) { o.classList.toggle('is-on', o === b); });
        tracks.forEach(function (t, j) { t.classList.toggle('is-on', j === k); if (j === k) t.scrollLeft = 0; });
        arrows();
      });
    });
    /* own easing (expo-out, .8 s): native smooth scroll is unreliable together with mandatory snap; snap is lifted during the move */
    var step = function (d) {
      var t = cur(), c = t && t.querySelector('.card'); if (!c) return;
      var from = t.scrollLeft, to = Math.max(0, Math.min(t.scrollWidth - t.clientWidth, from + d * (c.offsetWidth + 18))), t0 = performance.now();
      t.style.scrollSnapType = 'none';
      var tick = function (now) {
        var k = Math.min(1, (now - t0) / 800), e = 1 - Math.pow(2, -10 * k);
        t.scrollLeft = from + (to - from) * (k < 1 ? e : 1);
        if (k < 1) requestAnimationFrame(tick); else { t.style.scrollSnapType = ''; arrows(); }
      };
      requestAnimationFrame(tick);
    };
    prev.addEventListener('click', function () { step(-1); });
    next.addEventListener('click', function () { step(1); });
    tracks.forEach(function (t) { t.addEventListener('scroll', arrows, { passive: true }); });
    arrows();
  }

  /* ---- collections: hover / focus a name -> active "( Name )", background and text change ---- */
  var cols = $('[data-cols]');
  if (cols) {
    var setCol = function (k) {
      $$('[data-col]', cols).forEach(function (e) { e.classList.toggle('is-on', e.getAttribute('data-col') === String(k)); });
    };
    $$('.cols__names a', cols).forEach(function (a) {
      var k = a.getAttribute('data-col');
      a.addEventListener('mouseenter', function () { setCol(k); });
      a.addEventListener('focus', function () { setCol(k); });
      a.addEventListener('touchstart', function () { setCol(k); }, { passive: true });
    });
  }

  /* ---- reveal on scroll: fade-y-in, staggered by position in the row ---- */
  var stagger = function () {
    $$('.products, .tiles, .explore, .shades').forEach(function (g) {
      var cols = getComputedStyle(g).gridTemplateColumns.split(' ').length || 1, n = 0;
      $$(':scope > .reveal', g).forEach(function (el) {
        if (el.classList.contains('is-hidden')) return;
        el.style.setProperty('--d', ((n % cols) * 0.08) + 's'); n++;
      });
    });
  };
  stagger();
  var items = $$('.reveal, .reveal--img');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    items.forEach(function (el) { io.observe(el); });
  } else items.forEach(function (el) { el.classList.add('is-in'); });

  /* ---- category filters ---- */
  var chips = $$('[data-filter]');
  if (chips.length) {
    var count = $('[data-count]');
    var apply = function (v) {
      chips.forEach(function (c) { c.classList.toggle('is-on', c.getAttribute('data-filter') === v); });
      var n = 0;
      $$('.products > .card, .products > .ed-tile').forEach(function (c) {
        var on = v === 'all' || c.getAttribute('data-cat') === v;
        c.classList.toggle('is-hidden', !on);
        if (on) { if (c.classList.contains('card')) n++; c.classList.remove('is-in'); void c.offsetWidth; c.classList.add('is-in'); }
      });
      stagger();
      if (count) count.textContent = n + (n > 1 ? ' produits' : ' produit');
    };
    chips.forEach(function (c) { c.addEventListener('click', function () { apply(c.getAttribute('data-filter')); }); });
    var h = location.hash.replace('#', '');
    if (h && $('[data-filter="' + h + '"]')) apply(h);
  }

  /* ---- shade guide ---- */
  var groups = $$('[data-g]');
  if (groups.length) {
    var sel = { depth: 'all', und: 'all' };
    var upd = function () {
      $$('.shade-card[data-depth]').forEach(function (c) {
        var ok = (sel.depth === 'all' || c.getAttribute('data-depth') === sel.depth) && (sel.und === 'all' || c.getAttribute('data-und') === sel.und);
        c.classList.toggle('is-dim', !ok);
      });
    };
    groups.forEach(function (g) {
      $$('.chip', g).forEach(function (c) {
        c.addEventListener('click', function () {
          $$('.chip', g).forEach(function (o) { o.classList.toggle('is-on', o === c); });
          sel[g.getAttribute('data-g')] = c.getAttribute('data-v'); upd();
        });
      });
    });
  }

  /* ---- product page: 4 pictures per shade, swapped with a fade ---- */
  if (window.MUA_GALLERY) {
    var figs = $$('.gallery figure'), shadeName = $('[data-shade]');
    $$('[data-shade-btn]').forEach(function (b) {
      b.addEventListener('click', function () {
        var shade = b.getAttribute('data-shade-btn'); shadeName.textContent = shade;
        $$('[data-shade-btn]').forEach(function (o) { var on = o === b; o.classList.toggle('is-on', on); o.setAttribute('aria-checked', on ? 'true' : 'false'); });
        figs.forEach(function (f, j) {
          var img = $('img', f), src = 'assets/img/' + window.MUA_GALLERY[shade][j];
          f.classList.add('is-swapping');
          var pre = new Image(); pre.onload = function () { setTimeout(function () { img.src = src; img.alt = 'Lipeaze Lip Blur, ' + shade; f.classList.remove('is-swapping'); }, 250 + j * 60); };
          pre.src = src;
        });
      });
    });
    var qv = $('[data-qv]');
    $$('[data-q]').forEach(function (b) { b.addEventListener('click', function () { qv.textContent = Math.max(1, +qv.textContent + +b.getAttribute('data-q')); }); });
  }

  /* ---- cart counter (prototype) ---- */
  var toast = $('.toast'), tt, cartN = 0;
  try { cartN = +(localStorage.getItem('mua-cart') || 0); } catch (e) { cartN = 0; }
  var paint = function () { $$('[data-cart-count]').forEach(function (s) { s.textContent = cartN; }); };
  paint();
  $$('[data-add]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.preventDefault();
      var q = $('[data-qv]'); cartN += (q && b.classList.contains('btn')) ? +q.textContent : 1;
      try { localStorage.setItem('mua-cart', cartN); } catch (err) { /* private mode */ }
      paint();
      toast.textContent = b.getAttribute('data-add') + ' · ajouté au panier';
      toast.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(function () { toast.classList.remove('is-on'); }, 2400);
    });
  });
})();
