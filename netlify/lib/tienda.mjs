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

export async function stockDisponible() {
  const vendidos = await leerVendidos();
  const disponible = {};
  for (const p of catalogo.productos) {
    disponible[p.ref] = Math.max(0, (p.stock || 0) - (vendidos[p.ref] || 0));
  }
  return disponible;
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
