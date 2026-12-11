// Pruebas en un navegador real (Playwright): abren el sitio como lo haría un
// cliente y recorren lo importante (catálogo, carrito, pedido, idiomas, menú sin
// conexión). Corren contra el servidor de PRUEBAS (scripts/servidor-pruebas-api.js):
// la API real con una base falsa en memoria, sin Aiven, sin .env y sin Telegram.
//
// Uso:  npm run test:e2e
// La primera vez en un computador nuevo: npx playwright install chromium
const { defineConfig, devices } = require("@playwright/test");

const PUERTO = 3100;

module.exports = defineConfig({
  testDir: "tests-e2e",
  timeout: 30_000,
  expect: { timeout: 7_000 },
  fullyParallel: false, // comparten el mismo servidor de pruebas
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${PUERTO}`,
    locale: "es-CO",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "escritorio", use: { ...devices["Desktop Chrome"] } },
    { name: "celular", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "node scripts/servidor-pruebas-api.js",
    url: `http://127.0.0.1:${PUERTO}/api/productos`,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
