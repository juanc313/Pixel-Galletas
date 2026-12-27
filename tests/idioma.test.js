// Idiomas (español e inglés): el motor de idioma.js, el diccionario en.json y
// el botón ES/EN de cada página.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const vm = require("node:vm");

const raiz = path.join(__dirname, "..");
const leer = (ruta) => fs.readFileSync(path.join(raiz, ruta), "utf8");
// idioma.js es un script clásico del navegador (public/js está marcado como
// módulos): se ejecuta aparte, sin document, y deja sus funciones en module.
const contexto = { module: { exports: {} } };
vm.runInNewContext(leer("public/js/idioma.js"), contexto);
const { normalizar, idiomaGuardado, sePuedeEntero, canonico, recolectar, decodificar, Traductor } = contexto.module.exports;
const traducir = require("../scripts/traducir.js");

const PAGINAS = ["index.html", "privacidad.html", "terminos.html", "historia-marca.html", "preguntas-gamer.html",
  "memoria-8bit.html", "seguimiento-pedido.html", "combo-personalizado.html", "404.html"];

// Un nodo de texto mínimo, como los del navegador.
const texto = (valor) => ({ nodeType: 3, nodeValue: valor });

test("Idioma: normaliza espacios y saltos de línea como lo hace el HTML", () => {
  assert.equal(normalizar("  Hola\n   mundo  "), "Hola mundo");
  assert.equal(normalizar("<b>Nequi</b>\t313"), "<b>Nequi</b> 313");
});

test("Idioma: las entidades que deja DeepL se leen como texto, no como HTML", () => {
  assert.equal(decodificar("Cookies &amp; cream"), "Cookies & cream");
  assert.equal(decodificar("&lt;script&gt;"), "<script>", "queda como texto: nunca se interpreta");
});

test("Idioma: recuerda la elección y, si no hay o es rara, usa español", () => {
  const almacen = (valor) => ({ getItem: () => valor });
  assert.equal(idiomaGuardado(almacen("en")), "en");
  assert.equal(idiomaGuardado(almacen("es")), "es");
  assert.equal(idiomaGuardado(almacen(null)), "es");
  assert.equal(idiomaGuardado(almacen("fr")), "es", "un idioma que no existe no rompe la página");
  assert.equal(idiomaGuardado({ getItem() { throw new Error("modo privado"); } }), "es");
});

test("Idioma: traduce un texto y conserva los espacios de los bordes", () => {
  const t = new Traductor({ Carrito: "Cart" });
  const nodo = texto("Carrito ");
  t.traducirTexto(nodo);
  assert.equal(nodo.nodeValue, "Cart ", "el espacio antes del contador se conserva");
  const otro = texto("Galletas");
  t.traducirTexto(otro);
  assert.equal(otro.nodeValue, "Galletas", "lo que no está en el diccionario queda igual");
});

test("Idioma: no usa traducciones vacías ni iguales al original", () => {
  const t = new Traductor({ "Pixel Galletas": "Pixel Galletas", Vacio: "", Hola: "Hello" });
  assert.equal(t.buscar("Pixel Galletas"), null);
  assert.equal(t.buscar("Vacio"), null);
  assert.equal(t.buscar("  Hola "), "Hello");
});

test("Idioma: al volver al español respeta lo que otro código cambió mientras tanto", () => {
  const t = new Traductor({ Acceso: "Sign in", Estado: "Status" });
  const acceso = texto("Acceso");
  const estado = texto("Estado");
  t.traducirTexto(acceso);
  t.traducirTexto(estado);
  acceso.nodeValue = "Juan"; // auth.js puso el nombre del cliente
  t.restaurar();
  assert.equal(acceso.nodeValue, "Juan", "no se pisa el nombre");
  assert.equal(estado.nodeValue, "Estado", "lo que no cambió vuelve al español");
});

// Nodos mínimos con la misma forma que usan el navegador y scripts/traducir.js.
const el = (tagName, hijos = [], attributes = []) => ({ nodeType: 1, tagName, attributes, childNodes: hijos });

