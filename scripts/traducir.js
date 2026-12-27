// Traduce el sitio al inglés con DeepL y guarda el resultado en
// public/i18n/en.json (texto en español → texto en inglés).
//
// Uso:
//   npm run traducir -- --ensayo      cuenta textos y caracteres; no llama a DeepL
//   npm run traducir -- --limite 5    traduce solo 5 textos nuevos (prueba)
//   npm run traducir                  traduce todo lo que falte
//   npm run traducir -- --limpiar     además borra de en.json los textos que ya no están
//
// La clave se lee de DEEPL_API_KEY en el .env de este computador. Nunca se
// imprime ni sale de aquí: el sitio publicado solo lee en.json ya traducido.
//
// Cómo encuentra los textos: arma un árbol de cada página con un analizador de
// HTML pequeño y le aplica las MISMAS funciones de public/js/idioma.js
// (recolectar, canonico), así las claves coinciden exactamente con las que
// busca el navegador. Solo pide a DeepL lo que aún no está en en.json, y nunca
// pisa una traducción existente (las correcciones a mano se respetan).
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const RAIZ = path.join(__dirname, "..");
const PUBLICO = path.join(RAIZ, "public");
const DICCIONARIO = path.join(PUBLICO, "i18n", "en.json");
// _fotos-dyme.html es una página interna de fotos, sin textos para clientes.
const EXCLUIDAS = new Set(["_fotos-dyme.html"]);

// Nombres propios que se quedan igual en inglés.
const NO_TRADUCIR = ["Pixel Galletas", "Pixelito", "Bakery VDOGames", "Special Edition", "Nequi", "WhatsApp",
  "Instagram", "Telegram", "Vercel", "Aiven", "DeepL", "Cúcuta", "Villa del Rosario", "Los Patios", "El Zulia",
  "Centro Comercial La Estrella", "La Estrella", "Norte de Santander", "@pixel_galletas", "DYME",
  // Nombres de los idiomas en el globo: cada uno va escrito en su propio idioma.
  "Español", "English"];

// Palabras sueltas que el código mete dentro de sus plantillas («Ya llevas
// ${n} ${"galleta" o "galletas"} en el carrito»). DeepL no las ve porque llegan
// como partes variables: se fijan aquí, y --limpiar nunca las borra.
const VOCABULARIO = {
  galleta: "cookie",
  galletas: "cookies",
  sabor: "flavor",
  sabores: "flavors",
  "+ envío gratis": "+ free delivery",
  // Contador de cada familia del catálogo (`${n} ${"sabor"/"sabores"}`): la
  // plantilla del código es «{0} {1}», demasiado genérica, así que va precisa.
  "{0} sabores": "{0} flavors",
  "{0} sabor": "{0} flavor",
  // Panel de logros, para lectores de pantalla (el filtro descarta lo que va
  // entre paréntesis porque parece CSS).
  "(desbloqueado)": "(unlocked)",
  "(por conseguir)": "(still to unlock)",
  // Carrito flotante (`${n} ${"galleta"/"galletas"} · ${total}`).
  "{0} galletas · {1}": "{0} cookies · {1}",
  "{0} galleta · {1}": "{0} cookie · {1}",
  // Marcador del minijuego («Rango: » + nombre en negrita) y los puntos de cada
  // galleta atrapada (`${puntos} puntos.`: una sola palabra fija, el filtro la
  // descarta como si fuera una clave).
  "Rango:": "Rank:",
  "{0} puntos.": "{0} points.",
  // Listas que Pixelito arma uniendo tablas fijas del código (stats-sabores.js
  // y DESCUENTOS de pedidos.js). Si esas tablas cambian, hay que cambiar esto.
  "🍬 Dulce, 🍫 Chocolate, 🌈 Mezcla": "🍬 Sweet, 🍫 Chocolate, 🌈 Mix",
  // Las mismas barras, una por una, en la ficha de cada galleta.
  "🍬 Dulce": "🍬 Sweet",
  "🌈 Mezcla": "🌈 Mix",
  "5% desde 12, 8% desde 24, 10% desde 48": "5% from 12, 8% from 24, 10% from 48",
  // Servidor: «De Pixel Monster solo quedan 2 unidades».
  unidad: "unit",
  unidades: "units",
  // Panel: «App: 3 instalaciones · …» (palabra suelta dentro de la plantilla).
  instalación: "install",
  instalaciones: "installs",
};

