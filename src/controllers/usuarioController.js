const bcrypt = require("bcryptjs");
const errorInterno = require("../util/errorInterno");
const jwt = require("jsonwebtoken");
const Usuario = require("../models/Usuario");
const { validar, esquemas } = require("../validacion/esquemas");

// Hash de referencia: si el correo no existe, se compara igual contra este hash
// para que la respuesta tarde lo mismo y no se pueda averiguar qué cuentas existen.
// Es texto fijo (bcrypt de "referencia-tiempos-login", costo 10, igual que las
// contraseñas reales): calcularlo al arrancar costaba ~114 ms por servidor nuevo.
const HASH_REFERENCIA = "$2b$10$xn4U8W3bF5UAEneegRSZEuSeWiI3gfBSlnl8UybCD6DyYZEvMzncW";

class UsuarioController {
  static async registrar(req, res) {
    try {
      const revisado = validar(esquemas.registro, req.body);
      if (revisado.error) return res.status(400).json({ error: revisado.error });
      const { nombre, correo, contrasena } = revisado.datos;
      const existente = await Usuario.buscarPorCorreoConClave(correo);
      if (existente) {
        return res.status(409).json({ error: "Ya existe un usuario con ese correo" });
      }
      const contrasenaHasheada = await bcrypt.hash(contrasena, 10);
      const nuevoUsuario = await Usuario.crear({ nombre, correo, contrasenaHasheada });
      return res.status(201).json(nuevoUsuario);
    } catch (error) {
      // Doble clic: dos registros iguales pasan la revisión de arriba a la vez
      // y el segundo choca con el correo único de la base.
      if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ error: "Ya existe un usuario con ese correo" });
      return errorInterno(res, "Error al registrar usuario", error);
    }
  }

  static async login(req, res) {
    try {
      const revisado = validar(esquemas.login, req.body);
      if (revisado.error) return res.status(400).json({ error: revisado.error });
      const { correo, contrasena } = revisado.datos;
      const usuario = await Usuario.buscarPorCorreoConClave(correo);
      const coincide = await bcrypt.compare(contrasena, usuario ? usuario.contrasena : HASH_REFERENCIA);
      if (!usuario || !coincide) return res.status(401).json({ error: "Credenciales inválidas" });

      const token = jwt.sign(
        { id: usuario.id, correo: usuario.correo, rol: usuario.rol },
        process.env.JWT_SECRET,
        { expiresIn: "2h" }
      );

      return res.json({
        mensaje: "Autenticación exitosa",
        token,
        usuario: { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo, rol: usuario.rol },
      });
    } catch (error) {
      return errorInterno(res, "Error al iniciar sesión", error);
    }
  }

  static async listar(req, res) {
    try {
      const usuarios = await Usuario.listarTodos();
      return res.json(usuarios);
    } catch (error) {
      return errorInterno(res, "Error al listar usuarios", error);
    }
  }

  static async obtener(req, res) {
    try {
      const usuario = await Usuario.buscarPorId(req.params.id);
      if (!usuario) return res.status(404).json({ error: "Usuario no encontrado" });
      return res.json(usuario);
    } catch (error) {
      return errorInterno(res, "Error al consultar usuario", error);
    }
  }

  static async actualizar(req, res) {
    try {
      const existente = await Usuario.buscarPorId(req.params.id);
      if (!existente) return res.status(404).json({ error: "Usuario no encontrado" });
      // Solo texto: un objeto aquí llegaría a la consulta SQL como pares
      // columna = valor. El esquema deja pasar únicamente nombre, correo y rol.
      const revisado = validar(esquemas.edicionCuenta, req.body);
      if (revisado.error) return res.status(400).json({ error: revisado.error });
      const { rol } = revisado.datos;
      if (Number(req.params.id) === req.usuario.id && rol !== undefined && rol !== "admin") {
        return res.status(400).json({ error: "No puedes quitarte tu propio rol de administrador" });
      }
      const actualizado = await Usuario.actualizar(req.params.id, revisado.datos);
      return res.json(actualizado);
    } catch (error) {
      // El correo es único: si ya lo usa otra cuenta, se dice tal cual (antes: «Error interno»).
      if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ error: "Ya existe un usuario con ese correo" });
      return errorInterno(res, "Error al actualizar usuario", error);
    }
  }

  static async eliminar(req, res) {
    try {
      if (Number(req.params.id) === req.usuario.id) {
        return res.status(400).json({ error: "No puedes eliminar tu propia cuenta" });
      }
      const eliminado = await Usuario.eliminar(req.params.id);
      if (!eliminado) return res.status(404).json({ error: "Usuario no encontrado" });
      return res.json({ mensaje: "Usuario eliminado correctamente" });
    } catch (error) {
      return errorInterno(res, "Error al eliminar usuario", error);
    }
  }
}

module.exports = UsuarioController;