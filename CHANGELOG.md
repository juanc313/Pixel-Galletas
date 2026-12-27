# Registro de versiones de Pixel Galletas

Cada actualización tiene su número y su nombre. Las versiones grandes suben el
segundo número (1.9 → 1.10) y los arreglos pequeños entre una y otra van como
parches (1.10.1, 1.10.2…).

---

## 1.19.19 · Parche «Selector de idioma»
*26 de diciembre de 2026*

- **Las páginas de sabor también en inglés:** respetan el idioma elegido en el
  resto del sitio y tienen su propio botón ES/EN. Los precios dicen COP, para
  que nadie los confunda con dólares.

---

## 1.19.18 · Parche «Portales abiertos»
*26 de diciembre de 2026*

- **El nombre de cada galleta abre su página:** en el catálogo, tocar el nombre
  lleva a la página del sabor, con su descripción y cómo pedirla. También le
  muestra a Google el camino desde la portada.

---

## 1.19.17 · Parche «Mapa del tesoro»
*26 de diciembre de 2026*

- **Google puede encontrar cada sabor:** las seis páginas de sabor (`/s/…`) se
  hicieron para la foto de WhatsApp y estaban ocultas para los buscadores. Ahora
  cuentan cómo es la galleta y cómo pedirla, enlazan a los otros sabores y están
  en el mapa del sitio, junto con el combo personalizado.
- **Precio siempre al día:** cada página lo toma del catálogo, y avisa si el
  sabor está agotado.
- **Textos y botón corregidos:** Chocolate ya no promete un «centro cremoso» que
  el catálogo no menciona; el botón de pedir se lee mejor y lleva al catálogo en
  vez de a un carrito vacío.

---

## 1.19.16 · Parche «Armadura reforzada»
*26 de diciembre de 2026*

- **Dos paquetes con fallas de seguridad conocidas, al día:** `mysql2` (conecta
  la tienda con la base de datos) pasa de 3.24.6 a 3.27.0 y `semver` (viene con
  el paquete del inicio de sesión) de 7.8.5 a 7.8.6. La revisión de seguridad de
  los paquetes que usa la tienda queda en 0 avisos. Nada cambia a la vista.

---

## 1.19.15 · Parche «Foto honesta»
*15 de diciembre de 2026*

- **La sección de la foto dice lo que muestra:** «Gente real disfrutando Pixel
  Galletas» prometía fotos de clientes, pero la foto es de tres galletas. Ahora
  se llama «Galletas reales, hechas a mano», y el texto, el letrero y la
  descripción para lectores de pantalla hablan de las galletas.

---

## 1.19.14 · Parche «Jefe final en solitario»
*15 de diciembre de 2026*

- **La Special Edition también se vende sola:** el texto de los combos decía que
  solo venía dentro de un combo, pero el catálogo siempre dejó agregarla suelta.
  Ahora dice las dos opciones y aclara que el combo sale más barato.

---

## 1.19.13 · Parche «Ojo de halcón»
*15 de diciembre de 2026*

Revisión del sitio con fotos en seis tamaños de pantalla, tema claro y oscuro,
español e inglés.

- **Tema claro, textos que no se veían:** el filtro elegido («Todo el
  catálogo»), la ocasión elegida en «Cotizar mi pedido grande» y el letrero de
  la foto de galletas tenían la letra del mismo color que el fondo o casi.
- **Monitores de 120 y 144 Hz:** las chispas de la portada y de la pantalla de
  entrada iban más rápido cuanto más rápido era el monitor. Ahora van igual en
  todos.
- **Precios más claros:** el punto de «$7.000» parecía una raya y el «%» una
  mancha. El teléfono del aviso de seguridad y las respuestas de «Preguntas
  frecuentes» pasan a letra normal (el 9 parecía un 0 y el 6 un 8).
- **Inglés:** el efecto del título ya no pinta las letras en español debajo;
  «Dulce» y «Mezcla» salen traducidas en cada galleta; corregidas varias frases
  («WhatsAppto», «Cash or Nequi: Pay», «New Flavors Every Day»…).
- **Acomodo:** la franja naranja y «Combo personalizado» se alinean con el
  resto en computador; aire entre «Elegir» y su texto, y entre «Nivel» y su
  título; descuentos por volumen en filas en el celular; la galleta flotante ya
  no tapa «Cúcuta»; el resplandor de la portada no se corta en línea recta; el
  menú no deja «Contacto» marcado al volver arriba.
- **Prueba nueva:** la revisión automática ahora falla si hay letra del mismo
  color que el fondo, y otra comprueba la velocidad a 60 y 144 Hz.

---

## 1.19.12 · Parche «Inventario completo»
*11 de diciembre de 2026*

- **Sin hueco junto a «Escribir al obrador»:** en computador, la última
  tarjeta de «Gente real disfrutando Pixel Galletas» usaba una de cuatro
  columnas y dejaba un cuadro vacío al lado. Ahora ocupa toda la fila.
- **Vuelve el título «¿Vas a probarlas?»:** la tarjeta era tan angosta que lo
  cortaba y no se veía.

---

## 1.19.11 · Parche «Último píxel»
*11 de diciembre de 2026*

Encontrado al comprobar la 1.19.10 ya publicada.

- **«Combo personalizado» cabe con la letra agrandada:** en celulares de 320 px
  con la letra al 150 %, la página se salía por la derecha. La tabla y los
  márgenes de la calculadora tienen ahora un tope según el ancho de la pantalla.
- **Subtítulos con más aire:** en 320 px, «personalidad» (página La marca)
  llenaba el renglón entero y podía partirse según el dispositivo.
- **Pruebas:** la de letra grande incluye «Combo personalizado» y, si algo
  falla en GitHub, el detalle se ve en el resumen de la revisión.

---

## 1.19.10 · Parche «Palabras de una pieza»
*11 de diciembre de 2026*

Encontrado al revisar el sitio en vivo después de publicar la 1.19.9.

