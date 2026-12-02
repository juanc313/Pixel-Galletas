// Textos en inglés que el código arma por fuera de la página: los mensajes de
// WhatsApp, los textos para compartir y las imágenes dibujadas en un lienzo.
// idioma.js no los puede traducir porque no están en el HTML, y no se le piden
// a DeepL porque llevan datos exactos (cantidades, precios, direcciones).
//
// Este archivo está excluido del script de traducción (scripts/traducir.js):
// si no, tomaría estas frases como si fueran español y las mandaría a DeepL.

// ¿El cliente tiene el sitio en inglés? Sin idioma.js (pruebas, red caída)
// todo queda en español, como siempre.
export const enIngles = () => globalThis.PixelIdioma?.actual?.() === "en";

// Traduce con el diccionario lo que ya está en él (zonas de entrega, ocasiones,
// rangos del juego). Lo que no esté queda igual.
export const t = (texto) => globalThis.PixelIdioma?.t?.(texto) ?? texto;

// $42,000 COP: mismo valor que en español, con el formato de inglés.
export const precioEn = (n) => `${n < 0 ? "−" : ""}$${Math.round(Math.abs(n)).toLocaleString("en-US")} COP`;

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

export const EN = {
  // Botones de contacto (contacto.js).
  contacto: "Hi Pixel Galletas! I found you through your website and I'd like to place an order 🍪",
  cajaMensual: "Hi Pixel Galletas! I found you through your website and I'm interested in the monthly box (6 or 12 cookies a month) 📦",
  comunidad: "Hi Pixel Galletas! I found you through your website and I have a flavor idea to share 🎮🍪",
  // Atajo de Pixelito (pixelito.js).
  pixelito: "Hi, Pixel Galletas! Pixelito sent me 👾",

  // Perfiles de Pixelito (pixelito.js): la lista depende del catálogo, así que
  // no cabe en el diccionario. Recibe [["⚔️ Guerrero", "Pixel Chocolate"], …].
  personajes: (pares) => `The characters: ${pares.map(([clase, sabor]) => `${t(clase)} is the ${sabor}`).join("; ")}.`,

  // Globo de idiomas (componentes/selector-idioma.js).
  globoEtiqueta: "Language: English. Choose language",
  globoTitulo: "Choose language",

  // Minijuego (juego.js).
  juego: (rango, puntos) =>
    `Hi Pixel Galletas! I played "Catch the Cookie" on your website and reached the ${t(rango)} rank with ${plural(puntos, "point", "points")} 🎮🍪`,

  // Pedidos grandes (pedidos-grandes.js). La fecha llega ya convertida a Date.
  cotizacion: ({ cantidad, ocasion, fecha, zona, nombre }, justo) => {
    const fechaTexto = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "long", year: "numeric" }).format(fecha);
    const lineas = [
      `Hi Pixel Galletas! I'm ${nombre}. I'd like a quote for a large order:`,
      `• Quantity: ${plural(cantidad, "cookie", "cookies")}`,
      `• Occasion: ${t(ocasion)}`,
      `• Date: ${fechaTexto}`,
      `• City or area: ${zona}`,
    ];
    if (justo) lineas.push("", "I know the date is close: can you have them ready in time?");
    return lineas.join("\n");
  },

  // Pedido (pedidos.js). Recibe lo mismo que textoPedido ya calculado.
  pedido: (pedido, { urlFoto, zona, combo }) => {
    const lineas = [
      `*New Pixel Galletas order!* #${pedido.id}`,
      "",
      `*Customer:* ${pedido.clienteNombre}`,
      `*Phone:* ${pedido.clienteTelefono}`,
    ];
    if (pedido.direccion) lineas.push(`*Address:* ${pedido.direccion}`);
    if (zona) lineas.push(`*Delivery:* ${t(zona.nombre)} — ${pedido.envio > 0 ? precioEn(pedido.envio) : "free"}`);
    lineas.push("", "*Order:*");
    if (combo) lineas.push(`*${combo.veces > 1 ? `${combo.veces} × ` : ""}${combo.nombre}:* ${precioEn(combo.precio)}`);
    for (const d of pedido.detalles) {
      lineas.push(combo ? `• ${d.cantidad} × ${d.nombre}` : `• ${d.cantidad} × ${d.nombre} — ${precioEn(d.precio * d.cantidad)}`);
    }
    if (pedido.descuento > 0) {
      lineas.push("", `*Subtotal:* ${precioEn(pedido.total + pedido.descuento)}`);
      lineas.push(`*Volume discount:* ${precioEn(-pedido.descuento)}`);
    }
    lineas.push("", `*Total:* ${precioEn(pedido.total)}`);
    if (pedido.notas) lineas.push(`*Notes:* ${pedido.notas}`);
    if (urlFoto) lineas.push("", `Photo: ${urlFoto}`);
    lineas.push("", "_Sent from the Pixel Galletas website_");
    return lineas.join("\n");
  },

  // Seguimiento: presumir la entrega (mision.js).
  victoria: (origen) => `🏆 Mission complete! My Pixel Galletas just arrived 🍪.${origen ? ` Get yours at ${origen}` : ""}`,

  // Foto del pedido (foto-pedido.js).
  fotoPedido: (id) => `Order #${id}`,
  fotoMas: (n) => `and ${plural(n, "more flavor", "more flavors")} (see the message)`,
  fotoTotal: (total) => `Total ${precioEn(total)}`,

  // Imagen para compartir un combo (pedidos.js).
  comboLema: "FROM THE SCREEN TO YOUR PALATE",
  comboGalletas: (n) => plural(n, "cookie", "cookies"),
  comboPide: "ORDER ON WHATSAPP",
};
