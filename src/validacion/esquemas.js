// Reglas de los datos que llegan a la API, escritas con Zod.
//
// Un «esquema» describe cómo debe ser un dato (texto, número entero entre 1 y
// 100, una de estas opciones…). validar() lo compara con lo que mandó el
// navegador y devuelve los datos ya limpios o el PRIMER error encontrado.
//
// Reglas de la casa:
// - Los mensajes son los mismos que antes y se escriben como { error: "…" }:
//   así scripts/traducir.js los encuentra y la página los muestra en inglés.
// - Aquí solo va la FORMA del dato. Lo que necesita la base de datos (si el
//   sabor existe, si quedan unidades, si el correo ya está usado) sigue en el
//   controlador, porque un esquema no debe hacer consultas.
// - Cuando el orden de los errores importa, se usa .pipe(): primero se revisa
//   que los datos sean texto o estén presentes, y solo entonces su tamaño.
const { z } = require("zod");
const { telefonoValido } = require("../util/telefono");
const { ENTREGAS } = require("../config/envio");
const Evento = require("../models/Evento");

// Mensaje de respaldo para cualquier caso sin mensaje propio (por ejemplo, un
// cuerpo que no es un objeto). Sin esto, Zod respondería en inglés técnico.
const RESPALDO = { error: "Los datos enviados no son válidos" };

function validar(esquema, datos) {
  const resultado = esquema.safeParse(datos ?? {}, { error: () => RESPALDO.error });
  if (resultado.success) return { datos: resultado.data };
  return { error: resultado.error.issues[0].message };
}

// ---------- Piezas comunes ----------

// Identificador anónimo de la visita (medición propia). Nunca impide nada: si
// no tiene la forma esperada, se guarda como null.
const VISITA = /^[A-Za-z0-9]{8,16}$/;
const visita = z.string().regex(VISITA).nullable().catch(null);

// Teléfono de contacto: los separadores (+, espacios, guiones) se aceptan,
// pero cuenta el número de dígitos (ver src/util/telefono.js).
const TELEFONO = { error: "cliente_telefono debe ser un número de contacto válido (7 a 15 dígitos)" };

// Entero positivo que también puede llegar como texto con solo dígitos ("7").
// Number() no sirve: convertiría true en 1, "1e2" en 100 o [5] en 5.
function enteroPositivo(mensaje) {
  return z.preprocess(
    (v) => (typeof v === "string" && /^[0-9]+$/.test(v) ? Number(v) : v),
    z.number(mensaje).int(mensaje).min(1, mensaje),
  );
}

// ---------- Pedidos ----------

const TEXTO_PEDIDO = { error: "Los datos del pedido deben ser texto" };
const NOMBRE_CLIENTE = { error: "cliente_nombre es obligatorio" };
const SIN_ITEMS = { error: "El pedido debe incluir al menos un producto (items)" };
const MUCHAS_LINEAS = { error: "El pedido no puede tener más de 30 líneas distintas" };
const CANTIDAD_LINEA = { error: "La cantidad de cada producto debe ser un entero entre 1 y 100" };
const PRODUCTO_ID = { error: "producto_id debe ser un entero positivo" };
const SIN_DIRECCION = { error: "Para el domicilio necesitamos la dirección de entrega" };
const ENTREGA = { error: `entrega debe ser una de: ${Object.keys(ENTREGAS).join(", ")}` };

const textoDelPedido = z.string(TEXTO_PEDIDO).nullish();

const lineaPedido = z.object(
  {
    // La cantidad se lee con Number(), como siempre: "3" vale 3.
    cantidad: z.coerce.number(CANTIDAD_LINEA).int(CANTIDAD_LINEA).min(1, CANTIDAD_LINEA).max(100, CANTIDAD_LINEA),
    producto_id: enteroPositivo(PRODUCTO_ID),
  },
  CANTIDAD_LINEA,
);

