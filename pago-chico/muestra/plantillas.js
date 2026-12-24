import { esc, numeroWhatsapp } from './seguridad.js';
import { fechaLarga, fechaCorta } from './fechas.js';
import { pesos, plural } from './precios.js';

export const personasTexto = (r) => plural(r.adultos, 'adulto', 'adultos') + (r.menores ? ` y ${plural(r.menores, 'menor', 'menores')}` : '');
export const AVISO_EJEMPLO = 'Los importes y las condiciones son de ejemplo. Falta que el complejo cargue los definitivos.';

/** Qué se le explica al huésped sobre el pago. Es la misma información en la web, el mail y WhatsApp. */
export function textoPago(pago, r, trato) {
  const T = (vos, usted) => (trato === 'vos' ? vos : usted);
  const pasos = [T('Enviás la solicitud. Todavía no pagás nada.', 'Usted envía la solicitud. Todavía no paga nada.'),
    T('Te confirmamos la disponibilidad y te pasamos los datos para el pago.', 'Le confirmamos la disponibilidad y le pasamos los datos para el pago.')];
  if (r.senia) {
    pasos.push(T(`Reservás con una seña del ${pago.seniaPorcentaje} %: ${pesos(r.senia)}.`, `Reserva con una seña del ${pago.seniaPorcentaje} %: ${pesos(r.senia)}.`));
    pasos.push(`El saldo es de ${pesos(r.total - r.senia)}. ${pago.saldo}`.trim());
  } else pasos.push(T('Con la seña acreditada, tu reserva queda firme.', 'Con la seña acreditada, su reserva queda firme.'));
  return pasos;
}

const fila = (k, v) => `<tr><td style="padding:10px 12px 10px 0;color:#4a5a63;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:10px 0;color:#16242c;font-weight:bold">${v}</td></tr>`;
const boton = (url, texto, color) => `<p style="margin:0 0 14px"><a href="${esc(url)}" style="display:inline-block;background:${color};color:#ffffff;text-decoration:none;font-weight:bold;font-size:18px;padding:15px 24px;border-radius:8px">${esc(texto)}</a></p>`;
function marco(config, titulo, cuerpo, ejemplo) {
  return `<!doctype html><html lang="es-AR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(titulo)}</title></head>
<body style="margin:0;background:#eef3f3;font-family:Arial,Helvetica,sans-serif;font-size:18px;line-height:1.5;color:#16242c">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;background:#ffffff;border-radius:10px;overflow:hidden">
<tr><td style="background:${config.colorMail};color:#ffffff;padding:22px 28px;font-size:22px;font-weight:bold">${esc(config.nombre)}</td></tr>
${ejemplo ? `<tr><td style="background:#fff0c2;color:#4d3800;padding:14px 28px;font-size:16px"><strong>Valores de ejemplo.</strong> ${esc(AVISO_EJEMPLO)}</td></tr>` : ''}
<tr><td style="padding:28px">${cuerpo}</td></tr>
<tr><td style="padding:20px 28px;background:#f5f8f8;color:#4a5a63;font-size:16px">${esc(config.nombre)}<br>${esc(config.direccion)}<br>WhatsApp ${esc(config.whatsappVisible)}</td></tr>
</table></td></tr></table></body></html>`;
}
const tablaEstadia = (r, tipo) => `<table role="presentation" cellpadding="0" cellspacing="0" style="font-size:18px;margin:0 0 20px">
${fila('Alojamiento', esc(tipo.nombre))}${fila('Llegada', esc(fechaLarga(r.desde)))}${fila('Salida', esc(fechaLarga(r.hasta)))}${fila('Estadía', plural(r.noches, 'noche', 'noches'))}${fila('Personas', esc(personasTexto(r)))}${fila('Total', r.total ? pesos(r.total) : 'A confirmar')}${r.senia ? fila('Seña', pesos(r.senia)) : ''}</table>`;
const textoEstadia = (r, tipo) => [`Alojamiento: ${tipo.nombre}`, `Llegada: ${fechaLarga(r.desde)}`, `Salida: ${fechaLarga(r.hasta)}`, `Estadía: ${plural(r.noches, 'noche', 'noches')}`, `Personas: ${personasTexto(r)}`, `Total: ${r.total ? pesos(r.total) : 'a confirmar'}`].join('\n');

