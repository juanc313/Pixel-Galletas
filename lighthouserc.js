// Lighthouse CI: califica de 0 a 100 el rendimiento, la accesibilidad, las
// buenas prácticas y el SEO de las páginas principales, en cada push.
// (Lighthouse quitó la categoría «PWA» en su versión 12; la parte de app
// instalable la cubren las pruebas propias: tests/pwa.test.js y tests-e2e/.)
//
// Corre contra el servidor de PRUEBAS (base falsa en memoria, sin .env ni
// Telegram). Ese servidor no comprime ni usa CDN como Vercel, así que el
// rendimiento aquí sale algo más bajo que en el sitio publicado: los mínimos
// están pensados para avisar si algo EMPEORA, no para medir el sitio real.
//
// Uso: npm run test:lighthouse   (los informes quedan en .lighthouseci/)
// Qué Chrome usar: CHROME_PATH si está; si no, Lighthouse busca solo el Chrome
// instalado en el equipo (en Windows y en GitHub Actions lo encuentra). No se
// usa el Chromium de Playwright: desde Lighthouse no arranca en Windows
// («spawn UNKNOWN»).
const chromePath = process.env.CHROME_PATH || undefined;

module.exports = {
  ci: {
    collect: {
      startServerCommand: "node scripts/servidor-pruebas-api.js",
      startServerReadyPattern: "Servidor de pruebas listo",
      url: [
        "http://127.0.0.1:3100/?directo=1",
        "http://127.0.0.1:3100/preguntas-gamer.html",
        "http://127.0.0.1:3100/seguimiento-pedido.html",
        "http://127.0.0.1:3100/combo-personalizado.html",
      ],
      numberOfRuns: 3, // se toma la mediana: una sola corrida varía mucho
      chromePath,
      settings: {
        chromeFlags: "--no-sandbox --headless=new",
      },
    },
    // Mínimos. Accesibilidad, buenas prácticas y SEO hoy dan 100: si bajan de
    // 95, el push queda en rojo. El rendimiento varía según la máquina, así que
    // solo avisa bajo 80; lo que sí detiene es un salto grande de la página
    // (cambio de diseño acumulado mayor que 0,25).
    assert: {
      assertions: {
        "categories:accessibility": ["error", { minScore: 0.95 }],
        "categories:best-practices": ["error", { minScore: 0.95 }],
        "categories:seo": ["error", { minScore: 0.95 }],
        "categories:performance": ["warn", { minScore: 0.8 }],
        "cumulative-layout-shift": ["error", { maxNumericValue: 0.25 }],
      },
    },
    upload: {
      // Los informes se quedan en este computador (o en GitHub Actions como
      // artefacto); no se suben a servidores públicos.
      target: "filesystem",
      outputDir: ".lighthouseci/informes",
    },
  },
};
