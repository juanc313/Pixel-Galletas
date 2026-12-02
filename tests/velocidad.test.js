// Pruebas de public/js/velocidad.js (web-vitals en la portada). El módulo
// importa /vendor/web-vitals.js, que solo existe en el navegador: aquí se
// cambia esa línea por funciones falsas que entregan métricas inventadas.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

async function cargar({ ruta = "/", enLinea = true } = {}) {
  const enviados = [];
  globalThis.location = { pathname: ruta };
  // En Node 21+ `navigator` ya existe y no se deja reemplazar con un simple =.
  Object.defineProperty(globalThis, "navigator", { value: { onLine: enLinea }, configurable: true, writable: true });
  globalThis.window = { PixelMedicion: { registrar: (evento, cantidad) => enviados.push({ evento, cantidad }) } };
  globalThis.__metricas = { LCP: null, INP: null, CLS: null };
  let codigo = fs.readFileSync(path.join(__dirname, "..", "public", "js", "velocidad.js"), "utf8");
  codigo = codigo.replace(
    /^import \{ onLCP, onINP, onCLS \} from "\/vendor\/web-vitals\.js";$/m,
    "const onLCP = (f) => (globalThis.__metricas.LCP = f), onINP = (f) => (globalThis.__metricas.INP = f), onCLS = (f) => (globalThis.__metricas.CLS = f);",
  );
  assert.ok(!codigo.includes("/vendor/web-vitals.js"), "se reemplazó el import");
  const modulo = await import("data:text/javascript;base64," + Buffer.from(codigo).toString("base64") + "#" + Math.random());
  return { modulo, enviados, metricas: globalThis.__metricas };
}

test("Velocidad: en la portada manda una nota por métrica, con su valor en la escala de 1 a 100", async () => {
  const { enviados, metricas } = await cargar();
  metricas.LCP({ name: "LCP", value: 2150, rating: "good" });
  metricas.INP({ name: "INP", value: 340, rating: "needs-improvement" });
  metricas.CLS({ name: "CLS", value: 0.31, rating: "poor" });
  assert.deepEqual(enviados, [
    { evento: "vital_lcp_bueno", cantidad: 22 },
    { evento: "vital_inp_mejorable", cantidad: 34 },
    { evento: "vital_cls_malo", cantidad: undefined },
  ]);
});

test("Velocidad: los valores fuera de escala se acotan o se mandan sin valor", async () => {
  const { modulo } = await cargar({ ruta: "/otra" });
  assert.equal(modulo.escalar(25000, 100), 100, "más de 10 s se guarda como 10 s");
  assert.equal(modulo.escalar(20, 100), undefined, "menos de una décima no tiene valor");
  assert.equal(modulo.eventoDe({ name: "LCP", value: 1, rating: "rara" }), null);
});

test("Velocidad: no mide fuera de la portada, sin conexión ni dos veces en la misma carga", async () => {
  for (const opciones of [{ ruta: "/preguntas-gamer.html" }, { enLinea: false }]) {
    const { metricas } = await cargar(opciones);
    assert.equal(metricas.LCP, null, JSON.stringify(opciones));
  }
  const primera = await cargar();
  assert.ok(primera.metricas.LCP);
  // Segunda ejecución del módulo en la misma página (navegacion.js): no vuelve a medir.
  globalThis.__metricas = { LCP: null, INP: null, CLS: null };
  const codigo = fs.readFileSync(path.join(__dirname, "..", "public", "js", "velocidad.js"), "utf8")
    .replace(/^import .*$/m, "const onLCP = (f) => (globalThis.__metricas.LCP = f), onINP = () => {}, onCLS = () => {};");
  await import("data:text/javascript;base64," + Buffer.from(codigo).toString("base64") + "#otra");
  assert.equal(globalThis.__metricas.LCP, null);
});

test("Velocidad: solo se carga en la portada y web-vitals está empaquetado con su licencia", () => {
  const raiz = path.join(__dirname, "..", "public");
  assert.match(fs.readFileSync(path.join(raiz, "index.html"), "utf8"), /<script type="module" src="\/js\/velocidad\.js"><\/script>/);
  for (const pagina of ["preguntas-gamer.html", "combo-personalizado.html", "seguimiento-pedido.html"]) {
    assert.doesNotMatch(fs.readFileSync(path.join(raiz, pagina), "utf8"), /velocidad\.js/, pagina);
  }
  const vendor = fs.readFileSync(path.join(raiz, "vendor", "web-vitals.js"), "utf8");
  assert.match(vendor, /^\/\*! web-vitals 5\.3\.0 · Google LLC · Apache-2\.0/);
  assert.match(vendor, /export\s*\{[^}]*onLCP/);
});
