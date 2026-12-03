// Utilidades compartidas por las funciones de la tienda: catálogo, stock y envíos.
import catalogo from '../../tienda/catalogo.json';
import { getStore } from '@netlify/blobs';

export { catalogo };

// Opciones de envío que verá el cliente al pagar (importes en euros, IVA incluido).
// Cámbialas aquí cuando decidas las tarifas definitivas.
export const ENVIOS = [
  { nombre: 'Envío asegurado gratis (península y Baleares)', precio: 0, diasMin: 2, diasMax: 5 },
  { nombre: 'Recogida en tienda · Carrer de l\'Escorial, 162 (Gràcia)', precio: 0, diasMin: 1, diasMax: 2 },
];
export const PAISES_ENVIO = ['ES'];
// Stripe solo filtra por país: estos códigos postales (Canarias, Ceuta, Melilla) se avisan al cliente
// y, si llega un pedido con ellos, queda marcado en el registro para revisarlo.
export const CP_SIN_ENVIO = /^(35|38|51|52)/;

export function buscarProducto(ref) {
  return catalogo.productos.find((p) => p.ref === ref) || null;
}

// Las unidades vendidas se guardan en Netlify Blobs, separadas por versión del catálogo.
// Al publicar un catálogo con stock nuevo y otra 'version', el contador vuelve a cero.
const CLAVE_VENDIDOS = () => `vendidos-${catalogo.version}`;

function almacen() {
  return getStore({ name: 'tienda', consistency: 'strong' });
}

export async function leerVendidos() {
  return (await almacen().get(CLAVE_VENDIDOS(), { type: 'json' })) || {};
}

// ---------- Reservas para recoger y pagar en tienda ----------
// Una reserva aparta las piezas durante DIAS_RESERVA días. Pasado ese tiempo, vuelven a estar a la venta.
export const DIAS_RESERVA = 3;
const CLAVE_RESERVAS = () => `reservas-${catalogo.version}`;

export async function leerReservas() {
  const todas = (await almacen().get(CLAVE_RESERVAS(), { type: 'json' })) || {};
  const ahora = Date.now();
  const activas = {};
  for (const [codigo, r] of Object.entries(todas)) {
    if (new Date(r.expira).getTime() > ahora) activas[codigo] = r;
  }
  return activas;
}

export async function crearReserva(datos) {
  const reservas = await leerReservas(); // las caducadas se descartan al guardar
  let codigo;
  do {
    codigo = 'R-' + Math.random().toString(36).slice(2, 7).toUpperCase();
  } while (reservas[codigo]);
  const expira = new Date(Date.now() + DIAS_RESERVA * 24 * 3600 * 1000).toISOString();
  reservas[codigo] = { ...datos, expira, fecha: new Date().toISOString() };
  await almacen().setJSON(CLAVE_RESERVAS(), reservas);
  return { codigo, expira };
}

// Cierra una reserva activa: 'vendida' (la pieza se vendió en tienda) o 'anular' (vuelve a la venta).
export async function cerrarReserva(codigo, accion) {
  const store = almacen();
  const reservas = await leerReservas();
  const r = reservas[codigo];
  if (!r) return null;
  if (accion === 'vendida') {
    const vendidos = await leerVendidos();
    for (const { ref, cantidad } of r.lineas || []) vendidos[ref] = (vendidos[ref] || 0) + cantidad;
    await store.setJSON(CLAVE_VENDIDOS(), vendidos);
  }
  delete reservas[codigo];
  await store.setJSON(CLAVE_RESERVAS(), reservas);
  await store.setJSON(`reserva-cerrada-${codigo}`, { ...r, accion, cerrada: new Date().toISOString() });
  return r;
}

export async function stockDisponible() {
  const [vendidos, reservas] = await Promise.all([leerVendidos(), leerReservas()]);
  const reservado = {};
  for (const r of Object.values(reservas)) {
    for (const { ref, cantidad } of r.lineas || []) reservado[ref] = (reservado[ref] || 0) + cantidad;
  }
  const disponible = {};
  for (const p of catalogo.productos) {
    disponible[p.ref] = Math.max(0, (p.stock || 0) - (vendidos[p.ref] || 0) - (reservado[p.ref] || 0));
  }
  return disponible;
}

// Valida el carrito que llega del navegador contra el catálogo y el stock.
// Devuelve { lineas } o { error, status }.
export async function validarCarrito(carrito) {
  if (!Array.isArray(carrito) || carrito.length === 0) return { status: 400, error: 'El carrito está vacío.' };
  if (carrito.length > 20) return { status: 400, error: 'Demasiados artículos en el carrito.' };
  const lineas = [];
  const porRef = {};
  for (const item of carrito) {
    const p = buscarProducto(String(item?.ref || ''));
    if (!p) return { status: 400, error: 'Una de las piezas ya no está disponible.' };
    const cantidad = Number.parseInt(item.cantidad, 10);
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 10) return { status: 400, error: 'Cantidad no válida.' };
    let talla = '';
    if (p.tallas && p.tallas.length) {
      talla = String(item.talla || '');
      if (!p.tallas.includes(talla)) return { status: 400, error: `Elige una talla para «${p.nombre}».` };
    }
    porRef[p.ref] = (porRef[p.ref] || 0) + cantidad;
    lineas.push({ p, cantidad, talla });
  }
  const disponible = await stockDisponible();
  for (const [ref, cantidad] of Object.entries(porRef)) {
    if (cantidad > (disponible[ref] || 0)) {
      return { status: 409, error: `Lo sentimos, «${buscarProducto(ref).nombre}» ya no tiene unidades suficientes.` };
    }
  }
  return { lineas };
}

// Registra un pedido pagado una sola vez (Stripe puede reenviar el mismo aviso).
export async function registrarPedido(pedidoId, lineas) {
  const store = almacen();
  if (await store.get(`pedido-${pedidoId}`)) return false;
  const vendidos = await leerVendidos();
  for (const { ref, cantidad } of lineas) {
    vendidos[ref] = (vendidos[ref] || 0) + cantidad;
  }
  await store.setJSON(CLAVE_VENDIDOS(), vendidos);
  await store.setJSON(`pedido-${pedidoId}`, { lineas, fecha: new Date().toISOString() });
  return true;
}

export const respuesta = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
