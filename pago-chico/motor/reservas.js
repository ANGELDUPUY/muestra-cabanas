/* Reserva en pasos: calendario, precios, pago y envío. */
(function () {
  'use strict';
  var form = document.querySelector('[data-reserva]');
  if (!form) return;
  var D = JSON.parse(document.getElementById('datos-reserva').textContent);
  var completa = form.dataset.reserva === 'completa';
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var estado = { desde: '', hasta: '', adultos: 2, menores: 0, tipo: '', cotizacion: null, consulta: '', enviando: false };
  var fase = 'desde';
  var interes = null; // el alojamiento que venía mirando, si llegó desde su botón "Ver precio"
  var T = function (vos, usted) { return D.trato === 'vos' ? vos : usted; };
  var $ = function (s) { return form.querySelector(s); };

  /* ---------- Utilidades ---------- */
  function ms(f) { return Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10)); }
  function texto(m) { return new Date(m).toISOString().slice(0, 10); }
  function sumar(f, n) { return texto(ms(f) + n * 86400000); }
  function noches(a, b) { return Math.round((ms(b) - ms(a)) / 86400000); }
  function largo(f, conAnio) { var d = new Date(ms(f)); return DIAS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' de ' + MESES[d.getUTCMonth()] + (conAnio ? ' de ' + d.getUTCFullYear() : ''); }
  function pesos(n) { return '$ ' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }
  function personas() { return plural(estado.adultos, 'adulto', 'adultos') + (estado.menores ? ' y ' + plural(estado.menores, 'menor', 'menores') : ''); }
  function crear(etiqueta, clase, contenido) {
    var e = document.createElement(etiqueta);
    if (clase) e.className = clase;
    if (contenido !== undefined) e.textContent = contenido;
    return e;
  }
  function vaciar(e) { while (e.firstChild) e.removeChild(e.firstChild); return e; }
  function mostrarError(e, mensaje) { e.textContent = mensaje || ''; e.hidden = !mensaje; }
  function tipoDe(id) { return D.tipos.filter(function (t) { return t.id === id; })[0]; }
  function articulo(t, ella, el) { return /^Cabaña/.test(t.nombre) ? ella : el; }
  function esFecha(f) { return /^20\d{2}-\d{2}-\d{2}$/.test(f || '') && texto(ms(f)) === f; }
  function enlaceWa(mensaje) { return 'https://wa.me/' + D.whatsapp + '?text=' + encodeURIComponent(mensaje); }
  function boton(textoBoton, clase, href) {
    var b = crear(href ? 'a' : 'button', 'boton ' + clase, textoBoton);
    if (href) { b.href = href; b.target = '_blank'; b.rel = 'noopener'; } else b.type = 'button';
    return b;
  }

  /* ---------- Calendario ---------- */
  var caja = $('[data-calendario]'), guia = $('[data-guia]'), errorFechas = $('[data-error]');
  var mes = D.hoy.slice(0, 7), ancho = window.matchMedia('(min-width: 900px)'), enfocado = '';

  function moverMes(m, n) { var i = +m.slice(0, 4) * 12 + (+m.slice(5, 7) - 1) + n; return Math.floor(i / 12) + '-' + ('0' + (i % 12 + 1)).slice(-2); }
  function nombreMes(m) { return MESES[+m.slice(5, 7) - 1]; }
  function permitido(f) { return f >= D.hoy && (fase === 'desde' ? f < D.tope : f <= D.tope); }

  function tablaMes(m) {
    var tabla = crear('table', 'mes'), titulo = crear('caption', '', nombreMes(m) + ' de ' + m.slice(0, 4));
    tabla.appendChild(titulo);
    var cab = tabla.createTHead().insertRow();
    [1, 2, 3, 4, 5, 6, 0].forEach(function (d) { var th = crear('th', '', DIAS[d].slice(0, 3)); th.scope = 'col'; th.abbr = DIAS[d]; cab.appendChild(th); });
    var cuerpo = tabla.createTBody(), fila = cuerpo.insertRow(), primero = m + '-01';
    var hueco = (new Date(ms(primero)).getUTCDay() + 6) % 7;
    for (var i = 0; i < hueco; i++) fila.insertCell();
    for (var f = primero; f.slice(0, 7) === m; f = sumar(f, 1)) {
      if (fila.cells.length === 7) fila = cuerpo.insertRow();
      var b = crear('button', 'dia', String(+f.slice(8, 10)));
      b.type = 'button'; b.dataset.dia = f; b.tabIndex = -1;
      b.setAttribute('aria-label', largo(f, true) + (f === estado.desde ? ', llegada' : f === estado.hasta ? ', salida' : ''));
      b.setAttribute('aria-pressed', String(f === estado.desde || f === estado.hasta));
      b.disabled = !permitido(f);
      if (f === D.hoy) b.classList.add('hoy');
      if (f === estado.desde) b.classList.add('extremo', 'inicio');
      if (f === estado.hasta) b.classList.add('extremo', 'fin');
      if (estado.desde && estado.hasta && f > estado.desde && f < estado.hasta) b.classList.add('dentro');
      fila.insertCell().appendChild(b);
    }
    while (fila.cells.length < 7) fila.insertCell();
    return tabla;
  }
  function dibujar(conFoco) {
    var cantidad = ancho.matches ? 2 : 1, primerMes = D.hoy.slice(0, 7), ultimoMes = moverMes(D.tope.slice(0, 7), 1 - cantidad);
    if (mes > ultimoMes) mes = ultimoMes;
    if (mes < primerMes) mes = primerMes;
    var activo = document.activeElement, navegaba = activo && caja.contains(activo) && activo.dataset ? activo.dataset.mes : '';
    vaciar(caja);
    var barra = crear('div', 'cambiar-mes');
    [['-1', moverMes(mes, -1), mes <= primerMes, 'Ver '], ['1', moverMes(mes, cantidad), mes >= ultimoMes, 'Ver ']].forEach(function (x) {
      var b = crear('button', 'boton suave', x[3] + nombreMes(x[1])); b.type = 'button'; b.dataset.mes = x[0]; b.disabled = x[2]; barra.appendChild(b);
    });
    caja.appendChild(barra);
    var meses = crear('div', 'meses');
    for (var i = 0; i < cantidad; i++) meses.appendChild(tablaMes(moverMes(mes, i)));
    caja.appendChild(meses);
    var habil = caja.querySelector('[data-dia="' + (enfocado || estado[fase] || estado.desde) + '"]:not(:disabled)') || caja.querySelector('.dia:not(:disabled)');
    if (habil) { habil.tabIndex = 0; if (conFoco) habil.focus({ preventScroll: conFoco === "abrir" }); }
    if (navegaba) { var n = caja.querySelector('[data-mes="' + navegaba + '"]:not(:disabled)') || caja.querySelector('[data-mes]:not(:disabled)'); if (n) n.focus(); }
  }
  function pintarEleccion() {
    ['desde', 'hasta'].forEach(function (k) {
      $('[data-ver="' + k + '"]').textContent = estado[k] ? (completa ? largo(estado[k]) : largo(estado[k], true).split(' ').slice(1).join(' ')) : T('Elegí el día', 'Elija el día');
      var b = $('[data-fase="' + k + '"]'); b.classList.toggle('activa', fase === k && !(estado.desde && estado.hasta)); b.classList.toggle('lista', Boolean(estado[k]));
    });
    guia.textContent = !completa && fase === 'desde' ? T('Elegí la fecha de llegada.', 'Elija la fecha de llegada.') : estado.desde && estado.hasta && completa ? plural(noches(estado.desde, estado.hasta), 'noche', 'noches') + ' en Mar Azul.'
      : estado.desde ? T('Ahora tocá el día que te vas.', 'Ahora toque el día que se va.') : T('Tocá en el calendario el día que llegás.', 'Toque en el calendario el día que llega.');
  }
  function elegirDia(f) {
    mostrarError(errorFechas, '');
    if (fase === 'hasta' && estado.desde && f > estado.desde) {
      if (noches(estado.desde, f) > D.maxNoches) {
        mostrarError(errorFechas, 'Para estadías de más de ' + D.maxNoches + ' noches, ' + T('escribinos', 'escríbanos') + ' por WhatsApp.');
        errorFechas.scrollIntoView({block: 'nearest'});
        return;
      }
      estado.hasta = f; fase = 'desde';
    } else { estado.desde = f; estado.hasta = ''; fase = 'hasta'; }
    enfocado = f; dibujar(true); pintarEleccion();
    if (!completa) {
      if (estado.hasta) {
        cerrarPanel(true);
        if (form.getBoundingClientRect().top < 0) form.scrollIntoView({ block: 'center' });
      }
      else desplegar('dias', $('[data-fase="hasta"]'));
    }
  }
  caja.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.mes) { mes = moverMes(mes, +b.dataset.mes); enfocado = ''; dibujar(false); } else if (b.dataset.dia) elegirDia(b.dataset.dia);
  });
  caja.addEventListener('keydown', function (e) {
    var b = e.target.closest('.dia'), salto = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!b || !salto) return;
    e.preventDefault();
    var f = sumar(b.dataset.dia, salto);
    if (!permitido(f)) return;
    enfocado = f;
    var visibles = ancho.matches ? 2 : 1;
    if (f.slice(0, 7) < mes) mes = f.slice(0, 7); else if (f.slice(0, 7) > moverMes(mes, visibles - 1)) mes = moverMes(f.slice(0, 7), 1 - visibles);
    dibujar(true);
  });
  // Barra de disponibilidad de la portada. Mantiene la elección al cambiar de panel.
  var disparador;
  function desplegar(id, origen) {
    if (completa) return;
    disparador = origen;
    ['dias', 'personas'].forEach(function (nombre) { $('#' + nombre).hidden = nombre !== id; });
    form.querySelectorAll('.selector').forEach(function (b) { b.setAttribute('aria-expanded', String(b === origen)); });
    if (id) {
      var panel = $('#' + id);
      var objetivo = form.offsetHeight > window.innerHeight - 86 ? panel : form;
      if (objetivo.getBoundingClientRect().top < 0 || objetivo.getBoundingClientRect().bottom > window.innerHeight - 78) {
        objetivo.scrollIntoView({ block: 'start' });
      }
    }
  }
  function cerrarPanel(enfocar) {
    var previo = disparador;
    desplegar('');
    if (enfocar && previo) previo.focus();
  }
  if (!completa) {
    var huespedes = $('[data-personas]');
    huespedes.addEventListener('click', function () {
      if (disparador === huespedes) return cerrarPanel(true);
      desplegar('personas', huespedes);
      $('#personas button:not(:disabled)').focus({ preventScroll: true });
    });
    form.querySelectorAll('[data-cerrar]').forEach(function (b) { b.addEventListener('click', function () { cerrarPanel(true); }); });
    document.addEventListener('click', function (e) { if (disparador && !e.composedPath().includes(form)) cerrarPanel(false); });
    form.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrarPanel(true); });
  }
  Array.prototype.forEach.call(form.querySelectorAll('[data-fase]'), function (b) {
    b.addEventListener('click', function () {
      if (!completa && disparador === b) return cerrarPanel(true);
      fase = b.dataset.fase === 'hasta' && estado.desde ? 'hasta' : 'desde';
      if (estado[fase] || estado.desde) mes = (estado[fase] || estado.desde).slice(0, 7);
      if (completa) {
        estado.hasta = '';
        if (fase === 'desde') estado.desde = '';
      }
      enfocado = ''; mostrarError(errorFechas, '');
      pintarEleccion();
      desplegar('dias', $('[data-fase="' + fase + '"]'));
      dibujar(completa ? true : 'abrir');
    });
  });

  if (ancho.addEventListener) ancho.addEventListener('change', function () { dibujar(false); }); else ancho.addListener(function () { dibujar(false); });

  form.addEventListener('click', function (e) {
    var b = e.target.closest('[data-sumar],[data-restar]'); if (!b) return;
    var k = b.dataset.sumar || b.dataset.restar;
    fijarPersonas(k, estado[k] + (b.dataset.sumar ? 1 : -1));
  });
  function fijarPersonas(k, n) {
    var salida = $('#' + k), min = +salida.dataset.minimo;
    estado[k] = Math.max(min, Math.min(12, n)); salida.textContent = estado[k];
    if (!completa) $('[data-total]').textContent = personas();
    $('[data-restar="' + k + '"]').disabled = estado[k] <= min; $('[data-sumar="' + k + '"]').disabled = estado[k] >= 12;
  }
  function parametros() { return 'desde=' + estado.desde + '&hasta=' + estado.hasta + '&adultos=' + estado.adultos + '&menores=' + estado.menores; }

  /* ---------- Pasos ---------- */
  function mostrarPaso(n, sinDesplazar) {
    Array.prototype.forEach.call(form.querySelectorAll('[data-paso]'), function (s) { s.hidden = +s.dataset.paso !== n; });
    Array.prototype.forEach.call(document.querySelectorAll('.avance li'), function (li, i) {
      li.classList.toggle('hecho', i + 1 < n);
      if (i + 1 === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    if (sinDesplazar) return;
    var titulo = $('[data-paso="' + n + '"] .paso-titulo');
    titulo.focus({ preventScroll: true });
    (document.querySelector('.avance') || form).scrollIntoView({ block: 'start' });
  }
  function direccion() { return '/muestra-cabanas/pago-chico/reservar?' + parametros() + (interes ? '&tipo=' + interes.id : ''); }
  function irA(n) { history.pushState({ paso: n, tipo: estado.tipo }, '', direccion()); abrirPaso(n); }
  function abrirPaso(n) {
    if (n === 2) { mostrarPaso(2); if (!estado.cotizacion || estado.consulta !== parametros()) cotizar(); else pintarOpciones(); }
    else if (n === 3 && estado.cotizacion && estado.tipo) { pintarPago(); mostrarPaso(3); }
    else mostrarPaso(1);
  }
  if (completa) window.addEventListener('popstate', function (e) {
    var p = (e.state && e.state.paso) || 1;
    if (e.state && e.state.tipo) estado.tipo = e.state.tipo;
    abrirPaso(p === 4 ? 3 : p);
  });
  form.addEventListener('click', function (e) { var b = e.target.closest('[data-ir]'); if (b) irA(+b.dataset.ir); });

  var canalTocado = '';
  form.addEventListener('click', function (e) { var b = e.target.closest('[data-canal]'); canalTocado = b ? b.dataset.canal : ''; }, true);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var visible = $('[data-paso]:not([hidden])').dataset.paso;
    if (visible === '3') {
      // Con la tecla Enter no se sabe por dónde quiere recibirla: se lleva el foco a los botones.
      if (!canalTocado) return $('[data-canal]').focus();
      var canal = canalTocado; canalTocado = '';
      return enviar(canal);
    }
    if (visible !== '1') return;
    if (!estado.desde || !estado.hasta) {
      mostrarError(errorFechas, estado.desde ? 'Falta elegir el día de salida.' : 'Falta elegir el día de llegada.');
      desplegar('dias', $('[data-fase="' + fase + '"]'));
      return dibujar(completa ? true : 'abrir');
    }
    if (completa) irA(2); else window.location.href = form.action + '?' + parametros();
  });

  /* ---------- Paso 2: precios ---------- */
  function cotizar() {
    var consulta = parametros(), destino = vaciar($('[data-opciones]'));
    pintarResumen();
    destino.appendChild(crear('p', 'cargando', 'Buscando precios…'));
    fetch('/api/cotizar?' + consulta, { headers: { Accept: 'application/json' } }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw { mensaje: j.error }; return j; }); }).then(function (j) {
      if (consulta !== parametros()) return;
      estado.cotizacion = j; estado.consulta = consulta; pintarOpciones();
    }).catch(function (err) {
      if (consulta !== parametros()) return;
      vaciar(destino);
      destino.appendChild(crear('p', 'error', (err && err.mensaje) || T('No pudimos traer los precios. Revisá tu conexión a internet y probá de nuevo.', 'No pudimos traer los precios. Revise su conexión a internet y pruebe de nuevo.')));
      var b = boton(T('Probá de nuevo', 'Pruebe de nuevo'), 'principal'); b.addEventListener('click', cotizar); destino.appendChild(b);
    });
  }
  function pintarResumen() {
    var n = noches(estado.desde, estado.hasta);
    $('[data-resumen]').textContent = 'Del ' + largo(estado.desde) + ' al ' + largo(estado.hasta, true) + ': ' + plural(n, 'noche', 'noches') + ', ' + personas() + '.';
  }
  function detalleNoches(o) {
    var d = crear('details'), lista = crear('ul');
    d.appendChild(crear('summary', '', 'Ver cómo se calcula'));
    o.detalle.forEach(function (g) { lista.appendChild(crear('li', '', plural(g.noches, 'noche', 'noches') + ' a ' + pesos(g.precio) + ' (' + g.temporada + '): ' + pesos(g.noches * g.precio))); });
    d.appendChild(lista);
    return d;
  }
  function pintarOpciones() {
    var c = estado.cotizacion, destino = vaciar($('[data-opciones]')), hayAlguna = c.opciones.some(function (o) { return o.elegible; });
    pintarResumen();
    $('[data-ejemplo]').hidden = !c.ejemplo;
    if (!hayAlguna) {
      var grupo = estado.adultos + estado.menores, maxima = Math.max.apply(null, D.tipos.map(function (t) { return t.capacidad; }));
      destino.appendChild(crear('p', 'aviso', grupo > maxima ? 'Para ' + grupo + ' personas hace falta ' + D.palabras.masDeUna + '. ' + T('Escribinos y te armamos', 'Escríbanos y le armamos') + ' la propuesta.' : D.palabras.ninguna + ' ' + T('Probá con otras o escribinos.', 'Pruebe con otras o escríbanos.')));
      destino.appendChild(boton('Consultar por WhatsApp', 'whatsapp', enlaceWa('Hola, busco lugar en ' + D.nombre + ' del ' + largo(estado.desde) + ' al ' + largo(estado.hasta, true) + ' para ' + personas() + '.')));
    }
    var opciones = c.opciones.slice();
    if (interes) opciones.sort(function (a, b) { return (b.tipo === interes.id) - (a.tipo === interes.id); });
    opciones.forEach(function (o) {
      var t = tipoDe(o.tipo), tarjeta = crear('article', 'opcion' + (o.elegible ? '' : ' no-disponible'));
      var marco = crear('div', 'opcion-foto'), img = crear('img'); img.src = t.foto; img.alt = t.alt; img.loading = 'lazy'; marco.appendChild(img);
      if (window.HTMLDialogElement && t.fotos && t.fotos.length > 1) {
        var verlas = crear('button', 'opcion-ver', 'Ver ' + t.fotos.length + ' fotos'), abrir = function () { if (window.verFotos) window.verFotos(t.fotos, 0); };
        verlas.type = 'button'; verlas.setAttribute('aria-label', 'Ver ' + t.fotos.length + ' fotos: ' + t.nombre); verlas.addEventListener('click', abrir); img.addEventListener('click', abrir); marco.appendChild(verlas);
      }
      tarjeta.appendChild(marco);
      var datos = crear('div', 'opcion-datos');
      if (interes === t) datos.appendChild(crear('p', 'opcion-interes', articulo(t, 'La', 'El') + ' que ' + T('estabas', 'estaba') + ' mirando'));
      datos.appendChild(crear('h3', '', t.nombre));
      datos.appendChild(crear('p', '', 'Hasta ' + plural(t.capacidad, 'persona', 'personas') + '. ' + t.escaleras + '.'));
      datos.appendChild(crear('p', 'opcion-resumen', t.resumen));
      tarjeta.appendChild(datos);
      var precio = crear('div', 'opcion-precio');
      if (o.elegible) {
        if (o.total) {
          precio.appendChild(crear('p', 'total', pesos(o.total)));
          precio.appendChild(crear('p', 'por', 'Total por ' + plural(c.pedido.noches, 'noche', 'noches')));
          precio.appendChild(detalleNoches(o));
        } else precio.appendChild(crear('p', 'por', 'Tarifa a confirmar. ' + T('Te la pasamos', 'Se la pasamos') + ' al recibir ' + T('tu', 'su') + ' solicitud.'));
        var b = boton(D.palabras.boton, 'principal');
        b.setAttribute('aria-label', 'Elegir ' + t.nombre);
        b.addEventListener('click', function () { estado.tipo = o.tipo; irA(3); });
        precio.appendChild(b);
      } else precio.appendChild(crear('p', 'motivo', !o.cabe ? 'Es para hasta ' + plural(t.capacidad, 'persona', 'personas') + '.' : !o.libre ? 'Ocupada en esas fechas.' : 'En esas fechas se alquila por ' + o.minNoches + ' noches o más.'));
      tarjeta.appendChild(precio);
      destino.appendChild(tarjeta);
    });
  }

  /* ---------- Paso 3: pago y envío ---------- */
  function lista(etiqueta, items) { var l = crear(etiqueta); items.forEach(function (i) { var li = crear('li'); if (i.titulo) { li.appendChild(crear('strong', '', i.titulo + '. ')); li.appendChild(document.createTextNode(i.detalle)); } else li.textContent = i; l.appendChild(li); }); return l; }
  function elegida() { return estado.cotizacion.opciones.filter(function (x) { return x.tipo === estado.tipo; })[0]; }
  function pintarPago() {
    var c = estado.cotizacion, o = elegida(), t = tipoDe(estado.tipo), caja3 = vaciar($('[data-pago]'));
    var r = crear('div', 'resumen-pago');
    r.appendChild(crear('h3', '', t.nombre));
    r.appendChild(crear('p', '', 'Del ' + largo(estado.desde) + ' al ' + largo(estado.hasta, true) + '. ' + plural(c.pedido.noches, 'noche', 'noches') + ', ' + personas() + '.'));
    if (o.total) r.appendChild(crear('p', 'total', pesos(o.total)));
    caja3.appendChild(r);
    if (c.ejemplo) { var a = crear('p', 'aviso'); a.appendChild(crear('strong', '', 'Valores de ejemplo. ')); a.appendChild(document.createTextNode(D.avisoEjemplo)); caja3.appendChild(a); }
    caja3.appendChild(lista('ol', o.pasosPago));
    if (c.metodos.length) { caja3.appendChild(crear('h3', '', 'Formas de pago')); caja3.appendChild(lista('ul', c.metodos)); }
    var cond = [c.condiciones.ingreso && 'Ingreso: ' + c.condiciones.ingreso, c.condiciones.salida && 'Salida: ' + c.condiciones.salida, c.condiciones.cancelacion && 'Cancelación: ' + c.condiciones.cancelacion].filter(Boolean);
    if (cond.length) { caja3.appendChild(crear('h3', '', 'Para tener en cuenta')); caja3.appendChild(lista('ul', cond)); }
    mostrarError($('[data-error-envio]'), '');
  }
  function ocupar(si) {
    estado.enviando = si;
    Array.prototype.forEach.call(form.querySelectorAll('[data-canal]'), function (b) { b.disabled = si; b.textContent = si ? 'Enviando…' : b.dataset.canal === 'mail' ? 'Enviar por mail' : 'Enviar por WhatsApp'; });
  }
  function enviar(canal) {
    if (estado.enviando) return;
    var campos = form.elements, general = $('[data-error-envio]');
    mostrarError(general, '');
    ['nombre', 'telefono', 'email'].forEach(function (k) { mostrarError($('#' + k + '-error'), ''); campos[k].removeAttribute('aria-invalid'); });
    ocupar(true);
    fetch('/api/reservas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ desde: estado.desde, hasta: estado.hasta, adultos: estado.adultos, menores: estado.menores, tipo: estado.tipo, canal: canal, nombre: campos.nombre.value, telefono: campos.telefono.value, email: campos.email.value, mascota: campos.mascota.checked, bebe: campos.bebe.checked, comentario: campos.comentario.value, control_b: campos.control_b.value, total: elegida().total }) })
      .then(function (r) { return r.json().then(function (j) { j.estadoHttp = r.status; return j; }); })
      .then(function (j) {
        ocupar(false);
        if (j.errores) {
          var primero = null;
          Object.keys(j.errores).forEach(function (k) { mostrarError($('#' + k + '-error'), j.errores[k]); campos[k].setAttribute('aria-invalid', 'true'); });
          ['nombre', 'telefono', 'email'].forEach(function (k) { if (!primero && j.errores[k]) primero = campos[k]; });
          return primero && primero.focus();
        }
        if (j.error) { if (j.estadoHttp === 409) estado.consulta = ''; return mostrarError(general, j.error); }
        pintarListo(j, canal); history.pushState({ paso: 4, tipo: estado.tipo }, '', direccion()); mostrarPaso(4);
      }).catch(function () {
        ocupar(false);
        mostrarError(general, T('No pudimos enviar la solicitud. Revisá tu conexión a internet y probá de nuevo. Tus datos siguen cargados.', 'No pudimos enviar la solicitud. Revise su conexión a internet y pruebe de nuevo. Sus datos siguen cargados.'));
      });
  }

  /* ---------- Paso 4 ---------- */
  function pintarListo(j, canal) {
    var destino = vaciar($('[data-listo]'));
    $('[data-listo-titulo]').textContent = canal === 'whatsapp' ? 'Falta un último toque' : T('Recibimos tu solicitud', 'Recibimos su solicitud');
    if (canal === 'whatsapp') {
      destino.appendChild(crear('p', '', T('Tu solicitud ya está registrada. Tocá el botón verde: se abre WhatsApp con el mensaje escrito y solo tenés que enviarlo.', 'Su solicitud ya está registrada. Toque el botón verde: se abre WhatsApp con el mensaje escrito y solo tiene que enviarlo.')));
      destino.appendChild(boton('Abrir WhatsApp', 'whatsapp', j.whatsapp));
    }
    var cod = crear('p', 'codigo', T('Tu código de reserva es ', 'Su código de reserva es ')); cod.appendChild(crear('strong', '', j.codigo)); destino.appendChild(cod);
    if (j.email) destino.appendChild(crear('p', '', j.correo === 'en-camino'
      ? T('Te estamos mandando la oferta con las formas de pago a ', 'Le estamos mandando la oferta con las formas de pago a ') + j.email + '. ' + T('Si en unos minutos no la ves, buscala en correo no deseado o escribinos.', 'Si en unos minutos no la ve, búsquela en correo no deseado o escríbanos.')
      : 'La oferta para ' + j.email + ' quedó guardada. El envío de mails de este sitio todavía no está activado.'));
    destino.appendChild(crear('p', '', T('El complejo te va a escribir para confirmar la disponibilidad y pasarte los datos para el pago. Las fechas quedan reservadas cuando se acredita la seña.', 'El complejo le va a escribir para confirmar la disponibilidad y pasarle los datos para el pago. Las fechas quedan reservadas cuando se acredita la seña.')));
    if (canal !== 'whatsapp') destino.appendChild(boton('Escribir por WhatsApp', 'whatsapp', j.whatsapp));
    var inicio = crear('a', 'boton suave', 'Volver al inicio'); inicio.href = '/muestra-cabanas/pago-chico/'; destino.appendChild(inicio);
  }

  /* ---------- Arranque ---------- */
  var q = {};
  window.location.search.slice(1).split('&').forEach(function (p) { var i = p.indexOf('='); if (i > 0) q[p.slice(0, i)] = p.slice(i + 1); });
  fijarPersonas('adultos', parseInt(q.adultos, 10) || 2); fijarPersonas('menores', parseInt(q.menores, 10) || 0);
  var conFechas = completa && esFecha(q.desde) && esFecha(q.hasta) && q.desde >= D.hoy && q.hasta <= D.tope && q.desde < q.hasta && noches(q.desde, q.hasta) <= D.maxNoches;
  if (conFechas) { estado.desde = q.desde; estado.hasta = q.hasta; mes = q.desde.slice(0, 7); }
  if (completa && q.tipo) interes = tipoDe(q.tipo) || null;
  if (interes) {
    var aviso = crear('p', 'interes', T('Elegí las fechas y te mostramos', 'Elija las fechas y le mostramos') + ' primero ' + articulo(interes, 'la ', 'el ') + interes.nombre.charAt(0).toLowerCase() + interes.nombre.slice(1) + '.');
    $('[data-paso="1"] .paso-titulo').insertAdjacentElement('afterend', aviso);
  }
  dibujar(false); pintarEleccion();
  if (completa) {
    history.replaceState({ paso: conFechas ? 2 : 1 }, '');
    if (conFechas) { mostrarPaso(2, true); cotizar(); }
  }
})();