export function correoDueno({ config, r, tipo, urlPanel, corregida = false }) {
  const titulo = corregida ? 'El huésped corrigió su solicitud' : 'Nueva solicitud de reserva';
  const wa = numeroWhatsapp(r.telefono);
  const saludo = encodeURIComponent(`Hola ${r.nombre}, le escribimos de ${config.nombre} por su solicitud ${r.codigo}.`);
  const extras = [r.mascota ? 'Viaja con mascota' : '', r.bebe ? 'Pide accesorios para bebé' : ''].filter(Boolean).join('. ');
  const html = marco(config, `Nueva reserva ${r.codigo}`, `
<h1 style="font-size:26px;line-height:1.25;margin:0 0 8px">${titulo}</h1>
<p style="margin:0 0 20px">Código <strong>${esc(r.codigo)}</strong>. El huésped eligió seguir por ${r.canal === 'mail' ? 'mail' : 'WhatsApp'}.</p>
${tablaEstadia(r, tipo)}
<h2 style="font-size:20px;margin:0 0 4px">Datos del huésped</h2>
<table role="presentation" cellpadding="0" cellspacing="0" style="font-size:18px;margin:0 0 20px">${fila('Nombre', esc(r.nombre))}${fila('Teléfono', esc(r.telefono))}${fila('Mail', r.email ? esc(r.email) : 'No lo dejó')}${extras ? fila('Pedido', esc(extras)) : ''}${r.comentario ? fila('Comentario', esc(r.comentario).replace(/\n/g, '<br>')) : ''}</table>
${wa ? boton(`https://wa.me/${wa}?text=${saludo}`, 'Responder por WhatsApp', '#0b6b4f') : ''}
${boton(urlPanel, 'Abrir el panel de reservas', config.colorMail)}
<p style="margin:0;color:#4a5a63">Las fechas no se bloquean solas. Se bloquean cuando se confirma la reserva en el panel.</p>`, r.ejemplo);
  const texto = [`${titulo}. Código ${r.codigo}`, r.ejemplo ? `VALORES DE EJEMPLO. ${AVISO_EJEMPLO}` : '', textoEstadia(r, tipo), '', `Nombre: ${r.nombre}`, `Teléfono: ${r.telefono}`, `Mail: ${r.email || 'no lo dejó'}`, extras, r.comentario ? `Comentario: ${r.comentario}` : '', '', `Panel: ${urlPanel}`].filter((l, i) => l || i > 2).join('\n');
  return { asunto: `${r.ejemplo ? '[Ejemplo] ' : ''}${corregida ? 'Datos corregidos de la reserva' : 'Nueva reserva'} ${r.codigo}: ${tipo.nombre}, ${fechaCorta(r.desde)} al ${fechaCorta(r.hasta)}`, html, texto };
}

export function correoHuesped({ config, r, tipo, pago }) {
  const T = (vos, usted) => (config.trato === 'vos' ? vos : usted);
  const pasos = textoPago(pago, r, config.trato);
  const metodos = pago.visible ? pago.metodos.filter((m) => m.activo) : [];
  const condiciones = pago.visible ? [pago.ingreso && `Ingreso: ${pago.ingreso}`, pago.salida && `Salida: ${pago.salida}`, pago.cancelacion && `Cancelación: ${pago.cancelacion}`].filter(Boolean) : [];
  const waTexto = encodeURIComponent(`Hola, les escribo por mi solicitud ${r.codigo}.`);
  const html = marco(config, `${T('Tu', 'Su')} oferta ${r.codigo}`, `
<h1 style="font-size:26px;line-height:1.25;margin:0 0 8px">${T('Tu', 'Su')} estadía en Mar Azul</h1>
<p style="margin:0 0 20px">Recibimos ${T('tu', 'su')} solicitud. El código es <strong>${esc(r.codigo)}</strong>. ${T('Te', 'Le')} vamos a escribir para confirmar la disponibilidad.</p>
${tablaEstadia(r, tipo)}
<h2 style="font-size:20px;margin:0 0 8px">Cómo se paga</h2>
<ol style="margin:0 0 20px;padding-left:24px">${pasos.map((p) => `<li style="margin-bottom:8px">${esc(p)}</li>`).join('')}</ol>
${metodos.length ? `<h2 style="font-size:20px;margin:0 0 8px">Formas de pago</h2><ul style="margin:0 0 20px;padding-left:24px">${metodos.map((m) => `<li style="margin-bottom:8px"><strong>${esc(m.titulo)}.</strong> ${esc(m.detalle)}</li>`).join('')}</ul>` : ''}
${condiciones.length ? `<h2 style="font-size:20px;margin:0 0 8px">Para tener en cuenta</h2><ul style="margin:0 0 20px;padding-left:24px">${condiciones.map((c) => `<li style="margin-bottom:8px">${esc(c)}</li>`).join('')}</ul>` : ''}
${boton(`https://wa.me/${config.whatsapp}?text=${waTexto}`, 'Escribirnos por WhatsApp', '#0b6b4f')}
<p style="margin:0;color:#4a5a63">Por ${T('tu', 'su')} seguridad, ${T('pagá', 'pague')} solo a los datos que ${T('te', 'le')} pasemos desde nuestro WhatsApp ${esc(config.whatsappVisible)} o desde ${esc(config.email)}.</p>`, r.ejemplo);
  const texto = [`${config.nombre}`, `Recibimos ${T('tu', 'su')} solicitud. Código ${r.codigo}.`, r.ejemplo ? `VALORES DE EJEMPLO. ${AVISO_EJEMPLO}` : '', '', textoEstadia(r, tipo), '', 'Cómo se paga', ...pasos.map((p, i) => `${i + 1}. ${p}`), ...(metodos.length ? ['', 'Formas de pago', ...metodos.map((m) => `- ${m.titulo}. ${m.detalle}`)] : []), ...(condiciones.length ? ['', ...condiciones] : []), '', `WhatsApp: ${config.whatsappVisible}`].join('\n');
  return { asunto: `${r.ejemplo ? '[Ejemplo] ' : ''}${T('Tu', 'Su')} oferta de ${config.nombre}: ${fechaCorta(r.desde)} al ${fechaCorta(r.hasta)} (${r.codigo})`, html, texto };
}

export function enlaceWhatsapp({ config, r, tipo }) {
  const lineas = [`Hola, quiero reservar en ${config.nombre}.`, '', `Código: ${r.codigo}`, `Alojamiento: ${tipo.nombre}`, `Llegada: ${fechaLarga(r.desde)}`, `Salida: ${fechaLarga(r.hasta)} (${plural(r.noches, 'noche', 'noches')})`, `Personas: ${personasTexto(r)}`, r.total ? `Total: ${pesos(r.total)}${r.ejemplo ? ' (valor de ejemplo)' : ''}` : 'Total: a confirmar', r.senia ? `Seña: ${pesos(r.senia)}` : '', r.mascota ? 'Viajo con mascota.' : '', r.bebe ? 'Necesito accesorios para bebé.' : '', r.comentario ? `Comentario: ${r.comentario}` : '', '', `Nombre: ${r.nombre}`, '', '¿Me confirman la disponibilidad y los datos para el pago?'];
  const texto = lineas.filter((l, i) => l !== '' || lineas[i - 1] !== '').join('\n');
  return `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(texto)}`;
}
