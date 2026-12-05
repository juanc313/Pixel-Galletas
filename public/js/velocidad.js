// Velocidad real de la portada, medida en el celular o computador de cada
// visitante con web-vitals (Google). Lighthouse mide un celular SIMULADO;
// esto dice cómo le va a la gente de verdad, con Vercel y su red.
//
// Se mandan tres eventos por visita como mucho, a la misma medición propia
// del sitio (anónima, sin cookies, a nuestra base de datos):
//   vital_lcp_<nota>: cuánto tardó en verse lo principal,
//   vital_inp_<nota>: cuánto tardó en responder al tocar algo,
//   vital_cls_<nota>: cuánto saltó la página al cargar,
// donde <nota> es bueno, mejorable o malo según los umbrales de Google.
// LCP e INP llevan además su valor en `cantidad` (que acepta de 1 a 100):
// LCP en décimas de segundo (25 = 2,5 s) e INP en centésimas (20 = 200 ms).
import { onLCP, onINP, onCLS } from "/vendor/web-vitals.js";

const NOTA = { good: "bueno", "needs-improvement": "mejorable", poor: "malo" };

// Pasa un valor a la escala de `cantidad` (1 a 100); fuera de rango, sin valor.
export function escalar(valor, unidad) {
  const n = Math.round(valor / unidad);
  return n >= 1 ? Math.min(n, 100) : undefined;
}

export function eventoDe(metrica) {
  const nota = NOTA[metrica.rating];
  if (!nota) return null;
  const nombre = metrica.name.toLowerCase();
  let cantidad;
  if (metrica.name === "LCP") cantidad = escalar(metrica.value, 100);
  if (metrica.name === "INP") cantidad = escalar(metrica.value, 10);
  return { evento: `vital_${nombre}_${nota}`, cantidad };
}

function enviar(metrica) {
  const datos = eventoDe(metrica);
  // idioma.js (que carga antes en todas las páginas) tiene la función de medir.
  if (datos && window.PixelMedicion) window.PixelMedicion.registrar(datos.evento, datos.cantidad);
}

// Solo en la portada (es la página que Lighthouse marca como la más lenta) y
// solo con conexión. Una sola vez por carga: navegacion.js vuelve a ejecutar
// los módulos al cambiar de página sin recargar, y web-vitals mide la carga
// inicial; medir dos veces duplicaría los eventos.
// web-vitals usa el método «at»: en navegadores sin él (Safari 15.0-15.3) no se mide, en vez de dar errores.
if (location.pathname === "/" && navigator.onLine !== false && !window.pixelVelocidadMedida
  && typeof Array.prototype.at === "function") {
  window.pixelVelocidadMedida = true;
  onLCP(enviar);
  // Por defecto solo cuenta toques que tardan 40 ms o más; con 16 entran
  // también los rápidos, así el porcentaje de «respuesta rápida» es más justo.
  onINP(enviar, { durationThreshold: 16 });
  onCLS(enviar);
}