test("Idioma: solo traduce un párrafo entero si sus hijos son formato simple", () => {
  assert.equal(sePuedeEntero(el("P", [texto("Hola "), el("B", [texto("x")]), el("A", [texto("y")])])), true);
  assert.equal(sePuedeEntero(el("A", [el("SPAN", [], [{ name: "id", value: "carrito-contador" }])])), false, "un hijo con id lo usa el código");
  assert.equal(sePuedeEntero(el("P", [el("BUTTON")])), false);
  assert.equal(sePuedeEntero(el("P", [el("SPAN", [], [{ name: "data-pista", value: "1" }])])), false);
  assert.equal(sePuedeEntero(el("P", [texto("solo texto")])), false, "sin hijos elemento se traduce como texto");
});

test("Idioma: la clave de un párrafo con formato no depende de los atributos", () => {
  const conEnlace = el("P", [texto("Lee la "), el("A", [texto("política")], [{ name: "href", value: "/privacidad.html" }]), texto(".\n ")]);
  assert.equal(canonico(conEnlace), "Lee la <a>política</a>.");
  assert.equal(canonico(el("P", [texto("Uno"), el("BR"), texto("dos")])), "Uno<br>dos");
});

test("Idioma: junta los textos a traducir y salta íconos y lo marcado translate=\"no\"", () => {
  const pagina = el("BODY", [
    el("H1", [texto("  Hola   mundo ")]),
    el("BUTTON", [el("SPAN", [texto("◐")])], [{ name: "aria-label", value: "Cambiar tema" }]),
    el("BUTTON", [texto("ES")], [{ name: "translate", value: "no" }]),
    el("P", [texto("Paga en "), el("B", [texto("efectivo")])]),
    el("SCRIPT", [texto("var nada = 'no se traduce';")]),
  ]);
  const { textos, conFormato } = recolectar(pagina);
  assert.deepEqual([...textos].sort(), ["Cambiar tema", "Hola mundo"]);
  assert.deepEqual([...conFormato], ["Paga en <b>efectivo</b>"]);
});

test("Idioma: el diccionario es JSON válido, con claves ya normalizadas", () => {
  const dic = JSON.parse(leer("public/i18n/en.json"));
  const claves = Object.keys(dic);
  assert.ok(claves.length > 0);
  for (const clave of claves) {
    assert.equal(clave, normalizar(clave), `la clave tiene espacios de más: ${clave.slice(0, 50)}`);
    assert.equal(typeof dic[clave], "string", `sin traducción: ${clave.slice(0, 50)}`);
    assert.ok(dic[clave].trim(), `traducción vacía: ${clave.slice(0, 50)}`);
  }
});

test("Idioma: cada página trae el botón ES/EN junto a Acceso y carga el motor temprano", () => {
  for (const pagina of PAGINAS) {
    const html = leer(`public/${pagina}`);
    const acceso = html.indexOf('id="btn-acceso"');
    const boton = html.indexOf("data-idioma-boton");
    assert.ok(boton > acceso && acceso > 0, `${pagina}: el botón de idioma va después de Acceso`);
    assert.match(html.slice(boton - 200, boton + 300), /translate="no"/, `${pagina}: el botón no se traduce`);
    assert.match(html, /<script src="\/js\/arranque\.js"><\/script>\s*<script src="\/js\/idioma\.js"><\/script>/,
      `${pagina}: idioma.js va en el <head>, sin defer, después de arranque.js`);
  }
});

test("Idioma: cada página de sabor tiene el botón ES/EN y todos sus textos en inglés", () => {
  const dic = JSON.parse(leer("public/i18n/en.json"));
  const t = new Traductor(dic);
  for (const archivo of fs.readdirSync(path.join(raiz, "public/s"))) {
    const html = leer(`public/s/${archivo}`);
    assert.match(html, /data-idioma-boton[^>]*translate="no"/, archivo);
    assert.match(html, /<script src="\/js\/idioma\.js"><\/script>/, archivo);
    const { textos, conFormato } = recolectar(traducir.analizar(html.slice(html.indexOf("<body>"))));
    textos.add(html.match(/<title>(.*?)<\/title>/)[1]);
    for (const texto of [...textos, ...conFormato]) {
      // Los nombres propios («Pixel Monster») se quedan igual.
      if (/^(← )?Pixel( [A-Z]\w+){1,2}$/.test(texto)) continue;
      assert.ok(t.buscar(texto), `${archivo}: falta el inglés de «${texto}» en public/i18n/en.json`);
    }
  }
  assert.equal(t.buscar("$ 7.000 por galleta"), "$7,000 COP per cookie");
  assert.equal(t.buscar("$ 7.000 · Agotada por ahora"), "$7,000 COP · Sold out for now");
});

