// Celulares viejos: que el sitio no se descuadre en navegadores de hace unos
// años. Piso acordado: Chrome 106 (Android 5 en adelante) y Safari 15 (iPhone 6s
// en adelante). Lo moderno se puede usar, pero con un respaldo antes, para que
// esos celulares no ignoren la regla entera.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const raiz = path.join(__dirname, "..");
const leer = (ruta) => fs.readFileSync(path.join(raiz, ruta), "utf8").replace(/\r\n/g, "\n");
const listar = (carpeta, ext) => fs.readdirSync(path.join(raiz, carpeta))
  .filter((a) => a.endsWith(ext)).map((a) => `${carpeta}/${a}`);
const sinComentarios = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "));

const hojas = listar("public/css", ".css");
const scripts = listar("public/js", ".js");

test("CSS: :has() y :focus-visible van en reglas propias, no mezclados en una lista", () => {
  // Safari 15.0-15.3 ignora la lista ENTERA si un selector no lo entiende.
  for (const hoja of hojas) {
    const css = sinComentarios(leer(hoja));
    for (const m of css.matchAll(/([^{};]+)\{/g)) {
      const selector = m[1].trim();
      if (selector.startsWith("@")) continue;
      const partes = selector.split(/,(?![^(]*\))/).map((p) => p.trim());
      for (const moderno of [":has(", ":focus-visible"]) {
        const con = partes.filter((p) => p.includes(moderno)).length;
        assert.ok(con === 0 || con === partes.length,
          `${hoja}: «${selector.replace(/\s+/g, " ")}» mezcla ${moderno} con selectores normales`);
      }
    }
  }
});

test("CSS: dvh, cqi y overflow clip llevan respaldo justo antes", () => {
  for (const hoja of hojas) {
    for (const [n, linea] of leer(hoja).split("\n").entries()) {
      if (linea.includes("@container")) continue; // el navegador viejo ignora el bloque entero
      for (const m of linea.matchAll(/([a-z-]+):\s*[^;]*\d(dvh|cqi)\b[^;]*;/g)) {
        const antes = linea.slice(0, m.index);
        const respaldo = m[2] === "dvh" ? "vh" : "vw";
        assert.match(antes, new RegExp(`${m[1]}:[^;]*\\d${respaldo}\\b[^;]*;\\s*$`),
          `${hoja}:${n + 1}: «${m[0]}» necesita antes ${m[1]} con ${respaldo}`);
      }
    }
  }
  assert.match(leer("public/css/styles.css"), /html \{ overflow-x: hidden; overflow-x: clip; \}/);
});

test("CSS: las tarjetas de sabores tienen fondo liso antes del color-mix", () => {
  assert.match(leer("public/css/styles.css"), /background: var\(--pantalla\);\n\s*background:\n\s*radial-gradient/);
  assert.match(leer("public/css/tema-claro.css"), /background: #FFFFFF;\n\s*background: linear-gradient\(to bottom,\n\s*color-mix/);
});

test("CSS: palabras largas se parten en vez de salirse; <dialog> tiene respaldo", () => {
  const css = leer("public/css/styles.css");
  assert.match(css, /body \{ overflow-wrap: break-word; word-break: break-word; \}\n\s*h1, table \{ word-break: normal; \}/);
  assert.match(css, /@supports not selector\(:modal\) \{\n\s*dialog:not\(\[open\]\) \{ display: none; \}/);
});

test("JS: sin funciones que Safari 15 no tiene", () => {
  const prohibidas = [/\.at\(/, /structuredClone\(/, /Object\.hasOwn\(/, /\.findLast(Index)?\(/,
    /\.to(Sorted|Reversed|Spliced)\(/, /Object\.groupBy\(/, /\.randomUUID\(/, /static \{/];
  for (const archivo of scripts) {
    const js = leer(archivo);
    for (const re of prohibidas) assert.doesNotMatch(js, re, `${archivo} usa ${re}`);
  }
});

test("JS: showModal solo con respaldo (Safari 15.0-15.3 no tiene <dialog>)", () => {
  for (const archivo of scripts) {
    const js = leer(archivo);
    if (js.includes(".showModal(")) assert.match(js, /typeof \w+\.showModal [!=]== "function"/, archivo);
  }
});

test("JS: las partículas van a la misma velocidad en pantallas de 60 y 144 Hz", () => {
  const codigo = leer("public/js/efectos.js").match(/const crearPaso = ([\s\S]*?\n {2}\});/)[1];
  const avanceEnUnSegundo = (hz) => {
    const paso = new Function("performance", `return (${codigo})();`)({ now: () => 0 });
    let total = 0;
    for (let i = 1; i <= hz; i++) total += paso((i * 1000) / hz);
    return total;
  };
  assert.ok(Math.abs(avanceEnUnSegundo(60) - 60) < 0.01);
  assert.ok(Math.abs(avanceEnUnSegundo(144) - 60) < 0.01);
});
