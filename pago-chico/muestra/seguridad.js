
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const huella = (s) => createHash('sha256').update(s).digest('hex');
export const azar = (n = 32) => randomBytes(n).toString('base64url');

export function cifrarClave(clave) {
  const sal = randomBytes(16).toString('hex');
  return { sal, hash: scryptSync(clave, sal, 64).toString('hex') };
}
export function claveCorrecta(clave, guardada) {
  if (!guardada) return false;
  return timingSafeEqual(scryptSync(String(clave), guardada.sal, 64), Buffer.from(guardada.hash, 'hex'));
}

/** Límite de intentos por visitante dentro de una ventana de tiempo. */
export function limitador(maximo, ventanaMs) {
  const registro = new Map();
  return (quien) => {
    const ahora = Date.now();
    if (registro.size > 5000) for (const [k, v] of registro) if (v.vence < ahora) registro.delete(k);
    const r = registro.get(quien);
    if (!r || r.vence < ahora) { registro.set(quien, { n: 1, vence: ahora + ventanaMs }); return true; }
    r.n += 1;
    return r.n <= maximo;
  };
}

const limpiar = (s, max) => String(s ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

/** Revisa los datos de contacto. Devuelve { errores } por campo o { datos } limpios. */
export function validarContacto(c, trato) {
  const T = (vos, usted) => (trato === 'vos' ? vos : usted);
  const errores = {};
  const nombre = limpiar(c.nombre, 80), email = limpiar(c.email, 120).toLowerCase(), telefono = limpiar(c.telefono, 40);
  const comentario = String(c.comentario ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ').trim().slice(0, 800);
  const canal = c.canal === 'mail' ? 'mail' : 'whatsapp';
  if (nombre.length < 2 || !/\p{L}/u.test(nombre) || /https?:|www\.|[<>@]/i.test(nombre)) errores.nombre = T('Escribí tu nombre y apellido.', 'Escriba su nombre y apellido.');
  const digitos = telefono.replace(/\D/g, '');
  if (digitos.length < 8 || digitos.length > 15) errores.telefono = T('Escribí tu teléfono con código de área. Por ejemplo: 11 5555 1234.', 'Escriba su teléfono con código de área. Por ejemplo: 11 5555 1234.');
  const mailValido = /^[^\s@,;<>()"']+@[^\s@,;<>()"'.]+(\.[^\s@,;<>()"'.]+)+$/.test(email);
  if (canal === 'mail' && !email) errores.email = T('Para enviarte la oferta por mail necesitamos tu dirección.', 'Para enviarle la oferta por mail necesitamos su dirección.');
  else if (email && !mailValido) errores.email = T('Revisá la dirección de mail. Por ejemplo: nombre@gmail.com.', 'Revise la dirección de mail. Por ejemplo: nombre@gmail.com.');
  return Object.keys(errores).length ? { errores } : { datos: { nombre, telefono, email, comentario, canal, mascota: c.mascota === true, bebe: c.bebe === true } };
}

/** Teléfono argentino escrito de cualquier forma, llevado al formato de wa.me. Si no se reconoce, devuelve null. */
export function numeroWhatsapp(telefono) {
  let d = telefono.replace(/\D/g, '').replace(/^00/, '');
  if (telefono.trim().startsWith('+') && !d.startsWith('54')) return d;
  if (d.startsWith('54')) d = d.slice(2);
  if (d.startsWith('9') && d.length === 11) d = d.slice(1);
  d = d.replace(/^0/, '');
  if (d.length === 12) for (const n of [2, 3, 4]) if (d.slice(n, n + 2) === '15') { d = d.slice(0, n) + d.slice(n + 2); break; }
  return d.length === 10 ? '549' + d : null;
}