- **El título de la portada ya no se parte:** en computador y tableta se leía
  «PERSONAJ / ES». Lo causó una regla de la 1.19.9 pensada para celulares
  pequeños, que partía palabras en todo el sitio aunque hubiera espacio. Ahora
  solo actúa en celular y solo si la palabra de verdad no cabe.
- **Tabla de «Combo personalizado» y descuentos por volumen:** en celular se
  partían «Galletas», «Total» y «galletas». Ahora salen enteras.
- **Prueba nueva en navegador:** busca palabras partidas en celular, tableta y
  computador.

---

## 1.19.9 · Parche «Modo retrocompatible»
*5 de diciembre de 2026*

Reportado: en el celular de un familiar la página se descuadraba y
algunas cosas no estaban en su lugar. Se probó en pantallas de 280 a 1366 px y
con la letra del sistema agrandada, y se revisó qué partes del código no
entienden los navegadores de hace unos años. Piso acordado: Chrome 106
(Android 5 en adelante) y Safari 15 (iPhone 6s en adelante).

- **Los botones flotantes ya no tapan la pantalla:** con la letra del
  sistema agrandada (muy común en celulares de adultos mayores), WhatsApp,
  Pixelito, el globo, el tema y la música crecían con la letra y cubrían media
  pantalla en un celular de 320 px. En celular ahora tienen medida fija.
- **Letra grande sin desbordes:** con la letra al 150 %, en celulares de 320
  a 412 px, títulos, preguntas y botones se salían por el borde y quedaban
  cortados. Los títulos pixelados tienen un tope según el ancho de la pantalla
  (la palabra más larga cabe entera) y, si algo no cabe, se parte en la línea
  siguiente en vez de salirse.
- **La página ya no se mueve de lado** en Safari 15 y Chrome viejos (no
  conocían `overflow-x: clip`; ahora tienen `hidden` de respaldo).
- **Las tarjetas de sabores conservan su fondo** en navegadores sin
  `color-mix`, y las ventanas de Pixelito, idiomas y logros su alto en los que
  no conocen `dvh`.
- **Los textos de las tarjetas caben** en navegadores sin consultas de
  contenedor (`cqi`): tienen un respaldo medido contra el ancho de la pantalla.
- **Reglas que Safari 15 ignoraba enteras:** cuatro listas de selectores
  mezclaban `:has()` o `:focus-visible` con selectores normales, y Safari
  15.0-15.3 descartaba la lista completa (por ejemplo, el contraste de letras
  sobre naranja en el tema claro). Ahora van separadas.
- **Safari 15.0-15.3 sin errores:** los logros y la barra de descuentos usaban
  `.at()`, que ahí no existe y rompía el módulo; el visor y la lista de logros
  se pintaban abiertos al final de la página porque ese Safari no conoce
  `<dialog>`. La medición de velocidad no corre ahí, en vez de dar errores.
- **9 pruebas nuevas:** 6 que revisan el código (300 en total) y 3 en
  navegador real que abren 6 páginas a 320 px con letra normal y al 150 % y
  miden los botones flotantes. Las que miden la letra grande y el código
  fallaban con la versión anterior.

## 1.19.8 · Parche «Inspección del castillo»
*3 de diciembre de 2026*

Arreglos de una auditoría completa del proyecto (con el plugin ponytail).
Cada uno tiene primero una prueba que demostró el problema fallando, y solo
después el arreglo.

- **La medición tiene su propio límite:** 120 datos cada 15 minutos por
  conexión, guardado en MySQL en Vercel como el login y los pedidos. Antes
  solo la frenaba el límite general, que en Vercel vive en la memoria de cada
  servidor; un programa insistente podía llenar la tabla de eventos y volver
  lento el resumen del panel. Una visita normal manda muchos menos.
- **Registrarse con doble clic ya no da «Error interno»:** las dos peticiones
  llegaban juntas y la segunda chocaba con el correo único. Ahora responde
  «Ya existe un usuario con ese correo».
- **Una sola función compara los secretos del reloj automático:** la purga
  de la medición tenía su propia copia; ahora usa la de `src/util/secreto.js`.
- **El inicio de sesión arranca más rápido:** la contraseña de referencia
  (la que evita que se note qué correos tienen cuenta) ya viene calculada en
  vez de calcularse en cada servidor nuevo (unos 114 ms medidos en local).
- **4 pruebas nuevas** (294 en total).

## 1.19.7 · Parche «Libro de visitas»
*3 de diciembre de 2026*

- **Nuevo en Contacto: «Déjanos tu opinión en Google»,** con una estrella
  amarilla. Lleva directo al formulario de reseñas del Perfil de Negocio de
  Pixel Galletas en Google.
- **El enlace vive en un solo lugar** (`public/js/config.js`, junto al
  WhatsApp y el Instagram), y una prueba revisa que la línea de Contacto lo
  use y que siga siendo un enlace de reseñas de Google.
- **También en inglés:** «Leave us a review on Google».
- **Para el cliente:** si le gustaron las galletas, contarlo le toma un clic,
  y sus estrellas ayudan a que más gente de Cúcuta encuentre el stand.

## 1.19.6 · Parche «Dirección propia»
*3 de diciembre de 2026*

- **Pixel Galletas ya tiene su dominio: www.pixelgalletas.com.** La versión
  sin «www» lleva sola a la principal.
- **El sitio se presenta con su nombre nuevo:** la dirección oficial para
  Google (`canonical`), los datos que salen al compartir un enlace por
  WhatsApp o redes, el mapa del sitio en `robots.txt`, las páginas de cada
  sabor (`/s/…`) y el pie de la imagen del pedido ahora dicen
  pixelgalletas.com.
- **La dirección vieja (pixel-galletas.vercel.app) sigue funcionando** por
  ahora: el aviso de pedidos por Telegram y la app instalada por algunos
  clientes todavía la usan. Se redirigirá más adelante.
- **Para el cliente:** el mismo sitio, con una dirección más fácil de
  recordar.

## 1.19.5 · Parche «Lupa de detective»
*2 de diciembre de 2026*

