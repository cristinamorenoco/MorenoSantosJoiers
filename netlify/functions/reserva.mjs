// Reserva para recoger y pagar en tienda: aparta las piezas unos días, sin pago online.
import { validarCarrito, crearReserva, DIAS_RESERVA, respuesta } from '../lib/tienda.mjs';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default async (req) => {
  if (req.method !== 'POST') return respuesta(405, { error: 'Método no permitido' });

  let datos;
  try {
    datos = await req.json();
  } catch {
    return respuesta(400, { error: 'Petición no válida' });
  }

  const nombre = String(datos.nombre || '').trim().slice(0, 100);
  const email = String(datos.email || '').trim().slice(0, 150);
  const telefono = String(datos.telefono || '').trim().slice(0, 30);
  if (!nombre) return respuesta(400, { error: 'Escribe tu nombre.' });
  if (!EMAIL.test(email)) return respuesta(400, { error: 'Revisa tu email.' });
  if (telefono.replace(/\D/g, '').length < 9) return respuesta(400, { error: 'Revisa tu teléfono.' });
  if (datos.acepto !== true) return respuesta(400, { error: 'Debes aceptar la política de privacidad.' });

  const validado = await validarCarrito(datos.carrito);
  if (validado.error) return respuesta(validado.status, { error: validado.error });

  const lineas = validado.lineas.map(({ p, cantidad, talla }) => ({
    ref: p.ref, nombre: p.nombre, talla, cantidad, precio: p.precio,
  }));
  const total = lineas.reduce((s, l) => s + l.precio * l.cantidad, 0);
  const { codigo, expira } = await crearReserva({ nombre, email, telefono, lineas, total });
  console.log('Reserva creada', codigo, lineas.map((l) => `${l.ref} x${l.cantidad}`).join(', '));

  return respuesta(200, { codigo, expira, dias: DIAS_RESERVA, lineas, total });
};

export const config = { path: '/api/reserva' };
