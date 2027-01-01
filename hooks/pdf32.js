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