- **TypeScript revisa el servidor en cada push:** lee el JavaScript de
  `src/`, `server.js` y `api/` sin convertirlo ni cambiarlo («modo
  revisión») y avisa si una función recibe algo que no espera o se usa una
  propiedad que no existe. Se corre con `npm run typecheck`; la
  configuración está en `tsconfig.json` y también es un paso del trabajo
  «test» de GitHub Actions.
- **Lo que encontró la primera vez (32 avisos), ya resuelto:**
  - el puerto de la base de datos llegaba como texto desde las variables de
    entorno; ahora se pasa a número;
  - el error de «ya no quedan unidades» se arma de una forma que TypeScript
    entiende (sigue diciendo lo mismo al cliente);
  - dos funciones ahora describen qué datos reciben (crear usuario y el
    almacén de límites de intentos);
  - dos reglas de Zod escritas de forma equivalente pero más clara;
  - la mayoría (22) eran de cómo la librería de MySQL describe sus
    resultados: se le dijo a TypeScript que las filas dependen de cada
    consulta.
- **Para el cliente nada cambia.** Se empieza sin el modo estricto; se puede
  activar más adelante.

## 1.19.4 · Parche «Cronómetro de carrera»
*1 de diciembre de 2026*

- **Velocidad real de la portada con web-vitals (Google):** Lighthouse mide
  un celular simulado; ahora la portada también mide, en el celular o
  computador de cada visitante, tres cosas:
  - **carga:** cuánto tarda en verse lo principal (bueno: 2,5 s o menos);
  - **respuesta:** cuánto tarda en reaccionar al tocar algo (bueno: 200 ms
    o menos);
  - **estabilidad:** cuánto salta la página al cargar.
- **En el panel**, en la medición, aparece una línea nueva: «Velocidad real
  de la portada», con el porcentaje de visitas que la tuvieron rápida y la
  carga típica en segundos. Con unas semanas de datos sabremos si de verdad
  hace falta acelerar la portada.
- **Misma privacidad de siempre:** anónimo, sin cookies y guardado en la base
  propia (los eventos `vital_…` de la medición). Como mucho tres eventos por
  visita, y solo en la portada.
- **Sin paso de compilación:** web-vitals se empaqueta una vez en
  `public/vendor/web-vitals.js` (5 KB, unos 2 KB comprimido) con
  `npm run vendor:web-vitals`, como Lit.
- **5 pruebas nuevas** (`tests/velocidad.test.js` y la del resumen en
  `tests/api.test.js`).

## 1.19.3 · Parche «Ojo de halcón»
*1 de diciembre de 2026*

- **ESLint revisa el código en cada push:** lee todo el JavaScript del
  proyecto (servidor, sitio, service worker, scripts y pruebas) sin
  ejecutarlo y avisa de errores comunes: variables que no existen o que nunca
  se usan, comparaciones flojas (`==`), `let` que debería ser `const`.
  Si encuentra algo, el trabajo «test» de GitHub Actions queda en rojo. Se
  corre con `npm run lint`; las reglas están en `eslint.config.js`.
- **Lo que encontró la primera vez, ya arreglado:** un import que sobraba en
  el carrito (`CONTACTO`), un `let` que nunca cambiaba en los efectos de la
  portada y una prueba que usaba `window` sin decir de dónde salía.
- **Lo que se dejó a propósito, con su explicación en la configuración:** los
  `var` de los scripts que cargan antes que todo (cambiarlos podría romper
  cómo se comparten entre sí), el `==` de la base falsa de las pruebas
  (imita a MySQL) y las marcas invisibles del traductor.
- **Para el cliente nada cambia.**

## 1.19.2 · Parche «Guardián del portal»
*1 de diciembre de 2026*

- **Zod revisa los datos que llegan al servidor:** las reglas de cada pedido,
  cuenta, sabor, carrito y evento están ahora en un solo archivo,
  `src/validacion/esquemas.js`, en vez de repartidas en los controladores
  con muchos `if` escritos a mano. Cada esquema dice cómo debe ser el dato
  (texto, teléfono de 7 a 15 dígitos, cantidad entera entre 1 y 100, una de
  las formas de entrega…) y Zod rechaza lo demás antes de que llegue a la
  base de datos.
- **Para el cliente nada cambia:** los mensajes de error son los mismos (y
  siguen saliendo en inglés en la versión en inglés), y las 277 pruebas de
  siempre pasaron sin tocar ninguna.
- **Un poco más seguro:** la edición de una cuenta desde el panel solo deja
  pasar nombre, correo y rol, y la de un sabor solo sus cuatro campos; un
  cuerpo que no es un objeto recibe un mensaje claro en español en vez de un
  error técnico.
- **8 pruebas nuevas** (`tests/validacion.test.js`) para los esquemas.

## 1.19.1 · Parche «Velocímetro»
*1 de diciembre de 2026*

- **Lighthouse CI en cada push:** califica de 0 a 100 el rendimiento, la
  accesibilidad, las buenas prácticas y el SEO de la portada, las preguntas,
  el seguimiento y el combo. Si la accesibilidad, las buenas prácticas o el SEO
  bajan de 95, o la página «salta» demasiado al cargar, el push queda en rojo;
  el rendimiento avisa bajo 80. Los informes quedan guardados en GitHub
  Actions durante 14 días. Se corre con `npm run test:lighthouse`.
- **Combo personalizado más rápido y estable** (lo encontró Lighthouse):
  - la tabla de los tres combos se dibuja de una vez, sin esperar al
    catálogo: ya no empuja la página hacia abajo al aparecer;
  - las letras pixel se piden antes de dibujar la página, en todas las
    páginas sueltas: el texto ya no cambia de tamaño al llegar la fuente;
  - el título «Arma tu combo» quedó en el orden correcto para los lectores de
    pantalla (después del título principal).
  - Resultado en el servidor de pruebas: rendimiento de 53 a 89 y
    accesibilidad de 99 a 100.

## 1.19 · Primer componente
*1 de diciembre de 2026*