const CONTEXTO ="Sitio web de Pixel Galletas, una tienda pequeña de galletas tipo Nueva York con temática de " +
  "videojuegos en Cúcuta, Colombia. Tono cercano, alegre y claro; los textos legales en tono serio y neutral.";

// ---------- Funciones compartidas con el navegador ----------
function cargarMotor() {
  const contexto = { module: { exports: {} }, Set };
  vm.runInNewContext(fs.readFileSync(path.join(PUBLICO, "js", "idioma.js"), "utf8"), contexto);
  return contexto.module.exports;
}

// ---------- Analizador de HTML pequeño ----------
// Arma nodos con la misma forma que usa idioma.js: nodeType, tagName,
// attributes [{name, value}], childNodes y nodeValue.
const VACIOS = new Set(["AREA", "BASE", "BR", "COL", "EMBED", "HR", "IMG", "INPUT", "LINK", "META", "SOURCE", "TRACK", "WBR"]);
const CRUDOS = new Set(["SCRIPT", "STYLE", "TEXTAREA"]); // su contenido es texto crudo
const ENTIDADES = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " ", copy: "©" };

function decodificarHtml(texto) {
  return texto.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (todo, e) => {
    if (e[0] === "#") return String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return Object.prototype.hasOwnProperty.call(ENTIDADES, e) ? ENTIDADES[e] : todo;
  });
}

function leerAtributos(texto) {
  const lista = [];
  const re = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  let m;
  while ((m = re.exec(texto))) lista.push({ name: m[1].toLowerCase(), value: decodificarHtml(m[2] ?? m[3] ?? m[4] ?? "") });
  return lista;
}

