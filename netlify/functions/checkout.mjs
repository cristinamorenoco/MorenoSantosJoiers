// Crea la sesión de pago de Stripe a partir del carrito.
// Los precios se toman SIEMPRE del catálogo del servidor, nunca del navegador.
// Necesita STRIPE_SECRET_KEY en Netlify (sk_test_… para pruebas, sk_live_… para vender).
import Stripe from 'stripe';
import { catalogo, buscarProducto, stockDisponible, ENVIOS, PAISES_ENVIO, respuesta } from '../lib/tienda.mjs';

const MAX_LINEAS = 20;

export default async (req) => {
  if (req.method !== 'POST') return respuesta(405, { error: 'Método no permitido' });
  if (!process.env.STRIPE_SECRET_KEY) return respuesta(500, { error: 'La tienda aún no está configurada.' });
  // Seguro: mientras el catálogo esté en modo prueba, nunca se cobra dinero real
  if (catalogo.modoPrueba && !process.env.STRIPE_SECRET_KEY.startsWith('sk_test_')) {
    console.error('Modo prueba activo: usa una clave sk_test_ de Stripe');
    return respuesta(503, { error: 'La tienda está en pruebas y no acepta pagos reales.' });
  }

  let carrito;
  try {
    carrito = (await req.json()).carrito;
  } catch {
    return respuesta(400, { error: 'Petición no válida' });
  }
  if (!Array.isArray(carrito) || carrito.length === 0) return respuesta(400, { error: 'El carrito está vacío.' });
  if (carrito.length > MAX_LINEAS) return respuesta(400, { error: 'Demasiados artículos en el carrito.' });

  // Validar cada línea contra el catálogo
  const lineas = [];
  const porRef = {};
  for (const item of carrito) {
    const p = buscarProducto(String(item?.ref || ''));
    if (!p) return respuesta(400, { error: 'Una de las piezas ya no está disponible.' });
    const cantidad = Number.parseInt(item.cantidad, 10);
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 10) return respuesta(400, { error: 'Cantidad no válida.' });
    let talla = '';
    if (p.tallas && p.tallas.length) {
      talla = String(item.talla || '');
      if (!p.tallas.includes(talla)) return respuesta(400, { error: `Elige una talla para «${p.nombre}».` });
    }
    porRef[p.ref] = (porRef[p.ref] || 0) + cantidad;
    lineas.push({ p, cantidad, talla });
  }

  // Comprobar stock
  const disponible = await stockDisponible();
  for (const [ref, cantidad] of Object.entries(porRef)) {
    if (cantidad > (disponible[ref] || 0)) {
      const p = buscarProducto(ref);
      return respuesta(409, { error: `Lo sentimos, «${p.nombre}» ya no tiene unidades suficientes.` });
    }
  }

  const origen = new URL(req.url).origin;
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

  try {
    const sesion = await stripe.checkout.sessions.create({
      mode: 'payment',
      locale: 'es',
      line_items: lineas.map(({ p, cantidad, talla }) => ({
        quantity: cantidad,
        price_data: {
          currency: 'eur',
          unit_amount: Math.round(p.precio * 100),
          product_data: {
            name: talla ? `${p.nombre} · Talla ${talla}` : p.nombre,
            description: [p.material, p.piedras].filter(Boolean).join(' · ') || undefined,
            images: (p.fotos || []).slice(0, 1).map((f) => new URL(f, origen).href),
            metadata: { ref: p.ref, talla },
          },
        },
      })),
      shipping_address_collection: { allowed_countries: PAISES_ENVIO },
      shipping_options: ENVIOS.map((e) => ({
        shipping_rate_data: {
          type: 'fixed_amount',
          display_name: e.nombre,
          fixed_amount: { amount: Math.round(e.precio * 100), currency: 'eur' },
          delivery_estimate: {
            minimum: { unit: 'business_day', value: e.diasMin },
            maximum: { unit: 'business_day', value: e.diasMax },
          },
        },
      })),
      phone_number_collection: { enabled: true },
      custom_text: {
        shipping_address: { message: 'Enviamos a España peninsular e Islas Baleares. Por ahora no enviamos a Canarias, Ceuta ni Melilla.' },
        submit: { message: `Al pagar aceptas nuestras condiciones de venta (${origen}/terminos.html#venta). Tienes 15 días para devolver tu pieza sin usar.` },
      },
      metadata: {
        // ref|talla|cantidad; … — lo usa el aviso de Stripe para descontar el stock
        lineas: lineas.map(({ p, cantidad, talla }) => `${p.ref}|${talla}|${cantidad}`).join(';'),
      },
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
      success_url: `${origen}/gracias.html?pedido={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origen}/tienda.html?carrito=1`,
    });
    return respuesta(200, { url: sesion.url });
  } catch (err) {
    console.error('Stripe error', err?.type, err?.message);
    return respuesta(502, { error: 'No se ha podido iniciar el pago. Inténtalo de nuevo en unos minutos.' });
  }
};

export const config = { path: '/api/checkout' };
