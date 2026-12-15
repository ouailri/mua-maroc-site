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
  var lastY = 0;
  var paintHeader = function (y) {
    if (!header) return;
    var phone = !desk.matches;                              /* phones and tablets get the same motion, in a 60 px bar */
    var bigW = logo.offsetWidth || 1;                      /* layout width (the transform does not change it) */
    var sMin = (phone ? 58 : 78) / bigW;                    /* menu logo = 78 px wide (34 px high); 58 x 30 on phones */
    var dist = 600, p = Math.min(1, Math.max(0, y / dist));
    var s = 1 - (1 - sMin) * p;
    var ty = (1 - p) * (phone ? 50 : 62);                   /* hangs under the menu bar at the top, back in it at the end */
    logo.style.transform = 'translate3d(0,' + ty.toFixed(1) + 'px,0) scale(' + s.toFixed(4) + ')';
    var navH = phone ? 60 : 68;
    var heroEnd = heroEl ? heroEl.offsetHeight - navH : 0;
    header.classList.toggle('is-solid', y > heroEnd);
    /* phones: past the hero the bar slides away while scrolling down and comes back on the way up */
    if (!phone || y <= heroEnd + navH || y < lastY - 2) header.classList.remove('is-up');
    else if (y > lastY + 2) header.classList.add('is-up');
    lastY = y;
    var act = $('.slide.is-active') || heroEl;            /* the v3 hero carries data-dark="1": white logo and menu over the photo */
    header.classList.toggle('is-dark', !!act && act.getAttribute('data-dark') === '1' && y <= heroEnd);
  };
  /* parallax: every big picture moves slower than the page. translate = (viewport centre - element centre) x speed */
  var pars = $$('[data-par]');
  var sizePars = function () {
    var vh = window.innerHeight;
    pars.forEach(function (el) {
      var sp = parseFloat(el.getAttribute('data-par')) || 0;
      var top0 = el.getBoundingClientRect().top + (window.scrollY || 0);
      var atTop = top0 < 120;   /* the hero: at 0 under the desktop header, or just below the phone's header bar */
      /* a picture at the top of the page only ever moves down while it leaves the screen: it needs just its starting offset */
      var ext = atTop ? Math.abs((vh - el.offsetHeight) / 2 - top0) * sp : sp * (vh + el.offsetHeight) / 2;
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
  var openD = function (on) { drawer.inert = !on; drawer.classList.toggle('is-open', on); drawer.setAttribute('aria-hidden', on ? 'false' : 'true'); if (lenis) { on ? lenis.stop() : lenis.start(); } };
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

  /* The URL owns the filter and search state, including history restores. */
  var chips = $$('[data-filter]');
  if (chips.length) {
    var search = $('.search input'), count = $('[data-count]');
    var normal = function (s) {
      return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    };
    var cards = $$('.products > .card');
    var terms = cards.map(function (card) { return normal(card.dataset.search); });
    var banner = $('.cat-head'), photo = $('.cat-head__photo'), preview = $('[data-preview]');
    var banners = JSON.parse(banner.dataset.banners);
    var showBanner = function () {
      var links = $$('.products .card:not(.is-hidden) .card__img');
      var href = function (link) { return link.getAttribute('href'); };
      var match = links.find(function (link) { return href(link) === banner.dataset.default; }) ||
                  links.find(function (link) { return banners[href(link)]; });
      // No matching macro: show only the quiet left side of the photograph.
      banner.classList.toggle('is-quiet', !match);
      preview.hidden = !match;
      if (!match) {
        preview.removeAttribute('href');
        preview.removeAttribute('aria-label');
        return;
      }
      var url = href(match);
      if (photo.getAttribute('src') !== banners[url]) {
        // Replace the node so the previous product cannot linger under a new link.
        var nextPhoto = photo.cloneNode(false);
        nextPhoto.src = banners[url];
        photo.replaceWith(nextPhoto);
        photo = nextPhoto;
      }
      preview.href = url;
      preview.setAttribute('aria-label', 'Découvrir ' + $('.main', match).alt);
    };
    var apply = function () {
      var hash = location.hash.slice(1);
      if (!search && ['teint', 'levres', 'joues', 'yeux', 'coffrets'].includes(hash)) {
        location.replace('catalogue.html#' + hash);
        return;
      }
      var filter = hash.replace(/^nouveau-/, '');
      var active = chips.find(function (c) { return c.dataset.filter === filter; }) || chips[0];
      chips.forEach(function (c) {
        c.classList.toggle('is-on', c === active);
        c.setAttribute('aria-pressed', String(c === active));
      });
      var category = active.dataset.filter;
      var words = normal(search ? search.value : '').split(' ');
      var n = 0;
      cards.forEach(function (card, i) {
        var match = (category === 'all' || card.dataset.cat === category) &&
          words.every(function (word) { return terms[i].includes(word); });
        card.classList.toggle('is-hidden', !match);
        if (match) n++;
      });
      var tile = $('.ed-tile');
      if (tile) tile.classList.toggle('is-hidden', category !== 'all');
      count.textContent = n + (n === 1 ? ' produit' : ' produits');
      $('[data-empty]').hidden = n > 0;
      showBanner();
      $('.cat-head .label').textContent = count.textContent;
      if (search) {
        var title = category !== 'all' ? active.textContent : (hash === 'recherche' || search.value ? 'Recherche' : 'Catalogue');
        $('.cat-head h1').textContent = $('[data-section]').textContent = title;
        banner.classList.toggle('is-short', category !== 'all' && category !== 'coffrets');
        document.title = title + ' · MUA Makeup Academy Maroc';
        $$('.header a, .drawer nav a').forEach(function (a) {
          if (a.hash === location.hash && a.pathname === location.pathname) a.setAttribute('aria-current', 'page');
          else a.removeAttribute('aria-current');
        });
      }
      stagger();
    };
    var restore = function () {
      if (search) search.value = new URLSearchParams(location.search).get('q') || '';
      apply();
    };
    var top = function () {
      if (lenis) lenis.scrollTo(0, { immediate: true });
      else window.scrollTo(0, 0);
      if (search && location.hash === '#recherche') search.focus({ preventScroll: true });
    };
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        var hash = c.dataset.filter === 'all' ? '' : '#' + (search ? '' : 'nouveau-') + c.dataset.filter;
        if (location.hash !== hash) history.pushState(null, '', location.pathname + location.search + hash);
        apply();
      });
    });
    if (search) {
      search.addEventListener('input', function () {
        var query = search.value ? '?q=' + encodeURIComponent(search.value) : '';
        history.replaceState(null, '', location.pathname + query + location.hash);
        apply();
      });
      search.form.addEventListener('submit', function (e) {
        e.preventDefault();
        search.blur();
        $('.filters').scrollIntoView();
      });
      $$('a[href^="catalogue.html"]').forEach(function (a) {
        a.addEventListener('click', function (e) {
          if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          if (a.href !== location.href) history.pushState(null, '', a.href);
          restore();
          top();
        });
      });
    }
    window.addEventListener('hashchange', restore);
    window.addEventListener('popstate', restore);
    window.addEventListener('pageshow', restore);
    restore();
    if (search && location.hash === '#recherche') top();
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

  /* ---- product page: available photos per shade, swapped with a fade ---- */
  if (window.MUA_GALLERY) {
    var figs = $$('.gallery figure'), shadeName = $('[data-shade]');
    $$('[data-shade-btn]').forEach(function (b) {
      b.addEventListener('click', function () {
        var shade = b.getAttribute('data-shade-btn'); shadeName.textContent = shade;
        $$('[data-shade-btn]').forEach(function (o) { var on = o === b; o.classList.toggle('is-on', on); o.setAttribute('aria-checked', on ? 'true' : 'false'); });
        (window.MUA_GALLERY[shade] || []).forEach(function (file, j) {
          var f = figs[j], img = $('img', f), src = 'assets/img/' + file;
          f.classList.add('is-swapping');
          var pre = new Image();
          pre.onload = function () {
            if (shadeName.textContent !== shade) return;
            img.src = src;
            img.alt = $('.info h1').textContent + ', ' + shade + ' · ' + $('figcaption', f).textContent;
            f.classList.remove('is-swapping');
          };
          pre.onerror = function () { f.classList.remove('is-swapping'); };
          pre.src = src;
        });
      });
    });
    var requested = new URLSearchParams(location.search).get('teinte');
    var selected = $$('[data-shade-btn]').find(function (b) { return b.dataset.shadeBtn === requested; });
    if (selected) selected.click();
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
