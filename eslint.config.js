// ESLint: un revisor automático que lee el código SIN ejecutarlo y avisa de
// errores comunes (una variable que no existe, una que nunca se usa, un
// `await` olvidado en un bucle, una comparación que siempre da lo mismo…).
//
// Uso: npm run lint   (también corre en GitHub Actions en cada push)
//
// El proyecto tiene tres tipos de código y cada uno vive en un mundo distinto:
// - el servidor (Node.js, require/module.exports),
// - el sitio (navegador, la mayoría como módulos import/export),
// - el service worker (sw.js, que corre aparte de la página).
const js = require("@eslint/js");
const globals = require("globals");

// Scripts del sitio que se cargan SIN type="module" (arrancan antes que todo o
// los usan páginas sueltas): para ESLint son «script», no «module».
const SCRIPTS_CLASICOS = [
  "public/js/arranque.js",
  "public/js/idioma.js",
  "public/js/musica.js",
  "public/js/pwa.js",
  "public/js/offline.js",
  "public/js/tema.js",
  "public/js/videos-diferidos.js",
];

module.exports = [
  // Lo que no se revisa: dependencias, código empaquetado de terceros
  // (Lit) e informes generados.
  {
    ignores: [
      "node_modules/**",
      "public/vendor/**",
      ".lighthouseci/**",
      "test-results/**",
      "playwright-report/**",
      "respaldos/**",
      // Carpetas ocultas de herramientas y copias temporales (no son del sitio).
      ".*/**",
    ],
  },

  // Las reglas recomendadas de ESLint para todo el proyecto.
  js.configs.recommended,

  // Reglas de la casa (para todos los archivos).
  {
    linterOptions: { reportUnusedDisableDirectives: "error" },
    rules: {
      // Una variable sin usar suele ser un descuido. Se permiten las que
      // empiezan con _ (a propósito) y los errores de catch que no se usan.
      // `ignoreRestSiblings` permite el truco de quitar un campo de un objeto:
      // const { contrasena, ...resto } = usuario  (contrasena no se usa a propósito).
      "no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrors: "none", ignoreRestSiblings: true }],
      // Un catch vacío es válido cuando lo que falla es opcional (por
      // ejemplo, localStorage bloqueado): basta un comentario dentro.
      "no-empty": ["error", { allowEmptyCatch: true }],
      eqeqeq: ["error", "smart"],
      "no-var": "error",
      "prefer-const": "error",
    },
  },

  // Servidor, scripts de mantenimiento y configuración: Node.js con require.
  {
    files: ["server.js", "api/**/*.js", "src/**/*.js", "scripts/**/*.js", "*.config.js", "lighthouserc.js"],
    languageOptions: { sourceType: "commonjs", globals: { ...globals.node } },
  },

  // Pruebas de Node (node:test) y su base falsa.
  {
    files: ["tests/**/*.js"],
    languageOptions: { sourceType: "commonjs", globals: { ...globals.node } },
  },

  // La base falsa imita a MySQL, que compara "5" con 5 como iguales (los ids
  // llegan a veces como texto desde la URL): ahí == es a propósito.
  {
    files: ["tests/helpers/dbFalsa.js"],
    rules: { eqeqeq: "off" },
  },

  // Empaquetado de Lit (scripts/lit-entrada.js): es un módulo import/export.
  {
    files: ["scripts/lit-entrada.js"],
    languageOptions: { sourceType: "module" },
  },

  // Pruebas en navegador (Playwright): Node, pero con funciones que se
  // ejecutan dentro de la página (por eso también los globales del navegador).
  {
    files: ["tests-e2e/**/*.js"],
    languageOptions: { sourceType: "commonjs", globals: { ...globals.node, ...globals.browser } },
  },

  // El sitio: módulos del navegador.
  {
    files: ["public/js/**/*.js"],
    languageOptions: { sourceType: "module", globals: { ...globals.browser } },
  },
  {
    files: SCRIPTS_CLASICOS,
    languageOptions: { sourceType: "script" },
    // En un script clásico, un `var` de primer nivel queda en `window` y lo
    // pueden ver los demás scripts; un `let` no. Cambiarlos podría romper
    // algo sin que se note, así que aquí `var` se permite.
    rules: { "no-var": "off" },
  },
  // idioma.js también se carga en las pruebas de Node, donde se exporta con
  // module.exports (solo si `module` existe).
  {
    files: ["public/js/idioma.js"],
    languageOptions: { globals: { module: "readonly" } },
  },

  // El service worker: sin ventana ni documento, con su propio mundo.
  {
    files: ["public/sw.js"],
    languageOptions: { sourceType: "script", globals: { ...globals.serviceworker } },
  },
];