test("Traducir: el analizador de HTML lee entidades, etiquetas vacías y texto crudo", () => {
  const arbol = traducir.analizar('<p class="x">M&amp;M <b>rico</b><br>fin</p><script>if (a < b) x();</script><img alt="Logo &gt; nada">');
  const [p, script, img] = arbol.childNodes;
  assert.equal(p.tagName, "P");
  assert.equal(p.childNodes[0].nodeValue, "M&M ", "&amp; se lee como &");
  assert.equal(p.childNodes[2].tagName, "BR");
  assert.equal(script.childNodes[0].nodeValue, "if (a < b) x();", "el script no se confunde con etiquetas");
  assert.equal(img.attributes[0].value, "Logo > nada");
});

test("Traducir: protege los nombres propios y escapa los símbolos antes de enviar a DeepL", () => {
  const peticion = traducir.aPeticion("Galletas M&M de Pixel Galletas", false);
  assert.match(peticion, /M&amp;M/);
  assert.match(peticion, /<span translate="no">Pixel Galletas<\/span>/);
  assert.equal(traducir.aPeticion("Paga en <b>efectivo</b>", true), "Paga en <b>efectivo</b>", "las etiquetas simples quedan");
});

test("Traducir: limpia la respuesta de DeepL (sin span de nombres y texto sin entidades)", () => {
  const motor = traducir.cargarMotor();
  assert.equal(traducir.deRespuesta('M&amp;M cookies from <span translate="no">Pixel Galletas</span>', false, motor), "M&M cookies from Pixel Galletas");
  assert.equal(traducir.deRespuesta("Pay in <b>cash</b>", true, motor), "Pay in <b>cash</b>", "con formato se conserva el HTML");
});

test("Traducir: los precios sueltos pasan a «$X,XXX COP» sin DeepL", () => {
  assert.equal(traducir.precioEnIngles("$7.000"), "$7,000 COP");
  assert.equal(traducir.precioEnIngles("$ 79.800"), "$79,800 COP");
  assert.equal(traducir.precioEnIngles("−$ 0"), "−$0 COP");
  assert.equal(traducir.precioEnIngles("Desde $7.000"), null, "con palabras va a DeepL, no a esta regla");
});

test("Idioma: en inglés todo precio dice COP (nadie lo confunde con dólares)", () => {
  const dic = JSON.parse(leer("public/i18n/en.json"));
  for (const valor of Object.values(dic)) {
    for (const m of valor.matchAll(/$s?d[d,]*/g)) {
      assert.equal(valor.slice(m.index + m[0].length, m.index + m[0].length + 4), " COP", `precio sin COP: ${valor.slice(0, 70)}`);
    }
    assert.ok(!/\d pesos\b/.test(valor), `«pesos» en vez de COP: ${valor.slice(0, 70)}`);
  }
});

test("Idioma: reconoce los textos que arma el código y traduce sus partes variables", () => {
  const t = new Traductor({
    "Nivel {0} · {1}": "Level {0} · {1}",
    "Catálogo": "Catalog",
    "Llegaste al {0}% de descuento con {1} galletas.": "You reached {0}% off with {1} cookies.",
    "{0} ahora cuesta {1} (antes {2}).": "{0} now costs {1} (was {2}).",
  });
  assert.equal(t.buscar("Nivel 01 · Catálogo"), "Level 01 · Catalog", "la parte variable también se traduce");
  assert.equal(t.buscar("Llegaste al 5% de descuento con 12 galletas."), "You reached 5% off with 12 cookies.");
  assert.equal(t.buscar("Pixel Monster ahora cuesta $ 8.000 (antes $ 7.000)."), "Pixel Monster now costs $8,000 COP (was $7,000 COP).");
  assert.equal(t.buscar("Un texto cualquiera"), null, "lo que no coincide queda igual");
});

