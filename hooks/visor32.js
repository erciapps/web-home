/* ErciStudio: visor común, sin dependencias externas. Navegación instantánea y teclado. */
(() => {
  'use strict';
  if (window.ErciViewer) return;
  const bound = (v, min, max) => Math.min(max, Math.max(min, v));
  const point = e => ({ x: e.clientX, y: e.clientY });
  const midpoint = (a,b) => ({x: (a.x+b.x)/2, y: (a.y+b.y)/2});
  const span = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);
  let current = null;

  function open(original, caption, opener) {
    if (!original || !original.src || !window.HTMLDialogElement) return;
    if (current) current.close();
    const modal = document.createElement('dialog');
    modal.className = 'es32-viewer';
    modal.setAttribute('aria-label','Vista ampliada de la imagen');
    modal.innerHTML =
      '<div class="es32-tools">' +
        '<button type="button" aria-label="Reducir imagen" title="Reducir (−)" data-view="out">−</button>' +
        '<output aria-live="polite"></output>' +
        '<button type="button" aria-label="Ampliar imagen" title="Ampliar (+)" data-view="in">+</button>' +
        '<button type="button" aria-label="Ajustar imagen" title="Restablecer (0)" data-view="fit">Ajustar</button>' +
        '<button type="button" aria-label="Cerrar imagen" title="Cerrar (Esc)" data-view="close" autofocus>×</button>' +
      '</div><div class="es32-stage"><img alt="" draggable="false"></div>' +
      '<div class="es32-note"><div></div><small>Pellizca o usa la rueda para ampliar. Arrastra para desplazarte.</small></div>';
    const stage = modal.querySelector('.es32-stage');
    const picture = stage.querySelector('img');
    const note = modal.querySelector('.es32-note div');
    const percent = modal.querySelector('output');
    const plus = modal.querySelector('[data-view="in"]');
    const minus = modal.querySelector('[data-view="out"]');
    picture.alt = original.alt || '';
    note.textContent = caption || picture.alt;
    if (!note.textContent) note.hidden = true;
    const pointers = new Map();
    let x = 0, y = 0, zoom = 1, w = 0, h = 0;
    function draw() {
      const dx = Math.max(0, (w*zoom-stage.clientWidth)/2);
      const dy = Math.max(0, (h*zoom-stage.clientHeight)/2);
      x = bound(x, -dx, dx);
      y = bound(y, -dy, dy);
      picture.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + zoom + ')';
      const label = Math.round(100*zoom)+' %';
      if (percent.textContent !== label) percent.textContent = label;
      minus.disabled = zoom <= 1;
      plus.disabled = zoom >= 8;
      stage.classList.toggle('is-zoomed', zoom > 1);
    }
    function fit() {
      if (!modal.open || !picture.naturalWidth || !picture.naturalHeight) return;
      const ratio = Math.min(stage.clientWidth/picture.naturalWidth, stage.clientHeight/picture.naturalHeight, 1);
      w = picture.naturalWidth * ratio;
      h = picture.naturalHeight * ratio;
      picture.style.width = w + 'px';
      picture.style.height = h + 'px';
      draw();
    }
    function scale(value, pivot, dest = pivot) {
      const z = bound(value, 1, 8);
      const box = stage.getBoundingClientRect();
      const p = pivot || {x: box.left + box.width/2, y: box.top + box.height/2};
      const d = dest || p;
      x += d.x-p.x + (p.x-box.left-box.width/2-x)*(1-z/zoom);
      y += d.y-p.y + (p.y-box.top-box.height/2-y)*(1-z/zoom);
      zoom = z;
      draw();
    }
    function act(cmd) {
      if (cmd==='close') modal.close();
      else if (cmd==='in') scale(zoom*1.35);
      else if (cmd==='out') scale(zoom/1.35);
      else if (cmd==='fit') scale(1);
    }
    modal.addEventListener('click', e => {
      const control = e.target.closest?.('[data-view]');
      if (control) act(control.dataset.view);
    });
    modal.addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key;
      if (key==='+' || key==='=') act('in');
      else if (key==='-' || key==='−') act('out');
      else if (key==='0') act('fit');
      else if (key==='ArrowLeft') x += 54;
      else if (key==='ArrowRight') x -= 54;
      else if (key==='ArrowUp') y += 54;
      else if (key==='ArrowDown') y -= 54;
      else return;
      e.preventDefault();
      e.stopPropagation();
      draw();
    });
    stage.addEventListener('wheel', e => {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const delta = e.deltaY * (e.deltaMode===0 ? 1 : 16);
      scale(zoom * Math.exp(-bound(delta,-160,160)*0.0025), point(e));
    }, {passive:false});
    stage.addEventListener('dblclick',e=>scale(zoom > 1 ? 1 : 2.5, point(e)));
    stage.addEventListener('pointerdown', e => {
      if (e.button!==0 || pointers.size >= 2) return;
      pointers.set(e.pointerId, point(e));
      stage.setPointerCapture(e.pointerId);
      stage.classList.add('is-moving');
    });
    stage.addEventListener('pointermove', e => {
      if (!pointers.has(e.pointerId)) return;
      const prev = pointers.get(e.pointerId);
      const next = point(e);
      pointers.set(e.pointerId, next);
      if (pointers.size===2) {
        const second = [...pointers.values()].find(p=>p!==next);
        const oldSpan = span(prev,second), newSpan = span(next,second);
        if (oldSpan>2 && newSpan>2)
          scale(zoom*newSpan/oldSpan, midpoint(prev,second), midpoint(next,second));
      } else {
        x += next.x - prev.x;
        y += next.y - prev.y;
        draw();
      }
    });
    for (const name of ['pointerup','pointercancel','lostpointercapture']) {
      stage.addEventListener(name, e => {
        pointers.delete(e.pointerId);
        if (!pointers.size) stage.classList.remove('is-moving');
      });
    }
    const observer = window.ResizeObserver && new ResizeObserver(fit);
    modal.addEventListener('close', () => {
      if (current===modal) {
        current=null;
        document.documentElement.classList.remove('es32-viewing');
        if (opener?.isConnected) opener.focus({preventScroll:true});
      }
      window.removeEventListener('resize', fit);
      window.removeEventListener('popstate', dismiss);
      observer?.disconnect();
      modal.remove();
    }, {once:true});
    function dismiss() { if (modal.open) modal.close(); }
    document.body.append(modal);
    current = modal;
    document.documentElement.classList.add('es32-viewing');
    modal.showModal();
    observer?.observe(stage);
    window.addEventListener('resize', fit);
    window.addEventListener('popstate', dismiss);
    picture.onload = fit;
    picture.onerror = () => {note.hidden = false; note.textContent='No se ha podido cargar la imagen.'};
    picture.src = original.currentSrc || original.src;
    draw();
  }
  window.ErciViewer = Object.freeze({open,close:()=>current?.close()});
  document.addEventListener('click', e => {
    const trigger = e.target.closest?.('button.es32-open');
    if (!trigger || e.defaultPrevented || trigger.disabled) return;
    const src = trigger.querySelector('img');
    if (!src) return;
    e.preventDefault();
    open(src,trigger.closest('figure')?.querySelector('figcaption')?.textContent, trigger);
  });
})();
