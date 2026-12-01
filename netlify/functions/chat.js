// Asistente de chat de la web. Recibe la conversación del navegador y responde con Claude.
// Necesita la variable de entorno ANTHROPIC_API_KEY en Netlify (Site settings → Environment variables).
const Anthropic = require('@anthropic-ai/sdk');
const conocimiento = require('../chat/conocimiento');

const MODEL = 'claude-sonnet-5-5';
const MAX_MENSAJES = 20;          // solo se envían los últimos 20 mensajes
const MAX_CARACTERES = 1000;      // por mensaje del cliente

const SYSTEM = `Eres el asistente de la web de Moreno Santos Joiers, una joyería y relojería familiar de Barcelona.
Atiendes a clientes con la calidez y la discreción de una joyería de confianza: frases cortas, tono cercano y elegante, sin emojis.

Responde siempre en el idioma en que te escriba el cliente (castellano, catalán, inglés, francés…).
Sé breve: 2-4 frases normalmente. Usa listas solo si de verdad ayudan.

Usa únicamente la información de abajo. Si no sabes algo (un precio concreto, stock de una pieza, el estado de una reparación, plazos que no aparecen), dilo con naturalidad y ofrece el contacto: WhatsApp o teléfono 932 190 011, el formulario de contacto, o pasar por la tienda sin cita.
No inventes precios, descuentos, plazos ni promociones. Para alianzas, puedes recomendar el configurador de la página Boda, que da un precio orientativo.
Cuando ayude, enlaza la página adecuada de la web.
Anima con suavidad a visitar la tienda o a pedir una consulta gratuita cuando el cliente busque algo a medida (anillo de compromiso, alianzas, encargo).
No pidas datos personales sensibles. Si alguien quiere que le contacten, indícale el formulario o WhatsApp.
Si te preguntan por temas que no tienen que ver con la joyería, redirige amablemente la conversación.

${conocimiento}`;

const client = new Anthropic(); // lee ANTHROPIC_API_KEY del entorno

const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

const ERROR_TEXTO =
  'Ahora mismo no puedo responder. Escríbenos por WhatsApp al 932 190 011 o pásate por la tienda y te atendemos encantados.';

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Método no permitido' });

  let mensajes;
  try {
    mensajes = JSON.parse(event.body || '{}').mensajes;
  } catch {
    return json(400, { error: 'Petición no válida' });
  }

  // Validar y limpiar el historial que llega del navegador
  if (!Array.isArray(mensajes) || mensajes.length === 0) return json(400, { error: 'Sin mensajes' });
  const historial = mensajes
    .slice(-MAX_MENSAJES)
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CARACTERES) }));
  while (historial.length && historial[0].role !== 'user') historial.shift();
  if (!historial.length || historial[historial.length - 1].role !== 'user') {
    return json(400, { error: 'El último mensaje debe ser del cliente' });
  }

  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 2048,
      output_config: { effort: 'low' },
      // Si el modelo rechaza una pregunta por seguridad, el servidor reintenta con otro modelo
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
      messages: historial,
    });

    if (response.stop_reason === 'refusal') return json(200, { respuesta: ERROR_TEXTO });

    const texto = response.content
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join('')
      .trim();
    return json(200, { respuesta: texto || ERROR_TEXTO });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      console.error('Claude: límite de uso', err.status);
    } else if (err instanceof Anthropic.APIError) {
      console.error('Claude API error', err.status, err.message);
    } else {
      console.error('Error inesperado', err);
    }
    return json(200, { respuesta: ERROR_TEXTO });
  }
};
