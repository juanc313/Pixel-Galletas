// Accesibilidad automática con axe-core: revisa las reglas WCAG 2.1 nivel A y
// AA (contraste, textos alternativos, etiquetas de formularios, nombres de los
// botones, estructura para lectores de pantalla…) en cada página, con el tema
// oscuro y el claro. Si una regla falla, la prueba dice cuál, dónde y por qué.
const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;

const PAGINAS = [
  ["portada", "/?directo=1"],
  ["privacidad", "/privacidad.html"],
  ["términos", "/terminos.html"],
  ["historia", "/historia-marca.html"],
  ["preguntas", "/preguntas-gamer.html"],
  ["memoria", "/memoria-8bit.html"],
  ["seguimiento", "/seguimiento-pedido.html"],
  ["combo", "/combo-personalizado.html"],
  ["sabor", "/s/monster.html"],
  ["error 404", "/esta-pagina-no-existe"],
];

// Resumen legible de lo que encontró axe: regla, impacto, cuántos elementos y
// los primeros con su explicación (para arreglarlo sin abrir el informe).
function resumen(violaciones) {
  return violaciones.map((v) => {
    const ejemplos = v.nodes.slice(0, 3).map((n) => `      · ${n.target.join(" ")}\n        ${n.failureSummary.replace(/\n/g, " ")}`).join("\n");
    return `  ✗ ${v.id} (${v.impact}, ${v.nodes.length} elemento${v.nodes.length === 1 ? "" : "s"}): ${v.help}\n${ejemplos}`;
  }).join("\n");
}

for (const tema of ["oscuro", "claro"]) {
  test.describe(`Accesibilidad · tema ${tema}`, () => {
    for (const [nombre, ruta] of PAGINAS) {
      test(nombre, async ({ page }) => {
        // Con una página por tamaño basta: el contenido es el mismo en celular.
        test.skip((page.viewportSize()?.width ?? 1280) < 700, "se revisa en escritorio");
        await page.addInitScript((t) => {
          localStorage.setItem("pixel_galletas_tema", t);
          // Sin movimiento: las animaciones de entrada (opacidad en 0 al
          // aparecer) harían medir el contraste a mitad de camino.
        }, tema);
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto(ruta);
        await page.waitForLoadState("load");
        await page.waitForTimeout(1500); // catálogo, traducción y demás contenido que llega después
        const { violations, incomplete } = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          .analyze();
        expect(violations, `Problemas de accesibilidad en ${nombre} (tema ${tema}):\n${resumen(violations)}`).toEqual([]);
        // Letra del MISMO color que el fondo: axe la deja como «por revisar», no
        // como fallo, y así pasaron botones sin texto visible en el tema claro.
        const invisibles = incomplete.flatMap((v) => v.nodes)
          .filter((n) => n.any.some((c) => c.data?.messageKey === "equalRatio")).map((n) => n.target.join(" "));
        expect(invisibles, `Texto invisible en ${nombre} (tema ${tema})`).toEqual([]);
      });
    }
  });
}
