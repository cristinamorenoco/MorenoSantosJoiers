// Devuelve las unidades disponibles de cada pieza: { "REF": 2, … }
import { stockDisponible, respuesta } from '../lib/tienda.mjs';

export default async () => {
  try {
    const r = respuesta(200, await stockDisponible());
    r.headers.set('Cache-Control', 'no-store');
    return r;
  } catch (err) {
    console.error('Error leyendo el stock', err?.message);
    return respuesta(503, { error: 'Stock no disponible' });
  }
};

export const config = { path: '/api/stock' };
