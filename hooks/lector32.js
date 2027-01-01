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
