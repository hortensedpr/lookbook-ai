/* Lookbook AI · la traîne de looks : en passant la souris (ou le doigt) sur l'en-tête, les pièces de la wishlist
   et les inspis apparaissent sous le curseur, comme des tirages photo posés sur une table. Mouvement réduit : rien. */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const FALLBACK = ['look-1', 'look-2', 'inspi-1', 'inspi-2', 'inspi-3', 'cardigan', 'chemise', 'jean', 'jupe', 'ballerines'].map(n => `/demo/${n}.svg`);
  let i = 0, lastX = 0, lastY = 0, bound = null;
  const srcs = () => { const s = [...document.querySelectorAll('main img, .card img, .grid img')].map(im => im.currentSrc || im.src).filter(Boolean); return (s.length >= 4 ? s : s.concat(FALLBACK)).slice(0, 24); };
  function drop(top, x, y) {
    const list = srcs(), r = top.getBoundingClientRect();
    const im = document.createElement('img'); im.src = list[i++ % list.length]; im.alt = ''; im.className = 'lk-trail';
    im.style.left = (x - r.left) + 'px'; im.style.top = (y - r.top) + 'px';
    im.style.setProperty('--rot', (Math.random() * 16 - 8).toFixed(1) + 'deg');
    top.appendChild(im); setTimeout(() => im.remove(), 1300);
  }
  function bind() {
    const top = document.querySelector('header.top'); if (!top || top === bound) return; bound = top;
    top.addEventListener('pointermove', e => {
      if (Math.hypot(e.clientX - lastX, e.clientY - lastY) < 70) return;
      lastX = e.clientX; lastY = e.clientY;
      if (!e.target.closest('input, button, label, a, select')) drop(top, e.clientX, e.clientY);
    });
  }
  new MutationObserver(bind).observe(document.body, { childList: true, subtree: true }); bind();
})();
