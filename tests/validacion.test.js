// Pruebas de los esquemas de Zod (src/validacion/esquemas.js): la forma de los
// datos que llegan a la API. No necesitan base de datos ni servidor.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { validar, esquemas } = require("../src/validacion/esquemas");

const pedidoBase = {
  cliente_nombre: "Ana",
  cliente_telefono: "300 123 4567",
  items: [{ producto_id: 1, cantidad: 2 }],
};

test("Zod: un pedido correcto sale limpio (recortado, recoger por defecto, visita rara = null)", () => {
  const { datos, error } = validar(esquemas.pedidoNuevo, {
    ...pedidoBase,
    cliente_nombre: "  Ana  ",
    notas: "   ",
    visita: "<script>",
    items: [{ producto_id: "7", cantidad: "3", precio: 1 }],
  });
  assert.equal(error, undefined);
  assert.equal(datos.cliente_nombre, "Ana");
  assert.equal(datos.entrega, "recoger");
  assert.equal(datos.notas, null);
  assert.equal(datos.visita, null);
  // El precio que mande el navegador nunca pasa: el total lo calcula el servidor.
  assert.deepEqual(datos.items, [{ cantidad: 3, producto_id: 7 }]);
});

test("Zod: un pedido rechaza cada dato mal formado con su mensaje de siempre", () => {
  const casos = [
    [{ ...pedidoBase, cliente_nombre: { a: 1 } }, "Los datos del pedido deben ser texto"],
    [{ ...pedidoBase, cliente_nombre: "   " }, "cliente_nombre es obligatorio"],
    [{ ...pedidoBase, cliente_telefono: "+-+-+-+" }, "cliente_telefono debe ser un número de contacto válido (7 a 15 dígitos)"],
    [{ ...pedidoBase, items: [] }, "El pedido debe incluir al menos un producto (items)"],
    [{ ...pedidoBase, items: Array(31).fill({ producto_id: 1, cantidad: 1 }) }, "El pedido no puede tener más de 30 líneas distintas"],
    [{ ...pedidoBase, items: [{ producto_id: 1, cantidad: 101 }] }, "La cantidad de cada producto debe ser un entero entre 1 y 100"],
    [{ ...pedidoBase, items: [{ producto_id: true, cantidad: 1 }] }, "producto_id debe ser un entero positivo"],
    [{ ...pedidoBase, items: [{ producto_id: "1e2", cantidad: 1 }] }, "producto_id debe ser un entero positivo"],
    [{ ...pedidoBase, entrega: "cucuta", direccion: "  " }, "Para el domicilio necesitamos la dirección de entrega"],
  ];
  for (const [datos, mensaje] of casos) {
    assert.equal(validar(esquemas.pedidoNuevo, datos).error, mensaje, JSON.stringify(datos).slice(0, 80));
  }
  assert.match(validar(esquemas.pedidoNuevo, { ...pedidoBase, entrega: "avion" }).error, /^entrega debe ser una de: /);
});

test("Zod: un cuerpo que no es un objeto responde en español, nunca en inglés técnico", () => {
  for (const cuerpo of [[], "texto", 5, null, undefined]) {
    for (const esquema of Object.values(esquemas)) {
      const { error } = validar(esquema, cuerpo);
      if (error) assert.doesNotMatch(error, /Invalid|expected|received/, `${cuerpo} → ${error}`);
    }
  }
});

test("Zod: la edición de una cuenta solo deja pasar nombre, correo y rol", () => {
  const { datos } = validar(esquemas.edicionCuenta, { nombre: "Luz", rol: "admin", contrasena: "x", id: 1 });
  assert.deepEqual(Object.keys(datos).filter((k) => datos[k] !== undefined).sort(), ["nombre", "rol"]);
  assert.equal(validar(esquemas.edicionCuenta, { rol: "rey" }).error, "rol debe ser 'cliente' o 'admin'");
  assert.equal(validar(esquemas.edicionCuenta, { correo: ["a"] }).error, "nombre y correo deben ser texto");
});

test("Zod: registro revisa primero que esté todo y después el tamaño", () => {
  assert.equal(validar(esquemas.registro, { nombre: "A", correo: "x".repeat(200) }).error, "nombre, correo y contrasena son obligatorios");
  assert.equal(validar(esquemas.registro, { nombre: "A", correo: "x".repeat(151), contrasena: "12345678" }).error, "El correo no puede tener más de 150 caracteres");
  assert.equal(validar(esquemas.registro, { nombre: "A", correo: "a@b.co", contrasena: "corta" }).error, "La contrasena debe tener entre 8 y 72 caracteres");
});

test("Zod: el inventario distingue vacío (sin control), 0 (agotado) y «no viene»", () => {
  assert.equal(validar(esquemas.edicionSabor, { cantidad_disponible: "" }).datos.cantidad_disponible, null);
  assert.equal(validar(esquemas.edicionSabor, { cantidad_disponible: "0" }).datos.cantidad_disponible, 0);
  assert.equal(validar(esquemas.edicionSabor, { precio_venta: 5000 }).datos.cantidad_disponible, undefined);
  assert.match(validar(esquemas.edicionSabor, { cantidad_disponible: 10000 }).error, /^cantidad_disponible debe ser/);
  for (const precio of ["", "  ", -1, 0, 1000000, {}, "abc", Infinity]) {
    assert.match(validar(esquemas.saborNuevo, { nombre_sabor: "X", precio_venta: precio }).error, /^precio_venta debe ser/, String(precio));
  }
});

test("Zod: la medición nunca falla por un dato raro, solo por un evento desconocido", () => {
  const { datos } = validar(esquemas.evento, { evento: "sabor_visto", producto_id: "x", cantidad: 500, visita: "abcd1234" });
  assert.deepEqual(datos, { evento: "sabor_visto", producto_id: null, cantidad: null, visita: "abcd1234" });
  assert.match(validar(esquemas.evento, { evento: "borrar_todo" }).error, /^evento debe ser uno de: /);
});

test("Zod: los mensajes del esquema se escriben como { error: \"…\" } para que el traductor los encuentre", () => {
  const codigo = fs.readFileSync(path.join(__dirname, "..", "src", "validacion", "esquemas.js"), "utf8");
  // Ningún mensaje suelto entre comillas dentro de .min(…, "…"): Zod 4 usa { error }.
  assert.doesNotMatch(codigo, /\.(min|max|int|gt|lt|refine)\([^)]*,\s*"/);
  assert.match(codigo, /RESPALDO = \{ error: "Los datos enviados no son válidos" \}/);
});