test("Idioma: los precios que arma el código también pasan a COP (mismo número)", () => {
  const t = new Traductor({});
  assert.equal(t.buscar("$ 8.000"), "$8,000 COP");
  assert.equal(t.buscar("−$ 2.000"), "−$2,000 COP");
  assert.equal(traducir.precioEnIngles("$ 79.800"), contexto.module.exports.precioEnIngles("$ 79.800"), "script y navegador usan la misma regla");
});

test("Traducir: del código solo junta textos para el visitante (no WhatsApp al obrador ni clases CSS)", () => {
  assert.equal(traducir.esTextoVisible("Tu carrito está vacío: agrega galletas primero."), true);
  assert.equal(traducir.esTextoVisible("Agotado"), true);
  assert.equal(traducir.esTextoVisible("¡Hola Pixel Galletas! Quiero hacer un pedido"), false, "lo lee el obrador, en español");
  assert.equal(traducir.esTextoVisible("*Total:* ${total}"), false);
  assert.equal(traducir.esTextoVisible("mision mision-etapa-${n}"), false);
  assert.equal(traducir.esTextoVisible("GET"), false);
  assert.equal(traducir.esTextoVisible("${w}px Rubik, system-ui, sans-serif"), false);
  assert.equal(traducir.plantillaUtil("{0} {1}"), false, "demasiado genérica: confundiría al motor");
  assert.equal(traducir.plantillaUtil("{0}: {1}"), false);
  assert.equal(traducir.plantillaUtil("Nivel {0} · {1}"), true, "«Nivel 01 · Catálogo» sí se traduce");
  assert.equal(traducir.plantillaUtil("Solo quedan {0} de {1}"), true);
  assert.equal(traducir.mismasVariables("Solo quedan {0} de {1}", "Only {0} of {1} left"), true);
  assert.equal(traducir.mismasVariables("Solo quedan {0} de {1}", "Only {0} left"), false);
});

test("Idioma: traduce una frase armada dentro de otra (Pixelito y el carrito)", () => {
  const t = new Traductor({
    "¡Aquí estoy! 🍪 ¿Qué necesitas?{0}": "Here I am! 🍪 What do you need?{0}",
    "Ya llevas {0} {1} en el carrito.": "You already have {0} {1} in your cart.",
    galletas: "cookies",
  });
  assert.equal(t.buscar("¡Aquí estoy! 🍪 ¿Qué necesitas? Ya llevas 2 galletas en el carrito."),
    "Here I am! 🍪 What do you need? You already have 2 cookies in your cart.");
  assert.equal(t.buscar("¡Aquí estoy! 🍪 ¿Qué necesitas?"), "Here I am! 🍪 What do you need?", "sin carrito, la parte queda vacía");
});

test("Traducir: de los sabores solo toma las descripciones (los nombres son de marca)", () => {
  const motor = traducir.cargarMotor();
  const respuesta = [
    { nombre_sabor: "Pixel Monster", descripcion: "Galleta con  cobertura\nde chocolate blanco." },
    { nombre_sabor: "Pixel Sin Texto", descripcion: null },
    { nombre_sabor: "Pixel Vacío", descripcion: "   " },
  ];
  const d = traducir.descripcionesDeSabores(respuesta, motor);
  assert.deepEqual([...d], ["Galleta con cobertura de chocolate blanco."]);
  assert.deepEqual([...traducir.descripcionesDeSabores({ productos: respuesta }, motor)], [...d], "también si viene envuelta");
  assert.equal(traducir.descripcionesDeSabores({ error: "x" }, motor).size, 0);
});

test("Idioma: el manifest en inglés es la misma app (mismo id, íconos y direcciones)", () => {
  const es = JSON.parse(leer("public/manifest.json"));
  const en = JSON.parse(leer("public/manifest-en.json"));
  assert.equal(en.lang, "en");
  for (const campo of ["name", "short_name", "id", "start_url", "scope", "display", "theme_color", "background_color"]) {
    assert.equal(en[campo], es[campo], `${campo} debe ser igual o el teléfono vería otra app`);
  }
  assert.deepEqual(en.icons, es.icons);
  assert.deepEqual(en.shortcuts.map((a) => a.url), es.shortcuts.map((a) => a.url));
  assert.deepEqual(en.screenshots.map((c) => c.src), es.screenshots.map((c) => c.src));
  assert.notEqual(en.description, es.description);
  assert.match(leer("public/js/idioma.js"), /\/manifest-en\.json/);
});

