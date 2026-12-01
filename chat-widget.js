/* Asistente de chat de Moreno Santos (gratuito, sin IA ni servidor).
   Responde con botones y palabras clave; lo que no sabe lo pasa a WhatsApp.
   Se añade a cualquier página con: <script src="/chat-widget.js" defer></script>

   PARA CAMBIAR LAS RESPUESTAS: edita la lista TEMAS de abajo.
   Cada tema tiene: el texto del botón, palabras clave (sin acentos, en minúscula)
   y la respuesta en castellano (es), catalán (ca) e inglés (en). */
(function () {
  if (window.__msChat) return;
  window.__msChat = true;

  var WHATSAPP = '34932190011';

  var TEMAS = [
    {
      id: 'horario',
      boton: { es: 'Horario y dirección', ca: 'Horari i adreça', en: 'Opening hours & address' },
      claves: ['horario', ' hora', 'abierto', 'abris', 'abren', 'cierra', 'direccion', 'donde', 'ubicacion', 'llegar', ' cita', 'sabado', 'domingo',
               'horari', 'obert', 'obriu', 'adreca', 'on sou', 'dissabte', 'diumenge',
               'hours', 'open', 'opening', 'address', 'where', 'location', 'appointment', 'saturday', 'sunday'],
      es: 'Estamos en Carrer de l\'Escorial, 162, Local 2 (Gràcia, 08024 Barcelona).\nLunes a viernes: 10:00–14:00 y 16:30–19:30\nSábado: 10:00–13:30\nNo hace falta cita: puedes venir cuando quieras.\nCómo llegar: https://maps.google.com/?q=Carrer+de+l%27Escorial+162+Barcelona',
      ca: 'Som al Carrer de l\'Escorial, 162, Local 2 (Gràcia, 08024 Barcelona).\nDilluns a divendres: 10:00–14:00 i 16:30–19:30\nDissabte: 10:00–13:30\nNo cal cita: pots venir quan vulguis.\nCom arribar-hi: https://maps.google.com/?q=Carrer+de+l%27Escorial+162+Barcelona',
      en: 'We are at Carrer de l\'Escorial, 162, Local 2 (Gràcia, 08024 Barcelona).\nMonday to Friday: 10:00–14:00 and 16:30–19:30\nSaturday: 10:00–13:30\nNo appointment needed: just drop by.\nDirections: https://maps.google.com/?q=Carrer+de+l%27Escorial+162+Barcelona'
    },
    {
      id: 'boda',
      boton: { es: 'Alianzas y compromiso', ca: 'Aliances i compromís', en: 'Wedding & engagement rings' },
      claves: ['alianza', 'boda', 'compromiso', 'pedida', 'solitario', 'casar', 'anillo de',
               'alianca', 'casament', 'compromis', 'anell',
               'wedding', 'engagement', 'propose', 'proposal', 'solitaire', 'band'],
      es: 'Hacemos anillos de compromiso y alianzas a medida, en oro de 18 kt (las alianzas también en 9 kt).\nEn la página Boda tienes un configurador de alianzas que te da un precio orientativo al momento: https://morenosantosjoiers.es/boda.html\nPara un anillo de compromiso, cuéntanos tu idea y tu presupuesto; la primera consulta es gratuita.',
      ca: 'Fem anells de compromís i aliances a mida, en or de 18 kt (les aliances també en 9 kt).\nA la pàgina Boda tens un configurador d\'aliances amb preu orientatiu al moment: https://morenosantosjoiers.es/boda.html\nPer a un anell de compromís, explica\'ns la teva idea i el pressupost; la primera consulta és gratuïta.',
      en: 'We make bespoke engagement rings and wedding bands in 18 kt gold (wedding bands also in 9 kt).\nOur Wedding page has a ring configurator with an instant guide price: https://morenosantosjoiers.es/boda.html\nFor an engagement ring, tell us your idea and budget; the first consultation is free.'
    },
    {
      id: 'encargo',
      boton: { es: 'Joya a medida', ca: 'Joia a mida', en: 'Bespoke jewellery' },
      claves: ['medida', 'encargo', 'personalizad', 'disenar', 'diseno', 'boceto', 'unica', 'presupuesto',
               'mida', 'encarrec', 'dissenyar', 'disseny', 'pressupost',
               'bespoke', 'custom', 'design', 'made to order', 'quote', 'budget'],
      es: 'Así funciona un encargo:\n1. Primera consulta, gratuita y sin compromiso.\n2. Te preparamos 2 o 3 bocetos en 5–7 días laborables.\n3. Elaboración artesanal en 3–6 semanas, con fotos del proceso.\n4. Entrega en el atelier, o envío.\nPuedes pedir presupuesto aquí: https://morenosantosjoiers.es/atelier.html',
      ca: 'Així funciona un encàrrec:\n1. Primera consulta, gratuïta i sense compromís.\n2. Et preparem 2 o 3 esbossos en 5–7 dies laborables.\n3. Elaboració artesanal en 3–6 setmanes, amb fotos del procés.\n4. Lliurament a l\'atelier, o enviament.\nPots demanar pressupost aquí: https://morenosantosjoiers.es/atelier.html',
      en: 'How a bespoke order works:\n1. A free, no-obligation first consultation.\n2. We prepare 2 or 3 sketches within 5–7 working days.\n3. Handcrafted in 3–6 weeks, with photos of the process.\n4. Collection at our atelier, or shipping.\nRequest a quote here: https://morenosantosjoiers.es/atelier.html'
    },
    {
      id: 'taller',
      boton: { es: 'Reparaciones y relojes', ca: 'Reparacions i rellotges', en: 'Repairs & watches' },
      claves: ['repar', 'arregl', 'restaur', ' rot', 'soldar', 'pila', 'bateria', 'reloj', 'correa', 'cristal', 'talla', 'agrandar', 'achicar', 'rodio', 'limpi',
               'rellotge', 'espatlla', 'trencat', 'neteja',
               'repair', 'fix', 'broken', 'battery', 'watch', 'strap', 'resize', 'clean', 'restore'],
      es: 'En nuestro taller reparamos y restauramos joyas (soldaduras, engastes, cadenas y cierres, cambios de talla, baño de rodio, piezas antiguas) y relojes de todas las marcas.\nEl cambio de pila se hace en el momento. Las reparaciones tardan entre un par de días y una semana, y antes de empezar te damos un presupuesto.\nMás información: https://morenosantosjoiers.es/taller',
      ca: 'Al nostre taller reparem i restaurem joies (soldadures, encastos, cadenes i tancaments, canvis de talla, bany de rodi, peces antigues) i rellotges de totes les marques.\nEl canvi de pila es fa al moment. Les reparacions triguen entre un parell de dies i una setmana, i abans de començar et donem un pressupost.\nMés informació: https://morenosantosjoiers.es/taller',
      en: 'Our workshop repairs and restores jewellery (soldering, stone settings, chains and clasps, resizing, rhodium plating, antique pieces) and watches of all brands.\nWatch batteries are changed while you wait. Repairs take from a couple of days to a week, and we give you a quote first.\nMore info: https://morenosantosjoiers.es/taller'
    },
    {
      id: 'grabado',
      boton: { es: 'Grabados', ca: 'Gravats', en: 'Engraving' },
      claves: ['grabad', 'grabar', 'nombre', 'fecha', 'iniciales', 'gravat', 'gravar', 'engrav', 'name', 'initials', 'date'],
      es: 'Grabamos en nuestro taller, a mano o con láser, sobre oro, plata, platino y acero: alianzas (por dentro y por fuera), joyas y relojes. No hay mínimo de caracteres y te asesoramos con la tipografía.\nSuele estar listo en 24–48 horas, a veces el mismo día.',
      ca: 'Gravem al nostre taller, a mà o amb làser, sobre or, plata, platí i acer: aliances (per dins i per fora), joies i rellotges. No hi ha mínim de caràcters i t\'assessorem amb la tipografia.\nSol estar llest en 24–48 hores, de vegades el mateix dia.',
      en: 'We engrave in our own workshop, by hand or laser, on gold, silver, platinum and steel: wedding bands (inside and out), jewellery and watches. No minimum length, and we help you choose the typeface.\nUsually ready in 24–48 hours, sometimes the same day.'
    },
    {
      id: 'envios',
      boton: { es: 'Envíos y garantía', ca: 'Enviaments i garantia', en: 'Shipping & warranty' },
      claves: ['envio', 'enviar', 'envian', 'mandar', 'domicilio', 'garantia', 'devolu', 'certificad', ' oro ', 'quilat', 'material', 'diamante', 'gia',
               'enviament', 'or de', 'diamant',
               'ship', 'delivery', 'deliver', 'warranty', 'guarantee', 'return', 'certificate', 'gold', 'carat', 'diamond'],
      es: 'Hacemos envíos nacionales e internacionales; el coste depende de la pieza y te lo decimos antes.\nTrabajamos con oro de primera ley de 18 kt y diamantes certificados (el certificado no tiene coste; si necesitas uno GIA, consúltanos).\nLa garantía cubre defectos de fabricación, pero no arañazos, pérdida de piedras ni roturas por mal uso.',
      ca: 'Fem enviaments nacionals i internacionals; el cost depèn de la peça i te\'l diem abans.\nTreballem amb or de primera llei de 18 kt i diamants certificats (el certificat no té cost; si en necessites un de GIA, consulta\'ns).\nLa garantia cobreix defectes de fabricació, però no ratllades, pèrdua de pedres ni trencaments per mal ús.',
      en: 'We ship within Spain and internationally; the cost depends on the piece and we confirm it beforehand.\nWe work with 18 kt solid gold and certified diamonds (the certificate is free; ask us if you need a GIA one).\nThe warranty covers manufacturing defects, but not scratches, lost stones or damage from misuse.'
    },
    {
      id: 'marcas',
      boton: { es: 'Marcas', ca: 'Marques', en: 'Brands' },
      claves: ['marca', 'uno de 50', 'unode50', 'bohemme', 'argent', 'raive', 'victoria cruz', 'seiko', 'bering', 'bauhaus', 'maserati', 'novecento', 'brand'],
      es: 'Somos distribuidores oficiales de:\nJoyería: Argent Basic, Bohemme, Raive, Uno de 50 y Victoria Cruz (y próximamente Novecento Noventa Nove).\nRelojería: Bauhaus, Bering, Maserati y Seiko.\nPara saber si tenemos una pieza concreta, escríbenos por WhatsApp.',
      ca: 'Som distribuïdors oficials de:\nJoieria: Argent Basic, Bohemme, Raive, Uno de 50 i Victoria Cruz (i aviat Novecento Noventa Nove).\nRellotgeria: Bauhaus, Bering, Maserati i Seiko.\nPer saber si tenim una peça concreta, escriu-nos per WhatsApp.',
      en: 'We are official stockists of:\nJewellery: Argent Basic, Bohemme, Raive, Uno de 50 and Victoria Cruz (Novecento Noventa Nove coming soon).\nWatches: Bauhaus, Bering, Maserati and Seiko.\nTo check whether we have a specific piece, message us on WhatsApp.'
    }
  ];

  var TEXTOS = {
    es: { saludo: 'Hola, ¿en qué te podemos ayudar? Elige un tema o escribe tu pregunta.', noSe: 'No tengo la respuesta a eso, pero te atendemos encantados por WhatsApp. Pulsa el botón y tu pregunta se enviará tal cual:', whatsapp: 'Preguntar por WhatsApp', persona: 'Hablar con nosotros', otra: '¿Algo más?', ph: 'Escribe tu pregunta…', enviar: 'Enviar', abrir: '¿Te ayudamos?', sub: 'Respuestas rápidas', pie: 'Respuestas automáticas. Para atención personal, escríbenos por WhatsApp o llama al 932 190 011.' },
    ca: { saludo: 'Hola, en què et podem ajudar? Tria un tema o escriu la teva pregunta.', noSe: 'No tinc la resposta, però t\'atendrem encantats per WhatsApp. Prem el botó i la teva pregunta s\'enviarà tal qual:', whatsapp: 'Preguntar per WhatsApp', persona: 'Parlar amb nosaltres', otra: 'Alguna cosa més?', ph: 'Escriu la teva pregunta…', enviar: 'Enviar', abrir: 'T\'ajudem?', sub: 'Respostes ràpides', pie: 'Respostes automàtiques. Per a atenció personal, escriu-nos per WhatsApp o truca al 932 190 011.' },
    en: { saludo: 'Hello! How can we help? Pick a topic or type your question.', noSe: 'I don\'t have the answer to that, but we\'ll gladly help on WhatsApp. Tap the button and your question will be sent as is:', whatsapp: 'Ask on WhatsApp', persona: 'Talk to us', otra: 'Anything else?', ph: 'Type your question…', enviar: 'Send', abrir: 'Need help?', sub: 'Quick answers', pie: 'Automatic answers. For personal help, message us on WhatsApp or call +34 932 190 011.' }
  };

  // Idioma: el del navegador al empezar; cambia si el cliente escribe en otro
  var idioma = (function () {
    var l = (navigator.language || 'es').toLowerCase();
    if (l.indexOf('ca') === 0) return 'ca';
    if (l.indexOf('es') === 0) return 'es';
    return 'en';
  })();

  function normalizar(t) {
    return ' ' + t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9·]+/g, ' ') + ' ';
  }
  function detectarIdioma(t) {
    var n = normalizar(t);
    var pal = function (lista) { return lista.filter(function (w) { return n.indexOf(' ' + w + ' ') !== -1; }).length; };
    var en = pal(['the', 'do', 'you', 'is', 'are', 'what', 'how', 'can', 'my', 'i', 'have', 'open', 'where', 'when', 'hello', 'hi']);
    var ca = pal(['que', 'teniu', 'feu', 'sou', 'quan', 'com', 'puc', 'vull', 'meu', 'meva', 'amb', 'dels', 'una', 'hola', 'bon', 'dia', 'gracies']);
    var es = pal(['que', 'tienen', 'hacen', 'son', 'cuando', 'como', 'puedo', 'quiero', 'mi', 'con', 'del', 'una', 'hola', 'buenos', 'gracias', 'el', 'los', 'las']);
    if (en > es && en > ca) return 'en';
    if (ca > es) return 'ca';
    if (es > 0) return 'es';
    return idioma;
  }
  function buscarTema(t) {
    var n = normalizar(t), mejor = null, puntos = 0;
    TEMAS.forEach(function (tema) {
      var p = tema.claves.filter(function (c) { return n.indexOf(c) !== -1; }).length;
      if (p > puntos) { puntos = p; mejor = tema; }
    });
    return mejor;
  }

  var css = '' +
    '.msc-btn{position:fixed;right:24px;bottom:24px;z-index:9000;display:flex;align-items:center;gap:.6rem;background:var(--ink,#1A1520);color:#fff;border:none;border-radius:999px;padding:.85rem 1.3rem;font-family:Jost,sans-serif;font-size:.68rem;letter-spacing:.18em;text-transform:uppercase;cursor:pointer;box-shadow:0 8px 28px rgba(26,21,32,.22);transition:background .25s,transform .25s}' +
    '.msc-btn:hover{background:var(--lilac,#B48FC8);transform:translateY(-2px)}' +
    '.msc-btn svg{width:16px;height:16px;flex-shrink:0}' +
    '.msc-panel{position:fixed;right:24px;bottom:24px;z-index:9001;width:370px;max-width:calc(100vw - 32px);height:560px;max-height:calc(100vh - 48px);background:var(--white,#fff);border:1px solid var(--border,rgba(180,143,200,.2));box-shadow:0 20px 60px rgba(26,21,32,.18);display:none;flex-direction:column;font-family:Jost,sans-serif;color:var(--ink,#1A1520)}' +
    '.msc-panel.open{display:flex}' +
    '.msc-head{display:flex;align-items:center;justify-content:space-between;padding:1.1rem 1.3rem;border-bottom:1px solid var(--border,rgba(180,143,200,.2));background:var(--lilac-mist,#F7F2FC)}' +
    '.msc-title{font-family:"Cormorant Garamond",serif;font-size:1.35rem;font-weight:400;line-height:1.1}' +
    '.msc-sub{font-size:.6rem;letter-spacing:.16em;text-transform:uppercase;color:var(--ink-light,#9A8FA5);margin-top:.25rem}' +
    '.msc-close{background:none;border:none;font-size:1.4rem;line-height:1;cursor:pointer;color:var(--ink-light,#9A8FA5);padding:.2rem .4rem}' +
    '.msc-close:hover{color:var(--ink,#1A1520)}' +
    '.msc-body{flex:1;overflow-y:auto;padding:1.2rem 1.1rem;display:flex;flex-direction:column;gap:.7rem}' +
    '.msc-msg{max-width:88%;padding:.7rem .95rem;font-size:.82rem;line-height:1.65;font-weight:300;white-space:pre-wrap;word-wrap:break-word}' +
    '.msc-msg a{color:var(--lilac,#B48FC8);text-decoration:underline;word-break:break-all}' +
    '.msc-bot{align-self:flex-start;background:var(--lilac-mist,#F7F2FC);border:1px solid var(--border,rgba(180,143,200,.2))}' +
    '.msc-user{align-self:flex-end;background:var(--ink,#1A1520);color:#fff}' +
    '.msc-chips{display:flex;flex-wrap:wrap;gap:.45rem;align-self:flex-start}' +
    '.msc-chip{background:var(--white,#fff);border:1px solid var(--lilac-soft,#D4B8E8);color:var(--ink-mid,#4A3F52);border-radius:999px;padding:.45rem .85rem;font-family:Jost,sans-serif;font-size:.72rem;cursor:pointer;transition:all .2s;text-decoration:none}' +
    '.msc-chip:hover{background:var(--lilac,#B48FC8);border-color:var(--lilac,#B48FC8);color:#fff}' +
    '.msc-chip.wa{background:#25D366;border-color:#25D366;color:#fff}' +
    '.msc-chip.wa:hover{background:#1da851;border-color:#1da851}' +
    '.msc-form{display:flex;border-top:1px solid var(--border,rgba(180,143,200,.2))}' +
    '.msc-input{flex:1;min-width:0;border:none;padding:1rem 1.1rem;font-family:Jost,sans-serif;font-size:16px;font-weight:300;color:var(--ink,#1A1520);background:transparent;outline:none}' +
    '.msc-send{background:var(--lilac,#B48FC8);color:#fff;border:none;padding:0 1.2rem;font-family:Jost,sans-serif;font-size:.62rem;letter-spacing:.18em;text-transform:uppercase;cursor:pointer;transition:background .25s}' +
    '.msc-send:hover{background:var(--ink,#1A1520)}' +
    '.msc-foot{font-size:.58rem;line-height:1.5;color:var(--ink-light,#9A8FA5);padding:.55rem 1.1rem .7rem;border-top:1px solid var(--border,rgba(180,143,200,.2))}' +
    '@media(max-width:600px){.msc-btn{right:16px;bottom:16px;padding:.8rem 1.1rem}.msc-panel{right:16px;left:16px;bottom:16px;width:auto;max-width:none;height:calc(100vh - 32px);height:calc(100dvh - 32px)}}';

  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var t = TEXTOS[idioma];
  var icono = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>';

  var btn = document.createElement('button');
  btn.className = 'msc-btn';
  btn.type = 'button';
  btn.setAttribute('aria-label', t.abrir);
  btn.innerHTML = icono + '<span></span>';
  btn.querySelector('span').textContent = t.abrir;

  var panel = document.createElement('div');
  panel.className = 'msc-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Moreno Santos');
  panel.innerHTML =
    '<div class="msc-head"><div><div class="msc-title">Moreno Santos</div><div class="msc-sub"></div></div>' +
    '<button class="msc-close" type="button" aria-label="×">×</button></div>' +
    '<div class="msc-body" aria-live="polite"></div>' +
    '<form class="msc-form"><input class="msc-input" type="text" maxlength="500" autocomplete="off">' +
    '<button class="msc-send" type="submit"></button></form>' +
    '<div class="msc-foot"></div>';
  panel.querySelector('.msc-sub').textContent = t.sub;
  panel.querySelector('.msc-foot').textContent = t.pie;

  document.body.appendChild(btn);
  document.body.appendChild(panel);

  var body = panel.querySelector('.msc-body');
  var form = panel.querySelector('.msc-form');
  var input = panel.querySelector('.msc-input');
  var send = panel.querySelector('.msc-send');
  function textosFormulario() {
    input.placeholder = TEXTOS[idioma].ph;
    input.setAttribute('aria-label', TEXTOS[idioma].ph);
    send.textContent = TEXTOS[idioma].enviar;
  }
  textosFormulario();

  function escapar(s) {
    return s.replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function formatear(s) {
    return escapar(s).replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, function (url) {
      var visible = url.replace(/^https?:\/\/(www\.)?/, '').replace(/\?.*$/, '');
      return '<a href="' + url + '" target="_blank" rel="noopener">' + visible + '</a>';
    });
  }
  function bajar() { body.scrollTop = body.scrollHeight; }
  function mensaje(rol, texto) {
    var d = document.createElement('div');
    d.className = 'msc-msg ' + (rol === 'user' ? 'msc-user' : 'msc-bot');
    d.innerHTML = formatear(texto);
    body.appendChild(d);
    bajar();
  }
  function enlaceWhatsApp(pregunta) {
    var texto = pregunta || 'Hola, me gustaría obtener más información.';
    return 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(texto);
  }
  function botones(pregunta) {
    var cont = document.createElement('div');
    cont.className = 'msc-chips';
    TEMAS.forEach(function (tema) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'msc-chip';
      b.textContent = tema.boton[idioma];
      b.addEventListener('click', function () { elegir(tema, tema.boton[idioma]); });
      cont.appendChild(b);
    });
    var wa = document.createElement('a');
    wa.className = 'msc-chip wa';
    wa.href = enlaceWhatsApp(pregunta);
    wa.target = '_blank';
    wa.rel = 'noopener';
    wa.textContent = TEXTOS[idioma].persona;
    wa.addEventListener('click', medir('chat_whatsapp'));
    cont.appendChild(wa);
    body.appendChild(cont);
    bajar();
  }
  function medir(evento) {
    return function () { if (window.dataLayer) window.dataLayer.push({ event: evento }); };
  }
  function elegir(tema, textoUsuario) {
    mensaje('user', textoUsuario);
    setTimeout(function () {
      mensaje('bot', tema[idioma]);
      mensaje('bot', TEXTOS[idioma].otra);
      botones();
      medir('chat_tema_' + tema.id)();
    }, 350);
  }

  var iniciado = false;
  function abrir() {
    panel.classList.add('open');
    btn.style.display = 'none';
    if (!iniciado) {
      iniciado = true;
      mensaje('bot', TEXTOS[idioma].saludo);
      botones();
      medir('chat_abierto')();
    }
    input.focus();
  }
  function cerrar() { panel.classList.remove('open'); btn.style.display = ''; }
  btn.addEventListener('click', abrir);
  panel.querySelector('.msc-close').addEventListener('click', cerrar);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('open')) cerrar(); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var texto = input.value.trim();
    if (!texto) return;
    input.value = '';
    idioma = detectarIdioma(texto);
    textosFormulario();
    var tema = buscarTema(texto);
    if (tema) { elegir(tema, texto); return; }

    mensaje('user', texto);
    setTimeout(function () {
      mensaje('bot', TEXTOS[idioma].noSe);
      var cont = document.createElement('div');
      cont.className = 'msc-chips';
      var wa = document.createElement('a');
      wa.className = 'msc-chip wa';
      wa.href = enlaceWhatsApp(texto);
      wa.target = '_blank';
      wa.rel = 'noopener';
      wa.textContent = TEXTOS[idioma].whatsapp;
      wa.addEventListener('click', medir('chat_whatsapp'));
      cont.appendChild(wa);
      body.appendChild(cont);
      bajar();
      medir('chat_sin_respuesta')();
    }, 350);
  });
})();
