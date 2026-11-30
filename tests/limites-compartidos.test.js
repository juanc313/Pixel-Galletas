// Límites de intentos compartidos entre servidores (1.17.1).
// En Vercel la API corre en varios procesos a la vez: la cuenta de intentos
// tiene que ser una sola. Aquí dos "servidores" (dos almacenes o dos apps
// Express) comparten la misma base simulada, igual que comparten Aiven.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { rateLimit } = require("express-rate-limit");
const { AlmacenLimitesMySQL } = require("../src/util/almacenLimites");

// Base simulada: solo entiende las sentencias del almacén, con la misma
// semántica de MySQL (las dos asignaciones del UPDATE miran el «reinicio» viejo).
function poolFalso() {
  const filas = new Map();
  return {
    filas,
    async query(sql, p = []) {
      if (sql.startsWith("INSERT INTO limites_tasa")) {
        const [clave, reinicio, ahora1, , reinicioNuevo] = p;
        const fila = filas.get(clave);
        if (!fila) filas.set(clave, { contador: 1, reinicio });
        else {
          const vencida = fila.reinicio <= ahora1;
          fila.contador = vencida ? 1 : fila.contador + 1;
          fila.reinicio = vencida ? reinicioNuevo : fila.reinicio;
        }
        return [{}];
      }
      if (sql.startsWith("SELECT contador, reinicio FROM limites_tasa")) {
        const fila = filas.get(p[0]);
        return [fila ? [{ ...fila }] : []];
      }
      if (sql.startsWith("UPDATE limites_tasa SET contador")) {
        const fila = filas.get(p[0]);
        if (fila) fila.contador = Math.max(0, fila.contador - 1);
        return [{}];
      }
      if (sql.startsWith("DELETE FROM limites_tasa WHERE clave")) { filas.delete(p[0]); return [{}]; }
      if (sql.startsWith("DELETE FROM limites_tasa WHERE reinicio")) {
        for (const [k, f] of filas) if (f.reinicio < p[0]) filas.delete(k);
        return [{}];
      }
      throw new Error("sentencia inesperada: " + sql);
    },
  };
}

test("Límites compartidos: dos servidores suman sus intentos en la misma cuenta", async () => {
  const pool = poolFalso();
  let reloj = 1_000_000;
  const crear = () => {
    const a = new AlmacenLimitesMySQL({ pool, prefijo: "login", secreto: "s", ahora: () => reloj, probabilidadLimpieza: 0 });
    a.init({ windowMs: 60_000 });
    return a;
  };
  const servidorA = crear();
  const servidorB = crear();
  assert.equal((await servidorA.increment("200.1.2.3")).totalHits, 1);
  assert.equal((await servidorB.increment("200.1.2.3")).totalHits, 2, "el otro servidor ve la misma cuenta");
  assert.equal((await servidorA.increment("200.1.2.3")).totalHits, 3);
  assert.equal((await servidorB.get("200.1.2.3")).totalHits, 3);
  assert.equal((await servidorA.increment("181.9.9.9")).totalHits, 1, "otra conexión lleva su propia cuenta");

  await servidorB.decrement("200.1.2.3");
  assert.equal((await servidorA.get("200.1.2.3")).totalHits, 2);

  reloj += 60_000; // pasó la ventana
  assert.equal(await servidorA.get("200.1.2.3"), undefined, "vencida, ya no cuenta");
  const nueva = await servidorB.increment("200.1.2.3");
  assert.equal(nueva.totalHits, 1, "después de la ventana vuelve a empezar");
  assert.equal(nueva.resetTime.getTime(), reloj + 60_000);

  await servidorA.resetKey("200.1.2.3");
  assert.equal(await servidorB.get("200.1.2.3"), undefined);
});

test("Límites compartidos: en la base nunca queda la dirección IP, solo una huella", async () => {
  const pool = poolFalso();
  const login = new AlmacenLimitesMySQL({ pool, prefijo: "login", secreto: "s", probabilidadLimpieza: 0 });
  const estado = new AlmacenLimitesMySQL({ pool, prefijo: "estado", secreto: "s", probabilidadLimpieza: 0 });
  login.init({ windowMs: 60_000 });
  estado.init({ windowMs: 60_000 });
  await login.increment("200.1.2.3");
  await estado.increment("200.1.2.3");
  const claves = [...pool.filas.keys()];
  assert.equal(claves.length, 2, "cada límite cuenta aparte aunque sea la misma IP");
  for (const clave of claves) {
    assert.match(clave, /^[0-9a-f]{64}$/);
    assert.ok(!clave.includes("200.1.2.3"));
  }
  const otroSecreto = new AlmacenLimitesMySQL({ pool, prefijo: "login", secreto: "otro" });
  assert.notEqual(otroSecreto.huella("200.1.2.3"), login.huella("200.1.2.3"), "sin el secreto no se puede rehacer la huella");
});

test("Límites compartidos: con express-rate-limit, el tope se cumple sumando dos servidores", async () => {
  const pool = poolFalso();
  const montar = () => {
    const app = express();
    app.set("trust proxy", 1);
    app.use(rateLimit({
      windowMs: 60_000, limit: 3, standardHeaders: true, legacyHeaders: false,
      store: new AlmacenLimitesMySQL({ pool, prefijo: "login", secreto: "s", probabilidadLimpieza: 0 }),
      passOnStoreError: true,
    }));
    app.post("/login", (req, res) => res.json({ ok: true }));
    const servidor = app.listen(0);
    return { servidor, base: "http://127.0.0.1:" + servidor.address().port };
  };
  const a = montar();
  const b = montar();
  const intentar = async (s) => (await fetch(s.base + "/login", { method: "POST", headers: { "X-Forwarded-For": "200.1.2.3" } })).status;
  try {
    // Antes, cada servidor dejaba 3 intentos (6 en total); ahora son 3 entre los dos.
    assert.deepEqual([await intentar(a), await intentar(b), await intentar(a), await intentar(b), await intentar(a)], [200, 200, 200, 429, 429]);
  } finally {
    a.servidor.close();
    b.servidor.close();
  }
});

test("Límites compartidos: si la base falla, la petición pasa (nadie se queda sin pedir)", async () => {
  const app = express();
  app.use(rateLimit({
    windowMs: 60_000, limit: 1,
    store: new AlmacenLimitesMySQL({ pool: { query: async () => { throw new Error("base caída"); } }, prefijo: "pedidos" }),
    passOnStoreError: true,
  }));
  app.post("/pedido", (req, res) => res.json({ ok: true }));
  const servidor = app.listen(0);
  const base = "http://127.0.0.1:" + servidor.address().port;
  const errorOriginal = console.error;
  console.error = () => {}; // express-rate-limit avisa del error; aquí se espera
  try {
    assert.equal((await fetch(base + "/pedido", { method: "POST" })).status, 200);
    assert.equal((await fetch(base + "/pedido", { method: "POST" })).status, 200);
  } finally {
    console.error = errorOriginal;
    servidor.close();
  }
});

test("Límites compartidos: en Vercel los límites sensibles usan la base, el general no", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const codigo = fs.readFileSync(path.join(__dirname, "..", "src", "middlewares", "limites.js"), "utf8");
  assert.match(codigo, /Boolean\(process\.env\.VERCEL\)/);
  for (const prefijo of ["login", "registro", "pedidos", "estado"]) assert.match(codigo, new RegExp(`"${prefijo}"\\n  \\),`));
  assert.match(codigo, /passOnStoreError: true/);
});
