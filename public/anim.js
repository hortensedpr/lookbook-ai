/* Animations (Web Animations API, sans dépendance) dans l'esprit du portfolio :
   apparition des blocs au défilement, cascade quand un écran change, chiffres qui défilent, boutons aimantés à la souris.
   Réglages sur la balise <script> : data-reveal (blocs qui apparaissent au défilement), data-watch (zones dont le contenu change),
   data-items (éléments à faire arriver en cascade dans ces zones), data-count (chiffres), data-magnet (boutons aimantés).
   Le contenu reste visible si le script ne se charge pas ; tout est coupé si l'appareil demande moins d'animations. */
(function () {
  'use strict';
  var me = document.currentScript, cfg = function (k, d) { return (me && me.getAttribute('data-' + k)) || d; };
  var REVEAL = cfg('reveal', ''), WATCH = cfg('watch', ''), ITEMS = cfg('items', ''), COUNT = cfg('count', ''), MAGNET = cfg('magnet', '');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)'), fine = matchMedia('(pointer: fine)');
  var EASE = 'cubic-bezier(.16,1,.3,1)', SPRING = 'cubic-bezier(.2,1.35,.4,1)';
  if (reduce.matches) return;
  var done = new WeakSet();
  function rise(el, d) { el.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: d || 0, easing: EASE, fill: 'backwards' }); }
  function countUp(el, delay) {
    if (done.has(el)) return; done.add(el);
    var txt = el.textContent, m = txt.match(/^([^\d]*)(\d[\d\s\u202f\u00a0]*)(.*)$/s); if (!m) return;
    var end = parseInt(m[2].replace(/[\s\u202f\u00a0]/g, ''), 10); if (!(end > 1) || end > 1e6) return;
    var t0 = performance.now() + (delay || 0), dur = 1100, fmt = function (n) { return n.toLocaleString(document.documentElement.lang || 'fr'); };
    el.textContent = m[1] + '0' + m[3];
    (function step(now) { var p = Math.min(1, Math.max(0, (now - t0) / dur)); el.textContent = m[1] + fmt(Math.round(end * (1 - Math.pow(1 - p, 4)))) + m[3]; if (p < 1) requestAnimationFrame(step); else el.textContent = txt; })(performance.now());
  }
  // 1. apparition au défilement
  if (REVEAL && 'IntersectionObserver' in window) {
    var batch = 0, last = 0;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; io.unobserve(e.target);
        var now = performance.now(); if (now - last > 200) batch = 0; last = now;
        rise(e.target, Math.min(batch++ * 80, 480));
        if (COUNT) Array.prototype.forEach.call(e.target.matches(COUNT) ? [e.target] : e.target.querySelectorAll(COUNT), function (c, k) { countUp(c, 200 + k * 120); });
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    var arm = function () { document.querySelectorAll(REVEAL).forEach(function (el) { if (!done.has(el)) { done.add(el); io.observe(el); } }); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arm); else arm();
  }
  // 2. cascade quand le contenu d'une zone change (changement d'écran, résultats chargés)
  if (WATCH && ITEMS) {
    var seen = new WeakSet(), n = 0, t = 0;
    var go = function (el) {
      if (seen.has(el)) return; seen.add(el);
      var r = el.getBoundingClientRect(); if (r.top > innerHeight + 60 || r.bottom < -60) return;
      var now = performance.now(); if (now - t > 500) n = 0; t = now;
      rise(el, Math.min(n++ * 55, 550));
    };
    var start = function () {
      document.querySelectorAll(WATCH).forEach(function (zone) {
        zone.querySelectorAll(ITEMS).forEach(go);
        new MutationObserver(function (ms) {
          ms.forEach(function (m) { m.addedNodes.forEach(function (node) { if (node.nodeType !== 1) return; if (node.matches(ITEMS)) go(node); node.querySelectorAll(ITEMS).forEach(go); }); });
          if (COUNT) zone.querySelectorAll(COUNT).forEach(function (c, k) { countUp(c, 150 + k * 90); });
        }).observe(zone, { childList: true, subtree: true });
      });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  }
  // 3. boutons aimantés (souris seulement) et appui qui rebondit
  if (MAGNET) {
    document.addEventListener('pointermove', function (e) {
      if (!fine.matches || !e.target.closest) return;
      var b = e.target.closest(MAGNET); if (!b) return;
      var r = b.getBoundingClientRect();
      b.style.transition = 'transform .15s ' + EASE;
      b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * .2).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * .3).toFixed(1) + 'px)';
    }, { passive: true });
    document.addEventListener('pointerout', function (e) {
      var b = e.target.closest && e.target.closest(MAGNET); if (!b || b.contains(e.relatedTarget)) return;
      b.style.transition = 'transform .6s ' + SPRING; b.style.transform = '';
    });
    document.addEventListener('pointerdown', function (e) {
      var b = e.target.closest && e.target.closest(MAGNET); if (b) b.animate([{ scale: '1' }, { scale: '.95' }, { scale: '1' }], { duration: 300, easing: SPRING });
    });
  }
})();