test("Idioma: la página sin conexión carga el motor y lo tiene guardado para usarse sin red", () => {
  assert.match(leer("public/offline.html"), /<script src="\/js\/idioma\.js"><\/script>\s*<\/head>/);
  const basicos = leer("public/sw.js").match(/const BASICOS = \[([\s\S]*?)\];/)[1];
  for (const url of ["/js/idioma.js", "/i18n/en.json", "/manifest-en.json"]) {
    assert.ok(basicos.includes(`"${url}"`), `${url} debe estar precacheado`);
  }
});

test("Idioma: de un cuadro de texto traduce el ejemplo, nunca lo que escribió el cliente", () => {
  const atributos = { placeholder: "Ej: sin nueces" };
  const escrito = texto("Ej: sin nueces");
  const cuadro = {
    nodeType: 1, tagName: "TEXTAREA", childNodes: [escrito],
    attributes: [{ name: "placeholder", value: atributos.placeholder }],
    hasAttribute: (n) => n in atributos, getAttribute: (n) => atributos[n], setAttribute: (n, v) => { atributos[n] = v; },
  };
  const t = new Traductor({ "Ej: sin nueces": "Ex: no nuts" });
  t.traducir(cuadro);
  assert.equal(atributos.placeholder, "Ex: no nuts");
  assert.equal(escrito.nodeValue, "Ej: sin nueces", "el contenido del cuadro es del cliente");
  const { textos } = recolectar(el("FORM", [cuadro]));
  assert.ok(textos.has("Ej: sin nueces"), "el script junta el ejemplo para DeepL");
  assert.equal(textos.size, 1);
});

// ---------- Mensajes de WhatsApp y textos para compartir en inglés ----------
// Simula idioma.js en inglés: el diccionario traduce solo lo que conoce.
async function enInglesDurante(prueba) {
  const antes = globalThis.PixelIdioma;
  const dic = { "Recoger en el C.C. La Estrella": "Pick up at La Estrella Shopping Center", Torneo: "Tournament" };
  globalThis.PixelIdioma = { actual: () => "en", t: (s) => dic[s] || s };
  try { await prueba(); } finally { if (antes === undefined) delete globalThis.PixelIdioma; else globalThis.PixelIdioma = antes; }
}

test("Inglés: el mensaje del pedido sale en inglés con los mismos datos y precios en COP", async () => {
  const { textoPedido, Pedido } = await import("../public/js/pedidos.js");
  const p = new Pedido({ id: 7, cliente_nombre: "Laura", cliente_telefono: "3001234567", entrega: "recoger", envio: 0,
    total: "16000", descuento: "0", notas: "sin nueces", detalles: [{ nombre_sabor: "Pixel Monster", precio_unitario: "8000", cantidad: 2 }] });
  const espanol = textoPedido(p);
  assert.match(espanol, /¡Nuevo pedido Pixel Galletas!/, "sin idioma.js sigue en español");
  await enInglesDurante(() => {
    const texto = textoPedido(p, "https://www.pixelgalletas.com/s/monster.html");
    for (const parte of ["*New Pixel Galletas order!* #7", "*Customer:* Laura", "*Phone:* 3001234567",
      "*Delivery:* Pick up at La Estrella Shopping Center — free", "• 2 × Pixel Monster — $16,000 COP",
      "*Total:* $16,000 COP", "*Notes:* sin nueces", "Photo: https://www.pixelgalletas.com/s/monster.html"]) {
      assert.ok(texto.includes(parte), parte);
    }
    assert.doesNotMatch(texto, /Cliente|Teléfono|Entrega|gratis/);
  });
});

