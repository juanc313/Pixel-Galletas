// Idiomas del sitio: español (el original, escrito en el HTML) e inglés.
//
// Cómo funciona: el HTML no se toca. Cuando el visitante elige inglés, este
// archivo carga el diccionario /i18n/en.json (texto en español → texto en
// inglés, generado con DeepL por scripts/traducir.js) y recorre la página
// cambiando cada texto que encuentre en él. Un MutationObserver traduce
// también lo que aparece después (tarjetas, mensajes, la página nueva al
// navegar sin recargar). Al volver al español se restauran los originales.
//
// Va en el <head> sin defer para poner el idioma antes del primer pintado y
// evitar que se vea el español un instante. Es un script clásico (no módulo)
// para correr temprano; al final se exporta para las pruebas en Node.
(function () {
  var CLAVE = "pixel_galletas_idioma";
  var IDIOMAS = ["es", "en"];
  // Etiquetas cuyo contenido nunca se traduce.
  var OMITIR = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, CODE: 1, TEMPLATE: 1, svg: 1, SVG: 1 };
  var ATRIBUTOS = ["alt", "title", "aria-label", "placeholder"];
  // Etiquetas de formato que pueden ir dentro de un párrafo traducido entero.
  var EN_LINEA = /^(B|STRONG|EM|I|A|SPAN|BR|SMALL|SUP|SUB|ABBR|KBD|MARK|U|S|TIME)$/;

  function normalizar(texto) {
    return String(texto).replace(/\s+/g, " ").trim();
  }

  function idiomaGuardado(almacen) {
    try {
      var valor = almacen.getItem(CLAVE);
      return IDIOMAS.indexOf(valor) >= 0 ? valor : "es";
    } catch (e) {
      return "es"; // sin almacenamiento (modo privado): español
    }
  }

  // Estas funciones solo usan nodeType, tagName, childNodes, nodeValue y
  // attributes: sirven igual con el DOM del navegador y con el árbol que arma
  // scripts/traducir.js en Node. Así las claves del diccionario salen
  // idénticas en los dos lados (una sola fuente de verdad).
  function elementosDentro(elemento, lista) {
    lista = lista || [];
    var hijos = elemento.childNodes || [];
    for (var i = 0; i < hijos.length; i++) {
      if (hijos[i].nodeType === 1) { lista.push(hijos[i]); elementosDentro(hijos[i], lista); }
    }
    return lista;
  }

  function atributo(el, nombre) {
    var lista = el.attributes || [];
    for (var i = 0; i < lista.length; i++) if (lista[i].name === nombre) return lista[i].value;
    return null;
  }

  // ¿Se puede traducir este elemento de una sola vez (con su formato adentro)?
  // Solo si sus hijos son formato simple: sin id, sin controles de formulario
  // y sin data-*. Si no, se traduce texto por texto para no romper el código
  // que tiene guardados esos hijos (contadores, botones, etc.).
  function sePuedeEntero(elemento) {
    var hijos = elementosDentro(elemento);
    if (!hijos.length) return false;
    // Tiene que ser un párrafo de verdad: con texto propio entre las etiquetas
    // («Paga en <b>efectivo</b>»). Una lista de enlaces o un título con su
    // descripción al lado son textos separados, y se traducen mejor uno a uno
    // (si no, DeepL los mezcla: «Cookies Pixel Boxes How It Works»).
    var textoPropio = false;
    var directos = elemento.childNodes || [];
    for (var k = 0; k < directos.length; k++) {
      if (directos[k].nodeType === 3 && tieneLetras(directos[k].nodeValue)) { textoPropio = true; break; }
    }
    if (!textoPropio) return false;
    for (var i = 0; i < hijos.length; i++) {
      var h = hijos[i];
      if (!EN_LINEA.test(h.tagName) || atributo(h, "id")) return false;
      var lista = h.attributes || [];
      for (var j = 0; j < lista.length; j++) {
        if (lista[j].name.indexOf("data-") === 0) return false;
      }
    }
    return true;
  }

  // Forma canónica de un párrafo con formato: su texto con las etiquetas
  // simples y SIN atributos («pago en <b>efectivo</b>»). Es la clave del
  // diccionario: no depende de cómo escriba cada navegador los atributos.
  function canonico(elemento) {
    var salida = "";
    var hijos = elemento.childNodes || [];
    for (var i = 0; i < hijos.length; i++) {
      var h = hijos[i];
      if (h.nodeType === 3) salida += h.nodeValue;
      else if (h.nodeType === 1) {
        var tag = h.tagName.toLowerCase();
        salida += tag === "br" ? "<br>" : "<" + tag + ">" + canonico(h) + "</" + tag + ">";
      }
    }
    return normalizar(salida);
  }

  // Precios en inglés: «$7.000» → «$7,000 COP» (COP para que nadie lo lea como
  // dólares; el número es el mismo, solo cambia cómo se escribe). Lo usan el
  // motor (precios que arma el código) y scripts/traducir.js (los del HTML).
  var SOLO_PRECIO = /^([−-]?)\$\s?(\d{1,3}(?:\.\d{3})*)$/;
  function precioEnIngles(texto) {
    var m = SOLO_PRECIO.exec(normalizar(texto));
    if (!m) return null;
    var numero = String(Number(m[2].replace(/\./g, ""))).replace(/\B(?=(\d{3})+$)/g, ",");
    return m[1] + "$" + numero + " COP";
  }

  // Plantillas del diccionario («Llegaste al {0}% de descuento con {1}
  // galletas»): se convierten en una expresión que reconoce el texto armado por
  // el código y captura las partes variables.
  function compilarPlantilla(clave) {
    var partes = clave.split(/(\{\d+\})/);
    var orden = [];
    var fuente = "^";
    for (var i = 0; i < partes.length; i++) {
      var p = partes[i];
      var v = /^\{(\d+)\}$/.exec(p);
      // Puede quedar vacía: «galleta{1}» lleva «s» solo en plural.
      if (v) { orden.push(Number(v[1])); fuente += "(.*?)"; }
      else fuente += p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }
    return { re: new RegExp(fuente + "$"), orden: orden, fijo: clave.replace(/\{\d+\}/g, "").length };
  }

  // ¿Este texto vale la pena traducirlo? Tiene que tener letras.
  function tieneLetras(texto) {
    return /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{2,}/.test(texto);
  }

  // Entidades que DeepL puede dejar escritas en el texto traducido.
  var ENTIDADES = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": "\"", "&#39;": "'", "&nbsp;": " " };
  function decodificar(texto) {
    return texto.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, function (m) { return ENTIDADES[m]; });
  }

  // Arma con nodos seguros un párrafo traducido que trae formato (<b>, <a>…),
  // sin interpretar texto como HTML (la prueba de XSS prohíbe innerHTML).
  // Cada etiqueta de la traducción se empareja con el hijo del mismo tipo del
  // párrafo original, que se clona con sus propios atributos (href, clases);
  // el texto entra como texto. Si la traducción trae una etiqueta que el
  // original no tiene, o no cierra bien, devuelve null y no se usa.
  function construir(elemento, traducido, doc) {
    var disponibles = {};
    var hijos = elemento.querySelectorAll("*");
    for (var i = 0; i < hijos.length; i++) {
      var nombre = hijos[i].tagName;
      (disponibles[nombre] = disponibles[nombre] || []).push(hijos[i]);
    }
    var fragmento = doc.createDocumentFragment();
    var pila = [fragmento];
    var etiqueta = /<(\/?)([a-zA-Z]+)\b[^>]*>/g;
    var ultimo = 0;
    var m;
    while ((m = etiqueta.exec(traducido))) {
      if (m.index > ultimo) pila[pila.length - 1].appendChild(doc.createTextNode(decodificar(traducido.slice(ultimo, m.index))));
      ultimo = etiqueta.lastIndex;
      var tag = m[2].toUpperCase();
      if (m[1]) {
        if (pila.length < 2 || pila[pila.length - 1].tagName !== tag) return null;
        pila.pop();
      } else {
        var lista = disponibles[tag];
        if (!lista || !lista.length) return null;
        var copia = lista.shift().cloneNode(false);
        pila[pila.length - 1].appendChild(copia);
        if (tag !== "BR") pila.push(copia);
      }
    }
    if (ultimo < traducido.length) pila[pila.length - 1].appendChild(doc.createTextNode(decodificar(traducido.slice(ultimo))));
    return pila.length === 1 ? fragmento : null;
  }

  // Traductor: aplica un diccionario a un árbol del DOM y recuerda lo que
  // cambió para poder deshacerlo al volver al español.
  function Traductor(diccionario) {
    this.dic = diccionario || {};
    this.cambios = [];
    // Las plantillas más específicas (más texto fijo) se prueban primero.
    this.plantillas = [];
    for (var clave in this.dic) {
      if (/\{\d+\}/.test(clave) && typeof this.dic[clave] === "string") {
        var p = compilarPlantilla(clave);
        p.valor = this.dic[clave];
        this.plantillas.push(p);
      }
    }
    this.plantillas.sort(function (a, b) { return b.fijo - a.fijo; });
  }

  // Busca un texto exacto en el diccionario (sin plantillas ni precios).
  Traductor.prototype.exacto = function (clave) {
    var valor = this.dic[clave];
    return typeof valor === "string" && valor && valor !== clave ? valor : null;
  };

  Traductor.prototype.buscar = function (texto) {
    var clave = normalizar(texto);
    if (!clave) return null;
    return this.exacto(clave) || precioEnIngles(clave) || this.buscarPlantilla(clave);
  };

  // Texto armado por el código: se reconoce su plantilla y se arman las partes
  // variables traducidas si están en el diccionario (o como precio en COP).
  Traductor.prototype.buscarPlantilla = function (clave, profundidad) {
    profundidad = profundidad || 0;
    if (profundidad > 2) return null; // una plantilla dentro de otra, como mucho dos niveles
    for (var i = 0; i < this.plantillas.length; i++) {
      var p = this.plantillas[i];
      var m = p.re.exec(clave);
      if (!m) continue;
      var valores = {};
      for (var j = 0; j < p.orden.length; j++) {
        var parte = m[j + 1];
        var limpia = normalizar(parte);
        // La parte variable puede ser otra frase armada por el código («¿Qué
        // necesitas?{0}» lleva dentro «Ya llevas {0} {1} en el carrito.»).
        var traducida = limpia && (this.exacto(limpia) || precioEnIngles(limpia) || this.buscarPlantilla(limpia, profundidad + 1));
        // Conserva los espacios de los bordes (« + envío gratis» → « + free delivery»).
        var bordes = /^(\s*)[\s\S]*?(\s*)$/.exec(parte);
        valores[p.orden[j]] = traducida ? bordes[1] + traducida + bordes[2] : parte;
      }
      return p.valor.replace(/\{(\d+)\}/g, function (todo, n) { return n in valores ? valores[n] : todo; });
    }
    return null;
  };

  Traductor.prototype.anotar = function (nodo, tipo, original, traducido, atributo) {
    this.cambios.push({ nodo: nodo, tipo: tipo, original: original, traducido: traducido, atributo: atributo });
  };

  Traductor.prototype.traducirAtributos = function (el) {
    for (var i = 0; i < ATRIBUTOS.length; i++) {
      var nombre = ATRIBUTOS[i];
      if (!el.hasAttribute || !el.hasAttribute(nombre)) continue;
      var original = el.getAttribute(nombre);
      var traducido = this.buscar(original);
      if (traducido) {
        el.setAttribute(nombre, traducido);
        this.anotar(el, "atributo", original, traducido, nombre);
      }
    }
  };

  Traductor.prototype.traducirTexto = function (nodo) {
    var valor = nodo.nodeValue;
    var traducido = this.buscar(valor);
    if (!traducido) return;
    // Conserva los espacios de los bordes ("Hola <b>mundo</b>" necesita el espacio).
    var bordes = /^(\s*)[\s\S]*?(\s*)$/.exec(valor);
    var nuevo = bordes[1] + traducido + bordes[2];
    nodo.nodeValue = nuevo;
    this.anotar(nodo, "texto", valor, nuevo);
  };

  Traductor.prototype.traducir = function (nodo) {
    if (!nodo) return;
    if (nodo.nodeType === 3) { this.traducirTexto(nodo); return; }
    if (nodo.nodeType !== 1) return;
    if (atributo(nodo, "translate") === "no") return;
    // Un cuadro de texto: lo que escribe el cliente nunca se toca, pero su
    // ejemplo (placeholder) sí se traduce.
    if (nodo.tagName === "TEXTAREA") { this.traducirAtributos(nodo); return; }
    if (OMITIR[nodo.tagName]) return;
    this.traducirAtributos(nodo);
    if (sePuedeEntero(nodo)) {
      var traducido = this.buscar(canonico(nodo));
      var fragmento = traducido && construir(nodo, traducido, nodo.ownerDocument);
      if (fragmento) {
        var originales = Array.prototype.slice.call(nodo.childNodes);
        nodo.replaceChildren(fragmento);
        this.anotar(nodo, "hijos", originales, Array.prototype.slice.call(nodo.childNodes));
        return;
      }
    }
    var hijos = Array.prototype.slice.call(nodo.childNodes);
    for (var i = 0; i < hijos.length; i++) this.traducir(hijos[i]);
  };

  // Vuelve al español. Solo deshace un cambio si el texto sigue siendo el que
  // puso el traductor: si otro código lo cambió después (por ejemplo «Acceso»
  // pasó a mostrar el nombre del cliente), se respeta ese cambio.
  Traductor.prototype.restaurar = function () {
    for (var i = this.cambios.length - 1; i >= 0; i--) {
      var c = this.cambios[i];
      if (c.tipo === "texto" && c.nodo.nodeValue === c.traducido) c.nodo.nodeValue = c.original;
      // Párrafo entero: vuelven los mismos nodos de antes (no copias), así el
      // código que los tenía guardados sigue funcionando.
      else if (c.tipo === "hijos" && mismosNodos(c.nodo.childNodes, c.traducido)) c.nodo.replaceChildren.apply(c.nodo, c.original);
      else if (c.tipo === "atributo" && c.nodo.getAttribute(c.atributo) === c.traducido) c.nodo.setAttribute(c.atributo, c.original);
    }
    this.cambios = [];
  };

  function mismosNodos(actuales, esperados) {
    if (actuales.length !== esperados.length) return false;
    for (var i = 0; i < esperados.length; i++) if (actuales[i] !== esperados[i]) return false;
    return true;
  }

  // Recorre un árbol igual que Traductor.traducir, pero en vez de traducir
  // junta los textos en español: lo usa scripts/traducir.js para saber qué
  // pedirle a DeepL. Devuelve { textos: Set, conFormato: Set }.
  function recolectar(nodo, salida) {
    salida = salida || { textos: new Set(), conFormato: new Set() };
    if (!nodo) return salida;
    if (nodo.nodeType === 3) {
      var t = normalizar(nodo.nodeValue);
      if (tieneLetras(t)) salida.textos.add(t);
      return salida;
    }
    if (nodo.nodeType !== 1 || atributo(nodo, "translate") === "no") return salida;
    if (OMITIR[nodo.tagName] && nodo.tagName !== "TEXTAREA") return salida;
    for (var i = 0; i < ATRIBUTOS.length; i++) {
      var valor = atributo(nodo, ATRIBUTOS[i]);
      if (valor && tieneLetras(valor)) salida.textos.add(normalizar(valor));
    }
    if (nodo.tagName === "TEXTAREA") return salida; // su contenido es del cliente
    if (sePuedeEntero(nodo)) {
      var c = canonico(nodo);
      // Las letras se cuentan sin las etiquetas («<span>◐</span>» no tiene texto).
      if (tieneLetras(c.replace(/<[^>]+>/g, ""))) { salida.conFormato.add(c); return salida; }
      return salida;
    }
    var hijos = nodo.childNodes || [];
    for (var j = 0; j < hijos.length; j++) recolectar(hijos[j], salida);
    return salida;
  }

  var api = { CLAVE: CLAVE, IDIOMAS: IDIOMAS, OMITIR: OMITIR, normalizar: normalizar, idiomaGuardado: idiomaGuardado,
    sePuedeEntero: sePuedeEntero, canonico: canonico, tieneLetras: tieneLetras, recolectar: recolectar,
    decodificar: decodificar, precioEnIngles: precioEnIngles, Traductor: Traductor };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document === "undefined") return;

  // ---------- En el navegador ----------
  var raiz = document.documentElement;
  var idioma = idiomaGuardado(window.localStorage);
  var traductor = null;
  // Título de la pestaña: el español que había y el inglés que se puso. Al
  // volver al español solo se restaura si sigue el inglés que puso este código
  // (si se navegó a otra página, su título ya es el correcto).
  var tituloOriginal = null;
  var tituloTraducido = null;
  var cargando = null;
  var observador = null;

  // Mientras llega el diccionario, la página se oculta (máximo 1,5 s) para que
  // no se vea el español y luego salte al inglés.
  if (idioma === "en") {
    raiz.lang = "en";
    raiz.classList.add("traduciendo");
    setTimeout(function () { raiz.classList.remove("traduciendo"); }, 1500);
  }

  function cargarDiccionario() {
    if (!cargando) {
      cargando = fetch("/i18n/en.json")
        .then(function (r) { if (!r.ok) throw new Error("sin diccionario"); return r.json(); })
        .catch(function () { return {}; });
    }
    return cargando;
  }

  function pintarBoton() {
    var botones = document.querySelectorAll("[data-idioma-boton]");
    for (var i = 0; i < botones.length; i++) {
      var b = botones[i];
      b.setAttribute("data-actual", idioma);
      // El nombre empieza con lo que se ve («ES EN»): quien usa el control por voz
      // dice «clic en ES EN» y el botón tiene que responder (WCAG 2.5.3).
      b.setAttribute("aria-label", idioma === "en" ? "ES EN: language English, switch to Spanish" : "ES EN: idioma español, cambiar a inglés");
      b.setAttribute("title", idioma === "en" ? "Cambiar a español" : "Switch to English");
    }
    // Botón del globo (torre flotante) y su lista: marca el idioma actual.
    var globo = document.getElementById("idioma-boton");
    if (globo) {
      globo.setAttribute("aria-label", idioma === "en" ? "Language: English. Choose language" : "Idioma: español. Elegir idioma");
      globo.setAttribute("title", idioma === "en" ? "Choose language" : "Elegir idioma");
    }
    var opciones = document.querySelectorAll("[data-idioma-opcion]");
    for (var j = 0; j < opciones.length; j++) {
      opciones[j].setAttribute("aria-pressed", String(opciones[j].getAttribute("data-idioma-opcion") === idioma));
    }
  }

  // Medición del idioma (misma medición propia de analitica.js: sin cookies ni
  // terceros, solo el número al azar de la visita en sessionStorage). Se mide
  // aquí y no en analitica.js porque el idioma se cambia en cualquier página.
  //   idioma_ingles / idioma_espanol: alguien cambió el idioma.
  //   visita_ingles: una visita vio el sitio en inglés (una vez por visita).
  // Nunca interrumpe nada: si falla, se pierde el dato y ya.
  function idVisita() {
    try {
      var clave = "pixel_galletas_visita";
      var guardada = sessionStorage.getItem(clave);
      if (guardada) return guardada;
      var bytes = crypto.getRandomValues(new Uint8Array(8));
      var nueva = Array.prototype.map.call(bytes, function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
      sessionStorage.setItem(clave, nueva);
      return nueva;
    } catch (e) { return null; }
  }
  function medir(evento) {
    try {
      var cuerpo = { evento: evento };
      var visita = idVisita();
      if (visita) cuerpo.visita = visita;
      fetch("/api/eventos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo), keepalive: true })
        .catch(function () {});
    } catch (e) { /* sin red o navegador antiguo */ }
  }
  // pwa.js también mide (instalaciones y aperturas de la app) con esta misma
  // función: idioma.js carga antes que él en todas las páginas.
  window.PixelMedicion = { registrar: medir };
  function medirVisitaEnIngles() {
    // Sin conexión (página offline) no se marca: se contará cuando vuelva la red.
    if (idioma !== "en" || navigator.onLine === false) return;
    try {
      if (sessionStorage.getItem("pixel_galletas_visita_ingles") === "1") return;
      sessionStorage.setItem("pixel_galletas_visita_ingles", "1");
    } catch (e) { return; } // sin sessionStorage contaría cada página como una visita nueva
    medir("visita_ingles");
  }

  // Lista de idiomas del globo: se abre y se cierra como la del tema.
  function abrirListaIdiomas(abrir, devolverFoco) {
    var panel = document.getElementById("idioma-panel");
    var globo = document.getElementById("idioma-boton");
    if (!panel || !globo) return;
    panel.hidden = !abrir;
    globo.setAttribute("aria-expanded", String(abrir));
    yAlAbrir = window.scrollY;
    if (abrir) {
      var actual = panel.querySelector('[aria-pressed="true"]');
      if (actual) actual.focus();
    } else if (devolverFoco) {
      globo.focus();
    }
  }

  // Para lo que no está en la página (el mensaje del teléfono mal escrito,
  // avisos): el código llama PixelIdioma.t("texto en español").
  window.PixelIdioma = {
    actual: function () { return idioma; },
    t: function (texto) {
      if (idioma !== "en" || !traductor) return texto;
      return traductor.buscar(texto) || texto;
    },
  };

  // Al navegar sin recargar, navegacion.js pone el título de la página nueva
  // (en español): se vuelve a traducir.
  var observadorTitulo = null;
  function vigilarTitulo() {
    var titulo = document.querySelector("title");
    if (observadorTitulo || !titulo || typeof MutationObserver === "undefined") return;
    observadorTitulo = new MutationObserver(function () {
      if (idioma !== "en" || !traductor) return;
      var traducido = traductor.exacto(normalizar(document.title));
      if (traducido) { tituloOriginal = document.title; tituloTraducido = traducido; document.title = traducido; }
    });
    observadorTitulo.observe(titulo, { childList: true, characterData: true, subtree: true });
  }

  function vigilar() {
    vigilarTitulo();
    if (observador || typeof MutationObserver === "undefined") return;
    observador = new MutationObserver(function (cambios) {
      if (idioma !== "en" || !traductor) return;
      for (var i = 0; i < cambios.length; i++) {
        var c = cambios[i];
        if (c.type === "childList") {
          for (var j = 0; j < c.addedNodes.length; j++) traductor.traducir(c.addedNodes[j]);
        } else if (c.type === "characterData") {
          traductor.traducirTexto(c.target);
        } else if (c.type === "attributes") {
          traductor.traducirAtributos(c.target);
        }
      }
    });
    observador.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATRIBUTOS });
  }

  // App instalable: en inglés se ofrece el manifest con los textos en inglés.
  // Mismo nombre e id ("/"), así sigue siendo la misma app y no una segunda.
  function pintarManifest() {
    var enlace = document.querySelector('link[rel="manifest"]');
    if (enlace) enlace.setAttribute("href", idioma === "en" ? "/manifest-en.json" : "/manifest.json");
  }

  function aplicar() {
    pintarBoton();
    pintarManifest();
    if (idioma === "es") {
      if (traductor) traductor.restaurar();
      if (tituloOriginal !== null && document.title === tituloTraducido) document.title = tituloOriginal;
      raiz.lang = "es";
      raiz.classList.remove("traduciendo");
      return Promise.resolve();
    }
    return cargarDiccionario().then(function (dic) {
      if (idioma !== "en") return; // cambió de idea mientras cargaba
      if (!traductor) traductor = new Traductor(dic);
      // Se toma el título de AHORA: el de antes puede ser de otra página.
      tituloOriginal = document.title;
      var titulo = traductor.buscar(tituloOriginal);
      if (titulo) { tituloTraducido = titulo; document.title = titulo; }
      traductor.traducir(document.body);
      raiz.lang = "en";
      raiz.classList.remove("traduciendo");
      vigilar();
    });
  }

  function cambiar(nuevo) {
    if (IDIOMAS.indexOf(nuevo) < 0 || nuevo === idioma) return;
    idioma = nuevo;
    try { localStorage.setItem(CLAVE, idioma); } catch (e) { /* modo privado: solo esta visita */ }
    medir(idioma === "en" ? "idioma_ingles" : "idioma_espanol");
    medirVisitaEnIngles();
    // Avisa al resto del código (enlaces de WhatsApp ya armados) cuando el
    // diccionario ya está listo para usarse.
    aplicar().then(function () {
      try { window.dispatchEvent(new CustomEvent("idioma-cambiado", { detail: idioma })); } catch (e) { /* navegador antiguo */ }
    });
  }

  // El botón vive en la barra, que sobrevive a la navegación sin recargar:
  // se escucha delegado en document para no sumar un clic por página.
  document.addEventListener("click", function (e) {
    if (!e.target.closest) return;
    var boton = e.target.closest("[data-idioma-boton]");
    if (boton) { cambiar(idioma === "en" ? "es" : "en"); return; }
    // Globo: abre o cierra la lista. Una opción: cambia y cierra.
    if (e.target.closest("#idioma-boton")) {
      var panel = document.getElementById("idioma-panel");
      abrirListaIdiomas(!!(panel && panel.hidden));
      return;
    }
    var opcion = e.target.closest("[data-idioma-opcion]");
    if (opcion) {
      cambiar(opcion.getAttribute("data-idioma-opcion"));
      abrirListaIdiomas(false, true);
      return;
    }
    // Clic fuera de la lista: se cierra.
    if (!e.target.closest("#idioma-panel")) abrirListaIdiomas(false);
  });
  document.addEventListener("keydown", function (e) {
    var panel = document.getElementById("idioma-panel");
    if (e.key === "Escape" && panel && !panel.hidden) abrirListaIdiomas(false, true);
  });
  // Al bajar por la página, la lista abierta no se queda flotando encima. Solo
  // si la persona se desplazó de verdad: si la página todavía venía bajando
  // sola (por ejemplo, justo después de tocar un enlace del menú), la lista se
  // abría y se cerraba en el mismo instante.
  var yAlAbrir = 0;
  window.addEventListener("scroll", function () {
    var panel = document.getElementById("idioma-panel");
    if (panel && !panel.hidden && Math.abs(window.scrollY - yAlAbrir) > 60) abrirListaIdiomas(false);
  }, { passive: true });

  // Quien llega con el inglés ya elegido (de otra visita) también cuenta.
  medirVisitaEnIngles();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", aplicar);
  else aplicar();
})();
