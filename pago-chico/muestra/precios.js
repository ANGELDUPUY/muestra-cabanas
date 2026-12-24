import { esFecha, hoy, listaNoches, nochesEntre, sumarDias } from './fechas.js';

export const MAX_NOCHES = 60;
export const MESES_ADELANTE = 18;

export const pesos = (n) => '$ ' + Math.round(n).toLocaleString('es-AR', { maximumFractionDigits: 0 });
export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

/** Última fecha de salida que se puede pedir. */
export const fechaTope = (desdeHoy = hoy()) => sumarDias(desdeHoy, Math.round(MESES_ADELANTE * 30.5));

/** Revisa fechas y personas. Devuelve { ok, error?, pedido? } con mensajes para el huésped. */
export function validarPedido(datos, trato, desdeHoy = hoy()) {
  const T = (vos, usted) => (trato === 'vos' ? vos : usted);
  const { desde, hasta } = datos;
  if (!esFecha(desde) || !esFecha(hasta)) return { ok: false, error: T('Elegí el día de llegada y el día de salida.', 'Elija el día de llegada y el día de salida.') };
  if (desde < desdeHoy) return { ok: false, error: 'El día de llegada ya pasó.' };
  const noches = nochesEntre(desde, hasta);
  if (noches < 1) return { ok: false, error: 'La salida tiene que ser después de la llegada.' };
  if (noches > MAX_NOCHES) return { ok: false, error: `Para estadías de más de ${MAX_NOCHES} noches, ${T('escribinos', 'escríbanos')} por WhatsApp.` };
  if (hasta > fechaTope(desdeHoy)) return { ok: false, error: `Todavía no tomamos reservas para esa fecha. ${T('Escribinos', 'Escríbanos')} por WhatsApp.` };
  const adultos = Number(datos.adultos), menores = Number(datos.menores ?? 0);
  if (!Number.isInteger(adultos) || adultos < 1 || adultos > 20) return { ok: false, error: 'Tiene que viajar al menos un adulto.' };
  if (!Number.isInteger(menores) || menores < 0 || menores > 20) return { ok: false, error: T('Revisá la cantidad de menores.', 'Revise la cantidad de menores.') };
  return { ok: true, pedido: { desde, hasta, noches, adultos, menores, personas: adultos + menores } };
}

/** Temporada que corresponde a una noche. Si dos se superponen, gana la más corta (la más específica). */
export function temporadaDe(noche, tarifas) {
  const candidatas = tarifas.temporadas.filter((t) => t.desde <= noche && noche <= t.hasta);
  candidatas.sort((a, b) => nochesEntre(a.desde, a.hasta) - nochesEntre(b.desde, b.hasta));
  return candidatas[0] ?? { id: 'base', nombre: tarifas.base.nombre, minNoches: tarifas.base.minNoches };
}

/** Suma noche por noche. total es null si falta cargar algún precio. */
export function calcularEstadia(tipoId, pedido, tarifas) {
  const grupos = [];
  let total = 0, minNoches = 1;
  for (const noche of listaNoches(pedido.desde, pedido.hasta)) {
    const t = temporadaDe(noche, tarifas);
    const precio = tarifas.precios?.[tipoId]?.[t.id];
    minNoches = Math.max(minNoches, t.minNoches || 1);
    if (!Number.isFinite(precio) || precio <= 0) return { total: null, detalle: [], minNoches };
    total += precio;
    const ultimo = grupos.at(-1);
    if (ultimo && ultimo.temporada === t.nombre && ultimo.precio === precio) ultimo.noches += 1;
    else grupos.push({ temporada: t.nombre, noches: 1, precio });
  }
  return { total, detalle: grupos, minNoches };
}

/** Cuántas unidades de un tipo están tomadas en la noche más ocupada del período. */
export function maximoOcupado(ocupaciones, desde, hasta) {
  let maximo = 0;
  for (const noche of listaNoches(desde, hasta)) {
    const n = ocupaciones.reduce((s, o) => s + (o.desde <= noche && noche < o.hasta ? o.unidades : 0), 0);
    maximo = Math.max(maximo, n);
  }
  return maximo;
}

export function cotizar({ tipos, tarifas, pago, pedido, ocupacionesDe, mostrarPrecios }) {
  const opciones = tipos.map((tipo) => {
    const cabe = pedido.personas <= tipo.capacidad;
    const cantidad = tarifas.cantidades?.[tipo.id] ?? 1;
    const libre = maximoOcupado(ocupacionesDe(tipo.id), pedido.desde, pedido.hasta) < cantidad;
    const { total, detalle, minNoches } = calcularEstadia(tipo.id, pedido, tarifas);
    const cumpleMinimo = pedido.noches >= minNoches;
    const visible = mostrarPrecios && total !== null;
    return {
      tipo: tipo.id, cabe, libre, cumpleMinimo, minNoches, elegible: cabe && libre && cumpleMinimo,
      total: visible ? total : null,
      detalle: visible ? detalle : [],
      senia: visible && pago.confirmadoOEjemplo ? Math.round((total * pago.seniaPorcentaje) / 100) : null,
    };
  });
  const orden = (o) => (o.elegible ? 0 : 1);
  opciones.sort((a, b) => orden(a) - orden(b) || (a.total ?? Infinity) - (b.total ?? Infinity));
  return opciones;
}
