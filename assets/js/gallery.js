/* The list of works and the full-size viewer. */
const WORKS = [
  ['01', 'Realidad rural', 2139, 1602],
  ['02', 'Pueblo olvidado', 1984, 1596],
  ['03', 'En el abandono', 2403, 1585],
  ['04', 'Apacible', 2193, 1485],
  ['05', 'En la cumbre', 2329, 1677],
  ['06', 'Templo en el altiplano', 4096, 2958],
  ['07', 'De retorno', 3994, 2915],
  ['08', 'Después de la lluvia', 2682, 1849],
  ['09', 'La fuente', 2815, 1764],
  ['10', 'Ocaso', 1201, 784],
  ['11', 'Chicharrones dña Ana', 1032, 1562],
  ['12', 'Casa de verano', 3996, 2610],
].map(([id, title, w, h]) => ({
  id, title, w, h, ratio: w / h,
  full: `images/fulls/${id}.jpg`,
  mid: `images/mid/${id}.jpg`,
  thumb: `images/thumbs/0${id}.jpg`,
}));
const work = id => WORKS.find(w => w.id === id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Viewer: openViewer(id, order). Styled through --v-bg and --v-ink. */
const openViewer = (() => {
  const css = document.createElement('style');
  css.textContent = `
    .viewer{border:0;padding:0;margin:0;width:100vw;height:100dvh;max-width:none;max-height:none;background:var(--v-bg,#111);color:var(--v-ink,#fff)}
    .viewer[open]{display:grid;grid-template-rows:minmax(0,1fr) auto}
    .viewer::backdrop{background:var(--v-bg,#111)}
    .viewer img{width:100%;height:100%;object-fit:contain;padding:clamp(12px,3vw,40px) clamp(12px,3vw,40px) 8px;box-sizing:border-box;touch-action:pinch-zoom}
    .viewer div{display:flex;align-items:center;gap:4px;padding:8px clamp(16px,3vw,40px) 16px}
    .viewer p{margin:0 auto 0 0;font-size:20px;line-height:1.2}
    .viewer button{font:inherit;font-size:16px;color:inherit;background:none;border:0;min-width:44px;min-height:44px;padding:0 12px;cursor:pointer}
    .viewer button:hover{text-decoration:underline;text-underline-offset:4px}
    .viewer button:focus-visible{outline:2px solid currentColor;outline-offset:-2px}
    @media(max-width:520px){.viewer div{flex-wrap:wrap}.viewer p{flex:1 0 100%}.viewer button{flex:1;border:1.5px solid;border-radius:99px;padding:0 6px}}`;
  document.head.prepend(css);
  const box = document.createElement('dialog');
  box.className = 'viewer';
  box.innerHTML = `<img alt=""><div><p lang="es" aria-live="polite"></p>
    <button data-go="-1">Anterior</button><button data-go="1">Siguiente</button><button data-close>Cerrar</button></div>`;
  document.body.append(box);
  const img = box.querySelector('img'), cap = box.querySelector('p');
  let order = WORKS, at = 0;
  const show = i => {
    at = (i + order.length) % order.length;
    img.src = order[at].full;
    img.alt = cap.textContent = order[at].title;
  };
  box.addEventListener('click', e => {
    if (e.target.dataset.go) show(at + +e.target.dataset.go);
    else if ('close' in e.target.dataset) box.close();
  });
  // Swipe sideways to change painting; pinching still zooms.
  let from = null;
  img.addEventListener('pointerdown', e => from = e.isPrimary && e.pointerType === 'touch' ? e.clientX : null);
  img.addEventListener('pointercancel', () => from = null);
  img.addEventListener('pointerup', e => {
    if (from != null && Math.abs(e.clientX - from) > 45) show(at + (e.clientX < from ? 1 : -1));
    from = null;
  });
  box.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') show(at + 1);
    if (e.key === 'ArrowLeft') show(at - 1);
  });
  return (id, list = WORKS) => { order = list; show(list.findIndex(w => w.id === id)); box.showModal(); };
})();