test("Inglés: cotización, contacto, Pixelito y victoria también cambian", async () => {
  const { mensajeCotizacion } = await import("../public/js/pedidos-grandes.js");
  const { enlazarContacto } = await import("../public/js/contacto.js");
  const { textoVictoria } = await import("../public/js/mision.js");
  const { EN, precioEn } = await import("../public/js/textos-en.js");
  await enInglesDurante(() => {
    const cot = mensajeCotizacion({ cantidad: 100, ocasion: "Torneo", fecha: "2026-12-15", zona: "Cúcuta", nombre: "Andrés" }, true);
    for (const parte of ["I'm Andrés", "100 cookies", "Occasion: Tournament", "December 15, 2026", "Cúcuta", "can you have them ready"]) {
      assert.ok(cot.includes(parte), parte);
    }
    const elementos = {};
    enlazarContacto({ getElementById: (id) => (elementos[id] ??= { id, href: "", textContent: "" }) });
    assert.ok(decodeURIComponent(elementos["link-whatsapp"].href).includes("I'd like to place an order"));
    assert.ok(decodeURIComponent(elementos["link-caja-mensual"].href).includes("monthly box"));
    assert.equal(textoVictoria("https://pixel.example"), "🏆 Mission complete! My Pixel Galletas just arrived 🍪. Get yours at https://pixel.example");
  });
  assert.match(EN.pixelito, /Pixelito sent me/);
  assert.equal(precioEn(42000), "$42,000 COP");
  assert.equal(precioEn(-3000), "−$3,000 COP");
  assert.equal(EN.comboGalletas(1), "1 cookie");
});

test("Traducir: los textos ya en inglés (textos-en.js) no se mandan a DeepL", () => {
  const { salida } = traducir.juntarTextos(traducir.cargarMotor());
  const todos = [...salida.textos, ...salida.plantillas];
  assert.ok(!todos.some((t) => /Pixelito sent me|Mission complete|place an order/.test(t)));
});

// ---------- 1.15.1: textos que el script no encontraba ----------
test("Traducir: lee las plantillas que van dentro de otra plantilla", () => {
  const codigo = 'const a = `Las barras: ${lista.map((b) => `${b.icono} ${b.nombre}`).join(", ")}. Fin`; // `comentario ${x}`\n' +
    "const r = /no `es` texto/g; const c = 'Hola \\'mundo\\'';";
  const cadenas = traducir.leerCadenas(codigo).map((c) => c.cadena);
  assert.ok(cadenas.includes("Las barras: ${}. Fin"), "la de afuera, con su parte variable");
  assert.ok(cadenas.includes("${} ${}"), "la de adentro también se lee");
  assert.ok(cadenas.includes(", "));
  assert.ok(cadenas.includes("Hola 'mundo'"));
  assert.ok(!cadenas.some((c) => /comentario|no `es`/.test(c)), "ni comentarios ni expresiones regulares");
  assert.deepEqual(traducir.leerCadenas("`Uno ${`dos ${x}`} tres` + `cuatro`", { soloPrimera: true }).map((c) => c.cadena), ["Uno ${} tres"]);
});

test("Traducir: descarta plantillas abiertas por los dos lados", () => {
  assert.equal(traducir.plantillaUtil("{0} {1} para el {2}%{3}"), false);
  assert.equal(traducir.plantillaUtil("{0} {1} en el menú"), true, "termina en texto fijo: sirve");
  assert.equal(traducir.plantillaUtil("Faltan {0} para el {1}%{2}"), true);
});

test("Traducir: junta los mensajes del servidor con partes variables y los de los límites", () => {
  const { salida } = traducir.juntarTextos(traducir.cargarMotor());
  for (const p of ["El sabor {0} está agotado por ahora", "De {0} solo quedan {1} {2}", "Alguien se adelantó con {0}: ya no quedan unidades suficientes. Revisa tu carrito e inténtalo de nuevo."]) {
    assert.ok(salida.plantillas.has(p), p);
  }
  assert.ok(salida.textos.has("Demasiados intentos de acceso. Espera unos minutos e inténtalo de nuevo."));
  assert.ok(salida.textos.has("Error al crear el pedido"));
});

