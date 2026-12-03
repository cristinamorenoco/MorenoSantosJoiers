// Panel privado de la tienda: ver reservas y stock, marcar reservas como vendidas o anularlas.
// Necesita ADMIN_PASSWORD en Netlify (una contraseña larga, solo para ti).
import { timingSafeEqual, createHash } from 'node:crypto';
import { catalogo, leerReservas, cerrarReserva, stockDisponible, leerVendidos, respuesta } from '../lib/tienda.mjs';

function autorizado(req) {
  const clave = process.env.ADMIN_PASSWORD || '';
  const enviada = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (clave.length < 10 || !enviada) return false;
  const a = createHash('sha256').update(clave).digest();
  const b = createHash('sha256').update(enviada).digest();
  return timingSafeEqual(a, b);
}

export default async (req) => {
  if (!process.env.ADMIN_PASSWORD) return respuesta(503, { error: 'Falta configurar ADMIN_PASSWORD en Netlify.' });
  if (!autorizado(req)) {
    await new Promise((r) => setTimeout(r, 1500)); // frena los intentos de adivinar la contraseña
    return respuesta(401, { error: 'Contraseña incorrecta.' });
  }

  if (req.method === 'POST') {
    let datos;
    try { datos = await req.json(); } catch { return respuesta(400, { error: 'Petición no válida' }); }
    if (!['vendida', 'anular'].includes(datos.accion)) return respuesta(400, { error: 'Acción no válida' });
    const r = await cerrarReserva(String(datos.codigo || ''), datos.accion);
    if (!r) return respuesta(404, { error: 'Esa reserva ya no está activa (puede haber caducado).' });
    console.log('Reserva', datos.codigo, datos.accion);
  } else if (req.method !== 'GET') {
    return respuesta(405, { error: 'Método no permitido' });
  }

  const [reservas, disponible, vendidos] = await Promise.all([leerReservas(), stockDisponible(), leerVendidos()]);
  const r = respuesta(200, {
    modoPrueba: !!catalogo.modoPrueba,
    reservas: Object.entries(reservas)
      .map(([codigo, x]) => ({ codigo, ...x }))
      .sort((a, b) => a.expira.localeCompare(b.expira)),
    stock: catalogo.productos.map((p) => ({
      ref: p.ref, nombre: p.nombre, inicial: p.stock, vendidas: vendidos[p.ref] || 0, disponibles: disponible[p.ref],
    })),
  });
  r.headers.set('Cache-Control', 'no-store');
  return r;
};

export const config = { path: '/api/admin' };