const pedidoNuevo = z
  // Paso 1: los datos del cliente, si vienen, son texto (un objeto llegaría
  // como "[object Object]").
  .looseObject(
    {
      cliente_nombre: textoDelPedido,
      cliente_telefono: textoDelPedido,
      direccion: textoDelPedido,
      notas: textoDelPedido,
      entrega: textoDelPedido,
    },
    NOMBRE_CLIENTE,
  )
  // Paso 2: lo obligatorio y los tamaños.
  .pipe(
    z
      .object({
        cliente_nombre: z.string(NOMBRE_CLIENTE).trim().min(1, NOMBRE_CLIENTE).transform((v) => v.slice(0, 100)),
        cliente_telefono: z.string(TELEFONO).refine(telefonoValido, TELEFONO).transform((v) => v.trim()),
        items: z.array(lineaPedido, SIN_ITEMS).min(1, SIN_ITEMS).max(30, MUCHAS_LINEAS),
        // Sin forma de entrega (clientes viejos o un pedido por teléfono) se
        // asume «recoger», que es gratis y no cambia el total.
        entrega: z.enum(Object.keys(ENTREGAS), ENTREGA).nullish().transform((v) => v ?? "recoger"),
        direccion: z.string().nullish().transform((v) => (v && v.trim() ? v.trim().slice(0, 255) : null)),
        notas: z.string().nullish().transform((v) => (v && v.trim() ? v.trim().slice(0, 500) : null)),
        distancia: z.unknown().optional(),
        visita,
      })
      // Un domicilio sin dirección no se puede servir.
      .refine((p) => p.entrega === "recoger" || p.direccion !== null, { ...SIN_DIRECCION, path: ["direccion"] }),
  );

// Consulta pública del estado: número de pedido y teléfono.
const NUMERO_PEDIDO = { error: "Falta el número de pedido" };
const TELEFONO_CONSULTA = { error: "telefono debe ser un número de contacto válido (7 a 15 dígitos)" };
const consultaPedido = z.object(
  {
    id: z.coerce.number(NUMERO_PEDIDO).int(NUMERO_PEDIDO).min(1, NUMERO_PEDIDO),
    telefono: z.preprocess((v) => String(v ?? ""), z.string().refine(telefonoValido, TELEFONO_CONSULTA)),
  },
  NUMERO_PEDIDO,
);

const ESTADOS_PEDIDO = ["pendiente", "en_preparacion", "listo", "entregado", "cancelado"];
const ESTADO = { error: `estado debe ser uno de: ${ESTADOS_PEDIDO.join(", ")}` };
const estadoPedido = z.object({ estado: z.enum(ESTADOS_PEDIDO, ESTADO) }, ESTADO);

// ---------- Cuentas ----------

const REGISTRO_INCOMPLETO = { error: "nombre, correo y contrasena son obligatorios" };
const CORREO_LARGO = { error: "El correo no puede tener más de 150 caracteres" };
const CONTRASENA_TAMANO = { error: "La contrasena debe tener entre 8 y 72 caracteres" };

const registro = z
  .object(
    {
      nombre: z.string(REGISTRO_INCOMPLETO).min(1, REGISTRO_INCOMPLETO).max(100, REGISTRO_INCOMPLETO),
      correo: z.string(REGISTRO_INCOMPLETO).min(1, REGISTRO_INCOMPLETO),
      contrasena: z.string(REGISTRO_INCOMPLETO).min(1, REGISTRO_INCOMPLETO),
    },
    REGISTRO_INCOMPLETO,
  )
  .pipe(
    z.object({
      nombre: z.string(),
      // El mismo tope de la columna (VARCHAR(150) en database/schema.sql).
      correo: z.string().max(150, CORREO_LARGO),
      // bcrypt solo usa los primeros 72 bytes de la contraseña.
      contrasena: z.string().min(8, CONTRASENA_TAMANO).max(72, CONTRASENA_TAMANO),
    }),
  );

const LOGIN_INCOMPLETO = { error: "correo y contrasena son obligatorios" };
const login = z.object(
  {
    correo: z.string(LOGIN_INCOMPLETO).min(1, LOGIN_INCOMPLETO),
    contrasena: z.string(LOGIN_INCOMPLETO).min(1, LOGIN_INCOMPLETO),
  },
  LOGIN_INCOMPLETO,
);

