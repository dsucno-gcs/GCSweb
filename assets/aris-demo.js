/* Prueba de ARIS desde el navegador: el visitante elige uno de los agentes y habla con el micrófono.
   Se monta en cada <div data-aris-demo></div>.

   PARA ACTIVARLA: pegar abajo, en "id", el ID de cada agente de ARIS (agent_...).
   - El agente tiene que ser público (sin autenticación) y tener este dominio en su lista de permitidos.
   - Usar agentes creados para la demo, nunca los de un cliente.
   - La API key NO va acá: este archivo lo puede leer cualquiera.
   Mientras un agente no tenga ID, su botón lleva al formulario de demo. */
(function () {
  'use strict';

  var MAX_SEG = 180; /* corte de seguridad del lado del navegador; el límite real se pone en el agente */
  var SDK = 'assets/vendor/aris-voz/aris-voz-1.44.1.js';
  var CONTACTO = 'index.html?solucion=voicebot&origen=prueba-aris#contacto';

  var AGENTES = window.ARIS_AGENTES = [
    { id: 'agent_6501mag1kvpcezgtpprfww4vds98', k: 'salud', t: 'Salud', r: 'Turnos médicos',
      d: 'Atiende la recepción de un centro médico: da, confirma y reprograma turnos.',
      f: ['Quiero sacar un turno con un clínico.', 'Necesito cambiar mi turno del jueves.'],
      i: '<path d="M12 21s-7.5-4.6-9.3-9A5.3 5.3 0 0 1 12 6.6 5.3 5.3 0 0 1 21.3 12c-1.8 4.4-9.3 9-9.3 9z"/><path d="M12 10v5M9.5 12.5h5"/>' },
    { id: 'agent_4601mag1xa0rf08vv36100973910', k: 'seguros', t: 'Seguros', r: 'Denuncia de siniestros',
      d: 'Toma el primer aviso de un siniestro y pide los datos que hacen falta para iniciarlo.',
      f: ['Me chocaron el auto recién.', '¿Qué datos necesitás para la denuncia?'],
      i: '<path d="M12 3l8 3v6c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>' },
    { id: 'agent_4601mag20kb6fe8vfft05zak4cmf', k: 'cobranzas', t: 'Cobranzas', r: 'Recordatorio de pago',
      d: 'Recuerda un vencimiento, ofrece alternativas y registra una promesa de pago.',
      f: ['No puedo pagar todo este mes.', '¿Puedo pagar en cuotas?'],
      i: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M3 10.5h18M7 14.5h4"/>' },
    { id: 'agent_8001mag237wwe94bsjaa7fdpy5dm', k: 'retail', t: 'Retail', r: 'Estado de pedidos',
      d: 'Responde por envíos, cambios y devoluciones de una tienda online.',
      f: ['¿Dónde está mi pedido?', 'Quiero cambiar un producto.'],
      i: '<path d="M6 8h12l1 12H5z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>' },
    { id: 'agent_0101mag2vctpfvc94we7y8vbx9zb', k: 'gobierno', t: 'Gobierno', r: 'Reclamos vecinales',
      d: 'Toma reclamos de un municipio, como luces o pozos, e informa en qué estado están.',
      f: ['No anda la luz de mi cuadra.', '¿Cómo va mi reclamo?'],
      i: '<path d="M3 9.5L12 4l9 5.5zM5 20h14M4 9.5h16M7 12.5V17M12 12.5V17M17 12.5V17"/>' }
  ];

  function svg(p) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }
  var TEL = '<path d="M5 4h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>';
  var MIC = '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>';

  var sdk = null;
  function cargarSDK() {
    if (window.ArisVoz) return Promise.resolve(window.ArisVoz);
    if (!sdk) {
      sdk = new Promise(function (ok, mal) {
        var s = document.createElement('script');
        s.src = SDK;
        s.onload = function () { ok(window.ArisVoz); };
        s.onerror = function () { sdk = null; s.remove(); mal(new Error('sdk')); };
        document.head.appendChild(s);
      });
    }
    return sdk;
  }

  function evento(nombre, agente) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: nombre, aris_agente: agente.k });
  }

  function montar(raiz, n) {
    var actual = AGENTES[0], conv = null, estado = 'libre', turno = 0;
    var reloj = null, cuadro = null, desde = 0, muteado = false, seguir = true, ultimo = 0, ancho = 0;
    var barras = '';
    for (var b = 0; b < 28; b++) barras += '<i></i>';

    raiz.className += ' ad';
    raiz.innerHTML =
      '<fieldset class="ad-lista"><legend>Elegí con quién hablar</legend>' +
      AGENTES.map(function (a, i) {
        return '<label class="ad-op"><input type="radio" name="aris-' + n + '" value="' + i + '"' + (i ? '' : ' checked') + '>' +
          '<span class="ad-ico">' + svg(a.i) + '</span><span class="ad-tx"><b>' + a.t + '</b><small>' + a.r + '</small></span></label>';
      }).join('') + '</fieldset>' +
      '<div class="ad-panel">' +
        '<div class="ad-top"><div><b class="ad-nom"></b><small class="ad-est" role="status"></small></div><time class="ad-time" hidden>0:00</time></div>' +
        '<div class="ad-onda" aria-hidden="true">' + barras + '</div>' +
        '<div class="ad-info"><p class="ad-desc"></p><p class="ad-probar">Probá decirle</p><ul class="ad-frases"></ul></div>' +
        '<div class="ad-hilo" hidden><div class="ad-chat" role="log" aria-label="Transcripción de la llamada" tabindex="0"></div>' +
          '<button type="button" class="ad-bajar" hidden>' + svg('<path d="M12 5v14M6 13l6 6 6-6"/>') + '<span>Últimos mensajes</span></button></div>' +
        '<p class="ad-error" role="alert" hidden></p>' +
        '<div class="ad-bot">' +
          '<button type="button" class="btn btn-primary ad-llamar">' + svg(TEL) + '<span></span></button>' +
          '<button type="button" class="ad-mute" aria-pressed="false" hidden>' + svg(MIC) + '<span>Silenciar</span></button>' +
          '<button type="button" class="ad-cortar" hidden>' + svg(TEL) + '<span>Cortar</span></button>' +
        '</div>' +
        '<p class="ad-nota"></p>' +
      '</div>';

    function q(s) { return raiz.querySelector(s); }
    var panel = q('.ad-panel'), est = q('.ad-est'), time = q('.ad-time'), chat = q('.ad-chat'), hilo = q('.ad-hilo'), bajar = q('.ad-bajar'), info = q('.ad-info'),
      error = q('.ad-error'), llamar = q('.ad-llamar'), mute = q('.ad-mute'), cortar = q('.ad-cortar'),
      radios = [].slice.call(raiz.querySelectorAll('input')), tiras = [].slice.call(raiz.querySelectorAll('.ad-onda i'));

    function ver(e, si) { e.hidden = !si; }
    function fallo(t) { error.textContent = t || ''; ver(error, !!t); }

    function ficha() {
      q('.ad-nom').textContent = 'ARIS · ' + actual.r;
      q('.ad-desc').textContent = actual.d;
      q('.ad-frases').innerHTML = actual.f.map(function (x) { return '<li>«' + x + '»</li>'; }).join('');
      llamar.querySelector('span').textContent = actual.id ? 'Hablar con ARIS' : 'Pedir esta demo';
      q('.ad-nota').innerHTML = actual.id
        ? 'Usa el micrófono de tu dispositivo. La conversación puede quedar registrada: no compartas datos personales reales. <a href="legal/politica-privacidad.html">Privacidad</a>'
        : 'Te mostramos este agente en una llamada con nuestro equipo.';
    }

    function pintar(e, texto) {
      estado = e;
      var enLlamada = e === 'hablando', ocupado = e !== 'libre';
      panel.setAttribute('data-estado', e);
      est.textContent = texto;
      radios.forEach(function (r) { r.disabled = ocupado; });
      ver(llamar, !enLlamada && e !== 'conectando');
      ver(cortar, ocupado); ver(mute, enLlamada); ver(time, enLlamada);
    }

    function decir(quien, texto) {
      if (!texto) return;
      var p = document.createElement('p');
      p.className = quien;
      p.innerHTML = '<span class="ad-sr">' + (quien === 'u' ? 'Vos: ' : 'ARIS: ') + '</span>';
      p.appendChild(document.createTextNode(texto));
      ver(hilo, true); ver(info, false);
      chat.appendChild(p);
      if (seguir) alFinal(true); else bordes();
    }

    /* sigue la charla sola, salvo que la persona haya subido a releer */
    function alFinal(suave) {
      seguir = true;
      var quieto = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      chat.scrollTo({ top: chat.scrollHeight, behavior: suave && !quieto ? 'smooth' : 'auto' });
      bordes();
    }

    function bordes() {
      var resto = chat.scrollHeight - chat.clientHeight - chat.scrollTop;
      hilo.classList.toggle('mas-arriba', chat.scrollTop > 4);
      hilo.classList.toggle('mas-abajo', !seguir && resto > 4);
      ver(bajar, !seguir && resto >= 24);
    }

    function vaciar() {
      chat.innerHTML = ''; seguir = true;
      bordes(); ver(hilo, false); ver(info, true);
    }

    function latir() {
      if (!conv) return;
      var v = 0;
      try { v = Math.max(conv.getOutputVolume(), muteado ? 0 : conv.getInputVolume()); } catch (e) { v = 0; }
      tiras.forEach(function (t, k) {
        var forma = .35 + .65 * Math.abs(Math.sin(k * 1.7 + Date.now() / 260));
        t.style.transform = 'scaleY(' + Math.min(1, .12 + v * 2.2 * forma).toFixed(3) + ')';
      });
      cuadro = requestAnimationFrame(latir);
    }

    function limpiar(texto) {
      turno++;
      conv = null; muteado = false;
      clearInterval(reloj); cancelAnimationFrame(cuadro);
      tiras.forEach(function (t) { t.style.transform = ''; });
      mute.setAttribute('aria-pressed', 'false'); mute.querySelector('span').textContent = 'Silenciar';
      var foco = raiz.contains(document.activeElement);
      pintar('libre', texto || 'Disponible ahora');
      if (foco) llamar.focus();
    }

    function terminar(texto) {
      var c = conv;
      limpiar(texto);
      if (c) { try { Promise.resolve(c.endSession()).catch(function () {}); } catch (e) {} }
    }

    function empezar() {
      if (!actual.id) { location.href = CONTACTO; return; }
      if (estado !== 'libre') return;
      fallo('');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        fallo('Tu navegador no permite usar el micrófono en esta página. Probá con Chrome, Edge o Safari actualizados.');
        return;
      }
      /* si hay otra llamada abierta en la página, se corta */
      document.dispatchEvent(new CustomEvent('aris-demo-inicio', { detail: raiz }));
      var mio = ++turno, vivo = function () { return mio === turno; };
      vaciar();
      pintar('conectando', 'Conectando… permití el micrófono si te lo pide');
      cortar.focus();

      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
        s.getTracks().forEach(function (t) { t.stop(); }); /* solo para pedir el permiso; el SDK abre el suyo */
        if (!vivo()) return null;
        return cargarSDK();
      }).then(function (lib) {
        if (!lib || !vivo()) return null;
        return lib.Conversation.startSession({
          agentId: actual.id,
          connectionType: 'webrtc',
          onMessage: function (m) { if (vivo()) decir((m.role || m.source) === 'user' ? 'u' : 'b', m.message); },
          onModeChange: function (m) { if (vivo() && conv) est.textContent = m.mode === 'speaking' ? 'ARIS está hablando' : 'Te escucha'; },
          onDisconnect: function (x) {
            if (!vivo()) return;
            limpiar('Llamada finalizada');
            if (x && x.reason === 'error') fallo('Se cortó la conexión. Probá de nuevo en unos segundos.');
          }
        });
      }).then(function (c) {
        if (!c) return;
        if (!vivo()) { c.endSession(); return; }
        conv = c; desde = Date.now();
        pintar('hablando', 'Te escucha');
        time.textContent = '0:00';
        evento('aris_demo_inicio', actual);
        reloj = setInterval(function () {
          var s = Math.floor((Date.now() - desde) / 1000);
          time.textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2);
          if (s >= MAX_SEG) terminar('La prueba dura hasta 3 minutos');
        }, 500);
        if (!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) latir();
      }).catch(function (e) {
        if (!vivo()) return;
        limpiar();
        var n = e && e.name;
        fallo(n === 'NotAllowedError' ? 'No tenemos permiso para usar el micrófono. Habilitalo en el candado de la barra de direcciones y volvé a intentar.'
          : n === 'NotFoundError' ? 'No encontramos un micrófono conectado.'
          : 'No pudimos conectar la llamada. Probá de nuevo en unos segundos.');
      });
    }

    radios.forEach(function (r) {
      r.addEventListener('change', function () {
        actual = AGENTES[+r.value];
        fallo(''); vaciar();
        ficha(); est.textContent = actual.id ? 'Disponible ahora' : 'Demo con un especialista';
      });
    });
    chat.addEventListener('scroll', function () {
      var y = chat.scrollTop, resto = chat.scrollHeight - chat.clientHeight - y;
      if (chat.clientWidth !== ancho) { ancho = chat.clientWidth; if (seguir) { ultimo = y; alFinal(); return; } }
      if (y < ultimo - 1 && resto > 24) seguir = false; else if (resto < 24) seguir = true;
      ultimo = y;
      bordes();
    }, { passive: true });
    window.addEventListener('resize', function () { ancho = chat.clientWidth; if (!hilo.hidden) { if (seguir) alFinal(); else bordes(); } });
    bajar.addEventListener('click', function () { alFinal(true); chat.focus({ preventScroll: true }); });
    llamar.addEventListener('click', empezar);
    cortar.addEventListener('click', function () { terminar('Llamada finalizada'); });
    mute.addEventListener('click', function () {
      if (!conv) return;
      muteado = !muteado; conv.setMicMuted(muteado);
      mute.setAttribute('aria-pressed', String(muteado));
      mute.querySelector('span').textContent = muteado ? 'Activar micrófono' : 'Silenciar';
    });
    document.addEventListener('aris-demo-inicio', function (e) { if (e.detail !== raiz && estado !== 'libre') terminar(); });
    window.addEventListener('pagehide', function () { if (estado !== 'libre') terminar(); });

    ficha();
    pintar('libre', actual.id ? 'Disponible ahora' : 'Demo con un especialista');
  }

  [].slice.call(document.querySelectorAll('[data-aris-demo]')).forEach(montar);
})();