- **Lit llega a la tienda:** el globo de idiomas de la torre flotante ahora es
  un componente web de Lit, `<pixel-selector-idioma>`: una etiqueta propia que
  junta su HTML, su estado (abierto o cerrado, idioma actual) y su
  comportamiento. Es la base para ir convirtiendo otras piezas de la interfaz.
- **Para el cliente se ve y funciona igual:** el globo, las banderas, el cierre
  con Escape o al tocar fuera, y la sincronía con el botón ES · EN de la barra.
  Las 14 pruebas en navegador y las 18 de accesibilidad pasaron sin cambiar
  ninguna.
- **Sin paso de compilación:** Lit se empaqueta una sola vez en
  `public/vendor/lit.js` (15 KB, unos 5 KB comprimido) y el sitio lo importa
  como un módulo más. Se regenera con `npm run vendor:lit`.
- **Hecho a la medida del sitio:** el componente se dibuja en la página
  normal (sin «shadow DOM»), así le llegan los temas oscuro y claro y el motor
  de traducción.

## 1.18.2 · Parche «Para todos los jugadores»
*1 de diciembre de 2026*

- **Accesibilidad vigilada en cada push:** las pruebas en navegador ahora
  revisan con axe-core las 9 páginas, en el tema oscuro y en el claro, contra
  las reglas WCAG 2.1 nivel A y AA (contraste, textos alternativos, etiquetas
  de formularios, nombres de los botones…).
- **Lo que encontró, ya arreglado:**
  - el botón **ES · EN** de la barra tenía un nombre para lectores de pantalla
    que no incluía lo que se ve («ES EN»), así que quien usa el control por
    voz no podía activarlo diciendo su texto;
  - en el tema claro, el marcador de la **Memoria 8 bits** (dorado sobre
    blanco) y el enlace de privacidad del pie no llegaban al contraste mínimo.

## 1.18.1 · Parche «Probador de mandos»
*30 de noviembre de 2026*

- **Pruebas en un navegador real (Playwright):** 14 recorridos que hacen lo
  mismo que un cliente, en tamaño escritorio y celular: ver el catálogo y
  agregar galletas, hacer un pedido y consultarlo, un pedido inexistente, el
  aviso del formulario, cambiar a inglés con el globo, el tema claro, el menú
  ☰ del celular y el menú sin conexión. Se corren con `npm run test:e2e` y
  también en GitHub Actions con cada push.
- **Las listas de Tema e Idioma ya no se cierran solas:** si la página
  todavía venía bajando (por ejemplo, justo después de tocar un enlace del
  menú), la lista se abría y se cerraba al instante. Ahora solo se cierra si
  de verdad se baja por la página. Lo descubrieron las pruebas nuevas.

## 1.18 · Lo de siempre
*30 de noviembre de 2026*

- **Atajo «Repetir mi último pedido»:** al mantener presionado el ícono de la
  app instalada aparece un cuarto atajo que lleva al pedido y vuelve a poner
  en el carrito las galletas de la última vez, con los precios de hoy. Si el
  carrito ya tiene galletas no lo toca, y si todavía no hay un pedido
  anterior lo explica.
- **La app gira:** la app instalada ya no está bloqueada en vertical, así
  que en una tablet o un computador se puede usar en horizontal.
- **Bienvenida en iPhone y iPad:** al abrir la app aparece el fondo índigo
  con el logo, en vez del destello blanco. Hay una imagen para cada tamaño
  de iPhone y iPad recientes (scripts/pantallas-inicio.py las vuelve a
  generar si hace falta).

## 1.17.2 · Parche «Contador de jugadores»
*30 de noviembre de 2026*

- **¿Cuántos instalan la app?** La medición propia ahora cuenta cada vez que
  alguien instala Pixel Galletas en su pantalla de inicio, y cuántas visitas
  llegan abriendo la app ya instalada (una vez por visita).
- **En el panel:** una línea nueva, «App: … instalaciones · … visitas
  llegaron desde la app instalada», debajo de la de idiomas.
- En iPhone el sistema no avisa cuando alguien instala la app, así que ahí
  solo se ven las visitas desde la app.
- Igual que el resto: sin cookies, sin terceros y sin datos de personas. La
  política de privacidad lo menciona entre los datos anónimos.

## 1.17.1 · Parche «Portero con memoria»
*30 de noviembre de 2026*

- **Los límites de intentos ahora se cumplen también en Vercel:** iniciar
  sesión (10 intentos cada 15 minutos), crear cuenta (5 por hora), hacer
  pedidos (20 por hora) y consultar el estado (30 cada 15 minutos). Antes
  cada servidor de Vercel llevaba su propia cuenta y la olvidaba al apagarse;
  ahora la cuenta vive en la base de datos y es la misma para todos.
- **Sin datos personales nuevos:** en la base no se guarda la dirección IP,
  sino una huella cifrada que no se puede revertir, y cada registro se borra
  solo cuando pasa su tiempo.
- **Nunca bloquea por error:** si la base de datos fallara, las peticiones
  pasan como siempre; un problema técnico no puede impedir un pedido.
- En el computador (y en las pruebas) los límites siguen contando en memoria,
  como antes.
- Requiere la tabla nueva `limites_tasa` en Aiven: se crea con
  `npm run actualizar-base`.

## 1.17 · Menú de bolsillo
*30 de noviembre de 2026*

- **El menú también sin conexión:** cada vez que alguien ve el catálogo con
  internet, el sitio guarda una copia liviana en su teléfono (sabores,
  descripciones, precios y la foto chica de cada galleta). Si después abre la
  página o la app sin señal, debajo del aviso de «Sin conexión» aparece el
  **Menú guardado** con todo eso.
- **Con fecha y sin engaños:** el menú dice de qué día son los precios y
  recuerda que para pedir se necesita conexión. Los sabores que estaban
  agotados se ven así.
- **También en inglés:** «Saved menu», con los precios en «$8,000 COP».
- Las fotos chicas de los sabores quedan guardadas aparte para que no se
  borren por el límite de la caché.
- Si alguien nunca vio el catálogo con internet, la página sin conexión se ve
  igual que antes.