function analizar(html) {
  const raiz = { nodeType: 1, tagName: "#RAIZ", attributes: [], childNodes: [] };
  const pila = [raiz];
  const re = /<!--[\s\S]*?-->|<![^>]*>|<(\/?)([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|[^<]+|</g;
  let m;
  while ((m = re.exec(html))) {
    const actual = pila[pila.length - 1];
    const texto = m[0];
    if (texto.startsWith("<!")) continue; // comentarios y DOCTYPE
    if (!m[2]) { actual.childNodes.push({ nodeType: 3, nodeValue: decodificarHtml(texto) }); continue; }
    const nombre = m[2].toLowerCase() === "svg" ? "svg" : m[2].toUpperCase();
    if (m[1]) { // cierre: sube hasta la etiqueta que cierra
      for (let i = pila.length - 1; i > 0; i--) {
        if (pila[i].tagName === nombre) { pila.length = i; break; }
      }
      continue;
    }
    const nodo = { nodeType: 1, tagName: nombre, attributes: leerAtributos(m[3]), childNodes: [] };
    actual.childNodes.push(nodo);
    if (CRUDOS.has(nombre)) {
      const cierre = html.toLowerCase().indexOf(`</${nombre.toLowerCase()}`, re.lastIndex);
      const fin = cierre < 0 ? html.length : cierre;
      nodo.childNodes.push({ nodeType: 3, nodeValue: html.slice(re.lastIndex, fin) });
      re.lastIndex = cierre < 0 ? html.length : html.indexOf(">", cierre) + 1;
      continue;
    }
    if (!VACIOS.has(nombre) && !/\/\s*$/.test(m[3])) pila.push(nodo);
  }
  return raiz;
}

function buscarEtiqueta(nodo, nombre) {
  if (nodo.tagName === nombre) return nodo;
  for (const h of nodo.childNodes || []) {
    if (h.nodeType !== 1) continue;
    const r = buscarEtiqueta(h, nombre);
    if (r) return r;
  }
  return null;
}

// ---------- Precios sueltos ----------
// Un texto que es solo un precio («$7.000», «$ 79.800», «−$ 0») no tiene
// letras y no va a DeepL: se convierte con una regla fija al formato que se
// eligió para inglés, «$7,000 COP» (COP para que nadie lo lea como dólares).
const SOLO_PRECIO = /^([−-]?)\$\s?(\d{1,3}(?:\.\d{3})*)$/;

// La regla vive en idioma.js (la usa también el navegador): una sola fuente.
let motorCompartido = null;
function precioEnIngles(texto) {
  if (!SOLO_PRECIO.test(texto)) return null;
  motorCompartido = motorCompartido || cargarMotor();
  return motorCompartido.precioEnIngles(texto);
}

function juntarPrecios(nodo, motor, salida) {
  if (!nodo) return salida;
  if (nodo.nodeType === 3) {
    const t = motor.normalizar(nodo.nodeValue);
    if (SOLO_PRECIO.test(t)) salida.add(t);
    return salida;
  }
  if (nodo.nodeType !== 1 || motor.OMITIR[nodo.tagName]) return salida;
  if ((nodo.attributes || []).some((a) => a.name === "translate" && a.value === "no")) return salida;
  for (const h of nodo.childNodes || []) juntarPrecios(h, motor, salida);
  return salida;
}

// ---------- Textos que arma el código (public/js) ----------
// El código pone textos en la página mientras se usa (mensajes del carrito,
// Pixelito, logros, avisos). Se juntan sus cadenas en español: las fijas van
// tal cual y las plantillas con partes variables (`Nivel ${n} · ${nombre}`)
// se guardan como «Nivel {0} · {1}». idioma.js las reconoce y traduce las
// partes variables que estén en el diccionario (y los precios a COP).
// textos-en.js ya está en inglés (mensajes de WhatsApp e imágenes).
const JS_EXCLUIDOS = new Set(["idioma.js", "sw.js", "textos-en.js"]);
const RE_LETRAS = /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{2,}/;

function esTextoVisible(cadena) {
  const t = cadena.replace(/\$\{[^}]*\}/g, "").trim();
  if (!RE_LETRAS.test(t)) return false;
  if (/^(https?:|\/|#|\.|\[|data-|aria-|--|Bearer\b)/.test(t)) return false;
  if (/[{};=<>]|=>|\w\(|\bfunction\b|\breturn\b/.test(t)) return false;
  if (/\d(px|rem|em|ms|vh|vw)\b|^\(.*\)$|monospace|sans-serif|system-ui/.test(t)) return false;
  // Mensajes de WhatsApp que llegan al obrador: se quedan en español y nunca
  // se ven en la página («¡Hola Pixel Galletas!…», *negritas*, viñetas •).
  if (/^¡Hola Pixel Galletas!|\*[^*]+\*|^•/.test(t)) return false;
  // Listas de clases CSS («mision mision-etapa-{0}», «calc-pieza-{0}»).
  if (/^[a-z0-9\s-]+$/.test(t) && /[a-z]-/.test(t)) return false;
  if (!/\s/.test(t)) {
    if (/[-_./:@]/.test(t)) return false;              // ids, rutas, claves
    if (/[a-z][A-Z]/.test(t)) return false;             // camelCase
    if (/^[A-Z]{2,}$/.test(t)) return false;            // GET, POST, COP…
    if (!/^[A-ZÁÉÍÓÚÑ¡¿]/.test(t)) return false;        // palabra suelta en minúscula: clave
    if (/^(Escape|Enter|Tab|Space|Backspace|Home|End|Token|Arrow\w+)$/.test(t)) return false; // teclas y claves
  }
  return true;
}

// Una plantilla solo sirve si tiene al menos 5 letras fijas: «{0} {1}» o
// «{0}: {1}» confundirían al motor con cualquier texto («Nivel {0} · {1}» sí).
// Tampoco sirve si empieza con dos partes variables seguidas Y termina en otra
// («{0} {1} para el {2}%{3}»): queda abierta por los dos lados, así que el
// motor la aplicaba a frases que no eran suyas («¡Pilas! Te faltan 2 galletas
// para el 10% de descuento…» salía mitad en inglés). «{0} {1} en el menú» sí
// sirve: termina en texto fijo.
function plantillaUtil(plantilla) {
  const letras = plantilla.replace(/\{\d+\}/g, "").match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g) || [];
  if (/^\{\d+\}\s*\{\d+\}/.test(plantilla) && /\{\d+\}$/.test(plantilla)) return false;
  return letras.length >= 5;
}

// Lee las cadenas de un archivo JS: "texto", 'texto' y `plantillas`, también
// las que van DENTRO de otra plantilla (`Son ${lista.map((x) => `${x} y`)}`).
// Una expresión regular no puede seguir ese anidamiento, por eso se recorre
// carácter por carácter. Cada parte variable de una plantilla queda como «${}».
// Devuelve [{ comilla, cadena }]. Con soloPrimera, solo la plantilla con la
// que empieza el código (sin las que lleva dentro).
function leerCadenas(codigo, { soloPrimera = false } = {}) {
  const salida = [];
  const n = codigo.length;
  let i = 0;
  let previo = ""; // último carácter con contenido: decide si «/» abre una regex
  const ESCAPES = { n: " ", t: " ", r: "" };
  const escape = () => { const c = codigo[i + 1]; i += 2; return c in ESCAPES ? ESCAPES[c] : c; };
  function comillas(q) {
    let s = ""; i++;
    while (i < n && codigo[i] !== q && codigo[i] !== "\n") s += codigo[i] === "\\" ? escape() : codigo[i++];
    i++;
    salida.push({ comilla: q, cadena: s });
  }
  function plantilla() {
    let s = ""; i++;
    while (i < n && codigo[i] !== "`") {
      if (codigo[i] === "\\") { s += escape(); continue; }
      if (codigo[i] === "$" && codigo[i + 1] === "{") { i += 2; expresion(); s += "${}"; continue; }
      s += codigo[i++];
    }
    i++;
    salida.push({ comilla: "`", cadena: s });
  }
  function expresion() { // hasta la llave que la cierra
    let prof = 0;
    while (i < n) {
      const c = codigo[i];
      if (c === "}" && prof === 0) { i++; return; }
      if (c === "{") prof++;
      else if (c === "}") prof--;
      if (c === "`") { plantilla(); continue; }
      if (c === '"' || c === "'") { comillas(c); continue; }
      i++;
    }
  }
  while (i < n) {
    const c = codigo[i];
    if (c === "/" && codigo[i + 1] === "/") { while (i < n && codigo[i] !== "\n") i++; continue; }
    if (c === "/" && codigo[i + 1] === "*") { const fin = codigo.indexOf("*/", i + 2); i = fin < 0 ? n : fin + 2; continue; }
    if (c === "/" && (previo === "" || /[(,=:[!&|?{};]/.test(previo))) { // una regex: se salta entera
      i++;
      let clase = false;
      while (i < n && codigo[i] !== "\n") {
        const d = codigo[i];
        if (d === "\\") { i += 2; continue; }
        if (d === "[") clase = true;
        else if (d === "]") clase = false;
        else if (d === "/" && !clase) break;
        i++;
      }
      i++;
      previo = "x";
      continue;
    }
    if (c === '"' || c === "'") { comillas(c); previo = "x"; continue; }
    if (c === "`") { plantilla(); if (soloPrimera) return salida.slice(-1); previo = "x"; continue; }
    if (!/\s/.test(c)) previo = c;
    i++;
  }
  return salida;
}

// Todos los .js de public/js, también los de sus carpetas (componentes/).
function archivosJs(carpeta) {
  return fs.readdirSync(carpeta, { withFileTypes: true }).flatMap((e) => {
    const ruta = path.join(carpeta, e.name);
    if (e.isDirectory()) return archivosJs(ruta);
    return e.name.endsWith(".js") && !JS_EXCLUIDOS.has(e.name) ? [ruta] : [];
  }).sort();
}

function juntarTextosJs(motor, salida) {
  for (const ruta of archivosJs(path.join(PUBLICO, "js"))) {
    for (const { comilla, cadena } of leerCadenas(fs.readFileSync(ruta, "utf8"))) {
      if (!esTextoVisible(cadena)) continue;
      if (comilla === "`" && cadena.includes("${}")) {
        let k = 0;
        const plantilla = motor.normalizar(cadena.replace(/\$\{\}/g, () => `{${k++}}`));
        if (plantillaUtil(plantilla)) salida.plantillas.add(plantilla);
      } else {
        salida.textos.add(motor.normalizar(cadena));
      }
    }
  }
  return salida;
}

// ---------- Mensajes que manda el servidor (src) ----------
// Errores y avisos de la API que la página muestra tal cual («No encontramos
// un pedido con ese número y teléfono…», «Credenciales inválidas»).
// También los que llevan partes variables (`El sabor ${nombre} está agotado`),
// los de errorInterno(res, "Error al …") y los avisos de los límites de
// intentos (src/middlewares/limites.js), que antes se quedaban en español.
const RE_MENSAJE_API = /\b(?:error|mensaje)\s*:\s*"([^"\\]{8,})"/g;
const RE_MENSAJE_PLANTILLA = /\b(?:error|mensaje)\s*:\s*`/g;
const RE_ERROR_INTERNO = /errorInterno\(\s*res\s*,\s*"([^"\\]{8,})"/g;
const RE_AVISO_LIMITE = /^\s*"([^"\\]{15,})",?\s*$/gm;

function juntarMensajesServidor(motor, salida, carpeta = path.join(RAIZ, "src")) {
  for (const entrada of fs.readdirSync(carpeta, { withFileTypes: true })) {
    const ruta = path.join(carpeta, entrada.name);
    if (entrada.isDirectory()) { juntarMensajesServidor(motor, salida, ruta); continue; }
    if (!entrada.name.endsWith(".js")) continue;
    let m;
    const codigo = fs.readFileSync(ruta, "utf8");
    while ((m = RE_MENSAJE_API.exec(codigo))) salida.textos.add(motor.normalizar(m[1]));
    while ((m = RE_ERROR_INTERNO.exec(codigo))) salida.textos.add(motor.normalizar(m[1]));
    if (entrada.name === "limites.js") {
      while ((m = RE_AVISO_LIMITE.exec(codigo))) salida.textos.add(motor.normalizar(m[1]));
    }
    // Plantillas: se leen desde la comilla con el mismo lector del JS del sitio.
    while ((m = RE_MENSAJE_PLANTILLA.exec(codigo))) {
      const [primera] = leerCadenas(codigo.slice(m.index + m[0].length - 1), { soloPrimera: true });
      if (!primera || !primera.cadena.includes("${}")) continue;
      let k = 0;
      const plantilla = motor.normalizar(primera.cadena.replace(/\$\{\}/g, () => `{${k++}}`));
      if (plantillaUtil(plantilla)) salida.plantillas.add(plantilla);
    }
  }
  return salida;
}

// ---------- Sabores de la base de datos ----------
// Los sabores no están en el código: los trae la página desde la API. Se leen
// de la lista pública del sitio publicado (la misma que ve cualquier visitante),
// así el script no necesita la base de datos ni sus contraseñas. Los nombres
// («Pixel Monster») son de marca y se quedan igual; solo se traducen las
// descripciones. Si se agrega un sabor, basta con volver a correr el script.
const API_SABORES = "https://www.pixelgalletas.com/api/productos";

function descripcionesDeSabores(respuesta, motor) {
  const lista = Array.isArray(respuesta) ? respuesta : (respuesta && (respuesta.productos || respuesta.data)) || [];
  const descripciones = new Set();
  for (const p of lista) {
    const d = motor.normalizar(String((p && p.descripcion) || ""));
    if (motor.tieneLetras(d)) descripciones.add(d);
  }
  return descripciones;
}

async function juntarSabores(motor, salida, url = API_SABORES) {
  try {
    // Máximo 15 s: con la red lenta el script no se queda esperando para siempre.
    const r = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error(`respondió ${r.status}`);
    const descripciones = descripcionesDeSabores(await r.json(), motor);
    for (const d of descripciones) salida.textos.add(d);
    return descripciones.size;
  } catch (e) {
    console.log(`(No se pudieron leer los sabores de ${url}: ${e.message}. Se sigue sin ellos.)`);
    return null;
  }
}

// ---------- Juntar los textos del sitio ----------
function juntarTextos(motor) {
  const salida = { textos: new Set(), conFormato: new Set(), precios: new Set(), plantillas: new Set() };
  // Las de la raíz y las de cada sabor (public/s, scripts/paginas-sabores.py).
  const paginas = [...fs.readdirSync(PUBLICO), ...fs.readdirSync(path.join(PUBLICO, "s")).map((f) => `s/${f}`)]
    .filter((f) => f.endsWith(".html") && !EXCLUIDAS.has(f)).sort();
  for (const pagina of paginas) {
    const arbol = analizar(fs.readFileSync(path.join(PUBLICO, pagina), "utf8"));
    const titulo = buscarEtiqueta(arbol, "TITLE");
    if (titulo) {
      const t = motor.normalizar(titulo.childNodes.map((n) => n.nodeValue || "").join(""));
      if (motor.tieneLetras(t)) salida.textos.add(t);
    }
    const cuerpo = buscarEtiqueta(arbol, "BODY") || arbol;
    motor.recolectar(cuerpo, salida);
    juntarPrecios(cuerpo, motor, salida.precios);
  }
  juntarTextosJs(motor, salida);
  juntarMensajesServidor(motor, salida);
  return { salida, paginas };
}

// ---------- Preparar cada texto para DeepL ----------
const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;" };
const escapar = (t) => t.replace(/[&<>]/g, (c) => ESCAPES[c]);

// Los nombres propios van en <span translate="no"> para que DeepL los deje igual.
function protegerNombres(html) {
  let resultado = html;
  for (const nombre of [...NO_TRADUCIR].sort((a, b) => b.length - a.length)) {
    resultado = resultado.split(escapar(nombre)).join(`\u0000${NO_TRADUCIR.indexOf(nombre)}\u0001`);
  }
  // \u0000 y \u0001 son marcas propias (caracteres que nunca aparecen en un texto) que rodean el
  // número de un nombre protegido; son de control a propósito.
  // eslint-disable-next-line no-control-regex
  return resultado.replace(/\u0000(\d+)\u0001/g, (todo, i) => `<span translate="no">${escapar(NO_TRADUCIR[i])}</span>`);
}

// Texto con formato: se escapa solo el texto, las etiquetas simples quedan.
function aPeticion(texto, conFormato) {
  const html = conFormato
    ? texto.split(/(<\/?[a-z]+>)/).map((parte, i) => (i % 2 ? parte : escapar(parte))).join("")
    : escapar(texto);
  // Las partes variables de una plantilla ({0}, {1}…) tampoco se traducen.
  return protegerNombres(html).replace(/\{(\d+)\}/g, '<span translate="no">{$1}</span>');
}

// Una plantilla traducida tiene que conservar todas sus partes variables.
function mismasVariables(original, traducido) {
  const variables = (t) => (t.match(/\{\d+\}/g) || []).sort().join(",");
  return variables(original) === variables(traducido);
}

function deRespuesta(html, conFormato, motor) {
  const limpio = html.replace(/<span translate="no">([\s\S]*?)<\/span>/g, "$1");
  return conFormato ? motor.normalizar(limpio) : motor.normalizar(motor.decodificar(limpio));
}

// ---------- DeepL ----------
const URL_FREE = "https://api-free.deepl.com/v2/translate";
const URL_PRO = "https://api.deepl.com/v2/translate";

async function pedirDeepL(textos, clave) {
  // Las claves gratuitas suelen terminar en ":fx" y usan otra dirección; si la
  // primera responde que no es la correcta (403), se prueba la otra.
  const urls = clave.endsWith(":fx") ? [URL_FREE, URL_PRO] : [URL_PRO, URL_FREE];
  let ultimoError = null;
  for (const url of urls) {
    const r = await fetch(url, {
      method: "POST",
      headers: { Authorization: `DeepL-Auth-Key ${clave}`, "Content-Type": "application/json" },
      body: JSON.stringify({ text: textos, source_lang: "ES", target_lang: "EN-US", tag_handling: "html", context: CONTEXTO }),
    });
    if (r.ok) return (await r.json()).translations.map((t) => t.text);
    ultimoError = `DeepL respondió ${r.status} (${url.includes("free") ? "dirección gratuita" : "dirección de pago"}): ${(await r.text()).slice(0, 200)}`;
    if (r.status !== 403) break;
  }
  throw new Error(ultimoError);
}

// Grupos de hasta 40 textos y ~20 000 caracteres por petición.
function enGrupos(lista) {
  const grupos = [];
  let grupo = [];
  let tamano = 0;
  for (const item of lista) {
    if (grupo.length && (grupo.length >= 40 || tamano + item.peticion.length > 20000)) { grupos.push(grupo); grupo = []; tamano = 0; }
    grupo.push(item);
    tamano += item.peticion.length;
  }
  if (grupo.length) grupos.push(grupo);
  return grupos;
}

// ---------- Programa ----------
async function principal() {
  const args = process.argv.slice(2);
  const ensayo = args.includes("--ensayo");
  const i = args.indexOf("--limite");
  const limite = i >= 0 ? Number(args[i + 1]) : Infinity;

  const motor = cargarMotor();
  const { salida, paginas } = juntarTextos(motor);
  const sabores = await juntarSabores(motor, salida);
  const existente = fs.existsSync(DICCIONARIO) ? JSON.parse(fs.readFileSync(DICCIONARIO, "utf8")) : {};
  // Las plantillas son texto plano (sin etiquetas): van como los textos.
  const todos = [...[...salida.textos, ...salida.plantillas].map((t) => [t, false]), ...[...salida.conFormato].map((t) => [t, true])];
  const pendientes = todos
    .filter(([t]) => !(t in existente) && !NO_TRADUCIR.includes(t))
    .map(([texto, conFormato]) => ({ texto, conFormato, peticion: aPeticion(texto, conFormato) }));
  const caracteres = pendientes.reduce((s, p) => s + p.texto.length, 0);

  console.log(`Páginas revisadas: ${paginas.length} (${paginas.join(", ")})`);
  if (sabores !== null) console.log(`Descripciones de sabores (desde la API): ${sabores}`);
  console.log(`Textos encontrados: ${todos.length} (${salida.conFormato.size} con formato)`);
  console.log(`Ya traducidos en en.json: ${todos.filter(([t]) => t in existente).length}`);
  console.log(`Nombres propios que no se traducen: ${todos.filter(([t]) => NO_TRADUCIR.includes(t)).length}`);
  console.log(`Por traducir: ${pendientes.length} textos, unos ${caracteres.toLocaleString("es-CO")} caracteres`);
  // Precios sueltos: se convierten aquí mismo, sin DeepL ni clave.
  const precios = [...salida.precios].filter((p) => !(p in existente));
  console.log(`Precios sueltos por convertir a «$X,XXX COP»: ${precios.length}`);
  const enUso = new Set([...todos.map(([t]) => t), ...salida.precios, ...Object.keys(VOCABULARIO)]);
  const vocabularioNuevo = Object.keys(VOCABULARIO).filter((k) => !(k in existente));
  const sobrantes = Object.keys(existente).filter((k) => !enUso.has(k));
  // Sin la lista de sabores, --limpiar borraría sus descripciones: no se limpia.
  const limpiar = args.includes("--limpiar") && sabores !== null;
  if (args.includes("--limpiar") && sabores === null) console.log("(--limpiar se omite: sin los sabores borraría sus traducciones.)");
  if (sobrantes.length) {
    console.log(`(En en.json hay ${sobrantes.length} textos que ya no aparecen en las páginas; ` +
      `${limpiar && !ensayo ? "se borran" : "se dejan, usa --limpiar para borrarlos"}.)`);
  }

  if (ensayo) {
    console.log("\nModo ensayo: no se llamó a DeepL. Ejemplos de lo que se pediría:");
    for (const p of pendientes.slice(0, 8)) console.log(`  · ${p.texto.slice(0, 90)}${p.texto.length > 90 ? "…" : ""}`);
    for (const p of precios.slice(0, 4)) console.log(`  · ${p}  →  ${precioEnIngles(p)}  (precio, sin DeepL)`);
    return;
  }

  const diccionario = { ...existente };
  if (limpiar) for (const k of sobrantes) delete diccionario[k];
  for (const p of precios) diccionario[p] = precioEnIngles(p);
  for (const k of vocabularioNuevo) diccionario[k] = VOCABULARIO[k];
  const lote = pendientes.slice(0, limite);
  if (!lote.length) {
    if ((limpiar && sobrantes.length) || precios.length || vocabularioNuevo.length) fs.writeFileSync(DICCIONARIO, JSON.stringify(diccionario, null, 2) + "\n");
    console.log(precios.length ? `\nListo: ${precios.length} precios convertidos. No hay textos nuevos para DeepL.` : "\nNo hay nada nuevo que traducir.");
    return;
  }

  require("dotenv").config({ path: path.join(RAIZ, ".env"), quiet: true });
  const clave = (process.env.DEEPL_API_KEY || "").trim();
  if (!clave) throw new Error("Falta DEEPL_API_KEY en el archivo .env (una línea: DEEPL_API_KEY=tu-clave).");
  console.log(`\nTraduciendo ${lote.length} textos con DeepL…`);
  let hechos = 0;
  for (const grupo of enGrupos(lote)) {
    const respuestas = await pedirDeepL(grupo.map((g) => g.peticion), clave);
    grupo.forEach((g, k) => {
      const traducido = deRespuesta(respuestas[k], g.conFormato, motor);
      if (!mismasVariables(g.texto, traducido)) { console.log(`  (se descarta, perdió una parte variable: ${g.texto.slice(0, 60)})`); return; }
      diccionario[g.texto] = traducido;
    });
    hechos += grupo.length;
    // Se guarda después de cada grupo: si algo falla, no se pierde lo traducido.
    fs.writeFileSync(DICCIONARIO, JSON.stringify(diccionario, null, 2) + "\n");
    console.log(`  ${hechos}/${lote.length}`);
  }
  console.log(`\nListo: ${hechos} textos nuevos en public/i18n/en.json.`);
  for (const g of lote.slice(0, 5)) console.log(`  · ${g.texto.slice(0, 60)}  →  ${diccionario[g.texto].slice(0, 60)}`);
}

if (require.main === module) {
  principal().catch((e) => { console.error(`\nError: ${e.message}`); process.exitCode = 1; });
}

module.exports = { analizar, decodificarHtml, aPeticion, deRespuesta, protegerNombres, juntarTextos, cargarMotor, precioEnIngles,
  esTextoVisible, plantillaUtil, mismasVariables, descripcionesDeSabores, leerCadenas, NO_TRADUCIR };
