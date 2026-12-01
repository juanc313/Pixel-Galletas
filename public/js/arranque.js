// Arranque de la página: se carga en el <head> (sin defer) para ejecutarse antes
// del primer pintado. Es un archivo externo porque la CSP no permite scripts
// inline.

// Tema oscuro o claro: se aplica antes del primer pintado para que no parpadee.
// Por defecto es el oscuro (como siempre); solo cambia si el cliente eligió claro.
try {
  if (localStorage.getItem("pixel_galletas_tema") === "claro") document.documentElement.dataset.tema = "claro";
} catch (e) { /* sin almacenamiento: queda el oscuro */ }

// La barra del navegador acompaña al tema elegido (el meta ya está en el <head>).
function pintarColorDeBarra() {
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = document.documentElement.dataset.tema === "claro" ? "#FDF4E3" : "#15094F";
}
pintarColorDeBarra();

// Activa las animaciones solo si efectos.js se carga (si falla, todo se ve).
document.documentElement.classList.add("js-anim");

// Menú móvil: vive aquí y no en efectos.js para que la hamburguesa funcione
// aunque los efectos tarden o no lleguen (en red lenta el panel se quedaba
// abierto y el botón no hacía nada). js-menu es lo que el CSS mira para plegar
// el panel. Se delega en document porque este script corre antes de que exista
// el menú, y DOMContentLoaded esperaría a que bajaran los módulos.
document.documentElement.classList.add("js-menu");
(function () {
  function abrirMenu(abrir) {
    var boton = document.getElementById("btn-menu");
    var menu = document.getElementById("menu-principal");
    if (!boton || !menu) return;
    menu.classList.toggle("abierto", abrir);
    boton.setAttribute("aria-expanded", String(abrir));
  }
  document.addEventListener("click", function (e) {
    if (!e.target.closest) return;
    if (e.target.closest("#btn-menu")) {
      abrirMenu(document.getElementById("btn-menu").getAttribute("aria-expanded") !== "true");
    } else if (e.target.closest("#menu-principal a")) {
      // Al tocar un enlace se cierra el panel (si no, tapa la sección destino).
      abrirMenu(false);
    }
  });
  // Escape cierra el panel y devuelve el foco al botón.
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || !e.target.closest || !e.target.closest("#menu-principal")) return;
    abrirMenu(false);
    document.getElementById("btn-menu").focus();
  });
  // Al pasar a escritorio el panel vuelve a estar siempre visible.
  try {
    matchMedia("(min-width: 62.01rem)").addEventListener("change", function (e) {
      if (e.matches) abrirMenu(false);
    });
  } catch (e) { /* navegador antiguo: el panel se cierra con el botón */ }
})();

// La sorpresa manda: si la entrada le toca verse en esta sesión (una vez por
// sesión y nunca con movimiento reducido —misma regla que usa efectos.js—), el
// sitio queda "velado" ANTES del primer pintado: el velo oculta la página y
// fuerza la escena a pesar del atributo hidden, para que ni por un fotograma se
// asome el catálogo antes que la entrada. efectos.js levanta el velo en cuanto
// el CRT termina de abrir; si el módulo no llega (o se queda a medias con la
// escena ya destapada), este mismo script retira el velo a los 4 s, apaga
// js-anim y saca la entrada del DOM, para que la página nunca quede tapada.
(function () {
  try {
    // La entrada solo existe en la portada. Las páginas sueltas también cargan
    // este archivo (por el menú y el tema): ahí el velo las taparía 4 s.
    if (location.pathname !== "/" && location.pathname !== "/index.html") return;
    var reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Enlace directo (?directo=1): sin velo ni escena, se entra de una.
    var directo = /^1$/.test(new URLSearchParams(location.search).get("directo") || "");
    // Mismo interruptor que efectos.js: ?entrada=1 fuerza la escena otra vez.
    var forzar = /^1$/.test(new URLSearchParams(location.search).get("entrada") || "");
    var vista = true;
    try { vista = sessionStorage.getItem("pixel_galletas_entrada") === "1"; } catch (e2) { /* sin sessionStorage */ }
    if (!reducido && (!vista || forzar) && !directo) document.documentElement.classList.add("velado");
  } catch (e) { /* sin matchMedia: sin velo (igual que hoy sin entrada) */ }
})();

setTimeout(function () {
  if (!window.__efectosListo) {
    document.documentElement.classList.remove("js-anim");
    document.documentElement.classList.remove("velado");
    // Si el módulo se quedó a medias DESPUÉS de destapar la escena, la escena se
    // saca del DOM: es lo único que podría dejar la página tapada para siempre.
    var escena = document.getElementById("entrada");
    if (escena) escena.remove();
  }
}, 4000);

