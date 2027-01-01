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

;
/* Carga local. Nunca se envía el documento a un servicio de conversión. */
(()=>{
'use strict';
const embedded=document.getElementById('es32-worker-source');
const base=embedded?null:new URL('pdfjs-5.6.205/',document.currentScript?.src||new URL('/assets/javascripts/',location.href));
let loading;
window.es32PdfLoad=()=>{
  if(loading)return loading;
  loading=(async()=>{
    if(embedded){
      if(!window.pdfjsLib&&document.readyState!=='complete'){
        await new Promise(resolve=>window.addEventListener('load',resolve,{once:true}));
      }
      if(!window.pdfjsLib)throw Error('El navegador no admite el lector local.');
      const worker=URL.createObjectURL(new Blob([embedded.textContent],{type:'text/javascript'}));
      window.pdfjsLib.GlobalWorkerOptions.workerSrc=worker;
      return window.pdfjsLib;
    }
    const lib=await import(new URL('pdf.min.js',base).href);
    lib.GlobalWorkerOptions.workerSrc=new URL('pdf.worker.min.js',base).href;
    return lib;
  })().catch(e=>{loading=null;throw e});
  return loading;
};
window.es32PdfBytes=async url=>{
  if(!(embedded&&url.startsWith('blob:'))&&!/^https:\/\/erciapps\.es\/(si|pmdm|ddi|proyecto2|recursos)\/archivos\/a-[0-9a-f]{32}\.pdf$/.test(url))throw Error('El PDF no procede de ErciStudio.');
  const result=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(45000)});
  if(!result.ok||Number(result.headers.get('Content-Length')||0)>16777216)throw Error('El documento no está disponible.');
  const bytes=new Uint8Array(await result.arrayBuffer());
  if(bytes.length>16777216||bytes.length<5||String.fromCharCode(...bytes.slice(0,5))!=='%PDF-')throw Error('Documento no válido.');
  return bytes;
};
})();