test("Idioma: con el diccionario real, Pixelito, el juego y el servidor salen enteros en inglés", () => {
  const t = new Traductor(JSON.parse(leer("public/i18n/en.json")));
  assert.equal(t.buscar("¡Pilas! ⚡ Te faltan 2 galletas para el 5% de descuento y el domicilio GRATIS."),
    "Heads up! ⚡ Just 2 more cookies for 5% off and FREE delivery.");
  assert.equal(t.buscar("Faltan 3 para el 5% + envío gratis"), "3 more for 5% off + free delivery");
  assert.equal(t.buscar("¡Combo ×2! 30 puntos."), "Combo ×2! 30 points.");
  assert.equal(t.buscar("45 puntos."), "45 points.");
  assert.equal(t.buscar("Rango: "), "Rank:");
  assert.equal(t.buscar("El sabor Pixel Monster está agotado por ahora"), "Pixel Monster is currently out of stock");
  assert.equal(t.buscar("De Pixel Monster solo quedan 2 unidades"), "Only 2 units of Pixel Monster left");
  assert.match(t.buscar("Las barras son tres: 🍬 Dulce, 🍫 Chocolate, 🌈 Mezcla. Dulce es qué tan dulce es, Chocolate es cuánto chocolate lleva, y Mezcla dice si es un solo sabor, la fusión de dos o todos combinados. Entre más cerca de 5, más fuerte."),
    /^There are three bars: 🍬 Sweet, 🍫 Chocolate, 🌈 Mix\. .* The closer to 5, the stronger\.$/);
  assert.equal(t.buscar("$ 7.000"), "$7,000 COP", "el precio del selector del combo, en su propio trozo de texto");
});

// ---------- 1.16: globo de idiomas en la torre flotante ----------
test("Idioma: cada página trae el globo como componente de Lit, con la lista de idiomas y sus banderas", () => {
  for (const pagina of PAGINAS) {
    const html = leer(`public/${pagina}`);
    assert.ok(html.includes('<pixel-selector-idioma class="idioma-selector ajuste-flotante"></pixel-selector-idioma>'), `${pagina}: componente del globo`);
    assert.ok(html.includes('<script type="module" src="/js/componentes/selector-idioma.js"></script>'), `${pagina}: módulo del componente`);
    // El globo va primero en la torre, antes del tema.
    assert.ok(html.indexOf("<pixel-selector-idioma") < html.indexOf('id="tema-boton"'), `${pagina}: orden de la torre`);
  }
  for (const bandera of ["co", "us"]) assert.ok(fs.existsSync(path.join(raiz, "public", "img", "banderas", `${bandera}.svg`)));
  const componente = leer("public/js/componentes/selector-idioma.js");
  assert.ok(componente.includes('import { LitElement, html } from "/vendor/lit.js"'), "usa Lit empaquetado en el propio sitio");
  assert.match(componente, /createRenderRoot\(\) \{\s*return this;/, "sin shadow DOM: le llegan los estilos y la traducción");
  for (const parte of ['id="idioma-boton"', 'id="idioma-panel"', "data-idioma-opcion=", 'translate="no"', "/img/banderas/co.svg", "/img/banderas/us.svg", '"Español"', '"English"']) {
    assert.ok(componente.includes(parte), parte);
  }
  assert.ok(componente.includes('e.key === "Escape"'), "Escape cierra la lista");
  assert.ok(leer("public/js/idioma.js").includes("cambiar: function (nuevo) { cambiar(nuevo); }"), "idioma.js le presta el cambio de idioma");
  assert.ok(fs.existsSync(path.join(raiz, "public", "vendor", "lit.js")), "Lit empaquetado (npm run vendor:lit)");
});

test("Idioma: mide el cambio de idioma y la visita en inglés con la medición propia", () => {
  const motor = leer("public/js/idioma.js");
  assert.match(motor, /medir\(idioma === "en" \? "idioma_ingles" : "idioma_espanol"\)/);
  assert.match(motor, /fetch\("\/api\/eventos"/, "a la misma API del sitio, sin terceros");
  assert.match(motor, /pixel_galletas_visita_ingles/, "la visita en inglés se cuenta una vez por visita");
  assert.doesNotMatch(motor, /document\.cookie/, "sin cookies");
});