// Selector de tema: cambia en tiempo real y lo recuerda en este navegador.
document.addEventListener("DOMContentLoaded", function () {
  var boton = document.getElementById("tema-boton");
  var panel = document.getElementById("tema-panel");
  if (!boton || !panel) return;
  var opciones = panel.querySelectorAll(".tema-op");
  function pintar() {
    var actual = document.documentElement.dataset.tema === "claro" ? "claro" : "oscuro";
    opciones.forEach(function (op) { op.setAttribute("aria-pressed", String(op.dataset.tema === actual)); });
  }
  var yAlAbrir = 0;
  function abrir(valor) {
    panel.hidden = !valor;
    boton.setAttribute("aria-expanded", String(valor));
    yAlAbrir = window.scrollY;
  }
  boton.addEventListener("click", function (e) {
    e.stopPropagation();
    abrir(panel.hidden);
  });
  opciones.forEach(function (op) {
    op.addEventListener("click", function () {
      var claro = op.dataset.tema === "claro";
      if (claro) document.documentElement.dataset.tema = "claro";
      else delete document.documentElement.dataset.tema;
      try { localStorage.setItem("pixel_galletas_tema", claro ? "claro" : "oscuro"); } catch (e) { /* sin almacenamiento */ }
      pintarColorDeBarra();
      pintar();
      // Elegido el tema, el menú se cierra (antes quedaba abierto encima de
      // la página, incluso al bajar) y el foco vuelve al botón ◐.
      abrir(false);
      boton.focus();
    });
  });
  // Al bajar por la página, el menú abierto no debe quedarse flotando encima.
  // Solo si de verdad se desplazó (más de 60 px): el resto de un desplazamiento
  // que venía en camino no debe cerrarlo apenas se abre.
  window.addEventListener("scroll", function () {
    if (!panel.hidden && Math.abs(window.scrollY - yAlAbrir) > 60) abrir(false);
  }, { passive: true });
  document.addEventListener("click", function (e) {
    if (!panel.hidden && !e.target.closest(".tema-selector")) abrir(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !panel.hidden) { abrir(false); boton.focus(); }
  });
  pintar();
});

// Mensaje claro cuando un teléfono está mal escrito. Sin esto, el navegador
// decía solo "Haz coincidir el formato solicitado". Vale para todos los campos
// de teléfono del sitio (pedido y consulta de estado). El evento "invalid" no
// burbujea, por eso se escucha en captura.
var MENSAJE_TELEFONO = "Escribe tu número de WhatsApp: de 7 a 15 dígitos (ej. 300 123 4567).";
// Este mensaje no está en la página (lo muestra el navegador): en inglés lo
// traduce idioma.js con PixelIdioma.t. Sin idioma.js queda en español.
function enIdioma(texto) {
  return window.PixelIdioma ? window.PixelIdioma.t(texto) : texto;
}
// Los demás campos también: sin esto, el aviso («Completa este campo») salía
// en el idioma del navegador y no en el del sitio (en inglés quedaba en
// español). Mismas reglas que el navegador, con textos propios.
function mensajeDeCampo(campo) {
  var v = campo.validity;
  if (campo.type === "tel") {
    if (v.valueMissing) return "Escribe tu número de WhatsApp.";
    return v.valid ? "" : MENSAJE_TELEFONO;
  }
  if (v.valueMissing) return campo.tagName === "SELECT" ? "Elige una opción de la lista." : "Completa este campo.";
  if (v.typeMismatch && campo.type === "email") return "Escribe un correo válido (ej. nombre@correo.com).";
  // Plantillas (`…${}…`): así el script de traducción las encuentra.
  if (v.tooShort) return `Escribe al menos ${campo.minLength} caracteres.`;
  if ((v.rangeUnderflow || v.rangeOverflow) && campo.min !== "" && campo.max !== "") {
    return `Escribe un número entre ${campo.min} y ${campo.max}.`;
  }
  return ""; // otro caso: queda el aviso del navegador
}
document.addEventListener("invalid", function (e) {
  var campo = e.target;
  if (!campo || !campo.setCustomValidity) return;
  campo.setCustomValidity("");
  var mensaje = mensajeDeCampo(campo);
  if (mensaje) campo.setCustomValidity(enIdioma(mensaje));
}, true);
function limpiarAviso(e) {
  // Al corregir, se borra el mensaje para que el navegador vuelva a revisar.
  if (e.target && e.target.setCustomValidity && e.target.validity && e.target.validity.customError) e.target.setCustomValidity("");
}
document.addEventListener("input", limpiarAviso, true);
document.addEventListener("change", limpiarAviso, true);

// Sustituye el antiguo onerror inline de efectos.js (la CSP lo bloquearía): si
// el módulo no carga, se muestra la página sin animaciones.
// (El <script> de efectos.js está en el <body>, aún sin parsear aquí; el error de
// carga no burbujea, así que se escucha en captura desde el documento.)
document.addEventListener("error", function (e) {
  if (e.target && e.target.src && e.target.src.indexOf("/js/efectos.js") !== -1) {
    document.documentElement.classList.remove("js-anim", "velado");
  }
}, true);
