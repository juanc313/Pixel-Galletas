const { rateLimit } = require("express-rate-limit");

// Límites de tasa por IP. Sin ellos, el login es un campo libre para la fuerza
// bruta y POST /api/pedidos una máquina de spam que llena la base y dispara
// avisos a Telegram. Los topes se pueden ajustar por variables de entorno
// (útil en pruebas y si el tráfico legítimo crece) sin tocar código.
//
//   LIMITE_LOGIN_MAX      intentos de login por ventana  (defecto 10)
//   LIMITE_REGISTRO_MAX   altas por ventana              (defecto 5)
//   LIMITE_PEDIDOS_MAX    pedidos creados por ventana    (defecto 20)
//   LIMITE_ESTADO_MAX     consultas de estado por ventana(defecto 30)
//   LIMITE_EVENTOS_MAX    eventos de medición por ventana(defecto 120)
//   LIMITE_API_MAX        peticiones a /api por ventana  (defecto 300)

const entero = (clave, defecto) => {
  const n = Number(process.env[clave]);
  return Number.isInteger(n) && n > 0 ? n : defecto;
};

// Dónde se lleva la cuenta. En Vercel (o con LIMITES_EN_BASE=1) los límites
// sensibles la guardan en MySQL, compartida por todos los servidores (ver
// src/util/almacenLimites.js). En un solo proceso (local, pruebas) basta la
// memoria. Si la base falla, la petición pasa (passOnStoreError): un problema
// de la base nunca debe impedir que alguien inicie sesión o haga su pedido.
const enBase = Boolean(process.env.VERCEL) || process.env.LIMITES_EN_BASE === "1";

function almacen(prefijo) {
  if (!enBase || !prefijo) return undefined; // undefined = memoria del proceso
  const { AlmacenLimitesMySQL } = require("../util/almacenLimites");
  return new AlmacenLimitesMySQL({ pool: require("../config/db"), prefijo });
}

const fabrica = (defecto, mensaje, ventanaMs, prefijo) => {
  const store = almacen(prefijo);
  return rateLimit({
    windowMs: ventanaMs,
    limit: entero(defecto.clave, defecto.valor),
    standardHeaders: true, // RateLimit-* (draft-6)
    legacyHeaders: false,
    message: { error: mensaje },
    ...(store ? { store, passOnStoreError: true } : {}),
  });
};

module.exports = {
  // Fuerza bruta contra credenciales: pocas oportunidades por cuarto de hora.
  limiteLogin: fabrica(
    { clave: "LIMITE_LOGIN_MAX", valor: 10 },
    "Demasiados intentos de acceso. Espera unos minutos e inténtalo de nuevo.",
    15 * 60 * 1000,
    "login"
  ),
  // Crear cuentas a lo loco tampoco debe ser gratis.
  limiteRegistro: fabrica(
    { clave: "LIMITE_REGISTRO_MAX", valor: 5 },
    "Demasiados registros desde esta conexión. Espera unos minutos.",
    60 * 60 * 1000,
    "registro"
  ),
  // Pedidos falsos: ensucian el panel del obrador y disparan el aviso a Telegram.
  limitePedidos: fabrica(
    { clave: "LIMITE_PEDIDOS_MAX", valor: 20 },
    "Estás haciendo muchos pedidos muy seguidos. Espera un momento y vuelve a intentar.",
    60 * 60 * 1000,
    "pedidos"
  ),
  // La consulta de estado se valida con número + teléfono: sin límite se puede
  // adivinar a fuerza bruta.
  limiteEstado: fabrica(
    { clave: "LIMITE_ESTADO_MAX", valor: 30 },
    "Demasiadas consultas de estado. Espera unos minutos.",
    15 * 60 * 1000,
    "estado"
  ),
  // Medición propia: es pública, y cada evento es una fila nueva en la base.
  // Una visita normal manda unas pocas decenas; con su propio tope, un
  // programa que mande eventos sin parar no llena la tabla.
  limiteEventos: fabrica(
    { clave: "LIMITE_EVENTOS_MAX", valor: 120 },
    "Demasiados datos de medición desde esta conexión. Espera unos minutos.",
    15 * 60 * 1000,
    "eventos"
  ),
  // Red de seguridad para todo lo demás de la API.
  limiteApi: fabrica(
    { clave: "LIMITE_API_MAX", valor: 300 },
    "Demasiadas peticiones desde esta conexión. Espera un momento.",
    15 * 60 * 1000
  ),
};
