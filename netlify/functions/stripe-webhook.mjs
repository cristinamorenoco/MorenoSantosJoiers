// Recibe los avisos de Stripe. Cuando un pago se completa, descuenta las piezas del stock.
// Necesita STRIPE_SECRET_KEY y STRIPE_WEBHOOK_SECRET (whsec_…) en Netlify.
import Stripe from 'stripe';
import { registrarPedido, respuesta, CP_SIN_ENVIO } from '../lib/tienda.mjs';

export default async (req) => {
  if (req.method !== 'POST') return respuesta(405, { error: 'Método no permitido' });
  const secreto = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secreto || !process.env.STRIPE_SECRET_KEY) return respuesta(500, { error: 'Webhook sin configurar' });

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const cuerpo = await req.text();
  let evento;
  try {
    evento = stripe.webhooks.constructEvent(cuerpo, req.headers.get('stripe-signature'), secreto);
  } catch (err) {
    console.error('Firma de Stripe no válida', err?.message);
    return respuesta(400, { error: 'Firma no válida' });
  }

  const pagado =
    (evento.type === 'checkout.session.completed' && evento.data.object.payment_status === 'paid') ||
    evento.type === 'checkout.session.async_payment_succeeded';

  if (pagado) {
    const sesion = evento.data.object;
    const lineas = String(sesion.metadata?.lineas || '')
      .split(';')
      .filter(Boolean)
      .map((l) => {
        const [ref, , cantidad] = l.split('|');
        return { ref, cantidad: Number.parseInt(cantidad, 10) || 0 };
      });
    const cp = sesion.collected_information?.shipping_details?.address?.postal_code || sesion.shipping_details?.address?.postal_code || '';
    if (CP_SIN_ENVIO.test(cp)) console.warn('REVISAR: pedido con destino fuera de península y Baleares', sesion.id, cp);
    const nuevo = await registrarPedido(sesion.id, lineas);
    console.log(nuevo ? 'Pedido registrado' : 'Pedido ya registrado', sesion.id, sesion.metadata?.lineas);
  }

  return respuesta(200, { recibido: true });
};

export const config = { path: '/api/stripe-webhook' };
