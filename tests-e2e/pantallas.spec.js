// Celulares pequeños y letra del sistema agrandada (muy común en adultos
// mayores): nada visible puede salirse del borde de la pantalla.
const { test, expect } = require("@playwright/test");

const PAGINAS = ["/?directo=1", "/preguntas-gamer.html", "/historia-marca.html", "/seguimiento-pedido.html", "/memoria-8bit.html", "/terminos.html", "/combo-personalizado.html"];

// Elementos visibles que se salen por los lados (sin contar los que van dentro
// de una caja que recorta o desplaza, como los carruseles).
function fueraDePantalla() {
  const ancho = document.documentElement.clientWidth;
  const fuera = [];
  for (const el of document.querySelectorAll("body *")) {
    const estilo = getComputedStyle(el);
    if (estilo.display === "none" || estilo.visibility === "hidden" || estilo.opacity === "0") continue;
    if (el.closest(".saltar, [aria-hidden='true']")) continue; // enlace «saltar» y adornos escondidos a propósito
    const caja = el.getBoundingClientRect();
    if (!caja.width || !caja.height) continue;
    let padre = el.parentElement, recortado = false;
    while (padre && padre !== document.body) {
      const p = getComputedStyle(padre);
      if (p.overflowX !== "visible" || p.position === "fixed") { recortado = true; break; }
      padre = padre.parentElement;
    }
    if (recortado || estilo.position === "fixed") continue;
    if (caja.right > ancho + 1 || caja.left < -1) fuera.push(`${el.tagName.toLowerCase()}.${el.className}`);
  }
  return { fuera, sobra: document.documentElement.scrollWidth - ancho };
}

// Palabras que quedan en dos renglones sin guion («PERSONAJ / ES»).
function palabrasPartidas() {
  const partidas = [];
  const textos = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let nodo; (nodo = textos.nextNode());) {
    if (!nodo.parentElement.checkVisibility() || nodo.parentElement.closest("svg")) continue; // el sello es texto curvo
    for (const palabra of nodo.data.matchAll(/[\p{L}\p{N}]{4,}/gu)) {
      const rango = document.createRange();
      rango.setStart(nodo, palabra.index);
      rango.setEnd(nodo, palabra.index + palabra[0].length);
      const altos = [...rango.getClientRects()].filter((c) => c.width > 1).map((c) => c.top);
      if (Math.max(...altos) - Math.min(...altos) > 8) partidas.push(palabra[0]);
    }
  }
  return partidas;
}

test("ninguna palabra se parte en dos renglones, del celular al computador", async ({ page, isMobile }) => {
  test.skip(isMobile, "el ancho lo cambia la propia prueba");
  test.setTimeout(90_000);
  for (const ancho of [320, 360, 412, 768, 1366]) {
    await page.setViewportSize({ width: ancho, height: 800 });
    for (const ruta of PAGINAS) {
      await page.goto(ruta);
      await page.waitForLoadState("load");
      await page.waitForTimeout(400);
      expect(await page.evaluate(palabrasPartidas), `${ruta} a ${ancho} px`).toEqual([]);
    }
  }
});

test("el mosaico de la comunidad no deja huecos ni corta su último título", async ({ page, isMobile }) => {
  test.skip(isMobile, "el ancho lo cambia la propia prueba");
  for (const ancho of [360, 768, 1366]) {
    await page.setViewportSize({ width: ancho, height: 800 });
    await page.goto("/?directo=1");
    const m = await page.evaluate(() => {
      const caja = (sel) => document.querySelector(sel).getBoundingClientRect();
      return { hueco: caja(".bento").right - caja(".bento-cta").right, titulo: caja(".bento-cta b").top - caja(".bento-cta").top };
    });
    expect(m.hueco, `hueco a la derecha a ${ancho} px`).toBeLessThanOrEqual(1);
    expect(m.titulo, `título cortado a ${ancho} px`).toBeGreaterThan(0);
  }
});

test.describe("Pantallas pequeñas", () => {
  test.skip(({ isMobile }) => !isMobile, "basta con probarlo una vez, en el celular");

  for (const letra of ["100%", "150%"]) {
    test(`320 px con letra al ${letra}: nada se sale de la pantalla`, async ({ page }) => {
      test.setTimeout(90_000);
      await page.setViewportSize({ width: 320, height: 640 });
      for (const ruta of PAGINAS) {
        await page.goto(ruta);
        await page.waitForLoadState("load");
        await page.evaluate((tam) => { document.documentElement.style.fontSize = tam; }, letra);
        await page.waitForTimeout(500);
        const r = await page.evaluate(fueraDePantalla);
        expect(r.sobra, `${ruta}: la página es más ancha que la pantalla`).toBeLessThanOrEqual(0);
        expect(r.fuera, `${ruta}: elementos fuera de la pantalla`).toEqual([]);
      }
    });
  }

  test("con letra al 150 %, los botones flotantes no crecen ni tapan la pantalla", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/?directo=1");
    await page.waitForLoadState("load");
    await page.evaluate(() => { document.documentElement.style.fontSize = "150%"; });
    await page.waitForTimeout(300);
    const anchos = await page.evaluate(() => [".barra-whatsapp", "#pixelito-bot .pixelito-lanzador", ".ajustes-flotantes .tema-boton"]
      .map((sel) => [sel, Math.round(document.querySelector(sel)?.getBoundingClientRect().width ?? 0)]));
    for (const [sel, ancho] of anchos) {
      expect(ancho, `${sel} no está`).toBeGreaterThan(0);
      expect(ancho, `${sel} mide ${ancho} px`).toBeLessThanOrEqual(50);
    }
  });
});
