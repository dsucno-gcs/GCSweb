/* Visor de capturas de ARIS: al tocar una captura del carrusel se abre ampliada en la misma página.
   Frena la rotación mientras está abierto; Esc, clic afuera o el botón la cierran. */
(function () {
  var dlg = document.getElementById('shotDialog');
  var links = [].slice.call(document.querySelectorAll('a[data-shot]'));
  if (!dlg || !links.length || typeof dlg.showModal !== 'function') return; // sin <dialog>: abre en pestaña nueva
  var img = dlg.querySelector('img'), cap = dlg.querySelector('.shot-cap'), closeBtn = dlg.querySelector('.shot-close');
  var held = false;

  links.forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var src = a.querySelector('img');
      img.src = a.getAttribute('href');
      img.alt = src ? src.alt : '';
      var fc = a.closest('figure') && a.closest('figure').querySelector('figcaption');
      cap.textContent = fc ? fc.textContent : '';
      dlg.showModal();
      if (!held) { held = true; document.dispatchEvent(new Event('omni-hold')); }
    });
  });
  closeBtn.addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); }); // clic en el fondo
  dlg.addEventListener('close', function () {
    img.removeAttribute('src');
    if (held) { held = false; document.dispatchEvent(new Event('omni-release')); }
  });
})();
