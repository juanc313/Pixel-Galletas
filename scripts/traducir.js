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
// La página sin conexión entra en la fase 4 (junto con la app instalable).
const EXCLUIDAS = new Set(["_fotos-dyme.html", "offline.html"]);

// Nombres propios que se quedan igual en inglés.
const NO_TRADUCIR = ["Pixel Galletas", "Pixelito", "Bakery VDOGames", "Special Edition", "Nequi", "WhatsApp",
  "Instagram", "Telegram", "Vercel", "Aiven", "DeepL", "Cúcuta", "Villa del Rosario", "Los Patios", "El Zulia",
  "Centro Comercial La Estrella", "La Estrella", "Norte de Santander", "@pixel_galletas", "DYME"];

const CONTEXTO = "Sitio web de Pixel Galletas, una tienda pequeña de galletas tipo Nueva York con temática de " +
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

function precioEnIngles(texto) {
  const m = SOLO_PRECIO.exec(texto);
  if (!m) return null;
  const numero = Number(m[2].replace(/\./g, ""));
  return `${m[1]}$${numero.toLocaleString("en-US")} COP`;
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

// ---------- Juntar los textos del sitio ----------
function juntarTextos(motor) {
  const salida = { textos: new Set(), conFormato: new Set(), precios: new Set() };
  const paginas = fs.readdirSync(PUBLICO).filter((f) => f.endsWith(".html") && !EXCLUIDAS.has(f)).sort();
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
  return resultado.replace(/\u0000(\d+)\u0001/g, (todo, i) => `<span translate="no">${escapar(NO_TRADUCIR[i])}</span>`);
}

// Texto con formato: se escapa solo el texto, las etiquetas simples quedan.
function aPeticion(texto, conFormato) {
  const html = conFormato
    ? texto.split(/(<\/?[a-z]+>)/).map((parte, i) => (i % 2 ? parte : escapar(parte))).join("")
    : escapar(texto);
  return protegerNombres(html);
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
  const existente = fs.existsSync(DICCIONARIO) ? JSON.parse(fs.readFileSync(DICCIONARIO, "utf8")) : {};
  const todos = [...[...salida.textos].map((t) => [t, false]), ...[...salida.conFormato].map((t) => [t, true])];
  const pendientes = todos
    .filter(([t]) => !(t in existente) && !NO_TRADUCIR.includes(t))
    .map(([texto, conFormato]) => ({ texto, conFormato, peticion: aPeticion(texto, conFormato) }));
  const caracteres = pendientes.reduce((s, p) => s + p.texto.length, 0);

  console.log(`Páginas revisadas: ${paginas.length} (${paginas.join(", ")})`);
  console.log(`Textos encontrados: ${todos.length} (${salida.conFormato.size} con formato)`);
  console.log(`Ya traducidos en en.json: ${todos.filter(([t]) => t in existente).length}`);
  console.log(`Nombres propios que no se traducen: ${todos.filter(([t]) => NO_TRADUCIR.includes(t)).length}`);
  console.log(`Por traducir: ${pendientes.length} textos, unos ${caracteres.toLocaleString("es-CO")} caracteres`);
  // Precios sueltos: se convierten aquí mismo, sin DeepL ni clave.
  const precios = [...salida.precios].filter((p) => !(p in existente));
  console.log(`Precios sueltos por convertir a «$X,XXX COP»: ${precios.length}`);
  const enUso = new Set([...todos.map(([t]) => t), ...salida.precios]);
  const sobrantes = Object.keys(existente).filter((k) => !enUso.has(k));
  const limpiar = args.includes("--limpiar");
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
  const lote = pendientes.slice(0, limite);
  if (!lote.length) {
    if ((limpiar && sobrantes.length) || precios.length) fs.writeFileSync(DICCIONARIO, JSON.stringify(diccionario, null, 2) + "\n");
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
    grupo.forEach((g, k) => { diccionario[g.texto] = deRespuesta(respuestas[k], g.conFormato, motor); });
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

module.exports = { analizar, decodificarHtml, aPeticion, deRespuesta, protegerNombres, juntarTextos, cargarMotor, precioEnIngles, NO_TRADUCIR };
