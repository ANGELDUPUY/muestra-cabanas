// Fechas como texto "AAAA-MM-DD". Se opera en UTC para que el huso horario nunca corra un día.
const DIA = 86400000;
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

const aMs = (f) => Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10));
const aTexto = (ms) => new Date(ms).toISOString().slice(0, 10);

export function esFecha(f) {
  return typeof f === 'string' && /^20\d{2}-\d{2}-\d{2}$/.test(f) && aTexto(aMs(f)) === f;
}
export const sumarDias = (f, n) => aTexto(aMs(f) + n * DIA);
export const nochesEntre = (desde, hasta) => Math.round((aMs(hasta) - aMs(desde)) / DIA);

/** Fecha de hoy en Argentina, sin importar dónde esté el servidor. */
export function hoy(ahora = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit' }).format(ahora);
}
/** Noches de la estadía: incluye la de llegada y excluye la de salida. */
export function listaNoches(desde, hasta) {
  const total = nochesEntre(desde, hasta);
  return Array.from({ length: Math.max(0, total) }, (_, i) => sumarDias(desde, i));
}
export function fechaLarga(f) {
  const d = new Date(aMs(f));
  return `${DIAS[d.getUTCDay()]} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
}
export const fechaCorta = (f) => `${f.slice(8, 10)}/${f.slice(5, 7)}/${f.slice(0, 4)}`;
export function fechaHora(iso) {
  return new Intl.DateTimeFormat('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', dateStyle: 'short', timeStyle: 'short', hour12: false }).format(new Date(iso));
}
