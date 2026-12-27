// Página de un sabor (public/s/*.html): pone el precio vigente del catálogo.
// Si la API no responde, queda el texto que ya trae la página.
import { idSabor } from "./sabores.js";

const precio = document.getElementById("precio");
try {
  const respuesta = await fetch("/api/productos");
  const productos = respuesta.ok ? await respuesta.json() : [];
  const sabor = productos.find((p) => idSabor(p.nombre_sabor) === precio.dataset.sabor);
  if (sabor) {
    const pesos = Number(sabor.precio_venta).toLocaleString("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
    precio.textContent = sabor.disponible ? `${pesos} por galleta` : `${pesos} · Agotada por ahora`;
  }
} catch { /* sin red: se queda el texto de la página */ }