;
/* Lector local para navegadores sin visualización nativa de PDF. */
(() => {
  'use strict';
  const installed = Symbol.for('erci.pdf.reader.32');
  if (navigator.pdfViewerEnabled === true || window[installed]) return;
  window[installed] = true;
  const selector = '.es32-pdf > iframe[src]';
  const readers = new Map();
  const valid = /^https:\/\/erciapps\.es\/(?:si|ddi|pmdm|proyecto2|recursos)\/archivos\/a-[0-9a-f]{32}\.pdf$/;
  function supported(url) {
    if (valid.test(url)) return true;
    try {
      return url.startsWith('blob:') && (new URL(url).origin === location.origin || (location.protocol==='file:' && url.startsWith('blob:null/') && !!document.getElementById('es32-worker-source')));
    } catch { return false; }
  }
  function attach(frame) {
    const url = frame.src;
    if (!supported(url) || !frame.isConnected || !frame.matches(selector)) return;
    const root = document.createElement('section');
    root.className = 'es32-reader';
    root.setAttribute('aria-label', 'Lector PDF · ' + (frame.title||'Documento'));
    root.innerHTML =
      '<div class="es32-readtools" role="group" aria-label="Controles del PDF">' +
        '<div>' +
          '<button type="button" data-pdf="prev" title="Página anterior" aria-label="Página anterior">‹</button>' +
          '<input type="text" inputmode="numeric" maxlength="7" aria-label="Número de página" autocomplete="off" value="1">' +
          '<span aria-hidden="true">/</span><span class="es32-total">…</span>' +
          '<button type="button" data-pdf="next" title="Página siguiente" aria-label="Página siguiente">›</button>' +
        '</div><div>' +
          '<button type="button" data-pdf="less" aria-label="Reducir PDF" title="Reducir">−</button>' +
          '<button type="button" data-pdf="fit" aria-label="Ajustar PDF al ancho" title="Ajustar al ancho">100 %</button>' +
          '<button type="button" data-pdf="more" aria-label="Ampliar PDF" title="Ampliar">+</button>' +
        '</div>' +
      '</div>' +
      '<div class="es32-paper" tabindex="0" role="region" aria-label="Página del documento"></div>' +
      '<div class="es32-readstatus" role="status" aria-live="polite"></div>';
    const get = s => root.querySelector(s);
    const sheet = get('.es32-paper'), status = get('.es32-readstatus');
    const pageField = get('input'), total = get('.es32-total');
    const tools = Object.fromEntries([...root.querySelectorAll('button')].map(b=>[b.dataset.pdf,b]));
    const levels = [.5,.75,1,1.25,1.5,2,2.5,3,4];
    let position=1, level=2, busy=false, dead=false, generation=0, raf=0, size=0;
    let documentTask, pdf, job, front, inView, resizeObserver;
    function controls() {
      const n = pdf?.numPages || 0;
      pageField.disabled = !n;
      pageField.value = String(position);
      total.textContent = n||'…';
      tools.prev.disabled = position<=1;
      tools.next.disabled = position>=n;
      tools.less.disabled = !n || level===0;
      tools.more.disabled = !n || level===levels.length-1;
      tools.fit.disabled = !n;
      tools.fit.textContent = Math.round(levels[level]*100)+' %';
    }
    function announce(text, error=false) {
      status.textContent = text;
      root.classList.toggle('is-error',error);
    }
    function fail() {
      if (dead) return;
      sheet.removeAttribute('aria-busy');
      announce('No se pudo mostrar esta página. Usa «Abrir PDF» o «Descargar».',true);
    }
    function release(canvas) {
      if (canvas) canvas.width=canvas.height=0;
    }
    async function paint() {
      raf = 0;
      if (dead || !pdf || !sheet.clientWidth) return;
      const ticket = generation;
      const pageNum = position, zoom = levels[level];
      const stale = () => dead || ticket!==generation;
      sheet.setAttribute('aria-busy','true');
      announce('Cargando página ' + pageNum + '…');
      let canvas;
      try {
        const page = await pdf.getPage(pageNum);
        if (stale()) return;
        const unit = page.getViewport({scale:1});
        const width = Math.max(1,sheet.clientWidth-24)*zoom;
        const height = width*unit.height/unit.width;
        if (!Number.isFinite(height) || height<=0 || height>50000) throw Error();
        // Limitar la memoria de una página incluso con documentos o pantallas muy grandes.
        const factor = Math.min(window.devicePixelRatio || 1, 2, 4096/width, 4096/height, Math.sqrt(3200000/(width*height)));
        const viewport = page.getViewport({scale:width*factor/unit.width});
        canvas = document.createElement('canvas');
        canvas.width = Math.max(1,Math.floor(viewport.width));
        canvas.height = Math.max(1,Math.floor(viewport.height));
        canvas.style.width = width+'px';
        canvas.style.height = height+'px';
        canvas.setAttribute('role','img');
        canvas.setAttribute('aria-label','Página '+pageNum+' de '+pdf.numPages);
        job = page.render({canvasContext:canvas.getContext('2d',{alpha:false}),viewport});
        await job.promise;
        if (stale()) return;
        job = null;
        const changed = !front || front.dataset.page!==String(pageNum);
        canvas.dataset.page=String(pageNum);
        release(front);
        front = canvas;
        sheet.replaceChildren(front);
        if (changed) sheet.scrollTo(0,0);
        sheet.setAttribute('aria-busy','false');
        announce('Página '+pageNum+' de '+pdf.numPages+' · '+Math.round(zoom*100)+' %');
        if (page.getTextContent) {
          const content = await page.getTextContent().catch(()=>null);
          if (!stale() && content?.items?.length) {
            const copy = document.createElement('div');
            copy.className = 'es32-pagecopy';
            copy.textContent = content.items.map(i=>i.str||'').join(' ').trim();
            if (copy.textContent) sheet.append(copy);
          }
        }
      } catch {
        if (!stale()) {
          release(front);
          front=null;
          sheet.replaceChildren();
          fail();
        }
      } finally {
        if (canvas!==front) release(canvas);
      }
    }
    function request() {
      if (dead || !pdf) return;
      generation++;
      job?.cancel(); job=null;
      if (raf) cancelAnimationFrame(raf);
      controls();
      raf=requestAnimationFrame(paint);
    }
    function go(n) {
      if (!pdf || dead) return;
      const next = Number.isSafeInteger(n) ? Math.min(pdf.numPages,Math.max(1,n)) : position;
      if (next!==position) {
        position=next;
        request();
      } else controls();
    }
    function action(name) {
      if (!pdf || dead) return;
      if (name==='prev') return go(position-1);
      if (name==='next') return go(position+1);
      if (name==='fit') level=2;
      if (name==='less') level=Math.max(0,level-1);
      if (name==='more') level=Math.min(levels.length-1,level+1);
      request();
    }
    root.addEventListener('click',e=>{
      const cmd=e.target.closest?.('[data-pdf]');
      if (cmd) { e.preventDefault(); e.stopPropagation(); action(cmd.dataset.pdf); }
    });
    function applyPage() {
      go(/^\d+$/.test(pageField.value.trim()) ? Number(pageField.value) : position);
    }
    pageField.addEventListener('change',applyPage);
    pageField.addEventListener('keydown',e=>{
      if (e.key==='Enter') {e.preventDefault(); e.stopPropagation(); applyPage(); pageField.select();}
    });
    sheet.addEventListener('keydown',e=>{
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const op={PageDown:'next',PageUp:'prev','+':'more','=':'more','-':'less','0':'fit'}[e.key];
      if (!op) return;
      e.stopPropagation(); e.preventDefault(); action(op);
    });
    async function load() {
      if (dead || busy) return;
      busy=true;
      inView?.disconnect();
      try {
        const [lib,data] = await Promise.all([window.es32PdfLoad(),window.es32PdfBytes(url)]);
        if (dead) return;
        documentTask = lib.getDocument({data,isEvalSupported:false,useSystemFonts:true,
          enableXfa:false,isOffscreenCanvasSupported:false});
        const doc = await documentTask.promise;
        if (dead) return;
        if (!doc.numPages) throw Error();
        pdf=doc;
        request();
      } catch {fail();}
    }
    function resize() {
      if (size===sheet.clientWidth) return;
      size=sheet.clientWidth;
      request();
    }
    function dispose() {
      dead=true;
      readers.delete(root);
      inView?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener('resize',resize);
      if (raf) cancelAnimationFrame(raf);
      job?.cancel();
      if (documentTask) Promise.resolve(documentTask.destroy()).catch(()=>{});
      release(front);
      if (root.parentNode) root.replaceWith(frame);
    }
    controls();
    announce('Cargando PDF…');
    frame.replaceWith(root);
    readers.set(root,dispose);
    if (window.ResizeObserver) {
      resizeObserver=new ResizeObserver(resize);
      resizeObserver.observe(sheet);
    } else window.addEventListener('resize',resize);
    if (window.IntersectionObserver) {
      inView=new IntersectionObserver(entries=>{
        if (entries.some(i=>i.isIntersecting)) load();
      },{rootMargin:'500px 0px'});
      inView.observe(root);
    } else load();
  }
  function scan(node) {
    if (!node.querySelectorAll) return;
    if (node.matches?.(selector)) attach(node);
    node.querySelectorAll(selector).forEach(attach);
  }
  new MutationObserver(changes=>{
    for (const [node,dispose] of readers) if (!node.isConnected) dispose();
    for (const change of changes) {
      if (change.type==='attributes') scan(change.target);
      else for (const node of change.addedNodes) scan(node);
    }
  }).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src']});
  scan(document);
})();
