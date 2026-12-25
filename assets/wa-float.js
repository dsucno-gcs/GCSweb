/* Botón flotante de WhatsApp (GrupoCESA). Se inyecta solo; no depende de otros scripts. */
(function () {
  if (document.querySelector('.wa-float')) return;
  var NUM = '5491123377926';
  var MSG = 'Hola, quiero consultar por los servicios de GrupoCESA.';
  var css = '.wa-float{position:fixed;right:18px;bottom:18px;z-index:1000;display:flex;align-items:center;gap:10px;' +
    'height:56px;padding:0 18px 0 14px;border-radius:999px;background:#25D366;color:#fff;font:600 15px/1 system-ui,sans-serif;' +
    'text-decoration:none;box-shadow:0 6px 20px rgba(0,0,0,.28);transition:transform .2s,box-shadow .2s}' +
    '.wa-float:hover,.wa-float:focus-visible{transform:translateY(-2px);box-shadow:0 10px 26px rgba(0,0,0,.34)}' +
    '.wa-float:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
    '.wa-float svg{width:28px;height:28px;flex:none;fill:currentColor}' +
    '@media(max-width:600px){.wa-float{width:56px;padding:0;justify-content:center;right:14px;bottom:14px}.wa-float span{display:none}}' +
    '@media print{.wa-float{display:none}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var a = document.createElement('a');
  a.className = 'wa-float';
  a.href = 'https://wa.me/' + NUM + '?text=' + encodeURIComponent(MSG);
  a.target = '_blank'; a.rel = 'noopener';
  a.setAttribute('aria-label', 'Escribinos por WhatsApp');
  a.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16.02 3C8.84 3 3 8.83 3 16c0 2.3.6 4.54 1.74 6.52L3 29l6.64-1.7A13 13 0 0 0 16.02 29C23.2 29 29 23.17 29 16S23.2 3 16.02 3zm0 23.7c-2 0-3.95-.54-5.65-1.55l-.4-.24-3.94 1.01 1.05-3.84-.26-.4A10.66 10.66 0 0 1 5.3 16c0-5.9 4.82-10.7 10.72-10.7S26.7 10.1 26.7 16s-4.8 10.7-10.68 10.7zm5.86-8c-.32-.16-1.9-.94-2.2-1.04-.3-.1-.5-.16-.72.16-.2.32-.83 1.04-1.02 1.26-.19.2-.38.24-.7.08-.32-.16-1.36-.5-2.58-1.6-.95-.85-1.6-1.9-1.78-2.22-.19-.32-.02-.5.14-.66.15-.14.32-.38.48-.57.16-.19.21-.32.32-.54.1-.21.05-.4-.03-.56-.08-.16-.72-1.74-.99-2.38-.26-.62-.52-.54-.72-.55h-.62c-.21 0-.56.08-.85.4-.3.32-1.12 1.1-1.12 2.68 0 1.58 1.15 3.1 1.31 3.32.16.21 2.26 3.45 5.47 4.84.76.33 1.36.52 1.82.67.77.24 1.46.2 2.01.12.61-.09 1.9-.78 2.16-1.53.27-.75.27-1.4.19-1.53-.08-.13-.3-.21-.62-.37z"/></svg><span>WhatsApp</span>';
  document.body.appendChild(a);
})();