// Edición de una cuenta desde el panel: cada campo es opcional. Solo pasan
// nombre, correo y rol; cualquier otra cosa que llegue se descarta.
const TEXTO_CUENTA = { error: "nombre y correo deben ser texto" };
const ROL = { error: "rol debe ser 'cliente' o 'admin'" };
const edicionCuenta = z
  .looseObject({ nombre: z.string(TEXTO_CUENTA).optional(), correo: z.string(TEXTO_CUENTA).optional() }, TEXTO_CUENTA)
  .pipe(
    z.looseObject({
      nombre: z.string().optional(),
      correo: z.string().max(150, CORREO_LARGO).optional(),
      rol: z.enum(["cliente", "admin"], ROL).optional(),
    }),
  )
  .transform(({ nombre, correo, rol }) => ({ nombre, correo, rol }));

// ---------- Sabores (panel del obrador) ----------

const NOMBRE_SABOR = { error: "nombre_sabor es obligatorio y debe ser texto" };
const NOMBRE_SABOR_TEXTO = { error: "nombre_sabor debe ser texto" };
const DESCRIPCION = { error: "descripcion debe ser texto" };
const PRECIO = { error: "precio_venta debe ser un número mayor que 0 y menor de 1.000.000" };
const DISPONIBLE = { error: "cantidad_disponible debe ser un entero entre 0 y 9999, o vacío para no llevar inventario" };

// Precio: número o texto con un número, mayor que 0 y razonable. Un valor
// negativo, vacío o texto rompería el total de los pedidos.
const precio = z
  .union([z.number(PRECIO), z.string(PRECIO).trim().min(1, PRECIO)], PRECIO)
  .transform(Number) // "abc" da NaN y "Infinity" da Infinity: z.number() rechaza los dos
  .pipe(z.number(PRECIO).gt(0, PRECIO).lt(1000000, PRECIO));

// Inventario: "" o null = sin control (se hornea bajo pedido), 0 = agotado,
// N = unidades que quedan. Si no viene, la petición no habla del inventario.
const disponible = z.preprocess(
  (v) => (v === "" ? null : v),
  z.coerce.number(DISPONIBLE).int(DISPONIBLE).min(0, DISPONIBLE).max(9999, DISPONIBLE).nullable().optional(),
);

const descripcion = z.string(DESCRIPCION).nullish();

const saborNuevo = z.object(
  {
    nombre_sabor: z.string(NOMBRE_SABOR).min(1, NOMBRE_SABOR),
    precio_venta: precio,
    descripcion,
    cantidad_disponible: disponible,
  },
  NOMBRE_SABOR,
);

const edicionSabor = z.object(
  {
    cantidad_disponible: disponible,
    nombre_sabor: z.string(NOMBRE_SABOR_TEXTO).optional(),
    descripcion,
    precio_venta: precio.optional(),
  },
  RESPALDO,
);

// ---------- Carrito guardado ----------

const ITEMS_CARRITO = { error: "items debe ser una lista de hasta 50 sabores" };
const LINEA_CARRITO = { error: "Cada sabor necesita producto_id y una cantidad entera mayor que 0" };
const carrito = z.object(
  {
    items: z
      .array(
        z.object(
          {
            producto_id: z.coerce.number(LINEA_CARRITO).int(LINEA_CARRITO).min(1, LINEA_CARRITO),
            cantidad: z.coerce.number(LINEA_CARRITO).int(LINEA_CARRITO).min(1, LINEA_CARRITO),
          },
          LINEA_CARRITO,
        ),
        ITEMS_CARRITO,
      )
      .max(50, ITEMS_CARRITO),
  },
  ITEMS_CARRITO,
);

// ---------- Medición propia ----------

// La lista blanca de eventos evita que la tabla se ensucie. Los demás datos
// nunca rompen la medición: si no sirven, se guardan como null.
const EVENTO = { error: `evento debe ser uno de: ${Evento.validos.join(", ")}` };
const evento = z.object(
  {
    evento: z.enum(Evento.validos, EVENTO),
    producto_id: z.coerce.number().int().min(1).nullable().catch(null),
    cantidad: z.coerce.number().int().min(1).max(100).nullable().catch(null),
    visita,
  },
  EVENTO,
);

module.exports = {
  validar,
  ESTADOS_PEDIDO,
  esquemas: { pedidoNuevo, consultaPedido, estadoPedido, registro, login, edicionCuenta, saborNuevo, edicionSabor, carrito, evento },
};