## 1.16.1 · Parche «Termómetro de idiomas»
*30 de noviembre de 2026*

- **¿Cuántos visitantes extranjeros llegan?** La medición propia del sitio
  ahora cuenta cuántas visitas ven el sitio en inglés, cuántas cambian a
  inglés y cuántas vuelven a español, en cualquier página.
- **En el panel:** debajo del resumen de la medición aparece la línea
  «Idioma: … visitas vieron el sitio en inglés · … lo cambiaron a inglés ·
  … volvieron a español». Sirve para decidir con datos si vale la pena un
  tercer idioma.
- Igual que el resto de la medición: sin cookies, sin servicios de terceros
  y con el número al azar de la visita, nunca con nombres ni teléfonos. La
  política de privacidad lo menciona entre los datos anónimos.

## 1.16 · Pasaporte gamer
*30 de noviembre de 2026*

- **Botón de idiomas en la torre flotante:** un globo dibujado con líneas,
  encima de Tema, Música, Pixelito y WhatsApp. Al tocarlo se abre la lista de
  idiomas del sitio, cada uno con su bandera: 🇨🇴 Español (Colombia, porque
  las galletas se hornean en Cúcuta) y 🇺🇸 English (Estados Unidos).
- **Siempre a la mano:** en el celular el botón ES · EN quedaba dentro del
  menú ☰; el globo se ve en todo momento y en todas las páginas.
- **Cada idioma escrito en su propio idioma** («Español», «English»), para
  que nadie se pierda aunque no entienda el idioma en el que está el sitio.
- La lista se cierra al elegir, al tocar fuera, con Escape o al bajar por la
  página, y marca en verde el idioma actual. El botón ES · EN de la barra
  sigue funcionando igual.
- **Listas de Tema e Idioma en el tema claro:** ya se distingue la opción
  elegida (antes todas se veían naranjas).

## 1.15.3 · Parche «Detalles de la casa»
*30 de noviembre de 2026*

- **Avisos de los formularios en el idioma del sitio:** «Completa este
  campo», «Escribe un correo válido», «Escribe al menos 8 caracteres» y
  similares ahora salen en español o en inglés según el botón ES · EN. Antes
  salían en el idioma del navegador, aunque el sitio estuviera en otro.
- **Visitas repetidas más rápidas:** el navegador guarda las imágenes, el
  audio y el video por una semana, y las fuentes por un mes, en vez de
  preguntar por ellas en cada visita.
- **Panel más claro:** si al editar un usuario se pone un correo que ya usa
  otra cuenta, o si se crea un sabor con un nombre repetido, el panel lo dice
  así y no con «Error interno». La descripción de un sabor solo acepta texto.

## 1.15.2 · Parche «A plena luz»
*30 de noviembre de 2026*

- **Se ve dónde escribes:** en el tema claro, los campos del formulario
  muestran un borde verde al llegar con el teclado. Antes no se notaba en qué
  campo estabas.
- **Letras que se leen sobre papel:** en el tema claro, el texto naranja
  (precios, enlaces como «Ver todas las preguntas →», títulos de las páginas
  legales) y el verde de los enlaces pasan a un tono más oscuro, con el
  contraste mínimo recomendado para leer sin esfuerzo.
- **Botones más legibles:** los botones naranjas y el de WhatsApp del tema
  claro usan un fondo un poco más oscuro para que la letra blanca resalte.
- **Botones desplegables y «Saltar al contenido»:** en el tema claro llevaban
  letra crema sobre naranja; ahora llevan la tinta azul.
- **«Hecho en Cúcuta»:** la pegatina de la portada usa un rojo un poco más
  oscuro, en los dos temas.
- El tema oscuro no cambia (salvo la pegatina).

## 1.15.1 · Parche «Sin cabos sueltos»
*29 de noviembre de 2026*

- **Pixelito, completo en inglés:** la explicación de las fichas de
  personaje, la lista de personajes, el bonus por cantidad y «Te recomiendo
  la…» ya no se quedan en español. Su aviso de «¡Pilas! Te faltan…» salía
  mitad en inglés y mitad en español; ahora sale entero.
- **Clases bien traducidas:** el Caballero es «Knight» (no «Gentleman») y el
  Guerrero es «Warrior».
- **Minijuego:** «¡Combo ×2!», los puntos y el «Rango» también en inglés.
- **Avisos del servidor:** «El sabor … está agotado», «solo quedan…»,
  «alguien se adelantó…», los avisos de demasiados intentos y los errores
  generales salen en inglés.
- **Combo personalizado:** los precios del selector de sabores se escriben
  «$7,000 COP».
- **Recordatorio de la caja mensual:** el evento del calendario se guarda en
  inglés si el sitio está en inglés.
- Por dentro: el script de traducción ahora lee los textos que el código arma
  por partes (plantillas dentro de plantillas y mensajes del servidor con
  datos variables), que antes no encontraba.

## 1.15 · Hello, gamer
*28 de noviembre de 2026*

- **Todo el sitio en inglés:** el botón **ES · EN**, junto a «Acceso», cambia
  el idioma al instante y lo recuerda en este navegador. Funciona en las
  nueve páginas, con el mismo enlace de siempre.
- **Hasta lo que aparece después:** el carrito, Pixelito, los logros, la
  memoria 8 bits, el panel de música, los avisos de los formularios, los
  errores del servidor (inicio de sesión, consulta de pedido) y las
  descripciones de los sabores también salen en inglés.
- **WhatsApp también en inglés:** si el cliente tiene el sitio en inglés, el
  mensaje del pedido, la cotización de pedidos grandes, los botones de
  contacto, el saludo de Pixelito y el del minijuego se envían en inglés. La
  foto del pedido, la imagen para compartir un combo y el «¡Misión cumplida!»
  también salen en inglés.
- **Precios sin confusiones:** en inglés se escriben «$8,000 COP», para que
  nadie los confunda con dólares. Los valores son los mismos.
- **La app instalable y la página sin conexión** también hablan inglés, y esa
  página se traduce aunque no haya internet.
