const crypto = require("crypto");

// Almacén de los límites de intentos en MySQL (tabla limites_tasa).
//
// Por qué existe: express-rate-limit guarda la cuenta en la memoria del
// proceso. En Vercel la API corre en varios servidores pequeños a la vez y
// cada uno llevaba su propia cuenta, que además se borraba al apagarse; así,
// alguien insistente podía pasar el tope repartiendo sus intentos. Con este
// almacén la cuenta vive en la base de datos y es la misma para todos.
//
// Privacidad: la clave que se guarda no es la dirección IP, sino una huella
// SHA-256 de (límite + IP + secreto del servidor), que no se puede revertir.
// Cada fila caduca sola: `reinicio` es el momento (milisegundos) en que su
// contador vuelve a cero, y las vencidas se borran de vez en cuando.
//
// Cumple la interfaz Store de express-rate-limit (init, get, increment,
// decrement, resetKey).
class AlmacenLimitesMySQL {
  /**
   * pool y prefijo son obligatorios: si faltan, el constructor lo dice con un mensaje claro.
   * @param {{ pool?: any, prefijo?: string, secreto?: string, ahora?: () => number, probabilidadLimpieza?: number }} opciones
   */
  constructor({ pool, prefijo, secreto = process.env.JWT_SECRET || "", ahora = () => Date.now(), probabilidadLimpieza = 0.02 } = {}) {
    if (!pool) throw new Error("AlmacenLimitesMySQL necesita un pool de MySQL");
    if (!prefijo) throw new Error("AlmacenLimitesMySQL necesita un prefijo por límite");
    this.pool = pool;
    this.prefix = prefijo; // express-rate-limit lo usa para avisar si dos límites comparten almacén
    this.secreto = secreto;
    this.ahora = ahora;
    this.probabilidadLimpieza = probabilidadLimpieza;
    this.ventanaMs = 60 * 1000;
    this.localKeys = false; // la cuenta es compartida entre servidores
  }

  init(opciones) {
    this.ventanaMs = opciones.windowMs;
  }

  huella(key) {
    return crypto.createHash("sha256").update(`${this.prefix}|${key}|${this.secreto}`).digest("hex");
  }

  async get(key) {
    const [filas] = await this.pool.query("SELECT contador, reinicio FROM limites_tasa WHERE clave = ?", [this.huella(key)]);
    if (!filas.length || Number(filas[0].reinicio) <= this.ahora()) return undefined;
    return { totalHits: Number(filas[0].contador), resetTime: new Date(Number(filas[0].reinicio)) };
  }

  async increment(key) {
    const clave = this.huella(key);
    const ahora = this.ahora();
    const reinicio = ahora + this.ventanaMs;
    // Una sola sentencia: si la fila no existe se crea en 1; si existe y ya
    // venció, vuelve a 1 con una ventana nueva; si no, suma 1. MySQL evalúa
    // las asignaciones en orden, y las dos miran el «reinicio» de antes.
    await this.pool.query(
      "INSERT INTO limites_tasa (clave, contador, reinicio) VALUES (?, 1, ?) " +
        "ON DUPLICATE KEY UPDATE contador = IF(reinicio <= ?, 1, contador + 1), reinicio = IF(reinicio <= ?, ?, reinicio)",
      [clave, reinicio, ahora, ahora, reinicio]
    );
    const [filas] = await this.pool.query("SELECT contador, reinicio FROM limites_tasa WHERE clave = ?", [clave]);
    if (Math.random() < this.probabilidadLimpieza) this.limpiar(ahora);
    const fila = filas[0] || { contador: 1, reinicio };
    return { totalHits: Number(fila.contador), resetTime: new Date(Number(fila.reinicio)) };
  }

  async decrement(key) {
    await this.pool.query("UPDATE limites_tasa SET contador = IF(contador > 0, contador - 1, 0) WHERE clave = ?", [this.huella(key)]);
  }

  async resetKey(key) {
    await this.pool.query("DELETE FROM limites_tasa WHERE clave = ?", [this.huella(key)]);
  }

  // Borra las filas vencidas. No se espera: si falla, se intentará otro día.
  limpiar(ahora = this.ahora()) {
    this.pool.query("DELETE FROM limites_tasa WHERE reinicio < ?", [ahora]).catch(() => {});
  }
}

module.exports = { AlmacenLimitesMySQL };
