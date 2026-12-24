/* Letra más grande, video de portada y galería. */
(function () {
  'use strict';
  var raiz = document.documentElement;
  var boton = document.getElementById('letra-grande');
  function aplicar(grande) {
    raiz.classList.toggle('letra-grande', grande);
    if (boton) { boton.setAttribute('aria-pressed', String(grande)); boton.textContent = grande ? 'Letra normal' : 'Letra más grande'; }
  }
  var guardada = false;
  try { guardada = localStorage.getItem('letra') === 'grande'; } catch (e) { /* navegación privada */ }
  aplicar(guardada);
  if (boton) boton.addEventListener('click', function () {
    var grande = !raiz.classList.contains('letra-grande');
    aplicar(grande);
    try { localStorage.setItem('letra', grande ? 'grande' : 'normal'); } catch (e) { /* no se puede guardar */ }
  });

  var video = document.getElementById('video-portada'), pausa = document.getElementById('pausar-video');
  if (video && pausa) {
    var conexion = navigator.connection || {};
    var quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches || conexion.saveData === true;
    var rotulo = function () { pausa.textContent = video.paused ? 'Ver video' : 'Pausar video'; };
    var cargar = function () { if (!video.src) video.src = window.matchMedia('(max-width: 760px)').matches ? video.dataset.angosto : video.dataset.ancho; };
    var reproducir = function () { cargar(); var p = video.play(); if (p && p.catch) p.catch(rotulo); };
    var pausadoPorUsuario = false;
    pausa.hidden = false;
    video.addEventListener('play', rotulo); video.addEventListener('pause', rotulo);
    pausa.addEventListener('click', function () { if (video.paused) { pausadoPorUsuario = false; reproducir(); } else { pausadoPorUsuario = true; video.pause(); } });
    rotulo();
    if (!quieto) reproducir();
    // Fuera de la vista no gasta batería ni datos.
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) video.pause(); else if (!quieto && !pausadoPorUsuario && video.src) reproducir();
    }).observe(video);
  }

  /* Fotos en grande. window.verFotos también la usa la reserva. */
  if (window.HTMLDialogElement) {
    var visor = null, img, pie, grupo = [], actual = 0, toque = null;
    var mostrar = function (i) {
      actual = (i + grupo.length) % grupo.length;
      img.src = grupo[actual].src; img.alt = grupo[actual].alt;
      pie.textContent = grupo[actual].alt + ' (foto ' + (actual + 1) + ' de ' + grupo.length + ')';
      new Image().src = grupo[(actual + 1) % grupo.length].src;
    };
    var armar = function () {
      visor = document.createElement('dialog'); visor.className = 'visor'; visor.setAttribute('aria-label', 'Fotos en grande');
      img = document.createElement('img'); pie = document.createElement('p'); pie.setAttribute('aria-live', 'polite'); img.alt = '';
      var barra = document.createElement('div'); barra.className = 'visor-botones';
      [['Anterior', function () { mostrar(actual - 1); }], ['Cerrar', function () { visor.close(); }], ['Siguiente', function () { mostrar(actual + 1); }]].forEach(function (x) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = x[0]; b.autofocus = x[0] === 'Siguiente'; b.addEventListener('click', x[1]); barra.appendChild(b);
      });
      visor.appendChild(img); visor.appendChild(pie); visor.appendChild(barra); document.body.appendChild(visor);
      visor.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') mostrar(actual + 1); if (e.key === 'ArrowLeft') mostrar(actual - 1); });
      visor.addEventListener('click', function (e) { if (e.target === visor) visor.close(); });
      // Deslizar con un dedo. Con dos no, que es agrandar la foto.
      img.addEventListener('touchstart', function (e) { toque = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
      img.addEventListener('touchend', function (e) {
        if (!toque || e.touches.length) return;
        var x = e.changedTouches[0].clientX - toque[0], y = e.changedTouches[0].clientY - toque[1]; toque = null;
        var agrandada = window.visualViewport && window.visualViewport.scale > 1.05;
        if (!agrandada && Math.abs(x) > 50 && Math.abs(x) > Math.abs(y) * 1.5) mostrar(actual + (x < 0 ? 1 : -1));
      });
    };
    window.verFotos = function (fotos, desde) { if (!visor) armar(); grupo = fotos; mostrar(desde || 0); visor.showModal(); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-galeria]'), function (g) {
      var enlaces = Array.prototype.slice.call(g.querySelectorAll('a'));
      enlaces.forEach(function (a, i) { a.addEventListener('click', function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault(); window.verFotos(enlaces.map(function (x) { return { src: x.href, alt: x.dataset.alt }; }), i);
      }); });
    });
  }
})();