- **Los nombres no se tocan:** Pixel Galletas, Pixelito, los nombres de los
  sabores y las canciones se quedan como son.
- **Textos legales:** la política de privacidad y los términos en inglés
  avisan que, si hay diferencias, vale la versión en español.
- La traducción la hace DeepL con un script que se corre en el computador del
  dueño. La clave nunca sale de ahí y el sitio solo lee el diccionario ya
  traducido, que admite correcciones a mano.

---

## 1.14.9 · Parche «Cielo para todos»
*27 de noviembre de 2026*

- **Los dibujitos flotantes llegan a todas las páginas:** la moneda, la
  estrella, la galleta, el fantasma, la gema y el rayo que flotan a los lados
  de la portada (con su cielo de estrellitas) ahora también acompañan a las
  páginas sueltas. Como en la portada, solo aparecen en pantallas anchas.
- **Pie más limpio:** sale el letrero gigante «PIXEL GALLETAS».
- **«Inserte moneda» más grande:** el texto y sus dibujitos crecen un poco y
  pasan a ser el remate del pie.

## 1.14.8 · Parche «Pie de página»
*27 de noviembre de 2026*

- **Todas las páginas tienen pie:** privacidad, términos, historia,
  preguntas, memoria, seguimiento, combo y la página de error traen el mismo
  pie de la portada, con los enlaces a todas las secciones y páginas,
  WhatsApp, Instagram y la ubicación, el letrero «PIXEL GALLETAS», la franja
  «Inserte moneda» y el aviso de seguridad. Antes terminaban de golpe.
- **El pie se ve igual en cualquier página:** misma letra y mismos tamaños que
  en la portada, aunque la página use letra pixel para todo lo demás.
- El botón «Mis logros» queda solo en la portada, que es donde funciona.

## 1.14.7 · Parche «Respiro»
*27 de noviembre de 2026*

- **Privacidad y términos más fáciles de leer:** el texto a todo el ancho se
  veía como una pared de letras. Ahora tiene más espacio entre líneas y entre
  párrafos, y los títulos de cada apartado ya no se ven pegados.
- **La fecha de vigencia** conserva su letra pixel, pero ya no va pegada al
  título y deja aire antes del texto.
- **El índice** separa más sus opciones.
- **Los capítulos de la historia** también ganan aire entre líneas.

## 1.14.6 · Parche «Sin columnas»
*27 de noviembre de 2026*

- **Las páginas sueltas usan todo el ancho:** privacidad, términos, historia,
  preguntas, memoria y seguimiento ahora tienen el mismo ancho que la barra de
  arriba. El texto empieza donde empieza el logo y termina donde termina
  «Acceso», y desaparecen las dos columnas vacías que quedaban a los lados.
- **Preguntas gamer más amplia:** la lista de preguntas ya no queda angosta a
  la izquierda. En la portada conserva su tamaño de siempre.

## 1.14.5 · Parche «Voz propia»
*27 de noviembre de 2026*

- **Política de privacidad reescrita para personas:** dice lo mismo que antes
  (los mismos datos, derechos, plazos, proveedores y leyes), pero ahora se lee
  como un texto que argumenta, en un tono serio y neutral, con párrafos que
  explican el porqué de cada regla en lugar de listas cortadas.
- **Términos y condiciones con el mismo criterio:** las reglas no cambian.
  Ahora explican sus razones (por qué se pide anticipo, por qué la garantía se
  reclama el mismo día, por qué no aplica el retracto a las galletas).
- **Lectura más fluida:** las viñetas pasan de 48 a 6 (solo quedan los
  derechos que enumera la ley), las frases ya no se cortan cada pocas palabras
  y los dos puntos desaparecen del texto.
- **Textos largos más humanos:** la banda «Power up», la caja mensual, la nota
  de privacidad del pie y las preguntas sobre entregas y tiempos (en la
  portada y en «Preguntas gamer»).
- **La historia de la marca suena a quien la vivió:** los capítulos se cuentan
  con palabras más naturales. La misión, la visión, el cliente ideal y lo que
  nos diferencia quedan tal cual.
- Ambos documentos legales avisan que su redacción se aclaró, y que sus reglas
  siguen vigentes desde el 21 de noviembre.

## 1.14.4 · Parche «Letrero LED»
*27 de noviembre de 2026*

- **La cinta de «Power up» corre sola:** el texto gigante («Pide cuando
  quieras ★ Horneado por encargo…») ahora pasa de derecha a izquierda sin
  parar, como un letrero de anuncios. Antes solo se movía al bajar por la
  página.
- **Bucle sin saltos:** la frase da la vuelta y vuelve a empezar sin que se
  note el corte.
- **Ya no se corta a mitad de pantalla:** «HORNEADO» quedaba partido en la
  «O» antes del borde derecho. Ahora las letras solo se cortan en los bordes,
  como en cualquier letrero.
- Con «reducir movimiento» activado en el equipo, la cinta se queda quieta.

## 1.14.3 · Parche «Papel nítido»
*27 de noviembre de 2026*

- **Tema claro, pie de página legible:** el letrero gigante «PIXEL GALLETAS»
  se veía borroso y ahora tiene contorno nítido y relleno naranja.
- **«Inserte moneda»** pasa a naranja oscuro y parpadea más suave, para que
  se lea siempre.
- La **estrellita** junto a «Inserte moneda» ya se ve sobre el fondo crema.
- El **código Konami** (↑ ↑ ↓ ↓ ← → ← → B A) sigue discreto, pero ya se lee.

## 1.14.2 · Parche «Pie en su sitio»
*27 de noviembre de 2026*

- **Sin hueco al final de la página:** el pie dejaba 152 px vacíos bajo el
  código Konami. Ahora deja lo justo (48 px en pantallas anchas, 80 px en las
  angostas).
- Cuando el carrito flotante tiene galletas, el pie vuelve a dejar más
  espacio para que nada tape las últimas líneas.

## 1.14.1 · Parche «Sin escondidas»
*27 de noviembre de 2026*

