/* Asistente de chat de Moreno Santos.
   Se añade a cualquier página con: <script src="/chat-widget.js" defer></script>
   Habla con la función /.netlify/functions/chat */
(function () {
  if (window.__msChat) return;
  window.__msChat = true;

  var ENDPOINT = '/.netlify/functions/chat';
  var CLAVE = 'ms-chat';
  var SALUDO = 'Hola, soy el asistente de Moreno Santos. ¿En qué te puedo ayudar? Alianzas, encargos, reparaciones, horarios…';

  var css = '' +
    '.msc-btn{position:fixed;right:24px;bottom:24px;z-index:9000;display:flex;align-items:center;gap:.6rem;background:var(--ink,#1A1520);color:#fff;border:none;border-radius:999px;padding:.85rem 1.3rem;font-family:Jost,sans-serif;font-size:.68rem;letter-spacing:.18em;text-transform:uppercase;cursor:pointer;box-shadow:0 8px 28px rgba(26,21,32,.22);transition:background .25s,transform .25s}' +
    '.msc-btn:hover{background:var(--lilac,#B48FC8);transform:translateY(-2px)}' +
    '.msc-btn svg{width:16px;height:16px;flex-shrink:0}' +
    '.msc-panel{position:fixed;right:24px;bottom:24px;z-index:9001;width:370px;max-width:calc(100vw - 32px);height:540px;max-height:calc(100vh - 48px);background:var(--white,#fff);border:1px solid var(--border,rgba(180,143,200,.2));box-shadow:0 20px 60px rgba(26,21,32,.18);display:none;flex-direction:column;font-family:Jost,sans-serif;color:var(--ink,#1A1520)}' +
    '.msc-panel.open{display:flex}' +
    '.msc-head{display:flex;align-items:center;justify-content:space-between;padding:1.1rem 1.3rem;border-bottom:1px solid var(--border,rgba(180,143,200,.2));background:var(--lilac-mist,#F7F2FC)}' +
    '.msc-title{font-family:"Cormorant Garamond",serif;font-size:1.35rem;font-weight:400;line-height:1.1}' +
    '.msc-sub{font-size:.6rem;letter-spacing:.16em;text-transform:uppercase;color:var(--ink-light,#9A8FA5);margin-top:.25rem}' +
    '.msc-close{background:none;border:none;font-size:1.4rem;line-height:1;cursor:pointer;color:var(--ink-light,#9A8FA5);padding:.2rem .4rem}' +
    '.msc-close:hover{color:var(--ink,#1A1520)}' +
    '.msc-body{flex:1;overflow-y:auto;padding:1.2rem 1.1rem;display:flex;flex-direction:column;gap:.7rem}' +
    '.msc-msg{max-width:85%;padding:.7rem .95rem;font-size:.82rem;line-height:1.65;font-weight:300;white-space:pre-wrap;word-wrap:break-word}' +
    '.msc-msg a{color:var(--lilac,#B48FC8);text-decoration:underline}' +
    '.msc-bot{align-self:flex-start;background:var(--lilac-mist,#F7F2FC);border:1px solid var(--border,rgba(180,143,200,.2))}' +
    '.msc-user{align-self:flex-end;background:var(--ink,#1A1520);color:#fff}' +
    '.msc-typing{align-self:flex-start;font-size:.75rem;color:var(--ink-light,#9A8FA5);font-style:italic;padding:0 .3rem}' +
    '.msc-form{display:flex;border-top:1px solid var(--border,rgba(180,143,200,.2))}' +
    '.msc-input{flex:1;border:none;padding:1rem 1.1rem;font-family:Jost,sans-serif;font-size:.85rem;font-weight:300;color:var(--ink,#1A1520);background:transparent;resize:none;outline:none;max-height:120px}' +
    '.msc-send{background:var(--lilac,#B48FC8);color:#fff;border:none;padding:0 1.2rem;font-family:Jost,sans-serif;font-size:.62rem;letter-spacing:.18em;text-transform:uppercase;cursor:pointer;transition:background .25s}' +
    '.msc-send:hover{background:var(--ink,#1A1520)}' +
    '.msc-send:disabled{opacity:.5;cursor:default}' +
    '.msc-foot{font-size:.58rem;line-height:1.5;color:var(--ink-light,#9A8FA5);padding:.55rem 1.1rem .7rem;border-top:1px solid var(--border,rgba(180,143,200,.2))}' +
    '.msc-foot a{color:inherit}' +
    '@media(max-width:600px){.msc-btn{right:16px;bottom:16px;padding:.8rem 1.1rem}.msc-panel{right:16px;left:16px;bottom:16px;width:auto;max-width:none;height:calc(100vh - 32px);height:calc(100dvh - 32px)}}';

  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var icono = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>';

  var btn = document.createElement('button');
  btn.className = 'msc-btn';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Abrir el chat');
  btn.innerHTML = icono + '<span>¿Te ayudamos?</span>';

  var panel = document.createElement('div');
  panel.className = 'msc-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Chat con Moreno Santos');
  panel.innerHTML =
    '<div class="msc-head"><div><div class="msc-title">Moreno Santos</div><div class="msc-sub">Asistente virtual</div></div>' +
    '<button class="msc-close" type="button" aria-label="Cerrar el chat">×</button></div>' +
    '<div class="msc-body" aria-live="polite"></div>' +
    '<form class="msc-form"><textarea class="msc-input" rows="1" maxlength="1000" placeholder="Escribe tu pregunta…" aria-label="Tu mensaje"></textarea>' +
    '<button class="msc-send" type="submit">Enviar</button></form>' +
    '<div class="msc-foot">Respuestas generadas con IA; pueden contener errores. No compartas datos sensibles. ' +
    'Para atención personal: <a href="https://wa.me/34932190011" target="_blank" rel="noopener">WhatsApp</a> · <a href="/privacidad.html">Privacidad</a></div>';

  document.body.appendChild(btn);
  document.body.appendChild(panel);

  var body = panel.querySelector('.msc-body');
  var form = panel.querySelector('.msc-form');
  var input = panel.querySelector('.msc-input');
  var send = panel.querySelector('.msc-send');

  // La conversación se guarda solo en esta pestaña del navegador
  var mensajes = [];
  try { mensajes = JSON.parse(sessionStorage.getItem(CLAVE)) || []; } catch (e) { mensajes = []; }
  function guardar() { try { sessionStorage.setItem(CLAVE, JSON.stringify(mensajes.slice(-30))); } catch (e) {} }

  function escapar(t) {
    return t.replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function formatear(t) {
    var h = escapar(t);
    h = h.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    h = h.replace(/(https?:\/\/[^\s<)]+[^\s<).,;:!?])/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
    return h;
  }
  function pintar(role, texto) {
    var d = document.createElement('div');
    d.className = 'msc-msg ' + (role === 'user' ? 'msc-user' : 'msc-bot');
    d.innerHTML = formatear(texto);
    body.appendChild(d);
    body.scrollTop = body.scrollHeight;
  }

  pintar('assistant', SALUDO);
  mensajes.forEach(function (m) { pintar(m.role, m.content); });

  function abrir() { panel.classList.add('open'); btn.style.display = 'none'; input.focus(); }
  function cerrar() { panel.classList.remove('open'); btn.style.display = ''; }
  btn.addEventListener('click', abrir);
  panel.querySelector('.msc-close').addEventListener('click', cerrar);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('open')) cerrar(); });

  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit')); }
  });

  var ocupado = false;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var texto = input.value.trim();
    if (!texto || ocupado) return;
    ocupado = true; send.disabled = true;
    input.value = '';
    mensajes.push({ role: 'user', content: texto });
    pintar('user', texto);
    guardar();

    var escribiendo = document.createElement('div');
    escribiendo.className = 'msc-typing';
    escribiendo.textContent = 'Escribiendo…';
    body.appendChild(escribiendo);
    body.scrollTop = body.scrollHeight;

    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mensajes: mensajes })
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var resp = (data && data.respuesta) || 'Ahora mismo no puedo responder. Escríbenos por WhatsApp al 932 190 011.';
        mensajes.push({ role: 'assistant', content: resp });
        pintar('assistant', resp);
        guardar();
        if (window.dataLayer) window.dataLayer.push({ event: 'chat_mensaje' });
      })
      .catch(function () {
        mensajes.pop(); guardar();
        pintar('assistant', 'No se ha podido enviar. Revisa tu conexión o escríbenos por WhatsApp al 932 190 011.');
      })
      .then(function () {
        escribiendo.remove();
        ocupado = false; send.disabled = false; input.focus();
      });
  });
})();
