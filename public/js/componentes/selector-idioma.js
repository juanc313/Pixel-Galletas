// <pixel-selector-idioma>: el globo de la torre flotante y su lista de idiomas,
// como componente de Lit (el primero del sitio).
//
// Cómo se usa en una página:
//   <pixel-selector-idioma class="idioma-selector ajuste-flotante"></pixel-selector-idioma>
//   <script type="module" src="/js/componentes/selector-idioma.js"></script>
//
// Decisiones:
// - Se dibuja en el DOM normal, sin «shadow DOM» (createRenderRoot devuelve el
//   propio elemento). Así le llegan los estilos del sitio (tema oscuro y claro)
//   y el motor de idiomas (idioma.js) ve y traduce sus textos.
// - El estado (abierto, idioma actual) vive en el componente; cambiar de idioma
//   lo hace idioma.js (PixelIdioma.cambiar), que avisa con «idioma-cambiado».
// - Conserva los mismos id y atributos de antes (#idioma-boton, #idioma-panel,
//   data-idioma-opcion), así las pruebas de navegador y de accesibilidad siguen
//   sirviendo de red de seguridad.
import { LitElement, html } from "/vendor/lit.js";
import { EN } from "/js/textos-en.js";

// Idiomas del sitio: cada uno escrito en su propio idioma, con su bandera.
const IDIOMAS = [
  { codigo: "es", nombre: "Español", bandera: "/img/banderas/co.svg", alto: 16 },
  { codigo: "en", nombre: "English", bandera: "/img/banderas/us.svg", alto: 13 },
];
// Textos en español (los traduce idioma.js); las etiquetas en inglés están en textos-en.js.
const TEXTOS = {
  titulo: "Idioma",
  etiqueta: "Idioma: español. Elegir idioma",
  ayuda: "Elegir idioma",
};
// La lista se cierra al bajar por la página solo si de verdad se desplazó.
const DESPLAZAMIENTO_PARA_CERRAR = 60;

const globo = html`<svg class="icono-globo" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M4.6 7.5h14.8M4.6 16.5h14.8"/></svg>`;

export class SelectorIdioma extends LitElement {
  static properties = {
    abierto: { state: true },
    idioma: { state: true },
  };

  constructor() {
    super();
    this.abierto = false;
    this.idioma = globalThis.PixelIdioma?.actual?.() || "es";
    this.yAlAbrir = 0;
    this.alCambiarIdioma = (e) => { this.idioma = e.detail || globalThis.PixelIdioma?.actual?.() || "es"; };
    this.alHacerClic = (e) => { if (this.abierto && !this.contains(e.target)) this.cerrar(); };
    this.alTeclear = (e) => { if (e.key === "Escape" && this.abierto) this.cerrar(true); };
    this.alDesplazar = () => {
      if (this.abierto && Math.abs(window.scrollY - this.yAlAbrir) > DESPLAZAMIENTO_PARA_CERRAR) this.cerrar();
    };
  }

  // Sin shadow DOM: ver la nota de arriba.
  createRenderRoot() {
    return this;
  }

  connectedCallback() {
    super.connectedCallback();
    window.addEventListener("idioma-cambiado", this.alCambiarIdioma);
    document.addEventListener("click", this.alHacerClic);
    document.addEventListener("keydown", this.alTeclear);
    window.addEventListener("scroll", this.alDesplazar, { passive: true });
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    window.removeEventListener("idioma-cambiado", this.alCambiarIdioma);
    document.removeEventListener("click", this.alHacerClic);
    document.removeEventListener("keydown", this.alTeclear);
    window.removeEventListener("scroll", this.alDesplazar);
  }

  async abrir() {
    this.abierto = true;
    this.yAlAbrir = window.scrollY;
    await this.updateComplete;
    this.querySelector('[aria-pressed="true"]')?.focus();
  }

  async cerrar(devolverFoco = false) {
    this.abierto = false;
    if (!devolverFoco) return;
    await this.updateComplete;
    this.querySelector("#idioma-boton")?.focus();
  }

  alternar() {
    if (this.abierto) this.cerrar();
    else this.abrir();
  }

  elegir(codigo) {
    globalThis.PixelIdioma?.cambiar?.(codigo);
    this.idioma = codigo;
    this.cerrar(true);
  }

  render() {
    const ingles = this.idioma === "en";
    return html`
      <button type="button" class="tema-boton idioma-boton" id="idioma-boton"
        aria-expanded=${String(this.abierto)} aria-controls="idioma-panel"
        aria-label=${ingles ? EN.globoEtiqueta : TEXTOS.etiqueta}
        title=${ingles ? EN.globoTitulo : TEXTOS.ayuda}
        @click=${this.alternar}>${globo}</button>
      <span class="ajuste-etiqueta" aria-hidden="true"><b>${TEXTOS.titulo}</b><small translate="no">Español · English</small></span>
      <div class="tema-panel idioma-panel" id="idioma-panel" ?hidden=${!this.abierto}>
        <p class="tema-titulo">${TEXTOS.titulo}</p>
        ${IDIOMAS.map((opcion) => html`
          <button type="button" class="tema-op idioma-op" data-idioma-opcion=${opcion.codigo} lang=${opcion.codigo} translate="no"
            aria-pressed=${String(opcion.codigo === this.idioma)} @click=${() => this.elegir(opcion.codigo)}>
            <img class="bandera" src=${opcion.bandera} alt="" width="24" height=${opcion.alto}>${opcion.nombre}
          </button>`)}
      </div>`;
  }
}

if (!customElements.get("pixel-selector-idioma")) customElements.define("pixel-selector-idioma", SelectorIdioma);