- **Los botones flotantes ya no desaparecen sin motivo:** Tema, Música,
  Pixelito y WhatsApp se ocultaban al pasar por «¿Dónde va mi pedido?» y en
  todo «Tu pedido», aunque no taparan nada.
- **En computador** ya no se ocultan nunca: la tarjeta del pedido termina
  antes que ellos.
- **En celular y tableta** se apartan solo mientras la tarjeta del pedido pasa
  por debajo (para no tapar el formulario) y vuelven al seguir bajando.

## 1.14 · Torre de poderes
*27 de noviembre de 2026*

- **La barra en todas las páginas:** historia, preguntas, memoria,
  seguimiento, combo, privacidad, términos y la página de error traen el mismo
  menú de la portada, aunque se abran directamente desde Google o un enlace.
- **Tu nombre y tu carrito en cualquier página:** la barra muestra con qué
  cuenta entraste y cuántas galletas llevas. «Acceso» lleva al cuadro de
  inicio de sesión de la portada.
- **Torre flotante a la derecha:** ◐ **Tema** y ♫ **Música** salen del
  encabezado y flotan encima de **Pixelito** y **WhatsApp**, acompañándote al
  bajar. Al pasar el mouse muestran su etiqueta («Tema: claro u oscuro»,
  «Música: sonido de fondo»).
- **Pixelito y WhatsApp también en las páginas sueltas.**
- **Encabezado ordenado:** se acabaron los botones que caían en filas propias
  y empujaban la página. «Acceso» vuelve al menú junto al Carrito, y el menú
  ocupa todo el ancho.
- La barra usa la misma letra en todas las páginas, y la pantalla de título ya
  no tapa las páginas sueltas.

---

## 1.13.3 · Parche «Candado nuevo»
*24 de noviembre de 2026*

- **Librerías al día:** se arreglaron dos fallas conocidas en librerías del
  servidor (body-parser y qs) que permitían tumbar el sitio con peticiones
  especiales.
- **Registro claro:** el formulario decía "mínimo 6" en la contraseña, pero el
  servidor pide 8. Ahora el formulario también pide 8 y avisa antes de enviar.
- **Vigilancia automática:** Dependabot revisa cada semana las librerías del
  proyecto y avisa con un pull request cuando sale un arreglo.

---

## 1.13.2 · Parche
*23 de noviembre de 2026*

- **Fotos más livianas en el celular:** Pixelito del botón y del chat (de
  40 KB a ~8 KB), la portada, la foto de clientes y las fotos de las tarjetas
  de sabores tienen versión chica; al ampliar una foto se ve la grande.
- El menú de **tema** se cierra al elegir claro u oscuro (y al bajar).
- El botón flotante de **WhatsApp** ya no tapa el texto de la portada.
- Pixelito del chat ya no se ve estirado.
- **Teléfono mal escrito:** el mensaje ahora explica qué falta (7 a 15 dígitos).
- Seguridad: HSTS de 2 años con *preload*.

## 1.13.1 · Parche
*23 de noviembre de 2026*

- «Enviar por WhatsApp» abre **directo el chat de Pixel Galletas**. En el
  celular, el botón con la foto abría «Compartir» del sistema (varias apps) y
  en WhatsApp había que buscar el chat entre todos los contactos.
- La foto llega igual: el mensaje lleva el enlace a la página del sabor
  (`/s/monster.html`…), y WhatsApp muestra la foto de la galleta en el chat.
- La imagen del pedido se sigue mostrando y se puede guardar para adjuntarla.

## 1.13 · Pedido con foto
*22 de noviembre de 2026*

- **Foto del pedido para WhatsApp:** al confirmar, el sitio arma una imagen con
  las galletas elegidas (foto real de cada sabor, cantidades y total). En el
  celular, «Enviar por WhatsApp con la foto» abre Compartir con la imagen y el
  mensaje; en el computador se puede guardar para adjuntarla en WhatsApp Web.
- **Formulario de pedido más claro:** cada campo dice qué dato va y trae un
  ejemplo («Tu nombre y apellido», «Tu WhatsApp», dirección con barrio y punto
  de referencia).
- **Pixelito revisa lo que escribes:** al salir de cada campo ordena espacios y
  mayúsculas del nombre y corrige errores comunes («porfavor» → «por favor»), y
  avisa qué cambió. El navegador subraya el resto de errores de ortografía.
- **El botón «Acceso» ahora lleva al cuadro:** si estabas más abajo en la
  página, sube hasta iniciar sesión / crear cuenta y deja el cursor listo.

## 1.12.2 · Parche
*22 de noviembre de 2026*

- Si la sesión de admin vence (dura 2 horas), los paneles «Pedidos recibidos» y
  «Usuarios» ya no se quedan mostrando «Token inválido o expirado»: la página
  avisa que la sesión venció y abre el cuadro para entrar de nuevo.

## 1.12.1 · Parche
*21 de noviembre de 2026*

- Pixel Galletas trabaja por encargo: el sitio recibe pedidos a cualquier hora,
  todos los días, y el día de entrega se acuerda por WhatsApp.
- Se quitan las frases que prometían entregas el mismo día.
- Nueva pregunta frecuente: «¿Cuándo me entregan mi pedido?».
- Pixelito explica el encargo cuando habla del domicilio.

## 1.12 · Las reglas del juego
*21 de noviembre de 2026*

- Nueva página de **política de privacidad**: qué datos pide el sitio, para qué,
  quién los guarda y cómo pedir que se corrijan o se borren (Ley 1581 de 2012).
- Nueva página de **términos y condiciones**: pedidos, precios, pago, entregas,
  pedidos grandes, cancelaciones, garantía y alérgenos.
- Aviso de privacidad junto a «Hacer pedido» y «Crear cuenta», y enlaces a las
  dos páginas en el pie.
- El punto de recogida pasa a ser el Centro Comercial La Estrella.

## 1.11.1 · Parche
*21 de noviembre de 2026*

- Al compartir el enlace del sitio por WhatsApp o redes, ahora sale la vista
  previa con foto en todas las páginas públicas.
