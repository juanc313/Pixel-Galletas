// Lo que el sitio usa de web-vitals (Google). `npm run vendor:web-vitals` lo
// empaqueta en public/vendor/web-vitals.js, que se guarda en el repositorio:
// igual que Lit, el sitio sigue sin paso de compilación.
//   LCP: cuánto tarda en verse lo principal de la página.
//   INP: cuánto tarda la página en responder cuando el cliente toca algo.
//   CLS: cuánto «salta» la página mientras carga.
export { onLCP, onINP, onCLS } from "web-vitals";
