// Página sin conexión: el service worker la entrega en la misma dirección que
// el cliente quería abrir, así que recargar es volver a intentarlo.
document.getElementById("offline-reintentar").addEventListener("click", () => location.reload());
window.addEventListener("online", () => location.reload());

// Menú guardado: la copia del último catálogo que se vio con internet (la
// guarda productos.js). Se arma nodo por nodo con textContent: nada de lo
// guardado se interpreta como HTML. Los textos en español los traduce
// idioma.js si el sitio está en inglés (el precio va en su propio trozo de
// texto para que pase a «$8,000 COP»).
(function () {
  let menu = null;
  try { menu = JSON.parse(localStorage.getItem("pixel_galletas_menu_guardado")); } catch { menu = null; }
  if (!menu || !Array.isArray(menu.productos) || !menu.productos.length) return;

  const enIngles = window.PixelIdioma && window.PixelIdioma.actual() === "en";
  const fecha = new Date(menu.guardado);
  const fechaTexto = isNaN(fecha) ? "" : new Intl.DateTimeFormat(enIngles ? "en-US" : "es-CO", { day: "numeric", month: "long" }).format(fecha);
  const pesos = (n) => Number(n).toLocaleString("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

  const lista = document.getElementById("menu-guardado-lista");
  for (const p of menu.productos) {
    if (!p || typeof p.nombre !== "string") continue;
    const li = document.createElement("li");
    li.className = "menu-guardado-item" + (p.disponible === false ? " agotado" : "");
    if (typeof p.foto === "string" && p.foto.startsWith("/img/sabores/")) {
      const img = document.createElement("img");
      img.src = p.foto;
      img.alt = "";
      img.width = 64;
      img.height = 64;
      img.loading = "lazy";
      // Si la foto no quedó guardada, se quita (mejor sin foto que rota).
      img.addEventListener("error", () => img.remove());
      li.append(img);
    }
    const texto = document.createElement("div");
    const nombre = document.createElement("strong");
    nombre.textContent = p.nombre;
    texto.append(nombre);
    if (p.descripcion) {
      const descripcion = document.createElement("small");
      descripcion.textContent = p.descripcion;
      texto.append(descripcion);
    }
    const precio = document.createElement("b");
    precio.className = "menu-guardado-precio";
    precio.textContent = p.disponible === false ? "Agotado por ahora" : pesos(p.precio);
    li.append(texto, precio);
    lista.append(li);
  }
  if (!lista.children.length) return;

  document.getElementById("menu-guardado-nota").textContent = fechaTexto
    ? `Sabores y precios de tu última visita (${fechaTexto}). Para pedir necesitas conexión.`
    : "Sabores y precios de tu última visita. Para pedir necesitas conexión.";
  document.getElementById("offline-sin-menu").hidden = true;
  document.getElementById("menu-guardado").hidden = false;
})();
