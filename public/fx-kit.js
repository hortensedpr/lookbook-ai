/* Boîte d'effets commune (Web Animations, sans dépendance) : titres qui se dévoilent lettre par lettre derrière un masque,
   blocs qui se découvrent au défilement, cartes inclinables sous la souris, curseur qui grossit et affiche un mot sur les éléments
   cliquables, transitions entre écrans. Réglages sur la balise <script> :
   data-root (zone surveillée), data-split (titres), data-reveal (blocs), data-tilt (cartes), data-cursor (éléments « gros curseur »),
   data-cursor-label (mot affiché), data-accent (couleur du curseur). Tout est coupé si l'appareil demande moins d'animations. */
(function () {
  'use strict';
  var me = document.currentScript, cfg = function (k, d) { return (me && me.getAttribute('data-' + k)) || d; };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var fine = matchMedia('(pointer: fine)').matches, EASE = 'cubic-bezier(.16,1,.3,1)';
  var ROOT = cfg('root', 'body'), SPLIT = cfg('split', ''), REVEAL = cfg('reveal', ''), TILT = cfg('tilt', ''), CUR = cfg('cursor', ''), LABEL = cfg('cursor-label', ''), ACC = cfg('accent', '#ff3b1f');

  var css = document.createElement('style');
  css.textContent = '.fxk-w{display:inline-block;overflow:hidden;vertical-align:bottom;padding-bottom:.1em;margin-bottom:-.1em}' +
    '.fxk-c{display:inline-block;animation:fxk-up .9s cubic-bezier(.16,1,.3,1) both}@keyframes fxk-up{from{transform:translateY(108%) rotate(8deg)}}' +
    '.fxk-r{transition:clip-path 1s cubic-bezier(.65,0,.35,1),opacity .8s ease,transform 1s cubic-bezier(.16,1,.3,1)}' +
    '.fxk-r:not(.fxk-in){clip-path:inset(0 0 100% 0);opacity:.01;transform:translateY(34px) scale(.98)}' +
    '.fxk-cur{position:fixed;left:0;top:0;z-index:2147483000;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;pointer-events:none;display:grid;place-items:center;' +
    'transition:width .35s cubic-bezier(.16,1,.3,1),height .35s cubic-bezier(.16,1,.3,1),margin .35s cubic-bezier(.16,1,.3,1),opacity .2s}' +
    '.fxk-cur span{font:700 13px system-ui,sans-serif;color:#fff;opacity:0;transition:opacity .2s;white-space:nowrap}' +
    '.fxk-cur.big{width:78px;height:78px;margin:-39px 0 0 -39px}.fxk-cur.big span{opacity:1}' +
    '.fxk-cur.link{width:34px;height:34px;margin:-17px 0 0 -17px;opacity:.45}@media (pointer:coarse){.fxk-cur{display:none}}';
  document.head.appendChild(css);

  function split(el) {
    if (el.dataset.fxk) return; el.dataset.fxk = '1'; var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          if (!n.textContent.trim()) return;
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (w) {
            if (!w || /^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
            var m = document.createElement('span'); m.className = 'fxk-w';
            Array.from(w).forEach(function (ch) { var c = document.createElement('span'); c.className = 'fxk-c'; c.textContent = ch; c.style.animationDelay = (i++ * 24) + 'ms'; m.appendChild(c); });
            frag.appendChild(m);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && !/^(BR|SVG|IMG|INPUT|BUTTON|SELECT|TEXTAREA)$/i.test(n.tagName)) walk(n);
      });
    })(el);
  }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('fxk-in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  var n = 0, t = 0;
  function arm(root) {
    if (SPLIT) root.querySelectorAll(SPLIT).forEach(split);
    if (REVEAL) root.querySelectorAll(REVEAL).forEach(function (el) {
      if (el.dataset.fxkr) return; el.dataset.fxkr = '1';
      var now = performance.now(); if (now - t > 400) n = 0; t = now;
      el.style.transitionDelay = (Math.min(n++, 6) * 70) + 'ms';
      el.classList.add('fxk-r'); io.observe(el);
    });
  }
  function start() {
    var root = document.querySelector(ROOT) || document.body;
    arm(root);
    new MutationObserver(function () { arm(root); }).observe(root, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  if (fine && TILT) {
    document.addEventListener('pointermove', function (e) {
      var el = e.target.closest && e.target.closest(TILT); if (!el) return;
      var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.style.transition = 'transform .2s ' + EASE;
      el.style.transform = 'perspective(900px) rotateY(' + (x * 8).toFixed(2) + 'deg) rotateX(' + (-y * 8).toFixed(2) + 'deg) translateY(-3px)';
    }, { passive: true });
    document.addEventListener('pointerout', function (e) {
      var el = e.target.closest && e.target.closest(TILT); if (!el || el.contains(e.relatedTarget)) return;
      el.style.transition = 'transform .8s ' + EASE; el.style.transform = '';
    });
  }
  if (fine && CUR) {
    var cur = document.createElement('div'); cur.className = 'fxk-cur'; cur.style.background = ACC;
    var lab = document.createElement('span'); lab.textContent = LABEL; cur.appendChild(lab);
    var add = function () { document.body.appendChild(cur); };
    if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
    var cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy;
    document.addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY;
      var big = e.target.closest && e.target.closest(CUR);
      cur.classList.toggle('big', !!big && !!LABEL);
      cur.classList.toggle('link', !big && !!(e.target.closest && e.target.closest('a,button,[role=button],label,input,select')));
    }, { passive: true });
    (function follow() { cx += (tx - cx) * .2; cy += (ty - cy) * .2; cur.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)'; requestAnimationFrame(follow); })();
  }
})();