- Mientras carga el menú de galletas aparecen tarjetas de "cargando" en vez de
  un espacio vacío.
- El catálogo cuenta "sabores" y no "galletas", y se quita el contador suelto
  que parecía un error.
- Se agrega el aviso de licencia de las letras del sitio.

## 1.11 · Pixelito ya te conoce
*21 de noviembre de 2026*

- **¿Lo de siempre?** Si ya pediste antes, con el carrito vacío aparece tu último
  pedido y lo repites con un toque, con los precios y existencias de hoy.
- **Logros:** 9 medallas para ganar comprando y jugando, como tu primera galleta,
  armar un combo, llegar al descuento máximo o jugar en la sala de juegos.
  Pixelito te avisa cuando ganas una, y las ves todas en «Mis logros».
- Pixelito recuerda la conversación: ya no se presenta dos veces, retoma lo que
  estaban hablando y te sugiere el siguiente paso.
- La primera vez que tocas un tema del chat, Pixelito te explica de qué se trata
  antes de darte los detalles, y te dice qué hace cada botón.
- Nuevo tema en el chat: las fichas de personaje de los sabores, qué significa
  cada barra y quién es quién.

## 1.10 · Pixelito se pone expresivo
*20 de noviembre de 2026*

- Pixelito vuela como superhéroe en la barra de poder del carrito.
- Estrena 12 caras nuevas y cambia de expresión según lo que pasa:
  - Saluda con la mano cuando el carrito está vacío y al darte la bienvenida.
  - Guiña el ojo cuando agregas tu primera galleta o armas un combo.
  - Explica con el dedo alzado cuando te falta poco para el descuento.
  - Mira su reloj si dejas el carrito quieto un rato.
  - En el chat se queda pensando mientras escribe y explica cuando responde.
  - Salta con confeti cuando completas tu pedido.
- La misión del pedido tiene a Pixelito en cada etapa: con su lista al recibirlo,
  de chef en el horno, con el regalo cuando está listo y con el trofeo al entregarlo.
- En la página de error aparece confundido, y en la de sin conexión, dormido.
- El botón del chat ya no tiene un cuadro detrás: ahora solo se ve Pixelito.

## 1.9 · Tu pedido, paso a paso
*19 de noviembre de 2026*

- El pedido se muestra como una misión de cuatro etapas, en la confirmación y en
  "¿Dónde va mi pedido?".
- Desde el aviso de Telegram se puede pasar el pedido a la siguiente etapa con un toque.
- Pixelito recuerda por Telegram los pedidos que llevan dos horas sin moverse.
- Se prepara la base de datos para una posible mudanza a TiDB.

## 1.8 · Hola, soy Pixelito
*10 de noviembre de 2026*

- Llega Pixelito, la mascota, que conversa con los clientes y les ayuda a escoger.
- El carrito se convierte en una barra de poder que sube de nivel con cada descuento,
  y al terminar el pedido aparece la pantalla de nivel completado.
- Efectos de sonido de 8 bits propios de Pixel Galletas.
- Cada sabor tiene su ficha de personaje en el catálogo.
- La app avisa cuando hay una versión nueva disponible.
- Copia de seguridad mensual de la base de datos.
- Portada más corta en el celular y ajustes en el catálogo.

## 1.7 · Todo en su punto
*8 y 9 de noviembre de 2026*

- Ya no se crean pedidos dobles por tocar dos veces "Hacer pedido".
- Se arregla el flujo de compra: combos, carrito guardado, sesión vencida y entrega.
- La app instalable funciona mejor con internet lento y sin conexión.
- El tema claro pasa a ser un arcade de día.
- Precios actualizados, costo del domicilio más claro y validación del teléfono.
- El carrito de una cuenta ya no se mezcla con el de otra.
- Pedidos grandes con cotización por WhatsApp.
- Vuelve la entrega gratis en la caja mensual x6.

## 1.6 · De día y de noche
*6 y 7 de noviembre de 2026*

- Se puede elegir entre tema oscuro y tema claro.
- Perfil gamer opcional en el menú de entrada.
- La entrada se decora como una máquina recreativa y se puede jugar, con nubes,
  arbolitos y galletitas caminando.
- En contacto, las galletas orbitan alrededor del logo con sus estelas.
- Modo atracción, tarjeta de combo para compartir y recordatorio de la caja mensual.
- La música elige una canción al azar en cada página.
- Arreglos para el celular en el formulario de pedido y en el seguimiento.

## 1.5 · Así las hacemos
*2 y 3 de noviembre de 2026*

- Fotos reales en la historia de la marca.
- Videos del proceso en el combo personalizado, hasta las galletas entrando al horno.
- Los videos pesan menos y cargan solo cuando aparecen en pantalla.

## 1.4 · Bienvenido a la sala arcade
*31 de octubre de 2026*

- Nueva pantalla de entrada con estilo arcade.
- Radio de música que sigue sonando al cambiar de página.
- Páginas gamer: preguntas frecuentes, memoria 8-bit y más.
- Pixel Galletas se puede instalar como app en el celular.
- Pie de página más ordenado.

## 1.3 · Tu carrito te espera
*24 de octubre de 2026*

- El carrito queda guardado en tu cuenta.
- Combos Special Edition.
- Más seguridad en toda la tienda.
- Galería de evidencias para asignar fotos a cada sabor.

## 1.2 · Ya estamos en internet
*13 y 14 de octubre de 2026*

- La tienda se publica en internet con Vercel, y la base de datos vive en Aiven.
- Limpieza automática programada y mapa del sitio para los buscadores.

## 1.1 · Con sabor a videojuego
*9 y 10 de octubre de 2026*

- Nuevo diseño retro, como un videojuego clásico.
- Cajas Pixel, fotos reales de las galletas y descuentos por cantidad.
- Mejor accesibilidad para todos.

## 1.0 · Recién salidas del horno
*8 de octubre de 2026*

- Primera versión de Pixel Galletas: catálogo, carrito y pedidos.
- Base de datos con conexión segura para funcionar en la nube.
