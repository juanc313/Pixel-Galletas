// Recorridos de un cliente en un navegador real (Playwright). Cada prueba abre
// una ventana nueva y limpia, como un visitante que llega por primera vez.
// ?directo=1 salta la escena de entrada, que solo es animación.
const { test, expect } = require("@playwright/test");

const esCelular = (page) => (page.viewportSize()?.width ?? 1280) < 700;

// Al abrir con un ancla (#catalogo) la página sigue acomodándose un momento
// mientras cargan las fotos. Una persona espera a que se quede quieta antes de
// tocar algo flotante; la prueba también.
async function esperarQueSeDetenga(page) {
  await page.waitForFunction(() => new Promise((listo) => {
    const y = window.scrollY;
    setTimeout(() => listo(window.scrollY === y), 400);
  }));
}

test.describe("Tienda", () => {
  test("ver el catálogo y agregar una galleta al carrito", async ({ page }) => {
    await page.goto("/?directo=1#catalogo");
    const agregar = page.locator(".btn-agregar");
    await expect(agregar).toHaveCount(3); // los 3 sabores del servidor de pruebas
    await agregar.first().click();
    await expect(page.locator("#mini-carrito-resumen")).toContainText("1 galleta");
    await expect(page.locator("#carrito-contador")).toHaveText("1");
    await agregar.nth(2).click();
    await expect(page.locator("#mini-carrito-resumen")).toContainText("2 galletas");
  });

  test("el nombre de la galleta abre su página completa y se puede volver a pedir", async ({ page }) => {
    await page.goto("/?directo=1");
    await page.locator("#lista-productos .producto strong a").first().click();
    await expect(page).toHaveURL(/\/s\/[a-z-]+\.html$/);
    await expect(page.locator("#precio")).toContainText("por galleta");
    // Carga completa: no queda nada de la portada mezclado con esta página.
    await expect(page.locator("header.barra")).toHaveCount(0);
    await page.getByRole("link", { name: "Pedir en Pixel Galletas" }).click();
    await expect(page.locator("#lista-productos .btn-agregar").first()).toBeVisible();
  });

  test("hacer un pedido y consultar su estado", async ({ page }) => {
    await page.goto("/?directo=1#catalogo");
    await page.locator(".btn-agregar").first().click();
    await page.goto("/?directo=1#pedido");
    await page.locator("#pedido-nombre").fill("Cliente de Prueba");
    await page.locator("#pedido-telefono").fill("300 123 4567");
    await page.locator("#pedido-entrega").selectOption("recoger");
    await page.locator("#btn-pedir").click();

    const confirmacion = page.locator("#confirmacion");
    await expect(confirmacion).toBeVisible();
    const numero = (await page.locator("#completado-pedido").innerText()).replace("#", "").trim();
    expect(Number(numero)).toBeGreaterThan(0);
    await expect(page.locator("#btn-whatsapp-pedido")).toHaveAttribute("href", /^https:\/\/wa\.me\/573137839935\?text=/);

    // Con el número y el teléfono, la consulta pública muestra el pedido.
    await page.goto("/seguimiento-pedido.html");
    await page.locator("#estado-id").fill(numero);
    await page.locator("#estado-telefono").fill("3001234567");
    await page.locator("#form-estado button[type=submit]").click();
    await expect(page.locator("#estado-resultado")).toBeVisible();
    await expect(page.locator("#estado-resultado")).toContainText(`#${numero}`);
  });

  test("un pedido inexistente da un mensaje claro", async ({ page }) => {
    await page.goto("/seguimiento-pedido.html");
    await page.locator("#estado-id").fill("999999");
    await page.locator("#estado-telefono").fill("3001234567");
    await page.locator("#form-estado button[type=submit]").click();
    await expect(page.locator("#mensaje-estado")).toContainText("No encontramos un pedido");
  });

  test("el formulario avisa en el idioma del sitio si falta el nombre", async ({ page }) => {
    await page.goto("/?directo=1#pedido");
    const nombre = page.locator("#pedido-nombre");
    const mensaje = () => nombre.evaluate((campo) => { campo.form.checkValidity(); return campo.validationMessage; });
    expect(await mensaje()).toBe("Completa este campo.");
  });
});

test.describe("Idiomas", () => {
  test("el globo cambia el sitio a inglés con precios en COP, y vuelve a español", async ({ page }) => {
    await page.goto("/?directo=1#catalogo");
    await expect(page.locator(".btn-agregar")).toHaveCount(3);
    await esperarQueSeDetenga(page);
    await page.locator("#idioma-boton").click();
    await expect(page.locator("#idioma-panel")).toBeVisible();
    await page.locator('[data-idioma-opcion="en"]').click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("h1")).toContainText("New York-style");
    await expect(page.locator(".producto > b").first()).toContainText("COP");
    await expect(page).toHaveTitle(/New York-style/);

    // Recuerda el idioma al pasar a otra página.
    await page.goto("/preguntas-gamer.html");
    await expect(page.locator("h1")).toContainText("Frequently Asked Questions");

    await page.locator("#idioma-boton").click();
    await page.locator('[data-idioma-opcion="es"]').click();
    await expect(page.locator("h1")).toContainText("Preguntas frecuentes");
  });
});

test.describe("Tema y menú", () => {
  test("el tema claro se aplica y se recuerda", async ({ page }) => {
    await page.goto("/?directo=1");
    await page.locator("#tema-boton").click();
    await page.locator('.tema-op[data-tema="claro"]').click();
    await expect(page.locator("html")).toHaveAttribute("data-tema", "claro");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-tema", "claro");
  });

  test("en el celular, el menú ☰ se abre y lleva a una sección", async ({ page }) => {
    test.skip(!esCelular(page), "el menú plegable solo existe en pantallas angostas");
    await page.goto("/?directo=1");
    await page.locator("#btn-menu").click();
    await expect(page.locator("#menu-principal")).toHaveClass(/abierto/);
    await page.locator('#menu-principal a[href*="#faq"]').first().click();
    await expect(page.locator("#menu-principal")).not.toHaveClass(/abierto/);
  });
});

test.describe("App instalable", () => {
  test("sin conexión aparece el menú guardado de la última visita", async ({ page, context }) => {
    test.skip(esCelular(page), "basta con probarlo una vez (escritorio)");
    await page.goto("/?directo=1#catalogo");
    await expect(page.locator(".btn-agregar")).toHaveCount(3);
    // El service worker tiene que estar a cargo antes de cortar la red.
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    await expect.poll(() => page.evaluate(() => localStorage.getItem("pixel_galletas_menu_guardado"))).not.toBeNull();

    await context.setOffline(true);
    await page.goto("/").catch(() => {}); // el service worker responde con la página sin conexión
    await expect(page.locator("#titulo-offline")).toBeVisible();
    await expect(page.locator("#menu-guardado")).toBeVisible();
    await expect(page.locator(".menu-guardado-item")).toHaveCount(3);
    await context.setOffline(false);
  });
});
