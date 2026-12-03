/* Tienda online de Moreno Santos: catálogo, ficha de producto y carrito.
   El carrito se guarda en el navegador; el pago lo hace Stripe (/api/checkout). */
(function () {
  'use strict';

  var CLAVE_CARRITO = 'ms-carrito';
  var WHATSAPP = '34932190011';
  var eur = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });

  var catalogo = null;   // tienda/catalogo.json
  var stock = null;      // { ref: unidades } o null si no se pudo leer

  // ---------- utilidades ----------
  function $(sel, raiz) { return (raiz || document).querySelector(sel); }
  function el(tag, attrs, hijos) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'texto') e.textContent = attrs[k];
      else if (k === 'clase') e.className = attrs[k];
      else if (k.indexOf('on') === 0) e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    });
    (hijos || []).forEach(function (h) { if (h) e.appendChild(typeof h === 'string' ? document.createTextNode(h) : h); });
    return e;
  }
  function precioHtml(p, clase) {
    var d = el('div', { clase: clase }, [eur.format(p.precio)]);
    if (p.precioAnterior) d.appendChild(el('s', { texto: eur.format(p.precioAnterior) }));
    return d;
  }
  function producto(ref) {
    return catalogo && catalogo.productos.filter(function (p) { return p.ref === ref; })[0];
  }
  function disponible(p) {
    if (!stock) return p.stock;          // si el servidor no responde, se muestra el del catálogo
    return stock[p.ref] != null ? stock[p.ref] : p.stock;
  }
  function tarjetaProducto(p) {
    var foto = el('div', { clase: 'tarjeta-foto' }, [el('img', { src: p.fotos[0], alt: p.nombre, loading: 'lazy' })]);
    if (p.fotos[1]) foto.appendChild(el('img', { clase: 'alt', src: p.fotos[1], alt: '', loading: 'lazy' }));
    if (disponible(p) <= 0) foto.appendChild(el('span', { clase: 'etiqueta agotado', texto: 'Agotado' }));
    else if (p.unica) foto.appendChild(el('span', { clase: 'etiqueta', texto: 'Pieza única' }));
    else if (p.precioAnterior) foto.appendChild(el('span', { clase: 'etiqueta', texto: 'Oferta' }));
    return el('a', { clase: 'tarjeta', href: '/producto.html?ref=' + encodeURIComponent(p.ref) }, [
      foto,
      el('div', { clase: 'tarjeta-nombre', texto: p.nombre }),
      el('div', { clase: 'tarjeta-material', texto: p.material }),
      precioHtml(p, 'precio')
    ]);
  }
  function medir(evento, datos) {
    if (window.gtag) window.gtag('event', evento, datos || {});
  }

  // ---------- carrito ----------
  function leerCarrito() {
    try { return JSON.parse(localStorage.getItem(CLAVE_CARRITO)) || []; } catch (e) { return []; }
  }
  function guardarCarrito(c) {
    try { localStorage.setItem(CLAVE_CARRITO, JSON.stringify(c)); } catch (e) {}
    pintarContador();
  }
  function unidadesEnCarrito(ref) {
    return leerCarrito().reduce(function (s, l) { return s + (l.ref === ref ? l.cantidad : 0); }, 0);
  }
  function anadir(ref, talla) {
    var c = leerCarrito();
    var l = c.filter(function (x) { return x.ref === ref && x.talla === talla; })[0];
    if (l) l.cantidad += 1; else c.push({ ref: ref, talla: talla || '', cantidad: 1 });
    guardarCarrito(c);
  }
  function pintarContador() {
    var n = leerCarrito().reduce(function (s, l) { return s + l.cantidad; }, 0);
    var b = $('.nav-carrito-num');
    if (b) { b.textContent = n; b.hidden = n === 0; }
  }

  function montarCarrito() {
    var icono = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M5 8h14l-1.2 12H6.2L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>';
    var nav = $('nav');
    var boton = el('button', { clase: 'nav-carrito', type: 'button', 'aria-label': 'Abrir el carrito', onclick: abrirCarrito });
    boton.innerHTML = icono + '<span class="nav-carrito-num" hidden>0</span>';
    nav.insertBefore(boton, $('.nav-burger', nav));

    document.body.appendChild(el('div', { clase: 'carrito-fondo', onclick: cerrarCarrito }));
    var panel = el('aside', { clase: 'carrito', 'aria-label': 'Carrito', 'aria-hidden': 'true' }, [
      el('div', { clase: 'carrito-cab' }, [
        el('h2', { texto: 'Tu carrito' }),
        el('button', { clase: 'carrito-cerrar', type: 'button', 'aria-label': 'Cerrar el carrito', texto: '×', onclick: cerrarCarrito })
      ]),
      el('div', { clase: 'carrito-lista' }),
      el('div', { clase: 'carrito-pie' })
    ]);
    document.body.appendChild(panel);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrarCarrito(); });
    pintarContador();
  }
  function abrirCarrito() {
    pintarCarrito();
    $('.carrito').classList.add('abierto');
    $('.carrito').setAttribute('aria-hidden', 'false');
    $('.carrito-fondo').classList.add('abierto');
    medir('view_cart');
  }
  function cerrarCarrito() {
    var c = $('.carrito');
    if (!c) return;
    c.classList.remove('abierto');
    c.setAttribute('aria-hidden', 'true');
    $('.carrito-fondo').classList.remove('abierto');
  }

  function pintarCarrito() {
    var lista = $('.carrito-lista'), pie = $('.carrito-pie');
    lista.innerHTML = ''; pie.innerHTML = '';
    if (!catalogo) { lista.appendChild(el('p', { clase: 'carrito-vacio', texto: 'Cargando…' })); return; }
    var c = leerCarrito().filter(function (l) { return producto(l.ref); });
    guardarCarrito(c);
    if (!c.length) {
      lista.appendChild(el('p', { clase: 'carrito-vacio', texto: 'Tu carrito está vacío.' }));
      pie.appendChild(el('a', { clase: 'btn', href: '/tienda.html', texto: 'Ver joyas', onclick: cerrarCarrito }));
      return;
    }
    var total = 0;
    c.forEach(function (l, i) {
      var p = producto(l.ref);
      total += p.precio * l.cantidad;
      var maxUnidades = disponible(p);
      var masDisabled = p.unica || unidadesEnCarrito(p.ref) >= maxUnidades;
      var mas = el('button', { type: 'button', 'aria-label': 'Una más', texto: '+', onclick: function () { cambiar(i, 1); } });
      if (masDisabled) mas.disabled = true;
      lista.appendChild(el('div', { clase: 'linea' }, [
        el('img', { src: p.fotos[0], alt: p.nombre }),
        el('div', {}, [
          el('div', { clase: 'linea-nombre', texto: p.nombre }),
          el('div', { clase: 'linea-detalle', texto: [p.material, l.talla ? 'Talla ' + l.talla : ''].filter(Boolean).join(' · ') }),
          el('div', { clase: 'cantidad' }, [
            el('button', { type: 'button', 'aria-label': 'Una menos', texto: '−', onclick: function () { cambiar(i, -1); } }),
            el('span', { texto: String(l.cantidad) }),
            mas
          ])
        ]),
        el('div', { clase: 'linea-precio' }, [
          eur.format(p.precio * l.cantidad),
          el('button', { clase: 'quitar', type: 'button', texto: 'Quitar', onclick: function () { cambiar(i, -l.cantidad); } })
        ])
      ]));
    });
    var error = el('p', { clase: 'msg-error', role: 'alert' });
    var pagar = el('button', { clase: 'btn', type: 'button', texto: 'Pagar online', onclick: function () { irAPagar(pagar, error); } });
    var reservar = el('button', { clase: 'btn btn-sec', type: 'button', texto: 'Recoger y pagar en tienda', onclick: function () { pintarFormReserva(total); } });
    pie.appendChild(el('div', { clase: 'total' }, [el('span', { texto: 'Total' }), el('strong', { texto: eur.format(total) })]));
    pie.appendChild(el('p', { clase: 'nota-envio', texto: 'IVA incluido. Envío asegurado gratis a península y Baleares, o recogida en tienda.' }));
    pie.appendChild(pagar);
    pie.appendChild(reservar);
    pie.appendChild(error);
    pie.appendChild(el('div', { clase: 'pagos' }, ['Tarjeta', '·', 'Apple Pay', '·', 'Google Pay', '·', 'Pago seguro con Stripe']));
  }

  // ---------- recoger y pagar en tienda ----------
  function campo(etiqueta, attrs) {
    var id = 'res-' + attrs.name;
    return el('div', { clase: 'campo' }, [el('label', { for: id, texto: etiqueta }), el('input', Object.assign({ id: id, required: 'required' }, attrs))]);
  }
  function pintarFormReserva(total) {
    var pie = $('.carrito-pie');
    pie.innerHTML = '';
    var error = el('p', { clase: 'msg-error', role: 'alert' });
    var acepto = el('input', { type: 'checkbox', id: 'res-acepto', required: 'required' });
    var enviar = el('button', { clase: 'btn', type: 'submit', texto: 'Reservar' });
    var form = el('form', { clase: 'form-reserva', novalidate: 'novalidate' }, [
      el('p', { clase: 'reserva-intro', texto: 'Te guardamos las piezas 3 días. Pagas al recogerlas en la tienda (tarjeta, efectivo o Bizum). Sin pago online.' }),
      campo('Nombre y apellidos', { name: 'nombre', type: 'text', autocomplete: 'name', maxlength: '100' }),
      campo('Email', { name: 'email', type: 'email', autocomplete: 'email', maxlength: '150' }),
      campo('Teléfono', { name: 'telefono', type: 'tel', autocomplete: 'tel', maxlength: '30' }),
      el('label', { clase: 'check' }, [acepto, ' He leído la ', el('a', { href: '/privacidad.html', target: '_blank', texto: 'política de privacidad' }), ' y acepto que se usen mis datos para gestionar la reserva.']),
      el('div', { clase: 'total' }, [el('span', { texto: 'A pagar en tienda' }), el('strong', { texto: eur.format(total) })]),
      enviar,
      el('button', { clase: 'btn btn-sec', type: 'button', texto: 'Volver', onclick: pintarCarrito }),
      error
    ]);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var datos = {
        nombre: form.nombre.value.trim(), email: form.email.value.trim(), telefono: form.telefono.value.trim(),
        acepto: acepto.checked, carrito: leerCarrito()
      };
      if (!datos.nombre || !datos.email || !datos.telefono) { error.textContent = 'Rellena todos los campos.'; return; }
      if (!acepto.checked) { error.textContent = 'Debes aceptar la política de privacidad.'; return; }
      enviar.disabled = true; enviar.textContent = 'Un momento…'; error.textContent = '';
      fetch('/api/reserva', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
        .then(function (res) {
          if (!res.ok) throw new Error(res.d.error || 'No se ha podido hacer la reserva.');
          avisarTienda(datos, res.d);
          guardarCarrito([]);
          medir('reserva_tienda', { currency: 'EUR', value: res.d.total });
          pintarReservaHecha(res.d);
        })
        .catch(function (err) {
          error.textContent = err.message && err.message !== 'Failed to fetch' ? err.message : 'No se ha podido conectar. Inténtalo de nuevo.';
          enviar.disabled = false; enviar.textContent = 'Reservar';
        });
    });
    pie.appendChild(form);
    form.nombre.focus();
  }
  // Aviso a la tienda: formulario de Netlify «reserva» (llega por email si están activadas las notificaciones)
  function avisarTienda(datos, r) {
    var piezas = r.lineas.map(function (l) {
      return l.cantidad + ' × ' + l.nombre + (l.talla ? ' (talla ' + l.talla + ')' : '') + ' [' + l.ref + '] ' + eur.format(l.precio * l.cantidad);
    }).join('\n');
    var cuerpo = new URLSearchParams({
      'form-name': 'reserva', codigo: r.codigo, nombre: datos.nombre, email: datos.email, telefono: datos.telefono,
      piezas: piezas, total: eur.format(r.total), expira: new Date(r.expira).toLocaleString('es-ES')
    });
    fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: cuerpo.toString() }).catch(function () {});
  }
  function pintarReservaHecha(r) {
    var lista = $('.carrito-lista'), pie = $('.carrito-pie');
    lista.innerHTML = ''; pie.innerHTML = '';
    var hasta = new Date(r.expira).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
    lista.appendChild(el('div', { clase: 'reserva-ok' }, [
      el('p', { clase: 'eyebrow', texto: 'Reserva confirmada' }),
      el('h3', { texto: 'Código ' + r.codigo }),
      el('p', { texto: 'Te guardamos tus piezas hasta el ' + hasta + '. Indica este código al llegar a la tienda; el pago (' + eur.format(r.total) + ') se hace allí.' }),
      el('p', { texto: 'Carrer de l\'Escorial, 162, Local 2 · Gràcia, Barcelona' }),
      el('p', { texto: 'Lunes a viernes 10:00–14:00 y 16:30–19:30 · Sábado 10:00–13:30' }),
      el('p', {}, ['¿Dudas? ', el('a', { href: 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent('Hola, tengo la reserva ' + r.codigo + '.'), target: '_blank', rel: 'noopener', texto: 'Escríbenos por WhatsApp' }), ' o llama al 932 190 011.'])
    ]));
    pie.appendChild(el('a', { clase: 'btn', href: 'https://maps.google.com/?q=Carrer+de+l%27Escorial+162+Barcelona', target: '_blank', rel: 'noopener', texto: 'Cómo llegar' }));
    pie.appendChild(el('button', { clase: 'btn btn-sec', type: 'button', texto: 'Seguir mirando', onclick: cerrarCarrito }));
  }
  function cambiar(i, delta) {
    var c = leerCarrito();
    if (!c[i]) return;
    c[i].cantidad += delta;
    if (c[i].cantidad <= 0) c.splice(i, 1);
    guardarCarrito(c);
    pintarCarrito();
  }
  function irAPagar(boton, error) {
    boton.disabled = true; boton.textContent = 'Un momento…'; error.textContent = '';
    medir('begin_checkout');
    fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ carrito: leerCarrito() })
    })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        if (res.ok && res.d.url) { window.location.href = res.d.url; return; }
        throw new Error(res.d.error || 'No se ha podido iniciar el pago.');
      })
      .catch(function (e) {
        error.textContent = e.message && e.message !== 'Failed to fetch' ? e.message : 'No se ha podido conectar. Inténtalo de nuevo.';
        boton.disabled = false; boton.textContent = 'Finalizar compra';
        cargarStock().then(function () { pintarCarrito(); });
      });
  }

  // ---------- listado (tienda.html) ----------
  function pintarListado() {
    var rejilla = $('#rejilla'), filtros = $('#filtros');
    if (!rejilla) return;
    var categorias = ['Todo'].concat(catalogo.productos.map(function (p) { return p.categoria; })
      .filter(function (c, i, a) { return a.indexOf(c) === i; }));
    var params = new URLSearchParams(location.search);
    var actual = params.get('categoria') || 'Todo';
    if (categorias.indexOf(actual) === -1) actual = 'Todo';

    function pintar() {
      filtros.innerHTML = '';
      categorias.forEach(function (c) {
        filtros.appendChild(el('button', {
          clase: 'filtro' + (c === actual ? ' activo' : ''), type: 'button', texto: c,
          onclick: function () {
            actual = c;
            var u = new URL(location.href);
            if (c === 'Todo') u.searchParams.delete('categoria'); else u.searchParams.set('categoria', c);
            history.replaceState(null, '', u);
            pintar();
          }
        }));
      });
      rejilla.innerHTML = '';
      var lista = catalogo.productos.filter(function (p) { return actual === 'Todo' || p.categoria === actual; });
      if (!lista.length) rejilla.appendChild(el('p', { clase: 'vacio', texto: 'Pronto habrá piezas en esta categoría.' }));
      lista.forEach(function (p) {
        rejilla.appendChild(tarjetaProducto(p));
      });
    }
    pintar();
    if (params.get('carrito')) abrirCarrito();
  }

  // ---------- ficha (producto.html) ----------
  function pintarFicha() {
    var cont = $('#ficha');
    if (!cont) return;
    var p = producto(new URLSearchParams(location.search).get('ref'));
    if (!p) {
      cont.className = 'no-encontrado';
      cont.appendChild(el('h1', { clase: 'tienda-titulo', texto: 'Pieza no encontrada' }));
      cont.appendChild(el('p', { clase: 'tienda-sub', texto: 'Puede que ya no esté disponible.' }));
      cont.appendChild(el('a', { clase: 'btn', href: '/tienda.html', texto: 'Ver todas las joyas', style: 'width:auto;margin-top:2rem' }));
      return;
    }
    document.title = p.nombre + ' — Moreno Santos Joiers';
    var meta = $('meta[name="description"]');
    if (meta) meta.setAttribute('content', p.nombre + '. ' + p.descripcion);

    // Galería
    var principal = el('img', { src: p.fotos[0], alt: p.nombre });
    var minis = el('div', { clase: 'miniaturas' });
    if (p.fotos.length > 1) p.fotos.forEach(function (f, i) {
      var b = el('button', { type: 'button', clase: i === 0 ? 'activa' : '', 'aria-label': 'Foto ' + (i + 1),
        onclick: function () {
          principal.src = f;
          minis.querySelectorAll('button').forEach(function (x) { x.classList.remove('activa'); });
          b.classList.add('activa');
        } }, [el('img', { src: f, alt: '' })]);
      minis.appendChild(b);
    });

    // Información
    var info = el('div', { clase: 'ficha-info' });
    info.appendChild(el('div', { clase: 'migas' }, [
      el('a', { href: '/tienda.html', texto: 'Tienda' }), ' / ',
      el('a', { href: '/tienda.html?categoria=' + encodeURIComponent(p.categoria), texto: p.categoria })
    ]));
    info.appendChild(el('h1', { clase: 'ficha-nombre', texto: p.nombre }));
    info.appendChild(precioHtml(p, 'ficha-precio'));
    info.appendChild(el('div', { clase: 'iva' }, ['IVA incluido. Envío asegurado gratis. ', el('a', { href: '#detalles-pieza', texto: 'Ver detalles' })]));
    info.appendChild(el('p', { clase: 'ficha-resumen', texto: [p.material, p.piedras].filter(Boolean).join(' · ') }));

    var tallaElegida = '';
    var error = el('p', { clase: 'msg-error', role: 'alert' });
    if (p.tallas && p.tallas.length) {
      var tallas = el('div', { clase: 'tallas', role: 'group', 'aria-label': 'Talla' });
      p.tallas.forEach(function (t) {
        var b = el('button', { type: 'button', texto: t, 'aria-pressed': 'false', onclick: function () {
          tallaElegida = t; error.textContent = '';
          tallas.querySelectorAll('button').forEach(function (x) { x.classList.remove('sel'); x.setAttribute('aria-pressed', 'false'); });
          b.classList.add('sel'); b.setAttribute('aria-pressed', 'true');
        } });
        tallas.appendChild(b);
      });
      var ayuda = el('p', { clase: 'ayuda-talla' }, ['¿No sabes tu talla? Ven a la tienda o ', el('a', { href: 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent('Hola, tengo una duda sobre la talla de «' + p.nombre + '» (' + p.ref + ').'), target: '_blank', rel: 'noopener', texto: 'pregúntanos por WhatsApp' }), '. Puedes ajustarla después de la compra.']);
      info.appendChild(el('div', { clase: 'campo-talla' }, [el('label', { texto: 'Talla' }), tallas, ayuda]));
    }

    var boton = el('button', { clase: 'btn', type: 'button' });
    function estadoBoton() {
      var quedan = disponible(p) - unidadesEnCarrito(p.ref);
      if (disponible(p) <= 0) { boton.disabled = true; boton.textContent = 'Agotado'; }
      else if (quedan <= 0) { boton.disabled = true; boton.textContent = 'Ya está en tu carrito'; }
      else { boton.disabled = false; boton.textContent = 'Añadir al carrito'; }
    }
    boton.addEventListener('click', function () {
      if (p.tallas && p.tallas.length && !tallaElegida) { error.textContent = 'Elige una talla.'; return; }
      anadir(p.ref, tallaElegida);
      medir('add_to_cart', { currency: 'EUR', value: p.precio, items: [{ item_id: p.ref, item_name: p.nombre, price: p.precio }] });
      estadoBoton();
      abrirCarrito();
    });
    estadoBoton();
    info.appendChild(boton);
    info.appendChild(error);
    info.appendChild(el('a', { clase: 'btn btn-sec', href: 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent('Hola, me interesa «' + p.nombre + '» (' + p.ref + ').'), target: '_blank', rel: 'noopener', texto: 'Consultar por WhatsApp' }));
    var garantias = el('ul', { clase: 'garantias' });
    ['Envío asegurado gratis a península y Baleares, o recogida en nuestra tienda de Gràcia.',
     'Devolución en 15 días, con la pieza sin usar.',
     'Oro de primera ley y piedras certificadas.',
     'Grabado y ajuste de talla en nuestro taller.'].forEach(function (t) { garantias.appendChild(el('li', { texto: t })); });
    info.appendChild(garantias);

    cont.appendChild(el('div', { clase: 'galeria' }, [el('div', { clase: 'galeria-principal' }, [principal]), minis]));
    cont.appendChild(info);
    pintarDetalles(p);
    pintarRelacionados(p);
    medir('view_item', { currency: 'EUR', value: p.precio, items: [{ item_id: p.ref, item_name: p.nombre, price: p.precio }] });
  }

  // Bloque de pestañas bajo la ficha: detalles de la pieza, envío y devoluciones, pago
  function pintarDetalles(p) {
    var cont = $('#fichaDetalles');
    if (!cont) return;
    var quedan = disponible(p);
    var estado = quedan <= 0 ? 'Agotada · consúltanos si podemos volver a hacerla'
      : p.unica ? 'Pieza única · lista para enviar' : 'Disponible · lista para enviar';
    function filas(titulo, datos) {
      var ul = el('ul', { clase: 'detalles' });
      datos.forEach(function (d) { if (d[1]) ul.appendChild(el('li', {}, [el('span', { texto: d[0] }), el('span', { texto: d[1] })])); });
      return el('div', { clase: 'det-bloque' }, [el('h3', { texto: titulo }), ul]);
    }
    var whatsapp = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent('Hola, me gustaría saber más sobre «' + p.nombre + '» (' + p.ref + ').');

    var panelPieza = el('div', { clase: 'det-panel', id: 'panel-pieza', role: 'tabpanel', 'aria-labelledby': 'tab-pieza' }, [
      el('div', { clase: 'det-intro' }, [
        el('p', { clase: 'det-estado', texto: estado }),
        el('h2', { clase: 'det-titulo', texto: p.nombre }),
        el('p', { clase: 'det-texto', texto: p.descripcion })
      ]),
      filas('Detalles de la pieza', [['Categoría', p.categoria], ['Material', p.material], ['Piedras', p.piedras], ['Medidas', p.medidas],
        ['Tallas', p.tallas && p.tallas.length ? p.tallas[0] + ' a ' + p.tallas[p.tallas.length - 1] : ''], ['Referencia', p.ref]]),
      el('div', { clase: 'det-caja' }, [
        el('p', { clase: 'det-caja-titulo', texto: 'Envío y entrega' }),
        el('p', { texto: 'Envío asegurado y gratuito a península y Baleares en 2 a 5 días laborables. También puedes recogerla y pagarla en nuestra tienda de Gràcia. Si necesitas ajustar la talla o grabarla, lo hacemos en nuestro taller.' })
      ]),
      el('div', { clase: 'det-cta' }, [el('a', { clase: 'btn', href: whatsapp, target: '_blank', rel: 'noopener', texto: 'Pregunta por esta pieza' })])
    ]);

    var panelEnvio = el('div', { clase: 'det-panel', id: 'panel-envio', role: 'tabpanel', 'aria-labelledby': 'tab-envio', hidden: '' }, [
      filas('Envío y devoluciones', [
        ['Envío', 'Gratis y asegurado a península y Baleares'],
        ['Plazo', '2 a 5 días laborables'],
        ['Recogida en tienda', 'Carrer de l\'Escorial, 162 · Gràcia'],
        ['Devolución', '15 días, con la pieza sin usar'],
        ['Garantía', '3 años']
      ]),
      el('p', { clase: 'det-nota' }, ['Por ahora no enviamos a Canarias, Ceuta ni Melilla. Las condiciones completas están en los ', el('a', { href: '/terminos.html#venta', texto: 'términos de venta' }), '.'])
    ]);

    var panelPago = el('div', { clase: 'det-panel', id: 'panel-pago', role: 'tabpanel', 'aria-labelledby': 'tab-pago', hidden: '' }, [
      filas('Formas de pago', [
        ['Pago online', 'Con tarjeta, en la pasarela segura de Stripe'],
        ['Pago en tienda', 'Resérvala online y págala al recogerla']
      ]),
      el('p', { clase: 'det-nota', texto: 'Las reservas para recoger en tienda se guardan ' + 3 + ' días. Nunca vemos ni guardamos los datos de tu tarjeta.' })
    ]);

    var pestanas = el('div', { clase: 'det-pestanas', role: 'tablist' });
    var paneles = [panelPieza, panelEnvio, panelPago];
    [['tab-pieza', 'Detalles de la pieza'], ['tab-envio', 'Envío y devoluciones'], ['tab-pago', 'Pago']].forEach(function (x, i) {
      var b = el('button', { type: 'button', role: 'tab', id: x[0], 'aria-controls': paneles[i].id, 'aria-selected': i === 0 ? 'true' : 'false', texto: x[1],
        onclick: function () {
          pestanas.querySelectorAll('button').forEach(function (y, j) { y.setAttribute('aria-selected', j === i ? 'true' : 'false'); });
          paneles.forEach(function (pn, j) { pn.hidden = j !== i; });
        } });
      pestanas.appendChild(b);
    });
    cont.appendChild(pestanas);
    var marco = el('div', { clase: 'det-marco' }, paneles);
    cont.appendChild(marco);
    cont.hidden = false;
  }

  // "Descubre más": otras piezas, primero de la misma categoría
  function pintarRelacionados(p) {
    var cont = $('#fichaRelacionados');
    if (!cont) return;
    var otros = catalogo.productos.filter(function (x) { return x.ref !== p.ref; });
    otros.sort(function (a, b) { return (b.categoria === p.categoria) - (a.categoria === p.categoria); });
    otros = otros.slice(0, 4);
    if (!otros.length) return;
    cont.appendChild(el('h2', { clase: 'rel-titulo', texto: 'Descubre más piezas' }));
    var rej = el('div', { clase: 'rejilla rel-rejilla' });
    otros.forEach(function (x) { rej.appendChild(tarjetaProducto(x)); });
    cont.appendChild(rej);
    cont.hidden = false;
  }

  // ---------- gracias.html ----------
  function pintarGracias() {
    if (!$('#gracias')) return;
    if (new URLSearchParams(location.search).get('pedido')) {
      guardarCarrito([]);
      medir('purchase_completado');
    }
  }

  // ---------- arranque ----------
  function cargarStock() {
    return fetch('/api/stock', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
      .then(function (s) { stock = s; })
      .catch(function () { stock = null; });
  }

  function iniciar() {
    montarCarrito();
    pintarGracias();
    fetch('/tienda/catalogo.json', { cache: 'no-cache' })
      .then(function (r) { return r.json(); })
      .then(function (c) {
        catalogo = c;
        if (c.modoPrueba) {
          document.body.classList.add('en-prueba');
          document.body.insertBefore(el('div', { clase: 'aviso-prueba', texto: 'Tienda en pruebas: las piezas son de ejemplo y no se realizan cargos reales.' }), document.body.firstChild);
        }
        return cargarStock();
      })
      .then(function () {
        pintarListado(); pintarFicha();
        if ($('.carrito.abierto')) pintarCarrito();
      })
      .catch(function () {
        var r = $('#rejilla') || $('#ficha');
        if (r) r.appendChild(el('p', { clase: 'vacio', texto: 'No se ha podido cargar la tienda. Recarga la página.' }));
      });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
