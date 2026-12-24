/* Solo para la copia de muestra: calcula los precios de ejemplo en el navegador y no envía nada. */
(function () {
  'use strict';
  var aqui = document.currentScript.src.replace(/[^/]*$/, '');
  // Las páginas son fijas: la fecha de hoy se pone al abrirlas.
  var caja = document.getElementById('datos-reserva'), D = JSON.parse(caja.textContent);
  D.hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  D.tope = new Date(Date.parse(D.hoy + 'T00:00:00Z') + 549 * 86400000).toISOString().slice(0, 10);
  caja.textContent = JSON.stringify(D);

  var partes;
  function cargar() { return partes || (partes = Promise.all(['precios', 'plantillas', 'seguridad', 'config'].map(function (f) { return import(aqui + f + '.js'); })).then(function (m) { return { p: m[0], t: m[1], s: m[2], c: m[3].default }; })); }
  function respuesta(estado, datos) { return new Response(JSON.stringify(datos), { status: estado, headers: { 'Content-Type': 'application/json' } }); }
  function cotizar(M, datos) {
    var v = M.p.validarPedido(datos, M.c.trato); if (!v.ok) return { error: v.error };
    var pago = Object.assign({}, M.c.ejemplo.pago, { visible: true, confirmadoOEjemplo: true });
    return { pedido: v.pedido, pago: pago, opciones: M.p.cotizar({ tipos: M.c.tipos, tarifas: M.c.ejemplo.tarifas, pago: pago, pedido: v.pedido, ocupacionesDe: function () { return []; }, mostrarPrecios: true }) };
  }
  var original = window.fetch;
  window.fetch = function (url, opciones) {
    url = String(url);
    if (url.indexOf('/api/cotizar?') === 0) return cargar().then(function (M) {
      var c = cotizar(M, Object.fromEntries(new URLSearchParams(url.split('?')[1]))); if (c.error) return respuesta(400, { error: c.error });
      return respuesta(200, { pedido: c.pedido, ejemplo: true, metodos: c.pago.metodos.filter(function (m) { return m.activo; }), condiciones: { ingreso: c.pago.ingreso, salida: c.pago.salida, cancelacion: c.pago.cancelacion },
        opciones: c.opciones.map(function (o) { return Object.assign({}, o, { pasosPago: M.t.textoPago(c.pago, { total: o.total, senia: o.senia }, M.c.trato) }); }) });
    });
    if (url === '/api/reservas') return cargar().then(function (M) {
      var datos = JSON.parse(opciones.body), contacto = M.s.validarContacto(datos, M.c.trato); if (contacto.errores) return respuesta(422, { errores: contacto.errores });
      var c = cotizar(M, datos); if (c.error) return respuesta(400, { error: c.error });
      var tipo = M.c.tipos.find(function (t) { return t.id === datos.tipo; }), o = c.opciones.find(function (x) { return x.tipo === datos.tipo; });
      var r = Object.assign({}, c.pedido, contacto.datos, { codigo: M.c.prefijo + '-MUEST', tipo: datos.tipo, total: o.total, senia: o.senia, ejemplo: true });
      var wa = M.t.enlaceWhatsapp({ config: M.c, r: r, tipo: tipo }).replace('?text=', '?text=' + encodeURIComponent('PRUEBA de la web de muestra. No es una reserva real.\n\n'));
      setTimeout(function () { explicar(M, r, tipo); }, 0);
      return respuesta(200, { codigo: r.codigo, canal: r.canal, email: r.email, total: r.total, senia: r.senia, ejemplo: true, whatsapp: wa, correo: 'en-camino' });
    });
    return original.apply(window, arguments);
  };

  /** En el último paso: aclara que es una prueba y muestra el mail que recibiría el complejo. */
  function explicar(M, r, tipo) {
    var destino = document.querySelector('[data-listo]');
    if (!destino.firstChild) return setTimeout(function () { explicar(M, r, tipo); }, 50);
    var aviso = document.createElement('p'); aviso.className = 'aviso'; var fuerte = document.createElement('strong'); fuerte.textContent = 'Es una prueba: no se guardó ni se envió nada.';
    aviso.append(fuerte, ' Acá abajo está lo que leería el huésped. Más abajo, el mail que les llegaría a ustedes en ese mismo momento.'); destino.prepend(aviso);
    var mail = M.t.correoDueno({ config: M.c, r: r, tipo: tipo, urlPanel: '#' }), bloque = document.createElement('div'), titulo = document.createElement('h3'), asunto = document.createElement('p'), marco = document.createElement('iframe');
    bloque.className = 'mail-muestra'; titulo.textContent = 'El mail que les llegaría a ustedes'; asunto.textContent = 'Asunto: ' + mail.asunto;
    marco.title = 'Mail de aviso de una reserva nueva'; marco.setAttribute('sandbox', 'allow-same-origin'); marco.inert = true; marco.srcdoc = mail.html;
    marco.addEventListener('load', function () { var h = marco.contentDocument.documentElement; if (h.scrollWidth > h.clientWidth) marco.contentDocument.body.style.zoom = h.clientWidth / h.scrollWidth; marco.style.height = marco.contentDocument.documentElement.scrollHeight + 'px'; });
    bloque.append(titulo, asunto, marco); destino.append(bloque);
  }
})();
